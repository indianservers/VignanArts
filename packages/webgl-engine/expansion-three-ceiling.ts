import * as T from 'three';
import {ceilingResonator} from '../experiment-framework/expansion/applied-three';

function cavitySection(root:T.Group,volume:number,radius:number,length:number,drive:number,tint:number){
 const g=ceilingResonator(volume,radius,length);
 const width=1.48,depth=1.14,height=.54+.88*(volume-2)/20;
 const neckRadius=3.9*g.r,neckLength=.22+4.4*g.length;
 const floor=-.50,base=floor+neckLength,thickness=.048;
 const shell=new T.MeshStandardMaterial({color:tint,roughness:.62,transparent:true,opacity:.42,depthWrite:false});
 const frame=new T.MeshStandardMaterial({color:0x3a5875,roughness:.56});
 function box(w:number,h:number,d:number,x:number,y:number,z:number,material:T.Material){
  const part=new T.Mesh(new T.BoxGeometry(w,h,d),material);
  part.position.set(x,y,z);
  root.add(part);
 }
 box(width,thickness,depth,0,base+height,0,shell);
 box(thickness,height,depth,-width/2,base+height/2,0,shell);
 box(thickness,height,depth,width/2,base+height/2,0,shell);
 box(width,height,thickness,0,base+height/2,-depth/2,shell);
 const ring=new T.Shape();
 ring.moveTo(-width/2,-depth/2);ring.lineTo(width/2,-depth/2);
 ring.lineTo(width/2,depth/2);ring.lineTo(-width/2,depth/2);ring.closePath();
 const bore=new T.Path();
 bore.absarc(0,0,neckRadius,0,2*Math.PI,true);ring.holes.push(bore);
 const panel=new T.Mesh(new T.ShapeGeometry(ring),new T.MeshStandardMaterial({color:0x63749f,side:T.DoubleSide}));
 panel.rotation.x=-Math.PI/2;panel.position.y=base;root.add(panel);
 for(const x of [-.94,.94])box(.42,.09,depth, x,floor,0,frame);
 const neck=new T.Mesh(new T.CylinderGeometry(neckRadius,neckRadius,neckLength,32,1,true),
  new T.MeshStandardMaterial({color:0x5ccdc9,side:T.DoubleSide,transparent:true,opacity:.38,depthWrite:false}));
 neck.position.y=floor+neckLength/2;root.add(neck);
 const ratio=drive/g.f0,response=.25/Math.hypot(1-ratio*ratio,ratio/4);
 const plug=new T.Mesh(new T.CylinderGeometry(.92*neckRadius,.92*neckRadius,.045,32),
  new T.MeshStandardMaterial({color:0xffca83,emissive:0x9d5629,emissiveIntensity:.28}));
 const mid=floor+neckLength/2;
 plug.position.y=mid;
 root.add(plug);
 const outline=new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(width,height,depth)),
  new T.LineBasicMaterial({color:0x82b5df}));
 outline.position.y=base+height/2;root.add(outline);
 return (time:number)=>{plug.position.y=mid+Math.sin(time*4.3)*response*neckLength*.28;};
}

export function buildCeilingCavity(root:T.Group,values:number[]){
 const [ratio,volume,radius,length,drive]=values;
 const left=new T.Group(),right=new T.Group();
 left.position.x=-.72;right.position.x=.72;
 left.scale.setScalar(.60);right.scale.setScalar(.60);
 root.add(left,right);
 const a=cavitySection(left,volume,radius,length,drive,0x4c8fac);
 const b=cavitySection(right,volume*ratio,radius,length,drive,0x9470bb);
 root.userData.advance=(time:number)=>{a(time);b(time);};
}
