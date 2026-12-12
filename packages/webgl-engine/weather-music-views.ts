import * as T from 'three';
import {squallLineState} from '../experiment-framework/combined/weather-music-geometry';
import {earlyReflections, roomModePressure, roomModes, roomProbe} from '../experiment-framework/late/weather-music-room';
import {pistonResponse} from '../experiment-framework/late/weather-music-listening';
import {roomAcoustics} from '../experiment-framework/late/weather-music-fundamentals';

type Position=[number,number,number];
const blue=0x54dcff, purple=0xb592fa, amber=0xffca75, slate=0x486487, pearl=0xe3efff;
const tau=2*Math.PI;
const sample=(n:number,point:(u:number)=>Position)=>Array.from({length:n+1},(_,i)=>point(i/n));

function wire(root:T.Group, points:Position[], color:number, opacity=1){
 const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
 root.add(new T.Line(geometry,new T.LineBasicMaterial({color,opacity,transparent:opacity<1})));
}
function marker(root:T.Group,p:Position,r:number,color:number){
 const mesh=new T.Mesh(new T.SphereGeometry(r,20,12),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.28}));
 mesh.position.set(...p);
 root.add(mesh);
 return mesh;
}
function panel(root:T.Group,positions:Position[],color:number,opacity:number){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions.flat(),3));
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.computeVertexNormals();
 root.add(new T.Mesh(geometry,new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,side:T.DoubleSide})));
}
function floorGrid(root:T.Group,length:number,width:number,y:number){
 panel(root,[[-length,y,-width],[length,y,-width],[length,y,width],[-length,y,width]],0x162b48,.65);
 for(let i=0;i<=10;i++){
  const u=i/5-1;
  wire(root,[[length*u,y,-width],[length*u,y,width]],slate,.45);
  wire(root,[[-length,y,width*u],[length,y,width*u]],slate,.45);
 }
}
function roomOutline(root:T.Group,L:number,H:number,W:number,y:number){
 const points=(u:number):Position[]=>[[-L,u,-W],[L,u,-W],[L,u,W],[-L,u,W],[-L,u,-W]];
 wire(root,points(y),pearl,.7);
 wire(root,points(y+H),pearl,.55);
 for(const [x,,z] of points(y).slice(0,4))wire(root,[[x,y,z],[x,y+H,z]],pearl,.42);
}

export function buildSquallLine(root:T.Group,[deficit,depth,shear]:number[]){
 const {tilt}=squallLineState(deficit,depth,shear);
 const floor=-.68,height=.14+.35*depth/2.5,top=.61,span=.73;
 const cold:Position[]=[[-1.08,floor,0],[.08,floor,0],[-.15,floor+height,0],[-.86,floor+height,0]];
 floorGrid(root,1.21,.96,floor-.012);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  const quad:Position[]=[[cold[i][0],cold[i][1],-span],[cold[j][0],cold[j][1],-span],[cold[j][0],cold[j][1],span],[cold[i][0],cold[i][1],span]];
  panel(root,quad,blue,.20);
  wire(root,[...quad,quad[0]],blue,.53);
 }
 const lifting=(u:number,z:number):Position=>[.08+.83*Math.sin(tilt)*u*u+Math.sin(z*4)*.045*u,-.66+(top+.66)*Math.cos(tilt)*u,z];
 for(let j=0;j<=10;j++){
  const z=-span+2*span*j/10;
  wire(root,sample(32,u=>lifting(u,z)),amber,j%2?.54:.92);
  if(j<10){
   const next=z+2*span/10;
   for(let i=0;i<12;i++)panel(root,[lifting(i/12,z),lifting((i+1)/12,z),lifting((i+1)/12,next),lifting(i/12,next)],amber,.055);
  }
 }
 for(let i=2;i<=10;i+=2)wire(root,sample(24,u=>lifting(i/11,-span+2*span*u)),amber,.49);
 wire(root,[[.08,floor,-span],[.08,top,-span]],pearl,.46);
 for(let j=0;j<4;j++){
  const z=-.58+j*.39,y=floor+.26+j*.084,x=.47+.0065*shear*j;
  wire(root,[[x+.37,y,z],[x,y,z],[x+.085,y+.05,z]],purple,.78);
 }
}

export function buildRoomMode(root:T.Group,[length,width,height,mode,probe]:number[]){
 const scale=2.23/Math.max(length,width),L=length*scale/2,W=width*scale/2,H=height*scale,y=-H/2;
 const position=(x:number,z:number,v:number):Position=>[(2*x-1)*L,y+v*H,(2*z-1)*W];
 floorGrid(root,L,W,y-.01);
 roomOutline(root,L,H,W,y);
 const [nx,ny,nz]=roomModes[mode].order;
 const orders=[nx,ny,nz];
 orders.forEach((order,axis)=>{
  for(let i=0;i<order;i++){
   const center=(i+.5)/order;
   const corners:Position[]=axis===0?[position(center,0,0),position(center,1,0),position(center,1,1),position(center,0,1)]:
    axis===1?[position(0,center,0),position(1,center,0),position(1,center,1),position(0,center,1)]:
     [position(0,0,center),position(1,0,center),position(1,1,center),position(0,1,center)];
   panel(root,corners,pearl,.12);
   wire(root,[...corners,corners[0]],pearl,.55);
  }
 });
 for(let i=0;i<72;i++){
  const x=(i%6+.5)/6,z=(Math.floor(i/6)%4+.5)/4,v=(Math.floor(i/24)+.5)/3;
  const p=roomModePressure(mode,x,z,v);
  if(Math.abs(p)>.07)marker(root,position(x,z,v),.018+.029*Math.abs(p),p>0?blue:purple);
 }
 wire(root,[position(0,roomProbe.y,roomProbe.z),position(1,roomProbe.y,roomProbe.z)],amber,.8);
 marker(root,position(probe,roomProbe.y,roomProbe.z),.049,amber);
}

export function buildReverberationRoom(root:T.Group,[volume,surface,clock,listenerPosition]:number[]){
 const state=roomAcoustics(volume,surface,listenerPosition);
 const side=1.62*Math.cbrt(volume/620),floor=-.66;
 const at=([x,z,height]:Position):Position=>[(x-.5)*side,floor+height*side,(z-.5)*side];
 floorGrid(root,side/2,side/2,floor);
 roomOutline(root,side/2,side,side/2,floor);
 const source=at(state.source),listener=at(state.listener);
 marker(root,source,.055,amber);
 marker(root,listener,.053,blue);
 wire(root,[source,listener],pearl,.88);
 for(const {point,amplitude} of state.reflected){
  const bounce=at(point);
  wire(root,[source,bounce,listener],purple,.19+.65*amplitude);
  marker(root,bounce,.024,pearl);
 }
 const tail=marker(root,listener,.15,blue);
 root.userData.advance=(time:number)=>{
  const pressure=Math.max(.001,10**(-3*(clock+time*.16)/state.decay));
  tail.scale.setScalar(.30+.70*Math.sqrt(pressure));
  tail.material.emissiveIntensity=.15+1.4*pressure;
 };
}

export function buildImageReflections(root:T.Group,[length,width,listenerPosition,coefficient,sourcePosition,selected=1]:number[]){
 const {source,listener,paths}=earlyReflections(length,width,listenerPosition,coefficient,sourcePosition);
 const scale=1.37/Math.max(length,width),L=length*scale/2,W=width*scale/2,wallHeight=.49,y=-.46;
 const position=([x,z]:number[],elevation=.21):Position=>[x*scale-L,y+elevation,z*scale-W];
 floorGrid(root,L,W,y);
 roomOutline(root,L,wallHeight,W,y);
 marker(root,position(source),.055,blue);
 marker(root,position(listener),.055,pearl);
 for(const path of paths){
  const highlighted=path.index===selected;
  if(!path.bounce){
   wire(root,[position(source),position(listener)],blue,highlighted?1:.51);
   continue;
  }
  if(!highlighted)continue;
  wire(root,[position(source),position(path.bounce),position(listener)],amber);
  wire(root,[position(path.bounce),position(path.image)],purple,.72);
  wire(root,[position(path.bounce,0),position(path.bounce,wallHeight)],pearl,.5);
  marker(root,position(path.bounce),.041,amber);
  marker(root,position(path.image),.052,purple);
 }
}

export function buildSpeakerDirectivity(root:T.Group,[diameter,frequency,degrees]:number[]){
 const pole=-.75,angle=degrees*Math.PI/180;
 const cone=(a:number,phi:number,r:number):Position=>[pole+r*Math.cos(a),r*Math.sin(a)*Math.cos(phi),r*Math.sin(a)*Math.sin(phi)];
 const radius=.20+.31*(diameter-.04)/.41;
 const face=new T.Mesh(new T.CylinderGeometry(radius,radius,.11,36),new T.MeshStandardMaterial({color:slate,roughness:.37,metalness:.31}));
 face.rotation.z=Math.PI/2;
 face.position.x=pole-.071;
 root.add(face);
 const rings=[.3,.64,.96];
 for(const fraction of rings)wire(root,sample(60,u=>[pole,radius*fraction*Math.cos(tau*u),radius*fraction*Math.sin(tau*u)]),pearl,.64);
 for(let j=0;j<12;j++){
  const azimuth=tau*j/12;
  wire(root,sample(100,u=>{
   const theta=u*Math.PI/2;
   return cone(theta,azimuth,1.48*pistonResponse(diameter,frequency,theta));
  }),j%3===0?blue:purple,j%3===0?.85:.45);
 }
 for(let i=1;i<=13;i++){
  const a=i*Math.PI/28,r=1.48*pistonResponse(diameter,frequency,a);
  wire(root,sample(60,u=>cone(a,tau*u,r)),blue,.44);
 }
 wire(root,sample(90,u=>cone(u*Math.PI/2,0,1.53)),pearl,.46);
 wire(root,[[pole,0,0],cone(angle,0,1.53)],amber,.94);
 marker(root,cone(angle,0,1.53),.044,amber);
 marker(root,cone(angle,0,1.48*pistonResponse(diameter,frequency,angle)),.033,pearl);
}
