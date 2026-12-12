import * as T from 'three';
import {forcedPerspective,parallaxLandmarks,perspectiveEyeHeight,staircaseNodes,type VisionPoint} from '../experiment-framework/late/music-illusion-spatial';

const aqua=0x65ddf4, amber=0xffd58a, lilac=0xae92ea, muted=0x5a7294;
type XYZ=VisionPoint;

function wire(root:T.Group,points:XYZ[],color:number,opacity=1){
 const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
 root.add(new T.Line(geometry,new T.LineBasicMaterial({color,transparent:opacity<1,opacity})));
}

function box(root:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
 const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,roughness:.67,emissive:color,emissiveIntensity:.10}));
 mesh.position.set(x,y,z);root.add(mesh);return mesh;
}

function sphere(root:T.Group,position:XYZ,radius:number,color:number){
 const mesh=new T.Mesh(new T.SphereGeometry(radius,16,12),new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.25}));
 mesh.position.set(...position);root.add(mesh);
}

function floor(root:T.Group,xmin:number,xmax:number,zmin:number,zmax:number,y:number){
 box(root,(xmin+xmax)/2,y-.026,(zmin+zmax)/2,xmax-xmin,.052,zmax-zmin,0x23314b);
 for(let i=0;i<=8;i++){
  const x=xmin+(xmax-xmin)*i/8,z=zmin+(zmax-zmin)*i/8;
  wire(root,[[x,y+.004,zmin],[x,y+.004,zmax]],muted,.50);
  wire(root,[[xmin,y+.004,z],[xmax,y+.004,z]],muted,.50);
 }
}

export function buildParallaxLayers(root:T.Group,[observer,reference,selected]:number[]){
 const map=([x,y,z]:XYZ):XYZ=>[x*.38,y*.58,(z-3.8)*.36];
 const eye=map([observer,-.22,0]),back=map([reference,-.22,0]);
 const y=map([0,-.39,0])[1];
 floor(root,-.95,.95,-1.42,1.49,y);
 sphere(root,eye,.054,amber);sphere(root,back,.039,lilac);
 wire(root,[map([-1.2,-.22,0]),map([1.2,-.22,0])],amber,.68);
 for(const [index,{point,color}] of parallaxLandmarks.entries()){
  const at=map(point), paint=Number('0x'+color.slice(1)),height=.72;
  const target:XYZ=[at[0],at[1]+height*.70,at[2]];
  if(index===1){
   for(const dx of [-.13,.13])box(root,at[0]+dx,at[1]+.34,at[2],.054,.68,.11,paint);
   box(root,at[0],at[1]+.70,at[2],.31,.067,.11,paint);
  }else box(root,at[0],at[1]+height/2,at[2],.105,height,.10,paint);
  sphere(root,target,.045,paint);
  wire(root,[eye,target],paint,index===selected?1:.56);
  wire(root,[back,target],muted,.47);
 }
}

export function buildPenroseStaircase(root:T.Group,[turn,count,marks]:number[]){
 const nodes=staircaseNodes(count),foot=.087,risers=new T.Group();
 root.add(risers);
 for(let i=0;i<nodes.length-1;i++){
  const [x,y,z]=nodes[i],[u,v,w]=nodes[i+1];
  const beam=box(risers,(x+u)/2,y-.02,(z+w)/2,Math.hypot(u-x,w-z)+.006,.064,foot,
   [0x9ba6d2,0x7a8abd,0xb09bce,0x859ab7][Math.floor(i/count)]);
  beam.rotation.y=-Math.atan2(w-z,u-x);
  box(risers,u,(y+v)/2-.008,w,foot*.75,v-y+.021,foot*.75,0x7f71aa);
  if(i%count===0)wire(risers,[[x,y+.014,z],[x,y-.16,z]],muted,.76);
 }
 if(marks){
  sphere(risers,nodes[0],.046,aqua);
  sphere(risers,nodes.at(-1)!,.043,amber);
  wire(risers,[nodes[0],nodes.at(-1)!],amber,.73);
 }
 risers.rotation.y=turn*Math.PI/180;
}

const drawFigure=(root:T.Group,x:number,z:number,height:number,color:number,y:number)=>{
 const body=height*.71;
 box(root,x,y+body/2,z,height*.17,body,height*.12,color);
 sphere(root,[x,y+height*.866,z],height*.132,color);
};

export function buildForcedPerspective(root:T.Group,[depth,height,offset]:number[]){
 const {near,far}=forcedPerspective(depth,height,offset);
 const map=([x,y,z]:XYZ):XYZ=>[x*.34,-.58+y*.34,(z-4)*.34];
 floor(root,-.96,1.06,-1.36,1.39,-.58);
 const boundaries=[[-2.8,0],[-2.8,8],[3.05,8],[3.05,0]];
 const corners=(h:number)=>boundaries.map(([x,z])=>map([x,h,z]));
 const bottom=corners(0),top=corners(3.15);
 wire(root,[...bottom,bottom[0]],muted,.84);wire(root,[...top,top[0]],muted,.49);
 for(let i=0;i<4;i++)wire(root,[bottom[i],top[i]],muted,.60);
 const eye=map([offset,perspectiveEyeHeight,0]);
 sphere(root,eye,.049,amber);
 for(const [object,color] of [[near,aqua],[far,lilac]] as const){
  const [x,y,z]=map([object.x,0,object.z]);
  drawFigure(root,x,z,object.height*.34,color,y);
  wire(root,[eye,map([object.x,object.height,object.z])],color,.8);
  wire(root,[eye,map([object.x,0,object.z])],color,.42);
 }
 const [x,y,z]=eye;
 wire(root,[[x,y,z],[x,y,1.5]],amber,.42);
}
