import * as T from 'three';
import {canopyLight,canopyPlotRadius,canopyYear,gapRadius,radarBeamHeight,radarBeamWidth,radarMaxRange,seedlingHeights} from '../experiment-framework/combined/field-process-geometry';
import {tornadoDuration,tornadoParticle} from '../experiment-framework/combined/weather-vortex-geometry';
import {grid,material,path} from './earth-history-views';

type XYZ=[number,number,number];
const cyan=0x70cdf4,gold=0xffc27a,green=0x75cca3,violet=0xad95f7;
const tau=2*Math.PI;
const ring=(radius:number,height:number)=>Array.from({length:81},(_,i):XYZ=>{
 const angle=tau*i/80;
 return [radius*Math.cos(angle),height,radius*Math.sin(angle)];
});

function landmark(root:T.Group,position:XYZ,color:number,size=.047){
 const mesh=new T.Mesh(new T.SphereGeometry(size,18,12),
  new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35,roughness:.55}));
 mesh.position.set(...position);
 root.add(mesh);
 return mesh;
}

export function buildRadarBeam(root:T.Group,[range,tilt,k,target,site]:number[]) {
 const half=radarBeamWidth/2,rad=Math.PI/180;
 const x=(s:number)=>-1.28+2.56*s/radarMaxRange,y=(h:number)=>-.65+.053*h;
 const beam=(s:number,angle:number):XYZ=>[
  x(s),y(radarBeamHeight(s,tilt+Math.sin(angle)*half,k,site)),
  .0048*s*Math.sin(half*rad)*Math.cos(angle)*20
 ];
 root.add(grid(1,1,(u,v)=>[x(u*radarMaxRange),y(0),-.78+1.56*v],material(0x35424f,.84)));
 for(let s=0;s<=radarMaxRange;s+=40)path(root,[[x(s),y(.02),-.78],[x(s),y(.02),.78]],0x8b9cb3,.42);
 root.add(grid(65,32,(u,v)=>beam(u*radarMaxRange,v*tau),material(0x4386bc,.30)));
 root.add(grid(1,1,(u,v)=>[x(u*radarMaxRange),y(target),-.70+1.4*v],material(gold,.17)));
 path(root,Array.from({length:73},(_,i):XYZ=>[x(i*radarMaxRange/72),y(radarBeamHeight(i*radarMaxRange/72,tilt,k,site)),0]),cyan);
 for(const s of [range,radarMaxRange])path(root,Array.from({length:65},(_,i)=>beam(s,tau*i/64)),cyan,.8);
 const h=radarBeamHeight(range,tilt,k,site);
 path(root,[[x(range),y(0),0],[x(range),y(Math.max(h,target)),0]],0xd9e6fc,.67);
 landmark(root,[x(0),y(site),0],0xd9e6fc,.065);
 landmark(root,[x(range),y(h),0],cyan);
 landmark(root,[x(range),y(target),0],gold,.040);
}

export function buildCanopyGap(root:T.Group,[initial,closure,age,probe]:number[]) {
 const unit=.056, extent=canopyPlotRadius*2;
 const terrain=grid(38,38,(u,v)=>[unit*(extent*u-canopyPlotRadius),-.52,unit*(extent*v-canopyPlotRadius)],material(0xffffff));
 const terrainColor=new T.BufferAttribute(new Float32Array(39*39*3),3);
 terrain.material.vertexColors=true;
 terrain.geometry.setAttribute('color',terrainColor);
 root.add(terrain);
 const pos=terrain.geometry.getAttribute('position');
 const treeLocations=Array.from({length:54},(_,i)=>{
  const theta=tau*((i*.61803398875)%1),r=initial+1+Math.sqrt((i+.5)/54)*(23-initial);
  return [r*Math.cos(theta),r*Math.sin(theta)];
 }).filter(([x,z])=>Math.abs(x)<20.5&&Math.abs(z)<20.5);
 const limbs=new T.InstancedMesh(new T.CylinderGeometry(.020,.033,1,6),material(0x776347),treeLocations.length);
 const crowns=new T.InstancedMesh(new T.SphereGeometry(.16,10,7),material(0x4b8c69,.78),treeLocations.length);
 const tmp=new T.Object3D();
 treeLocations.forEach(([x,z],i)=>{
  const y=.64+.21*Math.sin(i*2.6);
  tmp.position.set(x*unit,-.52+y*.5,z*unit);
  tmp.scale.set(1,y,1);tmp.updateMatrix();limbs.setMatrixAt(i,tmp.matrix);
  tmp.position.y=-.52+y;tmp.scale.set(1+.3*Math.sin(i*1.5),.68,1);
  tmp.updateMatrix();crowns.setMatrixAt(i,tmp.matrix);
 });
 root.add(limbs,crowns);
 path(root,ring(initial*unit,-.509),0x779e8d,.7);
 const rimGeometry=new T.BufferGeometry().setFromPoints(ring(unit,-.504).map(point=>new T.Vector3(...point)));
 const rim=new T.Line(rimGeometry,new T.LineBasicMaterial({color:gold}));
 root.add(rim);
 const seedlingGeometry=new T.CylinderGeometry(.022,.034,1,8);
 const sun=new T.Mesh(seedlingGeometry,material(gold)),shade=new T.Mesh(seedlingGeometry,material(green));
 root.add(sun,shade);
 landmark(root,[probe*unit,-.49,0],0xf3f4ff,.038);
 const dark=new T.Color(0x324a3a), bright=new T.Color(0xe5ad5f), color=new T.Color();
 let last=-1;
 root.userData.advance=(time:number)=>{
  const year=Math.round(canopyYear(age,time)*8)/8;
  if(last===year)return;
  last=year;
  const currentRadius=gapRadius(initial,closure,year)*unit;
  rim.scale.set(currentRadius,1,currentRadius);
  for(let i=0;i<pos.count;i++){
   const distance=Math.hypot(pos.getX(i)/unit,pos.getZ(i)/unit);
   color.copy(dark).lerp(bright,canopyLight(distance,initial,closure,year));
   terrainColor.setXYZ(i,color.r,color.g,color.b);
  }
  terrainColor.needsUpdate=true;
  seedlingHeights(probe,initial,closure,year).forEach((h,i)=>{
   const tree=i===0?sun:shade, size=h*.075;
   tree.scale.set(1,size,1);
   tree.position.set(probe*unit,-.52+size*.5,(i===0?-1:1)*.076);
  });
 };
}

export function buildRankineVortex(root:T.Group,[core,peak,probe,sense]:number[]) {
 const base=-.68, direction=sense===0?1:-1;
 root.add(grid(1,1,(u,v)=>[-1+2*u,base,-1+2*v],material(0x283c57,.75)));
 for(const r of [core,150,300,450,600])path(root,ring(r/600,base+.007),r===core?gold:0x66829f,.83);
 for(const y of [-.37,-.02,.33,.66])path(root,ring(core/600,y),gold,.62);
 path(root,[[0,base,0],[0,.74,0]],0xf8e3ca,.55);
 const coreShape=new T.Mesh(new T.CylinderGeometry(core/600,core/600,1.34,36,1,true),material(gold,.099));
 coreShape.position.y=base+.67;
 root.add(coreShape);
 if(probe>0)path(root,ring(probe/600,-.17),violet,.86);
 const marker=landmark(root,[probe/600,-.17,0],violet,.047);
 const seeds=Array.from({length:140},(_,i)=>{
  const radius=8+578*Math.sqrt((i+.5)/140);
  return {radius,phase:tau*((i*.61803399)%1),height:base+.07+1.20*((i*.754877666)%1)};
 });
 const geometry=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(seeds.length*3),3);
 const colors=new T.BufferAttribute(new Float32Array(seeds.length*3),3);
 geometry.setAttribute('position',positions);geometry.setAttribute('color',colors);
 seeds.forEach(({radius},i)=>{
  const c=new T.Color(radius<core?gold:cyan);
  colors.setXYZ(i,c.r,c.g,c.b);
 });
 const cloud=new T.Points(geometry,new T.PointsMaterial({size:4.2,sizeAttenuation:false,vertexColors:true}));
 root.add(cloud);
 root.userData.advance=(time:number)=>{
  const t=time*tornadoDuration;
  seeds.forEach(({radius,phase,height},i)=>positions.setXYZ(i,...tornadoParticle(radius,core,peak,t,phase,direction,height)));
  marker.position.set(...tornadoParticle(probe,core,peak,t,0,direction,-.17));
  positions.needsUpdate=true;
  geometry.computeBoundingSphere();
 };
}
