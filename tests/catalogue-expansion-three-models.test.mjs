import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:"export * from './packages/experiment-framework/expansion/applied-three';",resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const labs=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,a+' vs '+b);

test('The quintic trajectory matches stationary endpoint velocity and acceleration',()=>{
 for(const u of [0,1]){
  const m=labs.quinticMove(u,1.2,1.4);
  near(m.position,1.2*u);
  near(m.velocity,0);
  near(m.acceleration,0);
 }
 near(labs.quinticMove(.5,1.2,1.4).position,.6);
});
test('Planar vector alignment recovers the exact sensor rotation without noise',()=>{
 const g=labs.frameAlignment(12,0);
 near(g.best,32);
 near(labs.frameAlignment(g.best,0).rms,0);
 const noisy=labs.frameAlignment(0,.18);
 assert(labs.frameAlignment(noisy.best,.18).rms<noisy.rms);
});
test('Mixup endpoints recover the original samples and one-hot targets',()=>{
 const mix=labs.expansionAppliedThree.find(e=>e.name.startsWith('Mixup')).model;
 const states=[0,.5,1].map(w=>mix.frame([w,1.24,21],0,[]));
 for(const [i,state] of states.entries()){
  const h=state.handles[0],u=i/2;
  for(const axis of [0,1])near(h.at[axis],h.min[axis]+u*(h.max[axis]-h.min[axis]));
  assert.equal(state.data[0].points.at(-1)[1],0);
  assert.equal(state.data[1].points.at(-1)[1],1);
 }
});
test('The medoid is the least total-distance member of the sample',()=>{
 const g=labs.centroidMedoid(.72,.5);
 assert(g.members.includes(g.medoid));
 near(g.costs[g.members.indexOf(g.medoid)],Math.min(...g.costs));
});
test('At fixed total depth the internal speed is greatest for equal layer depths',()=>{
 const a=labs.oceanModes(30,100,1),b=labs.oceanModes(50,100,1),c=labs.oceanModes(70,100,1);
 near(a.surface,b.surface);
 near(a.interface,c.interface);
 assert(b.interface>a.interface&&b.interface<b.surface);
});
test('Gas exchange removes half the excess in one half-life',()=>{
 const a=labs.mixedLayerGas(0,36,5,42),b=labs.mixedLayerGas(a.halfTime,36,5,42);
 near(b.remaining,21);
 near(a.flux,labs.mixedLayerGas(0,72,5,42).flux);
 near(2*a.halfTime,labs.mixedLayerGas(0,72,5,42).halfTime);
});
test('Ponding estimates converge below unit gain and keep growing above it',()=>{
 near(labs.pondingIteration(1,.5,30).at(-1),2);
 const high=labs.pondingIteration(1,1.1,8);
 assert(high[8]-high[7]>high[2]-high[1]);
});
test('Fourfold cavity volume halves the Helmholtz resonance',()=>{
 const a=labs.ceilingResonator(4,1.7,4),b=labs.ceilingResonator(16,1.7,4);
 near(a.f0/2,b.f0);
 assert(a.effectiveLength>a.length);
 const identical=labs.ceilingBank(1,8,1.7,4),staggered=labs.ceilingBank(1.8,8,1.7,4);
 near(identical.average(a.f0/Math.sqrt(2)),1);
 assert(staggered.average(staggered.first.f0)<1);
 assert(staggered.second.f0<staggered.first.f0);
});
