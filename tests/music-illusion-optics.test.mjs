import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:[
  'export {amesGeometry,pinhole,ambiguousCylinderRim} from "./packages/experiment-framework/late/music-illusion-geometry";',
  'export {panGains,matchedReflectance} from "./packages/experiment-framework/late/music-illusion-harmony";',
  'export {interauralGeometry} from "./packages/experiment-framework/late/music-illusion-signal-geometry";',
  'export {lateModels} from "./packages/experiment-framework/late/models";'
 ].join('\n'),resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const {amesGeometry,pinhole,ambiguousCylinderRim,panGains,matchedReflectance,interauralGeometry,lateModels}=
 await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(x,y,epsilon=1e-8)=>assert.ok(Math.abs(x-y)<epsilon,x+' ≈ '+y);

test('Ames Room preserves the peephole image as one back corner approaches',()=>{
 const flat=amesGeometry(0,1.2);
 const skewed=amesGeometry(.42,1.2);
 for(const [i,vertex] of skewed.back.entries()){
  const reference=pinhole(flat.back[i]);
  pinhole(vertex).forEach((value,axis)=>near(value,reference[axis]));
 }
 const apparent=({base:[x,y,z],height})=>pinhole([x,y+height,z])[1]-pinhole([x,y,z])[1];
 assert(skewed.figures.every(f=>f.height===1.2));
 assert(apparent(skewed.figures[0])>apparent(skewed.figures[1]));
});

test('One nonplanar cylinder rim projects a circle and a rounded square',()=>{
 for(const [x,y,z] of ambiguousCylinderRim(6)){
  near(x*x+((y+z)/Math.SQRT2)**2,1);
  near(Math.abs(x)**6+Math.abs((y-z)/Math.SQRT2)**6,1);
 }
});

test('A scene reveal preserves matched test pixels and the drift stimulus stays static',()=>{
 const checker=lateModels[11]['checker-shadow'];
 const inScene=checker.frame([50,0],0,[]);
 const revealed=checker.frame([50,2],0,[]);
 assert.deepEqual(inScene.data,revealed.data);
 assert.equal(inScene.data[0].points[0][1],inScene.data[0].points[1][1]);
 assert.notEqual(checker.frame([0,0],0,[]).data[0].points[0][1],checker.frame([0,0],0,[]).data[0].points[1][1]);
 const drift=lateModels[11]['peripheral-drift'];
 assert.deepEqual(drift.frame([12,0,.55],0,[]),drift.frame([12,0,.55],3,[]));
});

test('Music controls preserve expected electrical power, impedance matching, and delay sign',()=>{
 for(const pan of [-100,-55,0,64,100]){
  near(panGains(pan,1).reduce((sum,g)=>sum+g*g,0),1);
 }
 near(panGains(0,0).reduce((sum,g)=>sum+g*g,0),.5);
 near(matchedReflectance(4,2,500),0);
 near(matchedReflectance(4,2,1000),.36);
 near(interauralGeometry(0,.088).delay,0);
 near(interauralGeometry(45,.088).delay,-interauralGeometry(-45,.088).delay);
});
