import * as T from 'three';
import {glacierValleyGeometry,volcanoGeometry,glacierFront,glacierYear,moraineProfile,rollParcel,rollStrength,valleyLength,wetlandDay,wetlandProfile,wetlandStage} from '../experiment-framework/combined/earth-history-geometry';

type XYZ = [number,number,number];
const cyan=0x67d8f2,warm=0xffa276,ice=0x6fc6ec,till=0xcf9562;

export function path(root:T.Group,points:XYZ[],color:number,opacity=1) {
 const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
 root.add(new T.Line(geometry,new T.LineBasicMaterial({color,transparent:opacity<1,opacity})));
}
export function material(color:number,opacity=1) {
 return new T.MeshStandardMaterial({color,roughness:.76,side:T.DoubleSide,opacity,
  transparent:opacity<1,depthWrite:opacity===1});
}
export function grid<Paint extends T.Material>(width:number,length:number,at:(u:number,v:number)=>XYZ,paint:Paint){
 const geometry=new T.BufferGeometry(),vertices:number[]=[], indices:number[]=[];
 for(let j=0;j<=length;j++){
  for(let i=0;i<=width;i++){
   vertices.push(...at(i/width,j/length));
   if(i<width&&j<length){
    const a=j*(width+1)+i,b=a+width+1;
    indices.push(a,b,a+1,a+1,b,b+1);
   }
  }
 }
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setIndex(indices);
 geometry.computeVertexNormals();
 return new T.Mesh(geometry,paint);
}

export function buildMantleRolls(root:T.Group,[logRa,cells,clock]:number[]) {
 const strength=rollStrength(logRa);
 const map=(u:number,v:number,z:number):XYZ=>[-1.13+2.26*u,-.7+1.4*v,z];
 const layers=[-.42,0,.42];
 for(const [v,color] of [[0,warm],[1,cyan]]) {
  root.add(grid(1,1,(u,z)=>map(u,v,-.48+.96*z),material(color,.25)));
  path(root,[map(0,v,-.48),map(1,v,-.48),map(1,v,.48),map(0,v,.48),map(0,v,-.48)],color,.82);
 }
 for(const side of [0,1])for(const z of [-.48,.48])path(root,[map(side,0,z),map(side,1,z)],0x68799e,.64);
 const starts=Array.from({length:layers.length*cells*10},(_,i)=>{
  const z=layers[Math.floor(i/(cells*10))];
  const cell=Math.floor(i/10)%cells, local=i%10;
  return [(cell+.15+.7*((local*.618+.17)%1))/cells,.16+.68*((local*.754+.31)%1),z] as XYZ;
 });
 if(strength>0){
  for(let i=0;i<starts.length;i+=5){
   const [u,v,z]=starts[i];
   const points=Array.from({length:40},(_,j)=>{
    const [a,b]=rollParcel(u,v,j*.13,cells,strength);
    return map(a,b,z);
   });
   path(root,points,0xa08bec,.40);
  }
 }
 const geometry=new T.BufferGeometry();
 const positions=new T.BufferAttribute(new Float32Array(starts.length*3),3);
 const colors=new T.BufferAttribute(new Float32Array(starts.length*3),3);
 geometry.setAttribute('position',positions);
 geometry.setAttribute('color',colors);
 const hot=new T.Color(warm),cold=new T.Color(cyan),color=new T.Color();
 root.add(new T.Points(geometry,new T.PointsMaterial({size:4.5,sizeAttenuation:false,vertexColors:true})));
 root.userData.advance=(time:number)=>{
  starts.forEach(([u,v,z],i)=>{
   const [a,b]=rollParcel(u,v,time+clock,cells,strength);
   positions.setXYZ(i,...map(a,b,z));
   color.copy(hot).lerp(cold,b);
   colors.setXYZ(i,color.r,color.g,color.b);
  });
  positions.needsUpdate=true;
  colors.needsUpdate=true;
  geometry.computeBoundingSphere();
 };
}

export function buildMoraineValley(root:T.Group,[pause,age,initial,supply]:number[]) {
 const nx=80,nz=28,horizontal=(u:number)=>-1.23+2.46*u;
 const ground=(u:number,v:number)=>.06-.31*u+.68*Math.abs(2*v-1)**2.5;
 const terrain=grid(nx,nz,(u,v)=>[horizontal(u),ground(u,v),-.91+1.82*v],material(0x737462));
 const colors=new T.BufferAttribute(new Float32Array((nx+1)*(nz+1)*3),3);
 (terrain.material as T.MeshStandardMaterial).color.setHex(0xffffff);
 (terrain.material as T.MeshStandardMaterial).vertexColors=true;
 terrain.geometry.setAttribute('color',colors);
 root.add(terrain);
 const glacier=grid(40,14,(u,v)=>[u,0,v],material(ice,.87));
 root.add(glacier);
 const base=new T.Color(0x625f51),debris=new T.Color(till),tone=new T.Color();
 const sections=terrain.geometry.getAttribute('position'),glacierSections=glacier.geometry.getAttribute('position');
 const crossWidth=(v:number)=>Math.exp(-.65*Math.abs(2*v-1)**4);
 let previous=-1;
 root.userData.advance=(time:number)=>{
  const year=glacierYear(age,time);
  const displayYear=Math.round(year*4)/4;
  if(previous===displayYear)return;
  previous=displayYear;
  const profile=moraineProfile(displayYear,initial,pause,supply);
  const reach=glacierFront(displayYear,initial,pause)/valleyLength;
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const index=j*(nx+1)+i,u=i/nx,v=j/nz,moraine=profile[i][1]*crossWidth(v);
   sections.setY(index,ground(u,v)+moraine*.033);
   tone.copy(base).lerp(debris,Math.min(1,moraine/9));
   colors.setXYZ(index,tone.r,tone.g,tone.b);
  }
  for(let j=0;j<=14;j++)for(let i=0;i<=40;i++){
   const v=.5+((j/14)-.5)*.72,t=i/40,u=t*reach;
   const depth=.48*(1-t)**.65*Math.max(0,1-Math.abs((j/14)*2-1)**3);
   glacierSections.setXYZ(j*41+i,horizontal(u),ground(u,v)+depth+.018,-.91+1.82*v);
  }
  sections.needsUpdate=true;
  colors.needsUpdate=true;
  glacierSections.needsUpdate=true;
  terrain.geometry.computeVertexNormals();
  glacier.geometry.computeVertexNormals();
  terrain.geometry.computeBoundingSphere();
  glacier.geometry.computeBoundingSphere();
 };
}

export function buildWetlandShelf(root:T.Group,[mean,amplitude,shelf,day]:number[]) {
 const profile=wetlandProfile(shelf), world=(x:number,y:number,z:number):XYZ=>[1.40*x,y-.18,z];
 const colors=[0x74816a,0x698653,0x7b8d71,0x615b4d,0x7c795e];
 const sheets:T.Mesh[]=[];
 for(let i=0;i<profile.length-1;i++){
  const [ax,a]=profile[i],[bx,b]=profile[i+1];
  root.add(grid(1,1,(u,v)=>world(ax+(bx-ax)*u,a+(b-a)*u,-.78+1.56*v),material(colors[i])));
  path(root,[world(ax,a,.78),world(bx,b,.78)],0xc8b787,.8);
  const sheet=grid(1,1,(u,v)=>world(ax+(bx-ax)*u,0,-.78+1.56*v),material(0x479fbe,.73));
  sheets.push(sheet);
  root.add(sheet);
 }
 const stageGaugePositions=[-.19,.46];
 for(const x of stageGaugePositions){
  path(root,[world(x,-.14,.41),world(x,.79,.41)],0xcac89e,.85);
  for(let y=0;y<.8;y+=.12)path(root,[world(x-.035,y,.41),world(x+.035,y,.41)],0xcac89e,.7);
 }
 const grass:T.Vector3[]=[];
 for(let i=0;i<60;i++){
  const x=-.47+.47*((i*.618)%1),z=-.71+1.42*((i*.754+.22)%1);
  grass.push(new T.Vector3(...world(x,shelf,z)),new T.Vector3(...world(x+.016,shelf+.07+(i%4)*.022,z)));
 }
 root.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(grass),new T.LineBasicMaterial({color:0xb8c283})));
 root.userData.advance=(time:number)=>{
  const level=wetlandStage(wetlandDay(day,time),mean,amplitude);
  sheets.forEach((sheet,i)=>{
   const [ax,a]=profile[i],[bx,b]=profile[i+1];
   sheet.visible=a<level||b<level;
   if(!sheet.visible)return;
   const cut=a===b?ax:ax+(bx-ax)*(level-a)/(b-a);
   const left=a<level?ax:cut,right=b<level?bx:cut;
   const attr=sheet.geometry.getAttribute('position');
   for(let vertex=0;vertex<4;vertex++){
    attr.setXYZ(vertex,...world(vertex%2===0?left:right,level,vertex<2?-.78:.78));
   }
   attr.needsUpdate=true;
   sheet.geometry.computeBoundingSphere();
  });
 };
}


function stain(mesh:T.Mesh, sample:(x:number,y:number,z:number)=>T.Color){
 const position=mesh.geometry.getAttribute('position'), colors:number[]=[];
 for(let i=0;i<position.count;i++){
  const tint=sample(position.getX(i),position.getY(i),position.getZ(i));
  colors.push(tint.r,tint.g,tint.b);
 }
 mesh.geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 if(mesh.material instanceof T.MeshStandardMaterial) mesh.material.vertexColors=true;
}

export function buildVolcano(root:T.Group,[kind,multiplier,azimuth,elevation]:number[]){
 const form=volcanoGeometry(kind,multiplier), span=Math.max(form.radius,form.height*1.55);
 const ground=-.61, lava=new T.Color(0x936d5c), ash=new T.Color(0x393640);
 const cone=grid(128,58,(u,v)=>{
  const angle=u*Math.PI*2, radius=v*form.radius, fitted=1.28*radius/span;
  return [fitted*Math.cos(angle),ground+1.28*form.elevation(radius)/span,fitted*Math.sin(angle)];
 },material(0xffffff));
 stain(cone,(x,y,z)=>{
  const angle=Math.atan2(z,x), r=Math.hypot(x,z);
  const variation=.44+.24*Math.sin(r*35+2.5*Math.sin(angle*5))+.14*Math.cos(angle*18+r*24);
  return ash.clone().lerp(lava,variation).multiplyScalar(.87+.13*Math.sin(x*95+z*65+y*222));
 });
 root.add(cone);
 root.rotation.y=azimuth*Math.PI/180;
 root.rotation.x=(elevation-34)*Math.PI/540;
}

export function buildGlacialValley(root:T.Group,[progress,width,view]:number[]){
 const {fraction,current}=glacierValleyGeometry(progress,width);
 const earth=(x:number,z:number)=>-.43+.82*current(x)+.038*Math.sin(6*z+2*x)*Math.abs(x);
 const land=grid(100,68,(u,v)=>{
  const x=2*u-1,z=2*(v-.5);
  return [x,earth(x,z),z];
 },material(0xffffff));
 const dark=new T.Color(0x5d5152),light=new T.Color(0xa79a89),snow=new T.Color(0xd3dfe3);
 stain(land,(x,y,z)=>{
  const stratum=.49+.22*Math.sin(y*77+z*7)+.16*Math.sin(x*86+z*111);
  const tone=dark.clone().lerp(light,stratum);
  return y>.05+.08*Math.sin(z*11+x*4)?tone.lerp(snow,.74):tone;
 });
 root.add(land);
 if(fraction>0){
  const glacier=grid(35,66,(u,v)=>{
   const taper=.73+.27*Math.sin(Math.PI*v);
   const x=(2*u-1)*width*.35*fraction*taper,z=2*(v-.5);
   const thickness=.11*fraction*Math.sin(Math.PI*u)**.48;
   return [x,earth(x,z)+thickness+.004,z];
  },material(0xffffff));
  const frozen=new T.Color(0x6eaabb), crevasse=new T.Color(0xe3f2f1);
  stain(glacier,(x,y,z)=>frozen.clone().lerp(crevasse,.44+.28*Math.sin(z*95+x*47+y*29)));
  root.add(glacier);
 }
 root.rotation.y=(view-34)*Math.PI/180;
}
