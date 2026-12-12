import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {internalCriticalSlope,remoteCenter} from '../experiment-framework/expansion/applied';
import {stellarOccultation} from '../experiment-framework/expansion/planet-sound';
import {sagnacState} from '../experiment-framework/expansion/perception-math';

const cyan=0x69dee9,mint=0x73e2bd,amber=0xffcb8a,violet=0xa491e9,rose=0xf5a58d,dim=0x53698b;
const vector=(p:XYZ)=>new T.Vector3(...p);
const path=(n:number,f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));

function line(root:T.Group,p:XYZ[],color:number){
 const geometry=new T.BufferGeometry().setFromPoints(p.map(vector));
 root.add(new T.Line(geometry,new T.LineBasicMaterial({color})));
}
function pin(root:T.Group,p:XYZ,color:number,r=.047){
 const mesh=new T.Mesh(new T.SphereGeometry(r,20,14),new T.MeshStandardMaterial({color,roughness:.54}));
 mesh.position.copy(vector(p));root.add(mesh);return mesh;
}
function plate(root:T.Group,p:XYZ[],color:number,opacity=1){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));
 g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();
 root.add(new T.Mesh(g,new T.MeshStandardMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:T.DoubleSide,roughness:.68})));
}
function rod(root:T.Group,a:XYZ,b:XYZ,color:number,r=.032){
 const p=vector(a),d=vector(b).sub(p),length=d.length();
 if(length<1e-7)return;
 const m=new T.Mesh(new T.CylinderGeometry(r,r,length,14),new T.MeshStandardMaterial({color,roughness:.54}));
 m.position.copy(p.addScaledVector(d,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());root.add(m);
}

export function buildRemoteCenter(root:T.Group,[angle,insertion,mode]:number[]){
 const g=remoteCenter(angle,insertion,mode);
 const ring=new T.Mesh(new T.RingGeometry(.105,.50,80),new T.MeshStandardMaterial({color:0x3d6485,side:T.DoubleSide,transparent:true,opacity:.61}));
 ring.rotation.x=-Math.PI/2;root.add(ring);
 const trim=(r:number)=>path(100,u=>[r*Math.cos(u*Math.PI*2),.004,r*Math.sin(u*Math.PI*2)]);
 line(root,trim(.105),mint);line(root,trim(.50),dim);
 const track=(r:number)=>path(80,u=>{
  const b=(u-.5)*2.17;
  return [g.pivot[0]+r*Math.sin(b),g.pivot[1]+r*Math.cos(b),0];
 });
 for(const [r,c] of [[.40,violet],[.69,cyan]]){
  line(root,track(r),c);pin(root,g.at(r),c,.065);
 }
 rod(root,g.tip,g.at(.95),amber);
 pin(root,g.tip,rose);
 pin(root,[0,0,0],mint,.027);
}
export function buildCriticalSlope(root:T.Group,[lat,n,grade]:number[]){
 const s=internalCriticalSlope(lat,n,grade);
 const at=(x:number,y:number,z=0):XYZ=>[-.98+1.96*x,.50-y*4.20,z];
 const {bed,beam}=s;
 plate(root,[at(0,bed(0),-.59),at(1,bed(1),-.59),at(1,bed(1),.59),at(0,bed(0),.59)],0xb08a6c);
 plate(root,[at(0,0,-.59),at(1,0,-.59),at(1,0,.59),at(0,0,.59)],0x4b91a9,.30);
 const depth=(x:number,y:number)=>Math.min(y,bed(x));
 for(const y of [.043,.082,.118,.155,.192])line(root,[at(0,y,-.54),at(1,depth(1,y),-.54)],dim);
 const [a,b]=beam,p=at(a[0],a[1]-.007),q=at(b[0],b[1]-.007);
 if(s.travels){
  rod(root,p,q,mint,.016);pin(root,q,mint);
  line(root,[at(a[0],bed(a[0])-.003,.44),at(1,bed(1)-.003,.44)],rose);
 }
 pin(root,p,amber);
}
export function buildStellarRotation(root:T.Group,[x,radius,impact,angle,rotation]:number[]){
 const {px,py}=stellarOccultation(x,impact,radius,angle,rotation);
 const geometry=new T.SphereGeometry(.89,68,40),position=geometry.getAttribute('position'),colors:number[]=[];
 const approaching=new T.Color(0x61a2e2),receding=new T.Color(0xe3916f),center=new T.Color(0xf9c891);
 for(let i=0;i<position.count;i++){
  const v=position.getX(i)/.89;
  const t=Math.min(1,Math.abs(v)*Math.max(.3,rotation/3.5));
  const c=center.clone().lerp(v<0?approaching:receding,t);
  colors.push(c.r,c.g,c.b);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 root.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.68,emissive:0x513c26,emissiveIntensity:.26})));
 const planet=pin(root,[px*.89,py*.89,1.12],0x33436c,radius*.89);
 planet.material.roughness=.83;
 line(root,path(70,u=>{
  const p=stellarOccultation((u-.5)*2.55,impact,radius,angle,rotation);return [p.px*.89,p.py*.89,1.12];
 }),dim);
}
export function buildSagnacRing(root:T.Group,[beta,radius,progress]:number[]){
 const r=.52*radius;
 const ring=new T.Mesh(new T.TorusGeometry(r,.024,12,120),new T.MeshStandardMaterial({color:0x567c9c,roughness:.60}));
 ring.rotation.x=Math.PI/2;root.add(ring);
 line(root,path(12,u=>{
  const a=u*Math.PI*2;return [r*.67*Math.cos(a),-.13,r*.67*Math.sin(a)];
 }),dim);
 const receiver=pin(root,[r,0,0],amber,.069),clockwise=pin(root,[r,0,0],cyan,.034),counter=pin(root,[r,0,0],violet,.034);
 const set=(mesh:typeof receiver,a:number,y:number)=>mesh.position.set(r*Math.cos(a),y,r*Math.sin(a));
 const arrivals=sagnacState(beta,radius,0);
 root.userData.advance=(t:number)=>{
  const time=Math.min(1,progress/100+t*.049)*Math.max(arrivals.co,arrivals.counter);
  const state=sagnacState(beta,radius,time);
  set(receiver,state.receiver,.011);set(clockwise,state.clockwise,.075);set(counter,state.counterclockwise,-.075);
  clockwise.visible=time<=state.co;counter.visible=time<=state.counter;
 };
}
