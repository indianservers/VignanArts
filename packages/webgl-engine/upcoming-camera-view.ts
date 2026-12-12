import * as T from 'three';
import {pinholeImage} from '../experiment-framework/combined/robotics-geometry-starter';
type Point3=[number,number,number];

export function buildCameraProjection(root:T.Group,[depth,targetX,targetY,focal]:number[]){
 const scale=.49, plane=focal/400;
 const map=(x:number,y:number,z:number)=>new T.Vector3(x*scale,-y*scale,(z-2.1)*scale);
 const trace=(points:Point3[],color:number,opacity=1)=>{
  const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>map(...p)));
  root.add(new T.Line(geometry,new T.LineBasicMaterial({color,transparent:opacity<1,opacity})));
 };
 const mark=(point:Point3,radius:number,color:number)=>{
  const mesh=new T.Mesh(new T.SphereGeometry(radius,18,14),new T.MeshBasicMaterial({color}));
  mesh.position.copy(map(...point));
  root.add(mesh);
 };
 const corners:Point3[]=[[-.8,-.6,plane],[.8,-.6,plane],[.8,.6,plane],[-.8,.6,plane]];
 const panel=new T.Mesh(new T.PlaneGeometry(1.6*scale,1.2*scale),
  new T.MeshBasicMaterial({color:0x3e88ac,transparent:true,opacity:.21,depthWrite:false,side:T.DoubleSide}));
 panel.position.copy(map(0,0,plane));
 root.add(panel);
 for(const corner of corners)trace([[0,0,0],corner],0x78a6de,.66);
 trace([...corners,corners[0]],0x67dbe8);
 for(let i=1;i<=3;i++){
  const x=-.8+.4*i,y=-.6+.3*i;
  trace([[x,-.6,plane],[x,.6,plane]],0x67dbe8,.22);
  trace([[-.8,y,plane],[.8,y,plane]],0x67dbe8,.22);
 }
 const anchor:Point3=[targetX,targetY,depth];
 const [u,v]=pinholeImage(targetX,targetY,depth,focal);
 const intersection:Point3=[(u-320)/400,(v-240)/400,plane];
 const valid=u>=0&&u<=640&&v>=0&&v<=480;
 trace([[0,0,0],anchor],0xffcb7d);
 if(plane>depth)trace([anchor,intersection],0xffcb7d,.48);
 trace([[targetX,targetY,1.2],[targetX,targetY,4.8]],0x8867bb,.49);
 mark([0,0,0],.045,0x80d9ef);
 mark(anchor,.063,0xe393bf);
 mark(intersection,.048,valid?0xffcb7d:0xff9390);
}
