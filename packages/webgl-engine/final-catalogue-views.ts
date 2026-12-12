import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {cableGeometry,origamiGeometry,slopeGeometry} from '../experiment-framework/combined/architecture-final-a';
import {ruledCladding,sectionScene,twistedFloors} from '../experiment-framework/combined/architecture-final-b';
import {courtyardScene,urbanWindField,warpedPanelScene} from '../experiment-framework/combined/architecture-final-c';
import {geometryGeodesic,initialOrbit,installationPieces,transferOrbit} from '../experiment-framework/cross-final-geometry';

const cyan=0x6bdcec,amber=0xffcc80,rose=0xf29b86,mint=0x80dcbc,violet=0xad9aeb,dim=0x577094;
const vector=(p:XYZ)=>new T.Vector3(...p);
const span=(n:number,f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));
const atScale=([x,y,z]:XYZ,s:number,shift=0):XYZ=>[s*x,s*(y+shift),s*z];

function trace(root:T.Group,points:XYZ[],color:number){
 if(points.length<2)return;
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(vector)),new T.LineBasicMaterial({color})));
}
function outline(root:T.Group,points:XYZ[],color:number){trace(root,[...points,points[0]],color);}
function solid(root:T.Group,vertices:XYZ[],faces:number[][],color:number,opacity=1){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
 geometry.setIndex(faces.flat());geometry.computeVertexNormals();
 const mesh=new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.6,transparent:opacity<1,opacity,depthWrite:opacity===1}));
 root.add(mesh);
}
function panel(root:T.Group,points:XYZ[],color:number,opacity=1){
 if(points.length>=3)solid(root,points,points.slice(2).map((_,i)=>[0,i+1,i+2]),color,opacity);
}
function pin(root:T.Group,p:XYZ,color:number,r=.040){
 const mesh=new T.Mesh(new T.SphereGeometry(r,18,12),new T.MeshStandardMaterial({color,roughness:.52}));
 mesh.position.copy(vector(p));root.add(mesh);return mesh;
}
function arrow(root:T.Group,from:XYZ,to:XYZ,color:number){
 const displacement=vector(to).sub(vector(from)),length=displacement.length();
 if(length>.025)root.add(new T.ArrowHelper(displacement.normalize(),vector(from),length,color,.08,.054));
}
const ground=(root:T.Group,size:number,y:number)=>{
 const grid=new T.GridHelper(size,10,dim,0x2e3f64);
 grid.position.y=y;root.add(grid);
};

export function buildOrigami(root:T.Group,values:number[]){
 const mesh=origamiGeometry(values),scale=Math.min(1.04,4.15/values[2]);
 const at=(p:XYZ)=>atScale(p,scale,-.14);
 mesh.panels.forEach((p,i)=>{
  const face=p.map(at);
  panel(root,face,i%2?0x7e90c6:0xa1c9cc);
  outline(root,face,dim);
 });
 mesh.creases.forEach((p,i)=>trace(root,p.map(at),(i+values[1])%2?rose:amber));
 trace(root,span(12,u=>[1.2*(2*u-1),-.54,-.73]),dim);
}
export function buildSlopeFootprint(root:T.Group,values:number[]){
 const g=slopeGeometry(values),at=(p:XYZ)=>atScale(p,.20);
 const coords:XYZ[]=[[-5,g.terrain(-5,-5),-5],[5,g.terrain(5,-5),-5],[5,g.terrain(5,5),5],[-5,g.terrain(-5,5),5]];
 panel(root,coords.map(at),0x73645f);
 for(let x=-4;x<=4;x++)trace(root,[at([x,g.terrain(x,-5)+.009,-5]),at([x,g.terrain(x,5)+.009,5])],dim);
 const top=g.corners.map(([x,,z])=>at([x,g.platform,z]));
 panel(root,top,cyan,.43);outline(root,top,cyan);
 for(const [i,c] of g.corners.entries()){
  const selected=i===values[3]-1,bottom=at(c);
  trace(root,[bottom,top[i]],c[1]>g.platform?rose:mint);
  if(selected){pin(root,bottom,amber);pin(root,top[i],amber);}
 }
}
export function buildCableSag(root:T.Group,values:number[]){
 const g=cableGeometry(values),scale=2.12/Math.max(values[0],Math.abs(g.minimum[1])*1.8),
  y0=-.64/scale-g.minimum[1],at=(p:XYZ)=>atScale(p,scale,y0);
 ground(root,2.28,-.77);
 trace(root,g.points.map(at),cyan);
 trace(root,[at(g.supportA),at(g.supportB)],amber);
 for(const p of [g.supportA,g.supportB]){
  const top=at(p);trace(root,[[top[0],-.77,0],top],dim);pin(root,top,amber);
 }
 for(let i=8;i<96;i+=8){
  const p=at(g.points[i]),chord=at([g.points[i][0],values[3]*i/96,0]);
  trace(root,[p,chord],dim);
 }
 pin(root,at(g.selected),goldForCable(values[4]));
}
const goldForCable=(probe:number)=>probe===0||probe===1?mint:amber;

export function buildPerspectiveSection(root:T.Group,values:number[]){
 const g=sectionScene(values),extent=Math.max(7,Math.abs(g.eye[2])+4),scale=2.2/extent;
 const at=([x,y,z]:XYZ):XYZ=>[x*scale,(y-1.6)*scale,(z-1.9)*scale];
 const floor=[g.section[0],g.section[1],g.rear[1],g.rear[0]];
 panel(root,floor.map(at),0x3c5276);
 panel(root,g.ledge.map(at),0x728d9d,.70);
 for(const e of g.shell)trace(root,e.map(at),dim);
 for(const e of g.details)trace(root,e.map(at),0x576e8d);
 for(const e of g.cutEdges)trace(root,e.map(at),amber);
 for(const e of g.gauges)trace(root,e.map(at),cyan);
 const eye=at(g.eye);pin(root,eye,amber);
 for(const p of g.section)trace(root,[eye,at(p)],dim);
}
export function buildRuledCladding(root:T.Group,values:number[]){
 const g=ruledCladding(values),at=(p:XYZ)=>atScale(p,.48,-1.55);
 solid(root,g.mesh.vertices.map(at),g.mesh.faces,0x719cad,.66);
 g.courses.forEach(line=>trace(root,line.map(at),cyan));
 trace(root,g.controlA.map(at),mint);trace(root,g.controlB.map(at),rose);
 trace(root,g.ruling.map(at),amber);
 for(const p of g.ruling)pin(root,at(p),amber);
}
export function buildTwistedTower(root:T.Group,values:number[]){
 const floors=twistedFloors(values),top=floors.at(-1)![0][1],at=([x,y,z]:XYZ):XYZ=>[.51*x,(y-top*.5)*1.86/top,.51*z];
 const selected=Math.round(values[4]*(floors.length-1));
 for(const [i,floor] of floors.entries()){
  const p=floor.map(at);panel(root,p,i===selected?amber:0x6b86a1,i===selected?.81:.30);
  outline(root,p,i===selected?amber:cyan);
 }
 for(let i=0;i<4;i++)trace(root,floors.map(p=>at(p[i])),i===0?mint:dim);
 ground(root,2.28,-.96);
}
export function buildCourtyard(root:T.Group,values:number[]){
 const g=courtyardScene(values),height=g.walls[0][2][1],scale=Math.min(.97,1.42/height);
 const at=(p:XYZ)=>atScale(p,scale,-.49);
 panel(root,g.floor.map(at),0xb58d62);outline(root,g.floor.map(at),amber);
 for(const shadow of g.shadow)panel(root,shadow.map(at),0x283f61);
 for(const wall of g.walls){panel(root,wall.map(at),0x72859c,.30);outline(root,wall.map(at),dim);}
}
export function buildWarpedPanel(root:T.Group,values:number[]){
 const {mesh,actual,panel:flat}=warpedPanelScene(values),at=(p:XYZ)=>atScale(p,.98);
 if(!values[2]){
  solid(root,mesh.vertices.map(at),mesh.faces,0x6da6b0,.74);
  for(let j=0;j<=18;j+=3)trace(root,mesh.vertices.slice(19*j,19*(j+1)).map(at),dim);
 }
 panel(root,flat.map(at),0x9b9db9,.30);outline(root,flat.map(at),cyan);
 trace(root,[at(actual[3]),at(flat[3])],amber);
 actual.forEach((p,i)=>pin(root,at(p),i===3?amber:mint));
 pin(root,at(flat[3]),rose);
}
export function buildUrbanWind(root:T.Group,values:number[]){
 const g=urbanWindField(values),[,,width,depth,height,tap]=values,scale=1.76/Math.max(width,depth,height),
  at=(p:XYZ)=>atScale(p,scale,-height*.36);
 const top:XYZ[]=[[-width/2,height,-depth/2],[width/2,height,-depth/2],[width/2,height,depth/2],[-width/2,height,depth/2]];
 panel(root,top.map(at),0x6788a7);
 for(const [i,f] of g.faces.entries()){
  const [x,,z]=f.faceCenter,[nx,nz]=f.normal;
  const half=i%2?width/2:depth/2,px=nz*half,pz=-nx*half;
  const face:XYZ[]=[[x+px,0,z+pz],[x-px,0,z-pz],[x-px,height,z-pz],[x+px,height,z+pz]];
  const color=f.cp>0?rose:cyan;
  panel(root,face.map(at),color,.73);outline(root,face.map(at),i===tap?amber:dim);
  const p=at(f.faceCenter),a:XYZ=[p[0]+nx*.50*f.cp,p[1],p[2]+nz*.50*f.cp];
  if(g.q>0)arrow(root,a,p,color);
  if(i===tap)pin(root,p,amber);
 }
 const origin:XYZ=[0,height*scale*.78,0];
 if(g.q>0)arrow(root,[-g.wind[0]*.70,origin[1],-g.wind[1]*.70],[g.wind[0]*.70,origin[1],g.wind[1]*.70],amber);
 ground(root,2.4,-height*scale*.36-.015);
}
export function buildOrbitalTransfer(root:T.Group,[target,isp,dry,progress]:number[]){
 const m=transferOrbit(target,isp,dry),scale=1.02/Math.max(initialOrbit,target),at=(p:XYZ)=>atScale(p,scale);
 const planet=pin(root,[0,0,0],0x4c8fc0,6378*scale*.98);
 planet.material.roughness=.89;
 for(const [r,color] of [[initialOrbit,cyan],[target,violet]])trace(root,span(100,u=>at([r*Math.cos(u*Math.PI*2),0,r*Math.sin(u*Math.PI*2)])),color);
 trace(root,span(120,u=>at(m.point(u))),amber);
 for(const f of [0,1])pin(root,at(m.point(f)),f?mint:cyan);
 const ship=pin(root,at(m.point(progress/100)),amber);
 root.userData.advance=(t:number)=>ship.position.set(...at(m.point(Math.min(1,progress/100+.055*t))));
}
export function buildInstallation(root:T.Group,[eye,depth,offset,show]:number[]){
 const pieces=installationPieces(depth,offset),at=([x,y,z]:XYZ):XYZ=>[x*.92,y*.92,(1.25-z)*.92];
 const colors=[0x77d3de,0x599bbf,0xb2a3db,0xe2aa77,0x75d4bc,0x78a6cd];
 pieces.forEach((p,i)=>{panel(root,p.map(at),colors[i]);outline(root,p.map(at),dim);});
 const view=at([eye,0,0]);pin(root,view,amber);
 if(show)pieces.forEach(p=>trace(root,[view,at(p[0])],dim));
}
export function buildGeodesicRoute(root:T.Group,[kind,lon,lat,refinement]:number[]){
 const g=geometryGeodesic(kind,lon,lat,refinement);
 const shape=kind?new T.TorusGeometry(.82,.31,32,84).rotateX(Math.PI/2):new T.SphereGeometry(1,60,38);
 root.add(new T.Mesh(shape,new T.MeshStandardMaterial({color:0x5c94ac,roughness:.66,transparent:true,opacity:.45,depthWrite:false})));
 trace(root,g.reference,violet);
 trace(root,g.route,amber);
 pin(root,g.route[0],cyan);pin(root,g.route.at(-1)!,amber);
 for(let i=4;i<g.route.length-1;i+=5)pin(root,g.route[i],amber,.012);
}
