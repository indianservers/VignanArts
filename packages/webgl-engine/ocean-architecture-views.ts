import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {breakwaterWave,saltWedgeGeometry} from '../experiment-framework/combined/ocean-completion-coast';
import {langmuirTrajectory,langmuirVelocity,rogueWave} from '../experiment-framework/combined/ocean-completion-dynamics';
import {daylightGeometry,foldedSection,shellSurface,tensileSurface} from '../experiment-framework/combined/architecture-next-design';
import {gradeMesh,gradingSurface} from '../experiment-framework/combined/architecture-next-site';
import {domeMesh,relaxedGridshell} from '../experiment-framework/combined/architecture-next-structures';

const cyan=0x66dfed,mint=0x7ae5bb,amber=0xffca7c,violet=0x9c9beb,dim=0x596c8c;
const point=(p:XYZ)=>new T.Vector3(...p);
const span=(n:number,f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));
const transform=([x,y,z]:XYZ,s:number,dy=0):XYZ=>[x*s,(y+dy)*s,z*s];

function line(root:T.Group,points:XYZ[],color:number){
 if(points.length<2)return;
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points.map(point)),new T.LineBasicMaterial({color})));
}
function marker(root:T.Group,p:XYZ,color:number,r=.044){
 const mesh=new T.Mesh(new T.SphereGeometry(r,16,11),new T.MeshStandardMaterial({color,roughness:.55}));
 mesh.position.copy(point(p));root.add(mesh);
 return mesh;
}
function rod(root:T.Group,a:XYZ,b:XYZ,color:number,r=.025){
 const begin=point(a),delta=point(b).sub(begin),length=delta.length();
 if(length<1e-8)return;
 const mesh=new T.Mesh(new T.CylinderGeometry(r,r,length,12),new T.MeshStandardMaterial({color,roughness:.58}));
 mesh.position.copy(begin.addScaledVector(delta,.5));
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());root.add(mesh);
}
function solid(root:T.Group,vertices:XYZ[],faces:number[][],color:number,opacity=1){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices.flat(),3));
 geometry.setIndex(faces.flat());geometry.computeVertexNormals();
 const material=new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.55,transparent:opacity<1,opacity,depthWrite:opacity===1});
 const mesh=new T.Mesh(geometry,material);
 root.add(mesh);return mesh;
}
function panel(root:T.Group,points:XYZ[],color:number,opacity=1){
 if(points.length>=3)solid(root,points,points.slice(2).map((_,i)=>[0,i+1,i+2]),color,opacity);
}
function ground(root:T.Group,size:number,y:number){
 const grid=new T.GridHelper(size,10,dim,0x273b58);
 grid.position.y=y;root.add(grid);
}
function arrow(root:T.Group,a:XYZ,b:XYZ,color:number){
 const d=point(b).sub(point(a)),m=d.length();
 if(m>.021)root.add(new T.ArrowHelper(d.normalize(),point(a),m,color,Math.min(.065,m*.28),Math.min(.04,m*.2)));
}

export function buildSaltWedge(root:T.Group,values:number[]){
 const {toe,depth,thickness}=saltWedgeGeometry(values),at=(x:number,z:number,w=0):XYZ=>[-1.03+2.06*x,.48-1.04*z/depth,w];
 panel(root,[at(0,depth,-.62),at(1,depth,-.62),at(1,depth,.62),at(0,depth,.62)],0x655543);
 panel(root,[at(0,0,-.62),at(1,0,-.62),at(1,0,.62),at(0,0,.62)],0x4a9ec9,.40);
 for(let i=0;i<28;i++){
  const a=toe*i/28,b=toe*(i+1)/28;
  panel(root,[at(a,depth-thickness(a),-.62),at(b,depth-thickness(b),-.62),at(b,depth-thickness(b),.62),at(a,depth-thickness(a),.62)],0x5b75b7,.73);
  panel(root,[at(a,depth,.62),at(b,depth,.62),at(b,depth-thickness(b),.62),at(a,depth-thickness(a),.62)],violet,.34);
 }
 line(root,span(70,u=>at(toe*u,depth-thickness(toe*u),.62)),amber);
 const probe=values[3],p=at(probe,depth*values[4],.12);
 line(root,[at(probe,0,.12),p],amber);marker(root,p,amber);
 arrow(root,at(.70,depth*.07,-.33),at(.36,depth*.07,-.33),cyan);
}

function waveSurface(root:T.Group,displacement:(x:number,z:number,t:number)=>number,scale:number,extentX=2.30,extentZ=2.30,samples=40){
 const geometry=new T.PlaneGeometry(extentX,extentZ,samples,samples);
 geometry.rotateX(-Math.PI/2);
 const position=geometry.getAttribute('position'),colors=new T.Float32BufferAttribute(new Float32Array(position.count*3),3);
 geometry.setAttribute('color',colors);
 root.add(new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48,metalness:.06})));
 const base=new T.Color(0x234369),crest=new T.Color(0x61d6e0),trough=new T.Color(0x1c2551),color=new T.Color();
 return (time:number)=>{
  for(let i=0;i<position.count;i++){
   const h=displacement(position.getX(i),-position.getZ(i),time)*scale;
   position.setY(i,h);
   color.copy(base).lerp(h<0?trough:crest,Math.min(1,Math.abs(h)*2.6));colors.setXYZ(i,color.r,color.g,color.b);
  }
  position.needsUpdate=true;colors.needsUpdate=true;geometry.computeVertexNormals();
 };
}
export function buildBreakwater(root:T.Group,[wave,x,y,phase]:number[]){
 const cached=new Map<string,[number,number]>();
 const sample=(u:number,w:number,time:number)=>{
  const key=u+','+w;
  let pair=cached.get(key);
  if(!pair){pair=[breakwaterWave(u,w,wave,0).height,breakwaterWave(u,w,wave,90).height];cached.set(key,pair);}
  const angle=(phase+time*45)*Math.PI/180;
  return pair[0]*Math.cos(angle)+pair[1]*Math.sin(angle);
 };
 const advance=waveSurface(root,(a,b,t)=>sample(a,b+.075,t),.21,2,1.85);
 const wall=new T.Mesh(new T.BoxGeometry(.99,.29,.060),new T.MeshStandardMaterial({color:0x968774,roughness:.72}));
 wall.position.set(-.502,.11,.075);root.add(wall);
 const probe=marker(root,[x,0,.075-y],amber);
 root.userData.advance=(t:number)=>{advance(t);probe.position.y=.05+.21*sample(x,y,t);};
}
export function buildRogueInterference(root:T.Group,values:number[]){
 const at=(x:number,z:number,t:number)=>rogueWave(values,x,z,t);
 const scale=.13,advance=waveSurface(root,at,scale,2.4,2.4,44);
 const buoy=marker(root,[values[2],0,0],amber,.056);
 line(root,[[values[2],-.72,0],[values[2],.81,0]],dim);
 root.userData.advance=(t:number)=>{advance(t);buoy.position.y=.052+scale*at(values[2],0,t);};
}
export function buildLangmuirCells(root:T.Group,values:number[]){
 const [,,release,duration]=values,at=(x:number,depth:number,z=0):XYZ=>[x,.60-depth*1.18,z];
 panel(root,[at(-1,0,-.64),at(1,0,-.64),at(1,0,.64),at(-1,0,.64)],0x4389aa,.31);
 panel(root,[at(-1,1,-.64),at(1,1,-.64),at(1,1,.64),at(-1,1,.64)],0x273954);
 for(const z of [-.33,.33])for(let i=0;i<24;i++){
  const x=-.9+(i%8)*.255,d=.16+Math.floor(i/8)*.31,[u,w]=langmuirVelocity(values,x,d);
  arrow(root,at(x,d,z),at(x+.24*u,d+.13*w,z),d<.4?cyan:violet);
 }
 for(let i=0;i<8;i++)line(root,langmuirTrajectory(values,[-.85+i*.24,i%2?.22:.60],3).map(([x,d])=>at(x,d,.33)),dim);
 const beads=Array.from({length:13},(_,i)=>({x:T.MathUtils.clamp(release+(i-6)*.041,-.99,.99),lane:((i*7)%13-6)*.089,
  node:marker(root,at(release,0),mint,.032)}));
 root.userData.advance=(t:number)=>{
  for(const {x,lane,node} of beads){
   const [a,b]=langmuirTrajectory(values,[x,0],duration+t*.24).at(-1)!;
   node.position.set(...at(a,b,lane));
  }
 };
}

export function buildShellMode(root:T.Group,values:number[]){
 const [radius,height]=values,source=shellSurface(values),scale=2/Math.max(height,2*radius);
 const mesh=solid(root,source.vertices.map(p=>transform(p,scale,-height*.5)),source.faces,0x7cacc4,.61);
 const grid=new T.LineSegments(new T.WireframeGeometry(mesh.geometry),new T.LineBasicMaterial({color:0x809fb7,transparent:true,opacity:.25}));
 root.add(grid);
 for(const y of [0,.5,1])line(root,span(72,u=>transform([radius*Math.cos(u*2*Math.PI),y*height,radius*Math.sin(u*2*Math.PI)],scale,-height*.5)),amber);
}
export function buildApertureRoom(root:T.Group,values:number[]){
 const g=daylightGeometry(values),at=([x,y,z]:XYZ):XYZ=>[x*.31,y*.31-.46,(z-3)*.31];
 const floor=g.room.map(([x,z])=>at([x,0,z]));
 panel(root,floor,0x3c5271);
 const top=g.room.map(([x,z])=>at([x,2.8,z]));
 line(root,[...floor,floor[0]],dim);line(root,[...top,top[0]],dim);
 for(let i=0;i<floor.length;i++)line(root,[floor[i],top[i]],dim);
 const aperture=g.window.map(at);
 line(root,[...aperture,aperture[0]],cyan);
 if(g.transmission>.0001&&g.patch.length){
  panel(root,g.patch.map(([x,,z])=>at([x,.018,z])),amber,.70);
  for(const w of g.window){
   const end:XYZ=[w[0]+g.beam[0]*w[1],0,g.beam[1]*w[1]];
   let scale=1;
   if(Math.abs(end[0])>2)scale=Math.min(scale,(Math.sign(end[0])*2-w[0])/(end[0]-w[0]));
   if(end[2]>6)scale=Math.min(scale,6/end[2]);
   line(root,[at(w),at([T.MathUtils.lerp(w[0],end[0],scale),w[1]*(1-scale),end[2]*scale])],amber);
  }
 }
 marker(root,at([g.probe[0],.075,g.probe[2]]),g.lit?amber:cyan);
}
export function buildTensileCanopy(root:T.Group,values:number[]){
 const {mesh,supports}=tensileSurface(values),at=(p:XYZ)=>transform(p,.48,-2.2);
 const vertices=mesh.vertices.map(at);
 solid(root,vertices,mesh.faces,0x91b9c9,.86);
 for(let i=0;i<=16;i+=4){
  line(root,vertices.slice(i*17,i*17+17),i===0||i===16?amber:dim);
  line(root,Array.from({length:17},(_,j)=>vertices[17*j+i]),i===0||i===16?amber:dim);
 }
 ground(root,2.15,-.82);
 for(const support of supports){
  const top=at(support);
  rod(root,[top[0],-.82,top[2]],top,dim,.049);marker(root,top,amber);
 }
}
export function buildFoldedCanopy(root:T.Group,values:number[]){
 const {profile,length}=foldedSection(values),at=(x:number,y:number,z:number):XYZ=>[x*.41,y*.83,z*.43];
 const rails=profile.map(([x,y])=>[at(x,y,-length/2),at(x,y,length/2)] as const);
 for(let i=1;i<rails.length;i++)panel(root,[...rails[i-1],rails[i][1],rails[i][0]],i%2?0x8fb1c1:0x526b99);
 rails.forEach(ray=>line(root,[...ray],cyan));
 const j=Math.min(profile.length-2,Math.floor((profile.length-1)*values[1])),a=(profile.length-1)*values[1]-j;
 const x=T.MathUtils.lerp(profile[j][0],profile[j+1][0],a),y=T.MathUtils.lerp(profile[j][1],profile[j+1][1],a);
 arrow(root,at(x,y+.53,0),at(x,y+.028,0),amber);
}
export function buildEarthworks(root:T.Group,values:number[]){
 const [level,pitch,station]=values,n=34,{existing,proposed}=gradeMesh(level,pitch,n);
 const faces:number[][]=[];
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
  const a=row*(n+1)+col,b=a+n+1;faces.push([a,b,a+1],[a+1,b,b+1]);
 }
 const old=solid(root,existing.map(p=>transform(p,.93,-.33)),faces,0x426688);
 const colors:number[]=[];
 existing.forEach((p,i)=>{
  const diff=proposed[i][1]-p[1];
  const c=new T.Color(diff>0?0xa27254:0x3b8e99);colors.push(c.r,c.g,c.b);
 });
 old.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));old.material.color.set(0xffffff);old.material.vertexColors=true;
 const plane=[proposed[0],proposed[n],proposed.at(-1)!,proposed[n*(n+1)]].map(p=>transform(p,.93,-.33));
 panel(root,plane,amber,.37);line(root,[...plane,plane[0]],amber);
 line(root,span(80,u=>{
  const x=2*u-1,g=gradingSurface(x,station,level,pitch);
  return transform([x,g.existing+.014,station],.93,-.33);
 }),cyan);
}
export function buildGeodesicDome(root:T.Group,[frequency,radius,hemisphere,rim]:number[]){
 const source=domeMesh(frequency,radius,hemisphere),scale=(hemisphere?1.05:.97)/radius;
 const at=(p:XYZ)=>transform(p,scale,hemisphere?-radius*.38:0);
 const vertices=source.vertices.map(at),shell=solid(root,vertices,source.faces,0x648caa,.36);
 root.add(new T.LineSegments(new T.WireframeGeometry(shell.geometry),new T.LineBasicMaterial({color:cyan,transparent:true,opacity:.81})));
 if(hemisphere)ground(root,2.25,-.42);
 if(rim)line(root,span(80,u=>at([radius*Math.cos(u*2*Math.PI),0,radius*Math.sin(u*2*Math.PI)])),amber);
}
export function buildRelaxedGridshell(root:T.Group,[n,steps,saddle,lift]:number[]){
 const {vertices,side}=relaxedGridshell(n,steps,saddle,lift);
 for(let i=0;i<side;i++){
  line(root,vertices.slice(i*side,(i+1)*side),i===0||i===n?amber:cyan);
  line(root,Array.from({length:side},(_,j)=>vertices[j*side+i]),i===0||i===n?amber:mint);
 }
 ground(root,2.2,-.86);
 for(const i of [0,n,n*side,vertices.length-1]){
  const p=vertices[i];
  rod(root,[p[0],-.86,p[2]],p,dim,.032);marker(root,p,amber);
 }
}
