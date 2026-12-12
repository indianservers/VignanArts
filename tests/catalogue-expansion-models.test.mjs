import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:"export * from './packages/experiment-framework/expansion/applied';",resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tolerance=1e-9)=>assert(Math.abs(a-b)<tolerance,a+' vs '+b);

test('The centered guide keeps the tool axis through the aperture at arbitrary insertion',()=>{
 for(const angle of [-58,0,25,58])for(const insertion of [.15,.44,.73]){
  const fit=lab.remoteCenter(angle,insertion,0);
  near(fit.offset,0);
  near(Math.hypot(...fit.tip),insertion);
 }
 assert(lab.remoteCenter(0,.4,1).offset>0);
});

test('Tow distance damps the caster half-angle and preserves its sign',()=>{
 for(const angle of [-104,104]){
  const initial=lab.casterYaw(angle,0,.37),after=lab.casterYaw(angle,.37,.37),far=lab.casterYaw(angle,3,.37);
  near(Math.tan(after/2)/Math.tan(initial/2),Math.exp(-1));
  assert(Math.sign(far)===Math.sign(angle)&&Math.abs(far)<Math.abs(after));
 }
});

test('Calibrated residual stays fixed when only the holdout shifts',()=>{
 const a=lab.conformalStudy(90,.15,0,5),b=lab.conformalStudy(90,.15,.28,5);
 assert.equal(a.rank,36);
 near(a.q,a.residuals.slice().sort((x,y)=>x-y)[35]);
 near(a.q,b.q);
 assert(a.hold.filter(p=>p.inside).length>b.hold.filter(p=>p.inside).length);
});

test('Raising an abstention threshold can only remove predictions',()=>{
 const model=lab.selectiveStudy(.7,.45,7);
 let last=1;
 for(let k=50;k<=99;k++){
  const m=model.measure(k/100);
  assert(m.coverage<=last&&m.risk>=0&&m.risk<=1);
  last=m.coverage;
 }
});

test('The ideal internal tide has a critical grade and a poleward propagation limit',()=>{
 const wave=lab.internalCriticalSlope(44,2.35,0),match=lab.internalCriticalSlope(44,2.35,100*wave.ray);
 assert(wave.travels);
 near(match.ratio,1);
 for(const grade of [0,6.9,16]){
  const s=lab.internalCriticalSlope(44,2.35,grade);
  for(const [x,y] of s.beam)assert(y<=s.bed(x)+1e-9);
 }
 assert(!lab.internalCriticalSlope(82,2.35,7).travels);
});

test('Salt fingering occupies a stable-density window between overturning and stable diffusion',()=>{
 assert(lab.saltFingerRegime(5.3,.91,.07).fingers);
 assert(!lab.saltFingerRegime(5.3,.91,1).fingers);
 assert(!lab.saltFingerRegime(.5,1.5,.07).stable);
});

test('The capillary-pressure head scales inversely with wetting-gap width',()=>{
 near(lab.capillaryRise(.50,42)/lab.capillaryRise(1,42),2);
 near(lab.capillaryRise(.50,90),0);
 assert(lab.capillaryRise(.50,110)<0);
});

test('The diaphragm center of rigidity cancels rotation and preserves force balance',()=>{
 const first=lab.diaphragmResponse(2.35,-.66,36),centered=lab.diaphragmResponse(2.35,first.center,36);
 near(first.wallA+first.wallB,36);
 near(centered.rotation,0);
 near(centered.wallA+centered.wallB,36);
});
