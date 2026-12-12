import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const bundle = await build({
 stdin: {
  contents: [
   'export {combinedModels} from "./packages/experiment-framework/combined/models";',
   'export {diskIntersectionProbability,debrisRunout} from "./packages/experiment-framework/combined/encounter-geometry";',
   'export {cleavageGeometry} from "./packages/experiment-framework/combined/cleavage-geometry";'
  ].join('\n'),
  resolveDir:process.cwd()
 },
 bundle:true,platform:'node',format:'esm',write:false
});
const {combinedModels,diskIntersectionProbability,debrisRunout,cleavageGeometry} =
 await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const near = (a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<tolerance,a+' ≈ '+b);

test('An orbital Doppler correction vanishes at the pole and preserves the corrected velocity',()=>{
 const rv=combinedModels[6]['barycentric-velocity-correction'];
 const read = frame=>frame.metrics.map(([,value])=>parseFloat(value));
 const early = read(rv.frame([0,90,0,17],0,[]));
 const later = read(rv.frame([180,90,0,17],0,[]));
 near(early[0],-later[0]);
 near(early[0],29.78);
 near(early[2],later[2]);
 near(read(rv.frame([0,90,90,17],0,[]))[0],0);
});

test('Encounter disk integration matches centered Gaussian limits and falls with increasing miss distance',()=>{
 for(const sigma of [.22,.46,1.15]){
  near(diskIntersectionProbability(0,sigma),1-Math.exp(-1/(2*sigma*sigma)),.002);
  assert(diskIntersectionProbability(3,sigma)<diskIntersectionProbability(1,sigma));
 }
});

test('Debris runout dissipates energy to the friction limit and stops on shallow source slopes',()=>{
 const slope=37*Math.PI/180, friction=19*Math.PI/180, drop=270;
 const parcel=debrisRunout(drop,slope,friction);
 const end=parcel.position(parcel.stopTime);
 near(end.x,drop/Math.tan(friction));
 near(end.speed,0);
 near(parcel.kineticAt(end.x),0);
 const locked=debrisRunout(drop,friction,slope);
 assert(!locked.mobilized);
 near(locked.position(12).y,drop);
});

test('Cleavage contact faces open along the chosen normal and mica keeps its basal plane',()=>{
 for(const [mineral,requested] of [[0,0],[1,1],[2,0]]){
  const closed=cleavageGeometry([mineral,requested,0,0]);
  const open=cleavageGeometry([mineral,requested,100,0]);
  const dot=(a,b)=>a.reduce((sum,value,i)=>sum+value*b[i],0);
  const offset=open.halves[1][0].map((value,i)=>value-closed.halves[1][0][i]);
  assert(dot(offset,open.normal)>0);
  for(const [index,half] of open.halves.entries()){
   const contact=half.filter((_,corner)=>Boolean(corner&(1<<open.family))===!index);
   near(Math.max(...contact.map(v=>dot(v,open.normal)))-Math.min(...contact.map(v=>dot(v,open.normal))),0);
  }
  if(mineral===0) assert.equal(open.family,2);
 }
});
