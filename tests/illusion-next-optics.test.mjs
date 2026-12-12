import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:`
  export {cubeProjection,cubeSegments,floorPainting,floorPaintingProjection} from './packages/experiment-framework/late/illusion-next-geometry';
  export {mirrorRay,mirrorTarget,MIRROR_HEIGHT,MIRROR_RADIUS,reliefHeight} from './packages/experiment-framework/late/illusion-next-surfaces';
  export {illusionNextPerception,miniatureProject} from './packages/experiment-framework/late/illusion-next-perception';
 `,resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const tools=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(x,y)=>assert(Math.abs(x-y)<1e-9,`${x} vs ${y}`);

test('Aligned cube conceals a disconnected corner along the sightline',()=>{
 const segments=tools.cubeSegments();
 const a=segments[0][1],b=segments[5][0];
 assert(Math.abs(a[2]-b[2])>1);
 assert.deepEqual(tools.cubeProjection(a,0),tools.cubeProjection(b,0));
 assert(Math.abs(tools.cubeProjection(a,30)[0]-tools.cubeProjection(b,30)[0])>.5);
});

test('Floor paint recovers an ellipse at alignment and changes off-axis',()=>{
 for(const point of tools.floorPainting){
  const [x,y]=tools.floorPaintingProjection(point,0);
  near((x/.51)**2+(y/.32)**2,1);
 }
 const errors=tools.floorPainting.map(point=>{
  const [x,y]=tools.floorPaintingProjection(point,.35);
  return Math.abs((x/.51)**2+(y/.32)**2-1);
 });
 assert(Math.max(...errors)>.4);
});

test('Cylindrical mirror marks follow the reflection law across the eye-elevation range',()=>{
 for(const degrees of [22,34,50])for(const shape of [0,1])for(const p of tools.mirrorTarget(shape)){
  const {hit:[x,y,z],floor:[fx,fy,fz]}=tools.mirrorRay(p,degrees);
  near(Math.hypot(x,z),tools.MIRROR_RADIUS);
  near(fy,0);
  assert(y>0&&y<tools.MIRROR_HEIGHT);
  const angle=degrees*Math.PI/180,nx=x/tools.MIRROR_RADIUS,nz=z/tools.MIRROR_RADIUS;
  const incident=[x-fx,y,z-fz],length=Math.hypot(...incident);
  const dot=(incident[0]*nx+incident[2]*nz)/length;
  near(incident[0]/length-2*dot*nx,0);
  near(incident[1]/length,Math.sin(angle));
  near(incident[2]/length-2*dot*nz,Math.cos(angle));
 }
});

test('Matched reliefs preserve opposite height profiles and a flat boundary',()=>{
 const h=tools.reliefHeight;
 for(const x of [-1,-.5,0,.5,1])for(const z of [-1,-.25,0,.25,1]){
  near(h(x,z,1,.32),-h(x,z,-1,.32));
  if(x*x+z*z>=1)near(h(x,z,1,.32),0);
 }
 near(h(0,0,1,.32),.32);
});

test('Dancer depth hypotheses leave the flat silhouette unchanged at arbitrary times',()=>{
 const lab=tools.illusionNextPerception['spinning-dancer-cue-study'];
 for(const time of [0,.667,1.37,2.65]){
  const a=lab.frame([48,0,0],time,[]),b=lab.frame([48,0,1],time,[]);
  assert.deepEqual(a.lines,b.lines);
  assert.deepEqual(a.dots,b.dots);
  near(a.data[0].points[8][1],-b.data[0].points[8][1]);
  assert.notDeepEqual(lab.frame([48,1,0],time,[]).lines,lab.frame([48,1,1],time,[]).lines);
 }
});

test('Perspective miniature projects equal posts at heights inverse to their depths',()=>{
 for(const eye of [-.72,0,.72]){
  const height=z=>tools.miniatureProject([.2,-.19,z],eye)[1]-tools.miniatureProject([.2,-.65,z],eye)[1];
  near(height(2.3)/height(5.85),5.85/2.3);
 }
});
