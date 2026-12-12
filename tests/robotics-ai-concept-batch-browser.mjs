import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const ids=(studio,entries)=>entries.split(' ').map(n=>studio+'.'+n);
const selected=[
 ...ids(16,'60 61 62 63 64 65 66 67 68 69 70 72 73 75 77 78 79'),
 ...ids(17,'3 5 7 12 13 15 16 17 18 19 22 23 24 25 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45')
];
assert.equal(selected.length,50);
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const {outputFiles}=await build({
 stdin:{contents:`export {lateModels} from './packages/experiment-framework/late/models';
 export {combinedModels} from './packages/experiment-framework/combined/models';`,resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {lateModels,combinedModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=selected.flatMap(id=>{
 const entry=catalogue.find(e=>e.id===id);
 assert(entry?.status==='Beta',id);
 const bank=entry.studioId===16?combinedModels[16]:lateModels[17],lab=bank[entry.slug];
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
 if(!handle)return [];
 const {at:from,min,max}=handle;
 const distance=([x,y])=>Math.hypot(from[0]-x,from[1]-y);
 return [{id,from,to:distance(max)>distance(min)?max:min,equal:equalAxisCodes.has(entry.code)}];
});
assert.equal(drags.length,50);
await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,
 imageIds:['16.60','16.64','16.68','16.70','16.73','16.75','16.77','16.78','16.79','17.3','17.7','17.12','17.18','17.24','17.30','17.36','17.38','17.39','17.40','17.41','17.42','17.43','17.44','17.45'],
 capture:process.env.ROBOTICS_AI_SCREENSHOTS
});
