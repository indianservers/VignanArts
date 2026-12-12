import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:"export * from './packages/experiment-framework/expansion/applied-two';",resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b);

test('A feasible cable pose satisfies force balance and upper tension limits',()=>{
 const limit=2,{directions,forces,minimum}=lab.cableTensions(.28,-.14,1.8,limit);
 assert(forces?.length===4);
 assert(forces.every(f=>f>=minimum-1e-8&&f<=limit+1e-8));
 for(const [axis,target] of [[0,0],[1,1.8]])near(forces.reduce((s,f,i)=>s+f*directions[i][axis],0),target);
 assert(!lab.cableTensions(0,0,3.5,.30).forces);
});
test('Optical expansion recovers approach time independently of focal length and size',()=>{
 for(const [width,focal] of [[.5,15],[2,55]]){
  const g=lab.opticalApproach(5.4,1.25,width,focal);
  near(g.span/g.expansion,g.time);
  near(g.time,5.4/1.25);
 }
});
test('Positive logit temperature preserves accuracy',()=>{
 const cool=lab.calibrationStudy(.5,2.2,7),warm=lab.calibrationStudy(3,2.2,7);
 near(cool.accuracy,warm.accuracy);
 assert.notEqual(cool.ece,warm.ece);
});
test('Integrated gradients sum to the score difference',()=>{
 const g=lab.featureAttribution(.78,-.34,-.72,600);
 near(g.ax+g.ay,g.delta,1e-6);
 const same=lab.featureAttribution(-.28,-.28,-.28,20);
 near(same.ax+same.ay,0);
});
test('Equal-density parents gain density upon mixing',()=>{
 near(lab.cabbelingMix(7,12,0).gain,0);
 near(lab.cabbelingMix(7,12,1).gain,0);
 assert(lab.cabbelingMix(7,12,.5).gain>0);
});
test('The reduced overturning model sustains two equilibria at default forcing',()=>{
 const low=lab.overturning(.23,.08,.22),high=lab.overturning(.23,.08,1.33);
 assert(low.flow>0&&high.flow<0);
 near(low.residual,0,1e-5);near(high.residual,0,1e-5);
});
test('A stabilized perfectly plastic brace dissipates the analytic cycle work',()=>{
 near(lab.braceCycle(2.2,20,3).energy,0);
 near(lab.braceCycle(2.2,20,16).energy,4*20*(16-20/2.2),1e-7);
});
test('Helical clearance is independent of walking radius',()=>{
 const a=lab.helicalStair(13,.175,.95,.16),b=lab.helicalStair(13,.175,1.35,.16);
 near(a.headroom,b.headroom);
 assert(b.run>a.run);
 near(a.edge(13,.95)[1]-a.edge(0,.95)[1]-.16,a.headroom);
});
