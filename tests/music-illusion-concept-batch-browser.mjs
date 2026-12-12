import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const music='55 56 57 58 59 60 61 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78 79 80'.split(' ').map(n=>'10.'+n);
const illusion='3 5 9 10 11 12 13 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32'.split(' ').map(n=>'11.'+n);
const selected=[...music,...illusion];
assert.equal(selected.length,50);
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const {outputFiles}=await build({
 stdin:{contents:'export {lateModels} from "./packages/experiment-framework/late/models";',resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {lateModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const source=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(source.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const representative=['10.55','10.75','10.80','11.3','11.5','11.9','11.13','11.25','11.32'];
const drags=representative.flatMap(id=>{
 const entry=catalogue.find(e=>e.id===id);
 const model=lateModels[entry.studioId][entry.slug];
 const handle=model.frame(model.parameters.map(p=>p.value),0,[]).handles?.[0];
 if(!handle)return [];
 const from=handle.at;
 const distance=([x,y])=>Math.hypot(from[0]-x,from[1]-y);
 const to=distance(handle.max)>distance(handle.min)?handle.max:handle.min;
 return [{id,from,to,equal:equalAxisCodes.has(entry.code)}];
});
assert(drags.length>=6);
await verifyConceptBatch({
 selected,drags,auditionStudio:10,checkExplanation:true,checkDistinct:true,
 imageIds:['10.55','10.57','10.66','10.69','10.70','10.75','10.80','11.3','11.5','11.9','11.13','11.17','11.25','11.29','11.31','11.32'],
 capture:process.env.MUSIC_ILLUSION_BATCH_SCREENSHOTS
});
