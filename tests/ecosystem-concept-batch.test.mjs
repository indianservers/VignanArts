import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({
 stdin:{
  contents:'export * from "./packages/experiment-framework/combined/earth-history-geometry"; export {combinedModels} from "./packages/experiment-framework/combined/models";',
  resolveDir:process.cwd()
 },
 bundle:true,platform:'node',format:'esm',write:false
});
const {ageRatios,criticalRayleigh,floodedDays,glacierFront,historyLength,moraineProfile,rollParcel,rollStrength,rollVelocity,combinedModels}=
 await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≈ '+b);

test('A closed zircon gives matching ages and ideal lead loss traces the discordia chord',()=>{
 const model=combinedModels[7]['uranium-lead-concordia-concept'];
 const birth=ageRatios(2.8), event=ageRatios(2.8*.31);
 for(const fraction of [0,.46,1]){
  const {data}=model.frame([100*fraction,2.8,31],0,[]);
  const measured=data[1].points[1];
  for(const i of [0,1]) near(measured[i],birth[i]+fraction*(event[i]-birth[i]));
 }
 near(Math.log1p(birth[0])*.7038/Math.LN2,Math.log1p(birth[1])*4.468/Math.LN2);
});

test('Convection switches on above ideal onset and the prescribed roll is incompressible',()=>{
 near(rollStrength(Math.log10(criticalRayleigh)-.001),0);
 const amplitude=rollStrength(4.5);
 assert(amplitude>0);
 for(const [x,y] of [[.19,.35],[.46,.74],[.9,.2]]){
  const e=1e-6;
  const divergence=(rollVelocity(x+e,y,2,amplitude)[0]-rollVelocity(x-e,y,2,amplitude)[0]+
   rollVelocity(x,y+e,2,amplitude)[1]-rollVelocity(x,y-e,2,amplitude)[1])/(2*e);
  near(divergence,0);
 }
 assert.deepEqual(rollParcel(.28,.72,5,2,0),[.28,.72]);
});

test('A sustained glacier pause adds debris at a fixed margin and leaves earlier deposits',()=>{
 near(glacierFront(31,12,16),glacierFront(46,12,16));
 const nearRest=profile=>Math.max(...profile.filter(([x])=>Math.abs(x-2.95)<.1).map(([,height])=>height));
 assert(nearRest(moraineProfile(historyLength,12,16,.6))>nearRest(moraineProfile(historyLength,12,0,.6))+8);
 assert(moraineProfile(historyLength,12,16,.6).some(([x,h])=>Math.abs(x-4.6)<.07&&h>5));
});

test('Wetland hydroperiod depends on the height of the same water surface above each habitat',()=>{
 near(floodedDays(.2,.3,.2),182.5);
 near(floodedDays(.2,.3,-.2),365);
 near(floodedDays(.2,.3,.55),0);
 const frame=combinedModels[8]['wetland-hydroperiod'].frame([.18,.29,.15,104],0,[]);
 assert(parseFloat(frame.metrics[1][1])>parseFloat(frame.metrics[0][1]));
});
