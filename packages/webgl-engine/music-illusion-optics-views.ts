import * as T from 'three';
import {ambiguousCylinderRim,amesGeometry,type ScenePoint} from '../experiment-framework/late/music-illusion-geometry';
import {grid,material,path} from './earth-history-views';

const wallBlue=0x6f94bc,floorBlue=0x40587f,amber=0xffbf78,cyan=0x66daed;
const mix=(a:ScenePoint,b:ScenePoint,f:number):ScenePoint=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2])];

function joint(root:T.Group,from:ScenePoint,to:ScenePoint,radius:number,paint:T.MeshStandardMaterial){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),axis=b.clone().sub(a);
 const segment=new T.Mesh(new T.CylinderGeometry(radius,radius,axis.length(),10),paint);
 segment.position.copy(a).addScaledVector(axis,.5);
 segment.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 root.add(segment);
}

export function buildAmesRoom(root:T.Group,skew:number,height:number){
 const {near,back,figures}=amesGeometry(skew,height);
 const map=([x,y,z]:ScenePoint):ScenePoint=>[.33*x,.33*y,.33*(4-z)];
 const face=(a:ScenePoint,b:ScenePoint,c:ScenePoint,d:ScenePoint,color:number,opacity:number)=>
  grid(1,1,(u,v)=>map(mix(mix(a,b,u),mix(c,d,u),v)),material(color,opacity));
 const floorBack=[back[0],...figures.map(figure=>figure.base),back[1]];
 const floorNear=floorBack.map(p=>mix(near[0],near[1],(p[0]-back[0][0])/(back[1][0]-back[0][0])));
 root.add(
  ...floorBack.slice(1).map((p,i)=>face(floorNear[i],floorNear[i+1],floorBack[i],p,floorBlue,.90)),
  face(back[0],back[1],back[3],back[2],wallBlue,.23),
  face(near[0],back[0],near[3],back[3],0x7499c6,.13),
  face(near[1],back[1],near[2],back[2],0x9c80ae,.16)
 );
 for(const boundary of [near,back])path(root,[...boundary,boundary[0]].map(map),wallBlue,.92);
 for(let c=0;c<4;c++)path(root,[map(near[c]),map(back[c])],wallBlue,.82);
 for(let strip=0;strip<floorBack.length-1;strip++){
  for(const fraction of [0,1/3,2/3,1]){
   path(root,[map(mix(floorNear[strip],floorNear[strip+1],fraction)),map(mix(floorBack[strip],floorBack[strip+1],fraction))],0x9699c0,.56);
  }
 }
 for(let i=1;i<8;i++){
  path(root,floorBack.map((p,j)=>map(mix(floorNear[j],p,i/8))),0x9699c0,.56);
 }
 const eye=map([0,0,0]);
 const pupil=new T.Mesh(new T.SphereGeometry(.044,18,12),material(0xdceaff));
 pupil.position.set(...eye);root.add(pupil);
 for(const [i,figure] of figures.entries()){
  const tone=i===0?amber:cyan,paint=material(tone);
  const [x,y,z]=figure.base,headY=y+.91*figure.height;
  const p=(dx:number,frac:number)=>map([x+dx*figure.height,y+frac*figure.height,z-.01]);
  const head=new T.Mesh(new T.SphereGeometry(figure.height*.033,18,12),paint);
  head.position.set(...map([x,headY,z-.01]));
  root.add(head);
  joint(root,p(0,.32),p(0,.76),.032,paint);
  for(const sign of [-1,1]){
   joint(root,p(0,.66),p(.22*sign,.43),.014,paint);
   joint(root,p(0,.36),p(.15*sign,.02),.018,paint);
  }
  path(root,[eye,p(0,.50)],tone,.6);
 }
}

export function buildAmbiguousCylinder(root:T.Group,exponent:number,trimDegrees:number,showRulings:number){
 const rim=ambiguousCylinderRim(exponent,128);
 const map=([x,y,z]:ScenePoint):ScenePoint=>[.62*x,.48+.62*y,.62*z];
 const upper=rim.map(map),base=upper.map(([x,y,z]):ScenePoint=>[x,y-.62*.60,z]);
 const shell=grid(rim.length-1,1,(u,v)=>{
  const i=Math.round(u*(rim.length-1));
  return mix(base[i],upper[i],v);
 },material(0x4183ab,.46));
 root.add(shell);
 path(root,upper,cyan,.98);
 path(root,base,wallBlue,.76);
 if(showRulings)for(let i=0;i<rim.length-1;i+=8)path(root,[base[i],upper[i]],0x7386bb,.58);
 const angle=trimDegrees*Math.PI/180;
 const observer=(a:number):ScenePoint=>[0,.45-Math.sin(a)*.89,Math.cos(a)*.89];
 const reference=observer(Math.PI/4),compare=observer(angle);
 path(root,[[0,.45,0],reference],cyan,.64);
 path(root,[[0,.45,0],compare],amber,.82);
 for(const [p,color] of [[reference,cyan],[compare,amber]] as const){
  const mark=new T.Mesh(new T.SphereGeometry(.044,16,10),material(color));
  mark.position.set(...p);root.add(mark);
 }
}
