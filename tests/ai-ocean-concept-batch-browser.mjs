import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const ids=(studio,entries)=>entries.split(' ').map(n=>studio+'.'+n);
const selected=[
 ...ids(17,'46 47 48 49 50 51 52 54 55 56 57 58 59 60 61 62 63 65 66 67 68 69 71 72 73 74 75 76 77 78 80'),
 ...ids(18,'4 5 7 8 9 10 11 13 15 16 17 18 19 21 23 24 25 26 27')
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
 const bank=entry.studioId===18?combinedModels[18]:lateModels[17],lab=bank[entry.slug];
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
 imageIds:['17.46','17.48','17.49','17.52','17.54','17.55','17.58','17.61','17.68','17.69','17.72','17.73','17.75','17.77','17.80',
   '18.4','18.5','18.8','18.9','18.13','18.16','18.17','18.18','18.19','18.21','18.23','18.24','18.25','18.26','18.27'],
 capture:process.env.AI_OCEAN_SCREENSHOTS
});
