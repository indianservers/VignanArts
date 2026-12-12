import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const phase=Number(process.env.CATALOGUE_EXPANSION_PHASE??11);
const entries=catalogue.filter(entry=>entry.phase===phase);
assert.equal(entries.length,50);
assert.equal(new Set(entries.map(entry=>entry.studioId)).size,19);
const selected=entries.map(entry=>entry.id);
const {outputFiles}=await build({
 stdin:{contents:"export {expansion} from './packages/experiment-framework/expansion';",resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {expansion}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
assert.deepEqual(expansion.filter(lab=>lab.phase===phase).map(lab=>lab.id),selected);
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=entries.map(entry=>{
 const lab=expansion.find(e=>e.id===entry.id).model;
 const defaults=lab.parameters.map(p=>p.value);
 const cases=[defaults,...lab.parameters.flatMap((p,i)=>[p.min,p.max].map(value=>defaults.map((n,j)=>j===i?value:n)))];
 for(const values of cases)for(const time of [0,1.37]){
  const frame=lab.frame(values,time,[]);
  const points=[...frame.lines.flatMap(l=>l.points),...frame.dots.map(d=>d.point),...(frame.data??[]).flatMap(s=>s.points)];
  assert(frame.data?.some(d=>d.points.length),entry.name+' missing data');
  assert(points.every(p=>p.length===2&&p.every(Number.isFinite)),entry.name+' non-finite frame');
 }
 const handle=lab.frame(defaults,0,[]).handles?.[0];
 assert(handle,entry.name+' missing direct control');
 const {at:from,min,max}=handle;
 const distance=([x,y])=>Math.hypot(from[0]-x,from[1]-y);
 return {id:entry.id,from,to:distance(max)>distance(min)?max:min,equal:equalAxisCodes.has(entry.code)};
});
await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,auditionStudio:10,
 imageIds:phase===11?['1.101','2.81','3.101','4.61','5.62','6.81','7.63','8.61','9.63','10.81','11.101','12.53','13.81','14.82','15.52','16.81','17.81','18.61','19.62']:
  phase===12?['1.104','2.84','3.104','4.64','5.64','6.85','7.64','8.64','9.64','10.84','11.104','12.54','13.83','14.83','15.53','16.83','16.84','17.83','17.84','18.63','18.64','19.63','19.64']:
  entries.filter((entry,i)=>entries[i-1]?.studioId!==entry.studioId||entry.renderer.includes('WebGL2')).map(entry=>entry.id),
 capture:process.env.CATALOGUE_EXPANSION_SCREENSHOTS
});
