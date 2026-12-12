import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {astigmaticGeometry} from '../experiment-framework/expansion/fundamentals-two';
import {lightEcho} from '../experiment-framework/expansion/planet-sound-two';
import {terrellRotate} from '../experiment-framework/expansion/perception-math-two';
import {helicalStair,opticalApproach} from '../experiment-framework/expansion/applied-two';

const tau=2*Math.PI,cyan=0x68ddeb,mint=0x7be4c1,amber=0xffc985,violet=0xad98e1,dim=0x536c93;
const vector=(p:XYZ)=>new T.Vector3(...p);
const sample=(n:number,f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));
function line(root:T.Group,points:XYZ[],color:number){
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(vector)),new T.LineBasicMaterial({color})));
}
function node(root:T.Group,p:XYZ,color:number,r=.045){
 const m=new T.Mesh(new T.SphereGeometry(r,18,12),new T.MeshStandardMaterial({color,roughness:.56}));
 m.position.set(...p);root.add(m);
}
function rod(root:T.Group,a:XYZ,b:XYZ,color:number,r=.022){
 const p=vector(a),d=vector(b).sub(p),length=d.length();
 if(length<1e-7)return;
 const m=new T.Mesh(new T.CylinderGeometry(r,r,length,12),new T.MeshStandardMaterial({color,roughness:.56}));
 m.position.copy(p.addScaledVector(d,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());root.add(m);
}
function plate(root:T.Group,p:XYZ[],color:number,opacity=1){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));
 g.setIndex(p.slice(2).flatMap((_,i)=>[0,i+1,i+2]));g.computeVertexNormals();
 root.add(new T.Mesh(g,new T.MeshStandardMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,roughness:.65,side:T.DoubleSide})));
}

export function buildAstigmaticFoci(root:T.Group,values:number[]){
 const g=astigmaticGeometry(values),at=([x,y,z]:XYZ):XYZ=>[x*2.15,y*2.15,1.07-z*1.37];
 for(let i=0;i<20;i++){
  const a=tau*i/20,x=g.radius*Math.cos(a),y=g.radius*Math.sin(a);
  line(root,[at(g.at(x,y,0)),at(g.at(x,y,1.55))],i%5===0?cyan:dim);
 }
 line(root,sample(92,u=>at([g.radius*Math.cos(tau*u),g.radius*Math.sin(tau*u),0])),violet);
 const screen:XYZ[]=[[-.33,-.33,g.z],[.33,-.33,g.z],[.33,.33,g.z],[-.33,.33,g.z]];
 plate(root,screen.map(at),0x526f99,.24);
 line(root,sample(100,u=>at([g.rx*Math.cos(tau*u),g.ry*Math.sin(tau*u),g.z])),amber);
 for(const z of [g.fx,g.fy])node(root,at([0,0,z]),mint,.028);
}
export function buildLightEcho(root:T.Group,[delay,sheet,aperture]:number[]){
 const g=lightEcho(delay,sheet),radial=1.08/aperture,zMax=Math.max(sheet+.30,g.depthAt(aperture));
 const depth=(z:number)=>-1+1.97*(z+delay/2)/(zMax+delay/2);
 const ring=(r:number,z:number)=>sample(100,u=>[radial*r*Math.cos(tau*u),radial*r*Math.sin(tau*u),depth(z)]);
 const a=1.08;
 plate(root,[[-a,-a,depth(sheet)],[a,-a,depth(sheet)],[a,a,depth(sheet)],[-a,a,depth(sheet)]],0x526b9a,.25);
 for(let i=1;i<=12;i++){
  const radius=aperture*i/12;
  line(root,ring(radius,g.depthAt(radius)),dim);
 }
 for(let i=0;i<10;i++){
  const th=tau*i/10;
  line(root,sample(60,u=>{
   const r=aperture*u;return [r*radial*Math.cos(th),r*radial*Math.sin(th),depth(g.depthAt(r))];
  }),dim);
 }
 if(g.radius<=aperture)line(root,ring(g.radius,sheet),amber);
 node(root,[0,0,depth(0)],mint,.059);
}
export function buildTerrellOptical(root:T.Group,[beta,longitude,evidence]:number[]){
 const sphere=new T.Mesh(new T.SphereGeometry(.90,58,36),new T.MeshStandardMaterial({color:0x354369,roughness:.55}));
 root.add(sphere);
 const mapped=(u:number,v:number):XYZ=>{
  const p:XYZ=[.911*Math.sin(u)*Math.cos(v),.911*Math.sin(v),.911*Math.cos(u)*Math.cos(v)];
  return terrellRotate(p,beta);
 };
 for(let i=0;i<12;i++)line(root,sample(69,t=>mapped(i*tau/12,Math.PI*(t-.5))),dim);
 for(let i=-3;i<=3;i++)line(root,sample(81,t=>mapped(t*tau,i*Math.PI/10)),cyan);
 const meridian=longitude*Math.PI/180;
 line(root,sample(80,t=>mapped(meridian,Math.PI*(t-.5))),amber);
 node(root,mapped(meridian,0),amber,evidence?.070:.045);
}
export function buildOpticalApproach(root:T.Group,[distance,speed,width,focal]:number[]){
 const {span}=opticalApproach(distance,speed,width,focal),targetDepth=.68-distance*.148,r=.27*width;
 const pupil:XYZ=[0,0,.68],cameraPlane=.68+.0048*focal,s=span*.27*.0048/.148;
 const target:XYZ[]=[[-r,-r,targetDepth],[r,-r,targetDepth],[r,r,targetDepth],[-r,r,targetDepth]];
 const image:XYZ[]=[[s,s,cameraPlane],[-s,s,cameraPlane],[-s,-s,cameraPlane],[s,-s,cameraPlane]];
 plate(root,target,0x70b7b6,.79);
 for(let i=0;i<target.length;i++)line(root,[target[i],pupil,image[i]],cyan);
 plate(root,image,0xffc985,.64);
 line(root,[[0,0,-1.14],[0,0,1.12]],dim);
 node(root,pupil,amber);
 node(root,target[0],mint,.030);node(root,image[0],mint,.030);
}
export function buildHelicalStair(root:T.Group,[steps,riser,radius,thickness]:number[]){
 const g=helicalStair(steps,riser,radius,thickness);
 const at=([x,y,z]:XYZ):XYZ=>[x*.85/radius,(y-g.rise)*.94/g.rise,z*.85/radius];
 rod(root,at([0,-.20,0]),at([0,2*g.rise+.03,0]),dim,.052);
 for(let i=0;i<=2*steps;i++){
  const a=g.edge(i,.40*radius),b=g.edge(i,1.12*radius),c=g.edge(i+1,1.12*radius),d=g.edge(i+1,.40*radius);
  c[1]=d[1]=a[1];
  const p=[a,b,c,d].map(at);
  plate(root,p,i%steps===0?amber:i<steps?0x548bab:0x6e68a1);
  line(root,[...p,p[0]],dim);
  const underside=[a,b,c,d].map(([x,y,z]):XYZ=>at([x,y-thickness,z]));
  plate(root,[p[1],p[2],underside[2],underside[1]],0x3c5481);
 }
 const bottom=g.edge(0,radius),top=g.edge(steps,radius);
 top[1]-=thickness;
 rod(root,at(bottom),at(top),mint,.013);node(root,at(bottom),mint,.036);node(root,at(top),mint,.036);
}
