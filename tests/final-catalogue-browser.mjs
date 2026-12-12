import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const ids=(studio,entries)=>entries.split(' ').map(n=>studio+'.'+n);
const selected=[
 ...ids(19,'32 33 34 35 36 38 39 41 42 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60'),
 ...ids('cross','6 7 8 9 11 12 13 14 16 17 18 20')
];
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
assert.equal(selected.length,38);
assert.equal(catalogue.filter(e=>e.phase<=10).length,1400);
assert(catalogue.every(e=>e.status==='Beta'));
const {outputFiles}=await build({
 stdin:{contents:"export {combinedModels} from './packages/experiment-framework/combined/models'; export {crossModels} from './packages/experiment-framework/release-cross';",
  resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {combinedModels,crossModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=selected.map(id=>{
 const entry=catalogue.find(e=>e.id===id);
 assert(entry?.status==='Beta',id);
 const lab=id.startsWith('cross.')?crossModels[id]:combinedModels[19][entry.slug];
 assert(lab,entry.name);
 const defaults=lab.parameters.map(p=>p.value);
 const cases=[defaults,...lab.parameters.flatMap((p,i)=>[p.min,p.max].map(value=>defaults.map((n,j)=>j===i?value:n)))];
 for(const values of cases)for(const time of [0,1.37]){
  const frame=lab.frame(values,time,[]);
  assert(frame.data?.length,entry.name+' missing data');
  const points=[...frame.lines.flatMap(l=>l.points),...frame.dots.map(d=>d.point),...frame.data.flatMap(s=>s.points)];
  assert(points.every(p=>p.length===2&&p.every(Number.isFinite)),entry.name+' non-finite frame');
 }
 const handle=lab.frame(defaults,0,[]).handles?.[0];
 assert(handle,entry.name+' missing direct control');
 const {at:from,min,max}=handle;
 const distance=([x,y])=>Math.hypot(from[0]-x,from[1]-y);
 return {id,from,to:distance(max)>distance(min)?max:min,equal:equalAxisCodes.has(entry.code)};
});
await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,
 imageIds:['19.33','19.34','19.35','19.39','19.41','19.45','19.46','19.51','19.52','19.54','19.56','19.58','19.59','19.60',
   'cross.6','cross.7','cross.8','cross.9','cross.11','cross.12','cross.13','cross.14','cross.16','cross.17','cross.18','cross.20'],
 capture:process.env.FINAL_CATALOGUE_SCREENSHOTS
});
