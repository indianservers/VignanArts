import * as T from 'three';
import {beamRebuild} from '../experiment-framework/expansion/fundamentals-three';

export function buildBesselRecovery(root:T.Group,[distance,radius,angle]:number[]){
 const result=beamRebuild(radius,angle,distance);
 const axial=(z:number)=>z/32*2.35-1.10;
 const radial=.147,screenZ=axial(distance),stopZ=axial(0);
 const stop=new T.Mesh(new T.CylinderGeometry(radius*radial,radius*radial,.046,48),
  new T.MeshStandardMaterial({color:0x966075,roughness:.64}));
 stop.rotation.x=Math.PI/2;stop.position.z=stopZ;root.add(stop);

 const pane=new T.Mesh(new T.PlaneGeometry(2.23,2.23),
  new T.MeshStandardMaterial({color:0x6195bb,opacity:.13,transparent:true,depthWrite:false,side:T.DoubleSide}));
 pane.position.z=screenZ+.033;
 root.add(pane);
 const border=new T.LineSegments(new T.EdgesGeometry(pane.geometry),
  new T.LineBasicMaterial({color:0x7c92c6}));
 border.position.copy(pane.position);root.add(border);

 const goal=0x82e8bf,blocked=0xd78393,canReach=result.clearance>=0;
 const lining=new T.LineBasicMaterial({color:canReach?0x70def0:0xa17b94,transparent:true,opacity:canReach?.72:.29});
 const passing=new T.LineBasicMaterial({color:0x7592c2,transparent:true,opacity:.40});
 for(let i=0;i<24;i++){
  const t=i*Math.PI/12;
  const x=Math.cos(t),y=Math.sin(t);
  const trace=(a:number,z:number)=>new T.Vector3(x*a*radial,y*a*radial,z);
  root.add(new T.Line(new T.BufferGeometry().setFromPoints([
   trace(result.reach,stopZ),new T.Vector3(0,0,screenZ+.024)
  ]),lining));
  root.add(new T.Line(new T.BufferGeometry().setFromPoints([
   trace(result.reach+.85,axial(-5)),trace(result.reach,stopZ)
  ]),passing));
 }
 const center=new T.Mesh(new T.SphereGeometry(.035,16,10),new T.MeshStandardMaterial({
  color:canReach?goal:blocked,emissive:canReach?goal:blocked,emissiveIntensity:.42
 }));
 center.position.z=screenZ+.036;root.add(center);
}
