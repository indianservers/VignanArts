import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {ekmanCurrent,soundChannelRays,surfaceUpwelling,upwellingDyeSeeds,upwellingDyeTrack} from '../experiment-framework/combined/ocean-next-foundations';
import {cotidalHeight} from '../experiment-framework/combined/ocean-next-processes';
import {lossDescent,lossSurface} from '../experiment-framework/late/ai-completion-models';

const teal=0x60e0ea,mint=0x68e2be,amber=0xffc67c,coral=0xf49982,lavender=0xb49bed,blue=0x4a75ab;
const v=(p:XYZ)=>new T.Vector3(...p);
const path=(n:number,f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));

function trace(root:T.Group,points:XYZ[],color:number){
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(v)),new T.LineBasicMaterial({color})));
}
function panel(root:T.Group,points:XYZ[],color:number,opacity=1){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 geometry.setIndex([0,1,2,0,2,3]);geometry.computeVertexNormals();
 const material=new T.MeshBasicMaterial({color,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1});
 root.add(new T.Mesh(geometry,material));
}
function pin(root:T.Group,p:XYZ,color:number,r=.037){
 const point=new T.Mesh(new T.SphereGeometry(r,17,12),new T.MeshStandardMaterial({color,roughness:.56}));
 point.position.copy(v(p));root.add(point);
 return point;
}
function arrow(root:T.Group,from:XYZ,to:XYZ,color:number){
 const difference=v(to).sub(v(from)),length=difference.length();
 if(length<.024)return;
 root.add(new T.ArrowHelper(difference.normalize(),v(from),length,color,Math.min(.095,length*.32),Math.min(.055,length*.20)));
}

export function buildCoastalUpwelling(root:T.Group,values:number[]){
 const {section,transport}=surfaceUpwelling(values);
 const [,,dyePhase]=values;
 const at=(x:number,z:number,lateral=0):XYZ=>[-.76+x*1.65,.49-z*1.06,lateral];
 const land:XYZ[]=[[-1.02,.49,-.59],[-.76,.49,-.59],[-.76,.49,.59],[-1.02,.49,.59]];
 panel(root,land,0xa77f60);
 panel(root,[at(0,0,-.59),at(1,0,-.59),at(1,0,.59),at(0,0,.59)],0x2f8ab0,.34);
 panel(root,[at(0,1,-.59),at(1,1,-.59),at(1,1,.59),at(0,1,.59)],0x203451);
 panel(root,[at(0,0,-.59),at(0,0,.59),at(0,1,.59),at(0,1,-.59)],0x94725e,.36);
 for(const lateral of [-.32,.32])for(const depth of [.13,.41,.69,.86])for(const x of [.17,.40,.62,.83]){
  const [u,w]=section(x,depth);
  const gain=.40/Math.max(1,Math.abs(transport));
  arrow(root,at(x,depth,lateral),at(x+gain*u,depth+gain*w,lateral),depth<.5?teal:lavender);
 }
 const s=.54*Math.tanh(transport*.6);
 arrow(root,at(.49,0,-.39),at(.49+s,0,-.39),amber);
 const tracers=upwellingDyeSeeds.map(({seed,color})=>{
  const points=upwellingDyeTrack(seed,section).map(([x,depth])=>at(x,depth,.16)),hex=new T.Color(color).getHex();
  trace(root,points,hex);
  return {points,mesh:pin(root,points[0],hex)};
 });
 root.userData.advance=(time:number)=>{
  const step=Math.min(90,Math.floor(90*(dyePhase+time*.12)%91));
  for(const {points,mesh} of tracers)mesh.position.set(...points[step]);
 };
}

export function buildEkmanColumn(root:T.Group,values:number[]){
 const scale=Math.min(6.3,.91/Math.max(.001,Math.hypot(...ekmanCurrent(values,0))));
 const at=(depth:number,east=0,north=0):XYZ=>[scale*east,.68-depth*.0127,-scale*north];
 const outline=path(100,u=>at(u*105,...ekmanCurrent(values,u*105)));
 trace(root,[at(0),at(105)],blue);
 for(const depth of [0,15,30,45,60,75,90,105]){
  trace(root,path(64,u=>{
   const a=2*Math.PI*u,y=at(depth)[1];return [.66*Math.cos(a),y,.66*Math.sin(a)];
  }),0x3d5475);
  arrow(root,at(depth),at(depth,...ekmanCurrent(values,depth)),teal);
 }
 trace(root,outline,lavender);
 const depth=values[3],meter=at(depth,...ekmanCurrent(values,depth));
 arrow(root,at(depth),meter,amber);pin(root,meter,amber);
 arrow(root,[0,.80,.30],[0,.80,-.53],mint);
}

export function buildSoundChannel(root:T.Group,values:number[]){
 const [axis,source,,range]=values;
 const at=(distance:number,depth:number,z=0):XYZ=>[-1.13+distance/range*2.26,.72-depth/2700*1.41,z];
 const colors=[mint,teal,amber,lavender,coral];
 panel(root,[at(0,0,-.44),at(range,0,-.44),at(range,0,.44),at(0,0,.44)],0x377da5,.37);
 panel(root,[at(0,axis,-.44),at(range,axis,-.44),at(range,axis,.44),at(0,axis,.44)],0x486697,.25);
 panel(root,[at(0,2700,-.44),at(range,2700,-.44),at(range,2700,.44),at(0,2700,.44)],0x263754);
 for(const depth of [0,600,1200,1800,2400,2700])trace(root,[at(0,depth,-.44),at(range,depth,-.44)],0x4b638b);
 trace(root,[at(0,axis),at(range,axis)],lavender);
 soundChannelRays(values).forEach((ray,i)=>trace(root,ray.map(([x,z])=>at(x,z)),colors[i]));
 pin(root,at(0,source),amber,.045);
}

export function buildCotidalSurface(root:T.Group,[time,amplitude,offset,rotation]:number[]){
 const geometry=new T.PlaneGeometry(2.08,2.08,36,36);
 geometry.rotateX(-Math.PI/2);
 const points=geometry.getAttribute('position'),colors=new T.Float32BufferAttribute(new Float32Array(points.count*3),3);
 geometry.setAttribute('color',colors);
 const ocean=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.56}));
 root.add(ocean);
 const flat:XYZ[]=[[-1.07,-.60,-1.07],[1.07,-.60,-1.07],[1.07,-.60,1.07],[-1.07,-.60,1.07]];
 panel(root,flat,0x233b58,.73);
 const low=new T.Color(0x5771b7),center=new T.Color(0x2c5574),high=new T.Color(0x63d8d2),tone=new T.Color();
 trace(root,[[offset,-.60,0],[offset,.22,0]],amber);pin(root,[offset,0,0],amber,.045);
 root.userData.advance=(t:number)=>{
  for(let i=0;i<points.count;i++){
   const x=points.getX(i),z=points.getZ(i),h=cotidalHeight(x,-z,time+t*.55,amplitude,rotation,offset).height;
   points.setY(i,h*.24);
   tone.copy(center).lerp(h<0?low:high,Math.min(1,Math.abs(h)/1.28));
   colors.setXYZ(i,tone.r,tone.g,tone.b);
  }
  points.needsUpdate=true;colors.needsUpdate=true;geometry.computeVertexNormals();
 };
}

export function buildLossLandscape(root:T.Group,[x,y,tilt,rate,step]:number[]){
 const size=2.4,geometry=new T.PlaneGeometry(size,size,52,52);
 geometry.rotateX(-Math.PI/2);
 const ps=geometry.getAttribute('position'),ys=Array.from({length:ps.count},(_,i)=>lossSurface(ps.getX(i),ps.getZ(i),tilt));
 const min=Math.min(...ys),max=Math.max(...ys),height=(value:number)=>-.65+1.29*(value-min)/Math.max(.01,max-min);
 const colors:number[]=[];
 const deep=new T.Color(0x294d7b),middle=new T.Color(0x62b8bc),ridge=new T.Color(0xd9a47a);
 for(let i=0;i<ps.count;i++){
  const y=height(ys[i]),u=(y+.65)/1.29;
  ps.setY(i,y);
  const c=u<.55?deep.clone().lerp(middle,u/.55):middle.clone().lerp(ridge,(u-.55)/.45);
  colors.push(c.r,c.g,c.b);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 root.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.67})));
 const route=lossDescent(x,y,tilt,rate,step).map(([a,b]):XYZ=>[a,height(lossSurface(a,b,tilt))+.027,b]);
 if(route.length){
  trace(root,route,amber);
  pin(root,route[0],teal,.043);pin(root,route.at(-1)!,amber,.052);
 }
}
