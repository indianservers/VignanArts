import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const ids=(studio,entries)=>entries.split(' ').map(n=>studio+'.'+n);
const selected=[
 ...ids(18,'29 30 32 33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 50 51 52 53 54 56 57 58 59 60'),
 ...ids(19,'4 5 6 7 8 10 12 15 16 18 19 20 21 22 23 25 26 27 28 29 31')
];
assert.equal(selected.length,50);
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const {outputFiles}=await build({
 stdin:{contents:"export {combinedModels} from './packages/experiment-framework/combined/models';",resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {combinedModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=selected.flatMap(id=>{
 const entry=catalogue.find(e=>e.id===id);
 assert(entry?.status==='Beta',id);
 const lab=combinedModels[entry.studioId][entry.slug];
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
 imageIds:['18.29','18.34','18.36','18.42','18.45','18.49','18.52','18.54','18.57','18.59',
   '19.4','19.5','19.6','19.8','19.10','19.12','19.16','19.19','19.20','19.21','19.22','19.23','19.25','19.26','19.27','19.28','19.29','19.31'],
 capture:process.env.OCEAN_ARCHITECTURE_SCREENSHOTS
});
