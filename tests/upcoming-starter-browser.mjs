import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const selected=[
 '11.86','11.87','11.90','11.95','16.22','16.36','16.38','16.74',
 '17.14','17.20','17.26','17.64','17.70','18.6','18.20','18.43','18.55',
 '19.17','19.37','19.40','19.43','cross.5'
];
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const {outputFiles}=await build({
 stdin:{contents:"export {combinedModels} from './packages/experiment-framework/combined/models'; export {lateModels} from './packages/experiment-framework/late/models';",resolveDir:process.cwd()},
 bundle:true,platform:'node',format:'esm',write:false
});
const {combinedModels,lateModels}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const workspace=await readFile('packages/experiment-framework/workspace.tsx','utf8');
const equalAxisCodes=new Set(workspace.match(/const equalAxisModels=new Set\(\[([\s\S]+?)\]\)/)[1].match(/[\w-]+/g));
const drags=['11.86','11.95','16.38','17.20','18.6','19.40'].map(id=>{
 const entry=catalogue.find(e=>e.id===id);
 const model=(combinedModels[entry.studioId]??lateModels[entry.studioId])[entry.slug];
 const frame=model.frame(model.parameters.map(p=>p.value),0,[]);
 const [handle]=frame.handles;
 assert.ok(handle,entry.name+' concept control');
 const from=handle.at,distance=([x,y])=>Math.hypot(x-from[0],y-from[1]);
 const to=distance(handle.max)>distance(handle.min)?handle.max:handle.min;
 return {id,from,to,equal:equalAxisCodes.has(entry.code)};
});

await verifyConceptBatch({
 selected,drags,checkExplanation:true,checkDistinct:true,
 imageIds:['11.86','11.95','16.38','17.20','17.70','18.6','18.55','19.17','19.40','cross.5'],
 capture:process.env.UPCOMING_STARTER_SCREENSHOTS
});
