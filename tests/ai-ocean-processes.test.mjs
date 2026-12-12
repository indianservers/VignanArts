import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:`export * from './packages/experiment-framework/combined/ocean-next-processes';
  export {lossSurface,lossDescent} from './packages/experiment-framework/late/ai-completion-models';`,resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-9)=>assert(Math.abs(a-b)<tol,`${a} vs ${b}`);

test('Rip cells satisfy zero beach penetration and interior divergence',()=>{
 for(const x of [-.38,0,.35]){
  near(lab.ripVelocity(x,0,1,.67)[1],0);
  const h=1e-5,y=.37;
  const ux=(lab.ripVelocity(x+h,y,1,.67)[0]-lab.ripVelocity(x-h,y,1,.67)[0])/(2*h);
  const vy=(lab.ripVelocity(x,y+h,1,.67)[1]-lab.ripVelocity(x,y-h,1,.67)[1])/(2*h);
  near(ux+vy,0,1e-8);
 }
});

test('Tidal inlet exchange conserves basin water and lags a sinusoidal ocean tide',()=>{
 const amplitude=1.25,response=2.35,hour=2.1,area=2.2e6,h=1e-6;
 const at=t=>lab.inletExchange(amplitude,response,t,area);
 const before=at(hour-h),after=at(hour+h),current=at(hour);
 near(area*(after.basin-before.basin)/(2*h*3600),current.flow,1e-6);
 assert(current.lagHours>0);
 assert(at(current.lagHours).basin<amplitude);
});

test('Amphidromic tide keeps its node stationary and reverses phase direction',()=>{
 for(const hour of [0,2.3,4.8,8.45,12.42]){
  const x=.32,amp=1.11;
  near(lab.cotidalHeight(x,0,hour,amp,0,x).height,0);
  near(lab.cotidalHeight(.6,.43,hour,amp,0,x).height,lab.cotidalHeight(.6,-.43,hour,amp,1,x).height);
 }
});

test('Degree Heating Weeks counts qualifying days and expires them after 84 days',()=>{
 const t=Array.from({length:96},(_,i)=>i<7?2:.99);
 near(lab.degreeHeatingWeeks(t,6),2);
 near(lab.degreeHeatingWeeks(t,83),2);
 near(lab.degreeHeatingWeeks(t,84),12/7);
 near(lab.degreeHeatingWeeks(t,90),0);
});

test('The sound-speed, density, and Rossby approximations satisfy reference trends',()=>{
 near(lab.mackenzieSoundSpeed(10,35,0),1489.8034);
 assert(lab.mackenzieSoundSpeed(10,35,1000)>lab.mackenzieSoundSpeed(10,35,0));
 near(lab.surfaceDensity(15,35),1025.972753865383,1e-8);
 assert(lab.surfaceDensity(15,36)>lab.surfaceDensity(15,35));
 const wave=lab.rossbyDispersion(1480,84,1.8);
 assert(wave.phase<0);
 near(wave.omega/wave.k,wave.phase);
});

test('The initial descent trace follows the same loss landscape as the surface',()=>{
 const tilt=.12,route=lab.lossDescent(.76,.96,tilt,.19,13);
 assert.equal(route.length,14);
 const values=route.map(p=>lab.lossSurface(...p,tilt));
 assert(values.at(-1)<values[0]);
 assert(values.every((v,i)=>i===0||v<=values[i-1]+1e-9));
});
