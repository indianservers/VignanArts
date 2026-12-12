import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {stewartPose,wristPose,wristVector} from '../experiment-framework/combined/robotics-completion-core';
import {rollBench} from '../experiment-framework/combined/robotics-completion-motion';

const cyan=0x59dbee,gold=0xffcb7e,mint=0x6fe3be,lavender=0xa394ec,coral=0xf79283,slate=0x465d83;
const vector=(v:XYZ)=>new T.Vector3(...v);
const middle=(a:XYZ,b:XYZ):XYZ=>[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5];
const material=(color:number)=>new T.MeshStandardMaterial({color,roughness:.49});
function trace(root:T.Group,points:XYZ[],color:number){
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(vector)),new T.LineBasicMaterial({color})));
}
function rod(root:T.Group,a:XYZ,b:XYZ,color:number,radius=.024){
 const delta=vector(b).sub(vector(a)),length=delta.length();
 if(length<1e-7)return;
 const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,length,14),material(color));
 mesh.position.copy(vector(middle(a,b)));
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 root.add(mesh);
}
function node(root:T.Group,p:XYZ,color:number,radius=.042){
 const mesh=new T.Mesh(new T.SphereGeometry(radius,18,12),material(color));
 mesh.position.copy(vector(p));root.add(mesh);
}
function plate(root:T.Group,points:XYZ[],color:number){
 const faces=points.slice(2).flatMap((_,i)=>[0,i+1,i+2]);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 geometry.setIndex(faces);geometry.computeVertexNormals();
 const surface=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,transparent:true,opacity:.75,roughness:.59,depthWrite:false}));
 root.add(surface);
 trace(root,[...points,points[0]],color);
}
const addVector=(p:XYZ,q:XYZ):XYZ=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]];

export function buildStewartPose(root:T.Group,values:number[]){
 const {base,top,lengths,limits}=stewartPose(values);
 const at=([x,y,z]:XYZ):XYZ=>[x,y-.64,z];
 plate(root,base.map(at),slate);plate(root,top.map(at),lavender);
 const colors=[cyan,lavender,mint];
 for(let i=0;i<lengths.length;i++){
  const limited=lengths[i]<limits[0]||lengths[i]>limits[1];
  const a=at(base[i]),b=at(top[i]),mid=middle(a,b);
  rod(root,a,mid,limited?coral:colors[i%3],.040);
  rod(root,mid,b,limited?coral:colors[i%3],.024);
  node(root,a,slate);node(root,b,limited?coral:gold);
 }
 if(values[3]){
  const i=lengths.indexOf(Math.max(...lengths)),[a,b]=[at(base[i]),at(top[i])];
  trace(root,[a,[a[0],b[1],a[2]],b],gold);
 }
}

export function buildQuaternionWrist(root:T.Group,values:number[]){
 const {orientation,start,end}=wristPose(values);
 const center:XYZ=[0,.14,0],wrist=new T.Group();
 wrist.position.set(...center);
 rod(root,[0,-.71,0],center,slate,.10);
 node(root,center,gold,.10);
 for(const q of [start,end]){
  const endpoint=addVector(center,wristVector(q,[.78,0,0]));
  trace(root,[center,endpoint],slate);
  node(root,endpoint,lavender,.033);
 }
 const ends=Array.from({length:51},(_,i)=>addVector(center,wristVector(wristPose([values[0],values[1],i/50,values[3]]).orientation,[.78,0,0])));
 trace(root,ends,gold);
 rod(wrist,[.04,0,0],[.63,0,0],lavender,.064);
 rod(wrist,[.63,-.105,0],[.63,.105,0],lavender,.041);
 for(const side of [-1,1])rod(wrist,[.62,side*.105,0],[.82,side*.105,0],cyan,.029);
 for(const [axis,color] of [[0,coral],[1,mint],[2,cyan]] as const){
  const direction:XYZ=[0,0,0];direction[axis]=.28;
  rod(wrist,[.33,0,0],addVector([.33,0,0],direction),color,.013);
 }
 const [w,x,y,z]=orientation;wrist.quaternion.set(x,y,z,w);
 root.add(wrist);
}

export function buildDroneBench(root:T.Group,[target,pulse,gain,mode,probe]:number[]){
 const run=rollBench(target,pulse,gain,mode);
 const body=new T.Group(),thrust:T.ArrowHelper[]=[];
 rod(root,[0,-.70,0],[0,0,0],slate,.08);
 rod(root,[-.48,-.70,0],[.48,-.70,0],slate,.045);
 node(root,[0,0,0],gold,.10);
 rod(body,[-.65,0,0],[.65,0,0],lavender,.045);
 for(const side of [-1,1]){
  const x=side*.58,head=new T.Mesh(new T.CylinderGeometry(.124,.124,.028,32),material(side===1?cyan:lavender));
  head.position.set(x,.08,0);body.add(head);
  const arrow=new T.ArrowHelper(new T.Vector3(0,1,0),new T.Vector3(x,.12,0),.38,side===1?cyan:lavender,.088,.05);
  thrust.push(arrow);body.add(arrow);
 }
 root.add(body);
 const targetTheta=target*Math.PI/180;
 trace(root,[[-.68*Math.cos(targetTheta),-.68*Math.sin(targetTheta),.015],[.68*Math.cos(targetTheta),.68*Math.sin(targetTheta),.015]],gold);
 root.userData.advance=(time:number)=>{
  const {angle,effort}=run[Math.min(run.length-1,Math.round((time+probe)/.015))];
  body.rotation.z=angle;
  thrust.forEach((arrow,i)=>arrow.setLength(.37+(i?1:-1)*.155*effort,.085,.05));
 };
}
