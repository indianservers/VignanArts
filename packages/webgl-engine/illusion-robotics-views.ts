import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {pulfrichPoint,sculptureSegments,tunnelRings} from '../experiment-framework/late/illusion-final-batch';
import {aprilTagPose,dhChain} from '../experiment-framework/combined/robotics-next-mechanics';
import {armEnvelope,armObstacleRadii,deltaPose,inertialState,scaraPose} from '../experiment-framework/combined/robotics-next-kinematics';

const teal=0x61dae9, amber=0xffcc7b, lilac=0x9d8bdf, coral=0xff927f, jade=0x66e1af, dim=0x526683;
const vector=(p:XYZ)=>new T.Vector3(...p);
const shift=(p:XYZ,q:XYZ,k=1):XYZ=>[p[0]+q[0]*k,p[1]+q[1]*k,p[2]+q[2]*k];

function line(root:T.Group,points:XYZ[],color:number){
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(vector)),new T.LineBasicMaterial({color})));
}
function sphere(root:T.Group,p:XYZ,color:number,r=.045){
 const node=new T.Mesh(new T.SphereGeometry(r,20,14),new T.MeshStandardMaterial({color,roughness:.6}));
 node.position.copy(vector(p));root.add(node);
 return node;
}
function link(root:T.Group,a:XYZ,b:XYZ,color:T.ColorRepresentation,r=.028){
 const start=vector(a),axis=vector(b).sub(start),length=axis.length();
 if(length<1e-8)return;
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,12),new T.MeshStandardMaterial({color,roughness:.53}));
 mesh.position.copy(start.addScaledVector(axis,.5));
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 root.add(mesh);
}
function face(root:T.Group,points:XYZ[],color:number,opacity=1){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 const indices:number[]=[];
 for(let i=1;i<points.length-1;i++)indices.push(0,i,i+1);
 geometry.setIndex(indices);geometry.computeVertexNormals();
 root.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity===1})));
}
function circle(r:number,y:number,x=0,z=0):XYZ[]{
 return Array.from({length:65},(_,i)=>[x+r*Math.cos(i*Math.PI/32),y,z+r*Math.sin(i*Math.PI/32)]);
}
function cylinder(root:T.Group,r:number,height:number,p:XYZ,color:number,opacity=1){
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,height,64),new T.MeshStandardMaterial({color,transparent:opacity<1,opacity,roughness:.62,depthWrite:opacity===1}));
 mesh.position.copy(vector(p));root.add(mesh);
}
function workplane(root:T.Group,r:number,y:number){
 const grid=new T.GridHelper(r*2,10,dim,0x253550);
 grid.position.y=y;root.add(grid);
}

const pinholeView=([x,y,z]:XYZ):XYZ=>[x,y,1.15-z];

export function buildAlignedSculpture(root:T.Group,[eye,evidence]:number[]){
 const bars=sculptureSegments(),viewer:XYZ=[eye,0,0];
 for(const {a,b,color} of bars){
  link(root,pinholeView(a),pinholeView(b),color,.022);
  if(evidence){
   sphere(root,pinholeView(a),amber,.025);
   line(root,[pinholeView(viewer),pinholeView(a)],dim);
  }
 }
 sphere(root,pinholeView(viewer),amber);
}

export function buildPulfrichRig(root:T.Group,[delay,side,phase,show]:number[]){
 const transform=([x,y,z]:XYZ):XYZ=>[x*.77,y*.77,(1.64-z)*.77];
 const screen:XYZ[]=[[-.62,-.55,2],[.62,-.55,2],[.62,.60,2],[-.62,.60,2]];
 face(root,screen.map(transform),0x415175,.37);
 line(root,[...screen,screen[0]].map(transform),dim);
 line(root,Array.from({length:90},(_,i)=>transform(pulfrichPoint(phase+i*3/89,delay,side).apparent)),lilac);
 const left=transform([-.135,0,0]),right=transform([.135,0,0]);
 sphere(root,left,teal);sphere(root,right,amber);
 const first=pulfrichPoint(phase,delay,side);
 const physical=sphere(root,transform(first.actual),teal);
 const estimate=sphere(root,transform(first.apparent),amber,.06);
 function tracedRay(eye:XYZ){
  const geometry=new T.BufferGeometry().setFromPoints([vector(eye),vector(eye)]);
  root.add(new T.Line(geometry,new T.LineBasicMaterial({color:dim})));
  return geometry.getAttribute('position');
 }
 const rays=show?[tracedRay(left),tracedRay(right)]:[];
 root.userData.advance=(t:number)=>{
  const next=pulfrichPoint(phase+t,delay,side);
  physical.position.set(...transform(next.actual));
  const p=transform(next.apparent);
  estimate.position.set(...p);
  for(const ray of rays){ray.setXYZ(1,...p);ray.needsUpdate=true;}
 };
}

export function buildReversibleTunnel(root:T.Group,[index,reverse,evidence]:number[]){
 const rings=tunnelRings(reverse),transform=([x,y,z]:XYZ):XYZ=>[x*.54,y*.54,(1.60-z)*.54];
 rings.forEach((r,i)=>line(root,[...r,r[0]].map(transform),i===index-1?amber:teal));
 if(evidence){
  for(let c=0;c<rings[0].length;c++)line(root,rings.map(r=>transform(r[c])),dim);
  sphere(root,transform([0,0,0]),amber);
 }
}

export function buildDHChain(root:T.Group,values:number[]){
 const frames=dhChain(values);
 const world=([x,y,z]:XYZ):XYZ=>[x,z-.38,-y];
 workplane(root,1.05,-.40);
 frames.forEach((frame,i)=>{
  const p=world(frame.origin);
  if(i)link(root,world(frames[i-1].origin),p,i===3?lilac:teal,.043);
  sphere(root,p,amber,.048);
  if(!values[4]||i===frames.length-1){
   [frame.x,frame.y,frame.z].forEach((axis,i)=>link(root,p,world(shift(frame.origin,axis,.24)),[coral,jade,lilac][i],.011));
  }
 });
}

export function buildAprilTag(root:T.Group,values:number[]){
 const shape=aprilTagPose(values);
 const transform=([x,y,z]:XYZ):XYZ=>[x*.87,y*.87,(values[0]/2-z)*.87];
 const camera:XYZ=[0,0,0];
 sphere(root,transform(camera),amber);
 const n=shape.pattern.length,cell=.54/n;
 shape.pattern.forEach((row,j)=>row.forEach((white,i)=>{
  const x=-.27+cell*i,y=.27-cell*j;
  const xy:XYZ[]=[[x,y,0],[x+cell,y,0],[x+cell,y-cell,0],[x,y-cell,0]];
  face(root,xy.map(([a,b])=>transform(shape.world([a,b]))),white?0xf5efe2:0x171b2a);
 }));
 line(root,[...shape.corners,shape.corners[0]].map(transform),teal);
 for(const corner of shape.corners)line(root,[transform(camera),transform(corner)],dim);
}

export function buildCollisionEnvelope(root:T.Group,values:number[]){
 const {path,fixture,critical}=armEnvelope(values),{obstacleRadius,linkRadius}=armObstacleRadii;
 const world=([x,z]:number[]):XYZ=>[x-.32,.10,z-.12];
 workplane(root,1.08,-.13);
 const points=path.map(world);
 sphere(root,points[0],teal,linkRadius);sphere(root,points[1],teal,linkRadius);sphere(root,points[2],lilac,linkRadius);
 for(let i=1;i<points.length;i++)link(root,points[i-1],points[i],i===1?teal:lilac,linkRadius);
 const p=world(fixture);
 cylinder(root,obstacleRadius,.52,[p[0],.12,p[2]],coral,.47);
 const witness=world(critical.nearest);
 line(root,[witness,p],critical.clearance<0?coral:jade);
 sphere(root,witness,amber,.028);
}

export function buildScaraMap(root:T.Group,values:number[]){
 const {joints,target,height,baseHeight,legal,min,max}=scaraPose(values);
 const arm=joints.map(([x,z]):XYZ=>[x,baseHeight-.36,z]);
 const tool:XYZ=[arm[2][0],baseHeight-height-.36,arm[2][2]];
 workplane(root,1.08,-.38);
 for(const r of [min,max]){
  for(const y of [baseHeight-.55-.36,baseHeight-.12-.36])line(root,circle(r,y),r===min?coral:dim);
  for(let i=0;i<8;i++){
   const x=r*Math.cos(i*Math.PI/4),z=r*Math.sin(i*Math.PI/4);
   line(root,[[x,baseHeight-.55-.36,z],[x,baseHeight-.12-.36,z]],dim);
  }
 }
 link(root,[0,-.37,0],arm[0],dim,.08);
 for(let i=1;i<arm.length;i++){link(root,arm[i-1],arm[i],i===1?teal:lilac,.052);sphere(root,arm[i-1],amber,.057);}
 link(root,arm[2],tool,jade,.028);sphere(root,tool,jade,.04);
 sphere(root,[target[0],tool[1],target[1]],legal?amber:coral,.049);
}

export function buildDeltaArm(root:T.Group,values:number[]){
 const {legs,valid}=deltaPose(values),colors=[teal,lilac,jade];
 const at=([x,y,z]:XYZ):XYZ=>[x,y+.51,z];
 const base=legs.map(leg=>at(leg.a)),plate=legs.map(leg=>at(leg.p));
 face(root,base,0x3a4d70,.62);face(root,plate,valid?0x547c78:0x6e4453,.86);
 for(const [i,leg] of legs.entries()){
  const [a,elbow,p]=[leg.a,leg.elbow,leg.p].map(at);
  const theta=i*2*Math.PI/3,side:XYZ=[-Math.sin(theta),0,Math.cos(theta)];
  link(root,a,elbow,colors[i],.044);
  for(const offset of [-.024,.024]){
   if(leg.valid)link(root,shift(elbow,side,offset),shift(p,side,offset),colors[i],.012);
   else line(root,[shift(elbow,side,offset),shift(p,side,offset)],coral);
  }
  sphere(root,elbow,amber,.044);sphere(root,p,leg.valid?jade:coral,.03);
 }
}

export function buildInertialCubes(root:T.Group,[time,rate,bias,motion]:number[]){
 const cubes=[new T.Group(),new T.Group()];
 cubes.forEach((body,i)=>{
  const geometry=new T.BoxGeometry(.61,.61,.61),color=i?amber:teal;
  body.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color,transparent:true,opacity:.22,roughness:.6,depthWrite:false})));
  body.add(new T.LineSegments(new T.EdgesGeometry(geometry),new T.LineBasicMaterial({color})));
  link(body,[-.18,-.18,.314],[.18,-.18,.314],coral,.019);
  sphere(body,[-.18,.18,.314],lilac,.039);
  body.position.x=i?.57:-.57;root.add(body);
 });
 root.userData.advance=(t:number)=>{
  const {actual,estimated}=inertialState(Math.min(20,time+t),rate,bias,motion);
  [actual,estimated].forEach(([w,x,y,z],i)=>cubes[i].quaternion.set(x,y,z,w));
 };
}
