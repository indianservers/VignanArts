import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:"export * from './packages/experiment-framework/cross-final-geometry'; export * from './packages/experiment-framework/cross-final-observation';",
  resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-8)=>assert(Math.abs(a-b)<tol,a+' vs '+b);

test('Transfer endpoints are tangent to their circular orbits and equal radii need no burn',()=>{
 const same=lab.transferOrbit(lab.initialOrbit,320,1000);
 near(same.total,0);near(same.propellant,0);
 for(const radius of [6600,18500,42000]){
  const change=lab.transferOrbit(radius,320,1000);
  near(Math.hypot(...change.point(0)),lab.initialOrbit);
  near(Math.hypot(...change.point(1)),radius);
  assert(change.propellant>0);
 }
});

test('Separated installation pieces meet in the intended projection',()=>{
 const p=lab.installationPieces(.58,0),project=([x,y,z])=>[x/z,y/z];
 const joints=[[[0,3],[1,0]],[[1,3],[2,0]],[[2,3],[3,0]],[[3,3],[4,0]],[[4,2],[5,0]]];
 for(const [[a,b],[c,d]] of joints){
  const [x,y]=project(p[a][b]),[u,v]=project(p[c][d]);
  near(x,u);near(y,v);
  assert(Math.abs(p[a][b][2]-p[c][d][2])>.01);
 }
});

test('Matching navigation orbits eliminate relative drift',()=>{
 const match=lab.navigationDrift(20200,1),surface=lab.navigationDrift(20200,0);
 near(match.net,0);
 assert(surface.potential>0&&surface.speed<0);
 assert(surface.net*86400*1e6>37&&surface.net*86400*1e6<40);
});

test('Sphere geodesic recovers its great-circle angle and torus comparison shares endpoints',()=>{
 const s=lab.geometryGeodesic(0,101,31,9),a=s.route[0],b=s.route.at(-1);
 near(s.length,Math.acos(a.reduce((sum,x,i)=>sum+x*b[i],0)));
 for(const point of s.route)near(Math.hypot(...point),1);
 for(const n of [6,9,15]){
  const t=lab.geometryGeodesic(1,172,-63,n);
  for(const [p,q] of [[t.route[0],t.reference[0]],[t.route.at(-1),t.reference.at(-1)]]){
   p.forEach((value,i)=>near(value,q[i]));
  }
 }
});

test('Illustrative oxygen transfer scales with flow and extraction',()=>{
 const low=lab.oxygenTransfer(0,97,35,3),high=lab.oxygenTransfer(0,97,35,6),none=lab.oxygenTransfer(0,97,0,6);
 near(high.delivery,low.delivery*2);near(none.uptake,0);
});

test('The float survey compares different propulsion schedules under one budget',()=>{
 const plan=lab.floatSurvey(.14,3.65,.62,4);
 assert(plan.runs.every(r=>r.used<=3.65+.00001&&r.points.length===51));
 assert(new Set(plan.runs.map(r=>r.used)).size>=2);
 assert(plan.runs.every(r=>r.score<=plan.best.score));
});

test('Synthetic variable-star holdout confusion conserves the test set',()=>{
 const suite=lab.classifyCurves(48,0,8,1);
 assert.equal(suite.confusion.flat().reduce((sum,n)=>sum+n,0),30);
 assert(suite.correct>=27);
});

test('The identifiable noiseless exponential fit recovers the synthetic rate',()=>{
 const fit=lab.fitObservations(0,59,2);
 near(fit.rate,1.35);
 near(fit.trainError,0);near(fit.testError,0);
});
