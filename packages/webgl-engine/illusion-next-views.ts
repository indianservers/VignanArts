import * as T from 'three';
import type {XYZ} from '../experiment-framework/combined/tools';
import {cubeSegments,floorPainting} from '../experiment-framework/late/illusion-next-geometry';
import {mirrorRay,mirrorTarget,MIRROR_HEIGHT,MIRROR_RADIUS,reliefHeight} from '../experiment-framework/late/illusion-next-surfaces';
import {reverspectiveGeometry} from '../experiment-framework/late/illusion-next-viewpoints';
import {miniatureRoom} from '../experiment-framework/late/illusion-next-perception';

const teal=0x69dfeb, amber=0xffcf88, lavender=0x9478d6, pink=0xf7a795, edge=0x617191;
const vector=([x,y,z]:XYZ)=>new T.Vector3(x,y,z);

function trace(parent:T.Group,points:XYZ[],color:number){
 const geometry=new T.BufferGeometry().setFromPoints(points.map(vector));
 parent.add(new T.Line(geometry,new T.LineBasicMaterial({color})));
}

function rod(parent:T.Group,a:XYZ,b:XYZ,color:number,radius=.025){
 const p=vector(a),delta=vector(b).sub(p);
 if(delta.lengthSq()<1e-12)return;
 const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,delta.length(),10),new T.MeshStandardMaterial({color,roughness:.5}));
 mesh.position.copy(p.addScaledVector(delta,.5));
 mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());
 parent.add(mesh);
}

function panel(parent:T.Group,points:XYZ[],color:number){
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
 geometry.setIndex([0,1,2,0,2,3]);
 geometry.computeVertexNormals();
 parent.add(new T.Mesh(geometry,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.78})));
}

function pin(parent:T.Group,p:XYZ,color:number){
 const mesh=new T.Mesh(new T.SphereGeometry(.05,16,10),new T.MeshBasicMaterial({color}));
 mesh.position.copy(vector(p));
 parent.add(mesh);
}

export function buildImpossibleCube(root:T.Group,[yaw,reveal]:number[]){
 const segments=cubeSegments();
 const points=segments.flat();
 const center=(axis:0|1|2)=>(Math.min(...points.map(p=>p[axis]))+Math.max(...points.map(p=>p[axis])))/2;
 const [cx,cy,cz]=[center(0),center(1),center(2)];
 const view=([x,y,z]:XYZ):XYZ=>[(x-cx)*.95,(y-cy)*.95,(z-cz)*.95];
 root.rotation.y=-(yaw??0)*Math.PI/180;
 const minZ=Math.min(...points.map(p=>p[2])),maxZ=Math.max(...points.map(p=>p[2]));
 const midZ=(minZ+maxZ)/2;
 segments.forEach(([a,b])=>rod(root,view(a),view(b),reveal?(a[2]+b[2])/2>midZ?teal:amber:teal,.033));
 if(reveal){
  pin(root,view(segments[0][1]),teal);
  pin(root,view(segments[5][0]),pink);
 }
}

export function buildFloorAnamorphosis(root:T.Group,[eye,view]:number[]){
 const transform=([x,y,z]:XYZ):XYZ=>[x*.91,y*.91-.40,(.45-z)*.91];
 const plate:XYZ[]=[[-1,0,-.38],[1,0,-.38],[1,0,2],[-1,0,2]];
 panel(root,plate.map(transform),0x3b345b);
 for(let x=-.8;x<=.81;x+=.2)trace(root,[transform([x,.007,-.38]),transform([x,.007,2])],edge);
 for(let z=-.2;z<=1.81;z+=.2)trace(root,[transform([-1,.007,z]),transform([1,.007,z])],edge);
 floorPainting.slice(1).forEach((p,i)=>{
  const a=floorPainting[i];
  rod(root,transform([a[0],.016,a[2]]),transform([p[0],.016,p[2]]),lavender,.016);
 });
 const observer=transform([eye,.79,-.8]);
 pin(root,observer,amber);
 if(view!==1)floorPainting.filter((_,i)=>i%10===0).forEach(p=>trace(root,[observer,transform(p)],amber));
}

export function buildConcaveConvex(root:T.Group,[amplitude,degrees,compare]:number[]){
 for(const sign of [1,-1]){
  const geometry=new T.PlaneGeometry(2,2,42,42);
  geometry.rotateX(-Math.PI/2);
  const positions=geometry.getAttribute('position'),colors:number[]=[];
  const angle=(compare?1:sign)*degrees*Math.PI/180;
  const light=new T.Vector3(Math.sin(angle),Math.cos(angle),0);
  const base=new T.Color(0x8daacb);
  const epsilon=.001;
  for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i),y=reliefHeight(x,z,sign,amplitude);
   positions.setY(i,y);
   const dx=(reliefHeight(x+epsilon,z,sign,amplitude)-reliefHeight(x-epsilon,z,sign,amplitude))/(2*epsilon);
   const dz=(reliefHeight(x,z+epsilon,sign,amplitude)-reliefHeight(x,z-epsilon,sign,amplitude))/(2*epsilon);
   const shade=.28+.72*Math.max(0,new T.Vector3(-dx,1,-dz).normalize().dot(light));
   const tone=base.clone().multiplyScalar(shade);
   colors.push(tone.r,tone.g,tone.b);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const tile=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const scale=.55;
  tile.scale.setScalar(scale);
  tile.position.x=-sign*.61;
  root.add(tile);
  trace(root,[[-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],[-1,0,-1]].map(([x,y,z]):XYZ=>[x*scale+tile.position.x,y,z*scale]),edge);
 }
}

export function buildMirrorAnamorphosis(root:T.Group,[elevation,shape,showRays]:number[]){
 const rays=mirrorTarget(shape).map(point=>mirrorRay(point,elevation));
 const extent=Math.max(1.10,...rays.map(({floor:[x,,z]})=>Math.max(Math.abs(x),Math.abs(z))));
 const scale=1.10/extent;
 const transform=([x,y,z]:XYZ):XYZ=>[x*scale,y*scale-.31,z*scale];
 const ground:XYZ[]=[[-extent,0,-extent],[extent,0,-extent],[extent,0,extent],[-extent,0,extent]];
 panel(root,ground.map(transform),0x333457);
 const cylinder=new T.Mesh(new T.CylinderGeometry(MIRROR_RADIUS*scale,MIRROR_RADIUS*scale,MIRROR_HEIGHT*scale,64),
  new T.MeshStandardMaterial({color:0x9eaabe,metalness:.45,roughness:.24}));
 cylinder.position.y=MIRROR_HEIGHT*.5*scale-.31;
 root.add(cylinder);
 trace(root,rays.map(({floor:[x,,z]})=>transform([x,.009,z])),amber);
 trace(root,rays.map(({hit:[x,y,z]})=>transform([x*1.012,y,z*1.012])),teal);
 const angle=elevation*Math.PI/180;
 if(showRays)rays.filter((_,i)=>i%12===0).forEach(({hit,floor})=>{
  const outgoing:XYZ=[hit[0],hit[1]+.48*Math.sin(angle),hit[2]+.48*Math.cos(angle)];
  trace(root,[transform(floor),transform(hit),transform(outgoing)],pink);
 });
}

export function buildReverspective(root:T.Group,[eye,protrusion,evidence]:number[]){
 const shape=reverspectiveGeometry(protrusion);
 const view=([x,y,z]:XYZ):XYZ=>[x*.83,y*.83,(3-z)*.83-.34];
 panel(root,shape.outer.map(view),0x282843);
 const colors=[0x88634a,0x375775,0x263652,0x4b7883];
 shape.faces.forEach((face,i)=>panel(root,face.map(view),colors[i%colors.length]));
 panel(root,shape.near.map(view),0x253d50);
 shape.seams.forEach(seam=>trace(root,seam.map(view),teal));
 if(evidence){
  const observer=view([eye,0,0]);
  pin(root,observer,amber);
  shape.near.forEach(point=>trace(root,[observer,view(point)],amber));
 }
}

export function buildMiniatureRoom(root:T.Group,[eye,depth,evidence]:number[]){
 const scale=2.65/depth;
 const transform=([x,y,z]:XYZ):XYZ=>[x*scale,y*scale,(depth*.52-z)*scale];
 const [front,back]=miniatureRoom(depth);
 panel(root,back.map(transform),lavender);
 trace(root,[front[0],front[3],back[3],back[0]].map(transform),edge);
 const floor=(u:number,v:number):XYZ=>transform([u*(1-.31*v),-.65,2+(depth-2)*v]);
 for(let row=0;row<5;row++)for(let col=0;col<6;col++){
  const u=col/3-1,v=row/5;
  panel(root,[floor(u,v),floor(u+1/3,v),floor(u+1/3,v+.2),floor(u,v+.2)],(row+col)%2?0x6c505d:0xc09488);
 }
 trace(root,[...front,front[0]].map(transform),amber);
 trace(root,[front[1],back[1],back[2],front[2]].map(transform),edge);
 const observer:XYZ=[eye,0,0];
 pin(root,transform(observer),amber);
 const posts:[[number,number,number],[number,number,number]]=[[-.16,2.3,pink],[.33,depth-.15,teal]];
 for(const [x,z,color] of posts){
  const top:XYZ=[x,-.19,z];
  rod(root,transform([x,-.65,z]),transform(top),color,.03);
  if(evidence)trace(root,[transform(observer),transform(top)],color);
 }
}
