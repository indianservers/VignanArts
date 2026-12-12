import * as THREE from 'three';
import {interauralGeometry} from '../experiment-framework/late/music-illusion-signal-geometry';
import type {Point} from '../experiment-framework/combined/tools';

const mint=0x80e9cf,gold=0xffcc7c,purple=0x9c8aff,slate=0x303f61;
type SpacePoint=[number,number,number];

function trace(root:THREE.Group,points:SpacePoint[],color:number,opacity=1){
 const geometry=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
 const material=new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity});
 root.add(new THREE.Line(geometry,material));
}

function landmark(root:THREE.Group,position:SpacePoint,radius:number,color:number){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(radius,14,10),
  new THREE.MeshStandardMaterial({color,roughness:.48,emissive:color,emissiveIntensity:.22}));
 mesh.position.set(...position);
 root.add(mesh);
}

export function buildInterauralDelay(root:THREE.Group,[azimuth,radiusCm]:number[]){
 const radius=radiusCm/100,space=5.4,r=radius*space;
 const {direction,near,tangent,far,arc,rayStart}=interauralGeometry(azimuth,radius);
 const project=(point:Point,h=0):SpacePoint=>[point[0]*space,h,point[1]*space];
 const surface=new THREE.SphereGeometry(r,38,22);
 const head=new THREE.Mesh(surface,new THREE.MeshStandardMaterial({
  color:0x526da0,roughness:.68,transparent:true,opacity:.33,depthWrite:false
 }));
 root.add(head);
 root.add(new THREE.LineSegments(new THREE.WireframeGeometry(surface),
  new THREE.LineBasicMaterial({color:0x8aa9da,opacity:.11,transparent:true})));
 const equator=Array.from({length:81},(_,i)=>[r*Math.cos(i*Math.PI/40),0,r*Math.sin(i*Math.PI/40)] as SpacePoint);
 trace(root,equator,0xa8bce8,.64);
 trace(root,[[0,0,r],[0,0,r+.18]],0xa8bce8,.75);
 landmark(root,[0,0,r+.18],.035,0xa8bce8);
 landmark(root,project(near),.035,mint);landmark(root,project(far),.035,gold);
 const incoming=(point:Point,d:number):Point=>[point[0]+d*direction[0],point[1]+d*direction[1]];
 trace(root,[project(rayStart(near,.195)),project(near)],mint);
 trace(root,[project(rayStart(tangent,.195)),project(tangent)],gold);
 trace(root,Array.from({length:49},(_,i)=>project(arc(i/48),.012)),gold);
 landmark(root,project(tangent),.025,gold);
 const source=project(incoming([0,0],.27));
 landmark(root,source,.068,purple);
 for(const distance of [.195,.156,.118]){
  const offset:Point=[distance*direction[0],distance*direction[1]];
  const planePoint=(transverse:number,height:number):SpacePoint=>project([
   offset[0]+transverse*direction[1],offset[1]-transverse*direction[0]
  ],height);
  trace(root,[planePoint(-.155,-.31),planePoint(.155,-.31),planePoint(.155,.31),planePoint(-.155,.31),planePoint(-.155,-.31)],purple,.32);
 }
 for(let i=-5;i<=5;i++){
  trace(root,[[-1.35,-.68,i*.24],[1.35,-.68,i*.24]],slate,.48);
  trace(root,[[i*.24,-.68,-1.35],[i*.24,-.68,1.35]],slate,.48);
 }
}
