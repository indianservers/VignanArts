import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const positions='33 34 35 36 37 38 39 40 41 42 44 45 46 47 48 49 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 67 68 69 70 71 72 73 74 75 76 77 78 79 80 81 82 83 84 85'.split(' ');
const selected=positions.map(n=>'11.'+n);
assert.equal(selected.length,50);
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const {outputFiles}=await build({
 stdin:{contents:'export {lateModels} from "./packages/experiment-framework/late/models";',resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {lateModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=selected.flatMap(id=>{
 const entry=catalogue.find(e=>e.id===id);
 const lab=lateModels[11][entry.slug];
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
 const to=distance(max)>distance(min)?max:min;
 return [{id,from,to,equal:equalAxisCodes.has(entry.code)}];
});
assert(drags.length>=18);
await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,
 imageIds:['11.33','11.35','11.38','11.39','11.49','11.52','11.54','11.57','11.64','11.69','11.71','11.72','11.75','11.78','11.80','11.81','11.83','11.84','11.85'],
 capture:process.env.ILLUSION_NEXT_BATCH_SCREENSHOTS
});
