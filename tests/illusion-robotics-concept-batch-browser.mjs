import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const ids=(studio,entries)=>entries.split(' ').map(n=>studio+'.'+n);
const selected=[
 ...ids(11,'88 89 91 92 93 94 96 97 98 99 100'),
 ...ids(16,'5 6 7 8 9 13 17 19 20 23 24 25 26 27 28 29 30 31 34 35 37 39 41 42 43 44 45 46 47 48 49 51 52 53 54 55 56 58 59')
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
 const bank=entry.studioId===16?combinedModels[16]:lateModels[11],lab=bank[entry.slug];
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
assert(drags.length>=30);
await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,
 imageIds:['11.88','11.93','11.94','11.98','16.5','16.8','16.24','16.26','16.28','16.35','16.44','16.45','16.46','16.47','16.48','16.51','16.52','16.54','16.56','16.58','16.59'],
 capture:process.env.ILLUSION_ROBOTICS_SCREENSHOTS
});
