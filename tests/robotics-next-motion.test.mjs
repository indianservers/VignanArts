import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:`export * from './packages/experiment-framework/combined/robotics-next-control';
  export * from './packages/experiment-framework/combined/robotics-next-kinematics';`,resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const robotics=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tolerance=1e-9)=>assert(Math.abs(a-b)<tolerance,`${a} vs ${b}`);

test('Robot envelope catches link collisions missed by a tool-only check',()=>{
 assert(robotics.armEnvelope([36,-42,.53,.37,0]).critical.clearance<0);
 assert(robotics.armEnvelope([36,-42,.53,.37,1]).critical.clearance>0);
});

test('SCARA branches reach the same valid target at either vertical limit',()=>{
 const a=robotics.scaraPose([.57,.27,.12,0]),b=robotics.scaraPose([.57,.27,.55,1]);
 assert(a.legal&&b.legal&&a.q2*b.q2<0);
 for(const pose of [a,b]){
  near(pose.joints[2][0],.57);
  near(pose.joints[2][1],.27);
  near(pose.min,.25);
  near(pose.max,.95);
 }
 assert(!robotics.scaraPose([.10,.10,.25,0]).legal);
});

test('Delta centered reach preserves all leg lengths and angles',()=>{
 const pose=robotics.deltaPose([0,0,.71]);
 assert(pose.valid);
 for(const {a,p,elbow,phi} of pose.legs){
  near(Math.hypot(...p.map((x,i)=>x-elbow[i])),.69);
  near(Math.hypot(...a.map((x,i)=>x-elbow[i])),.37);
  near(phi,pose.legs[0].phi);
 }
 assert(!robotics.deltaPose([.49,.49,1.06]).valid);
});

test('Tripod schedule holds three stance feet at half duty',()=>{
 for(const phase of [.01,.29,.49,.51,.72,.99]){
  const contacts=robotics.tripodGait(phase,.5,.33).filter(f=>f.stance);
  assert.equal(contacts.length,3);
  assert.equal(new Set(contacts.map(c=>c.group)).size,1);
  assert(contacts.every(c=>c.foot[1]===0));
 }
 assert.equal(robotics.tripodGait(.41,.35,.33).filter(f=>f.stance).length,0);
});

test('Stationary gyro bias integrates to the specified angle',()=>{
 const {actual,estimated,error}=robotics.inertialState(20,35,.5,0);
 assert.deepEqual(actual,[1,0,0,0]);
 near(Math.hypot(...estimated),1);
 near(error,10,1e-8);
 near(robotics.inertialState(20,35,0,1).error,0,1e-4);
});

test('Play operator holds the carriage until the reversal crosses the gap',()=>{
 const samples=robotics.backlashOperator([-1,0,.4,.3,.2,.1,-.2],.2);
 for(const [i,expected] of [-.9,-.1,.3,.3,.3,.2,-.1].entries())near(samples[i],expected);
});

test('Five-bar elbow branches preserve both circle radii',()=>{
 for(const sign of [-1,1]){
  const base=[-.39,0],end=[.10,.67],{joint,valid}=robotics.fiveBarElbow(base,end,sign);
  assert(valid);
  near(Math.hypot(...joint.map((n,i)=>n-base[i])),.58);
  near(Math.hypot(...joint.map((n,i)=>n-end[i])),.50);
 }
 assert(!robotics.fiveBarElbow([-.39,0],[.66,.98],-1).valid);
});

test('Straight stop arc terminates at the constant-deceleration distance',()=>{
 assert.deepEqual(robotics.windowArc(1,0,1/(2*.5)),[1,0]);
});
