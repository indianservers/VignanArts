import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:`export * from './packages/experiment-framework/combined/robotics-completion-motion';
  export * from './packages/experiment-framework/late/ai-next-inspection';`,resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);

test('Crossing clearance detects both simultaneous contact and a clear stagger',()=>{
 const r=.23,a=lab.crossingClearance(0,0,r);
 near(a.clearance,-2*r);
 near(a.witness,2);
 assert(lab.crossingClearance(0,2,r).clearance>0);
});

test('Coverage avoids obstacles, and one-cell lanes visit every accessible center',()=>{
 for(const axis of [0,1]){
  const {walls,free,route}=lab.coveragePlan(1,0,1,axis);
  assert.equal(new Set(route).size,free.length);
  assert(route.every(p=>!walls.has(p)));
  assert(route.slice(1).every((p,i)=>Math.abs(p%18-route[i]%18)+Math.abs(Math.floor(p/18)-Math.floor(route[i]/18))===1));
 }
});

test('Transport delay applies precisely the earlier command sample',()=>{
 const zero=lab.delayedServo(0,2,1),delayed=lab.delayedServo(125,2,1);
 for(const [i,p] of delayed.entries()){
  near(p.applied,delayed[i-10]?.desired??0);
  near(zero[i].applied,zero[i].desired);
 }
});

test('Advanced value and policy iteration agree at the stable maze solution',()=>{
 const value=lab.dynamicProgram(25,.72,.12,false),policy=lab.dynamicProgram(10,.72,.12,true);
 assert.equal(policy.changed,0);
 assert(value.residual<.0001);
 for(const [i,v] of value.values.entries())near(v,policy.values[i],.0001);
});

test('All simulated data splits are disjoint and contain finite scores',()=>{
 for(let seed=1;seed<=40;seed++)for(const fraction of [40,56,68])for(const stratify of [0,1]){
  const split=lab.splitStudy(seed,fraction,stratify,2),rows=split.out.flatMap(group=>group.map(record=>record.id));
  assert.equal(rows.length,48);
  assert.equal(new Set(rows).size,48);
  assert(split.accuracy.every(Number.isFinite));
 }
});

test('Fuzzy membership is symmetric and pooling preserves max versus mean ordering',()=>{
 for(const k of [2,4,7]){
  const {weights,near:inputNeighbors,near2:embeddedNeighbors}=lab.fuzzyEmbedding(k,95);
  weights.forEach((row,i)=>row.forEach((p,j)=>{near(p,weights[j][i]);assert(p>=0&&p<=1);}));
  assert(inputNeighbors.every(indices=>indices.length===k)&&embeddedNeighbors.every(indices=>indices.length===k));
 }
 const values=Array.from({length:64},(_,i)=>i/64);
 const dense=lab.poolWindows(values,2,1),sparse=lab.poolWindows(values,2,2);
 assert.equal(dense.length,49);
 assert.equal(sparse.length,16);
 assert(dense.every(w=>w.maximum>=w.average));
});
