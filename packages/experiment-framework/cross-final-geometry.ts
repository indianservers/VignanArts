import {D,L,M,P,cyan,gold,model,rad,select,violet,white,type Model,type Point,type XYZ} from './combined/tools';

export const crossFinalGeometry:Record<string,Model>={};
const add=(i:number,...args:Parameters<typeof model>)=>crossFinalGeometry['cross.'+i]=model(...args);
const tau=2*Math.PI,dim='#65809b',mint='#79dfbb',panel='#233751';
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const polygon=(points:Point[],fill:string,edge=fill)=>({...L([...points,points[0]],edge,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.4);

export const earthMu=398600.4418,initialOrbit=6778;
export function transferOrbit(target:number,isp:number,dry:number){
 const a=(initialOrbit+target)/2,e=(target-initialOrbit)/(target+initialOrbit);
 const burnA=Math.abs(Math.sqrt(earthMu*(2/initialOrbit-1/a))-Math.sqrt(earthMu/initialOrbit));
 const burnB=Math.abs(Math.sqrt(earthMu/target)-Math.sqrt(earthMu*(2/target-1/a)));
 const total=burnA+burnB,transferTime=Math.PI*Math.sqrt(a**3/earthMu);
 const point=(progress:number):XYZ=>{
  const m=progress*Math.PI;
  let E=m;
  for(let i=0;i<8;i++)E-=(E-e*Math.sin(E)-m)/(1-e*Math.cos(E));
  return [a*(Math.cos(E)-e),0,a*Math.sqrt(1-e*e)*Math.sin(E)];
 };
 return {a,e,burnA,burnB,total,transferTime,propellant:dry*Math.expm1(1000*total/(isp*9.80665)),point};
}
add(6,[
 P('Target orbit radius',6600,44000,2,18500,'km'),P('Specific impulse',180,470,5,320,'s'),
 P('Final spacecraft mass',200,3000,25,1000,'kg'),P('Coast progress',0,100,1,31,'%')
],String.raw`\Delta v=\sum_i|v_{{\rm after},i}-v_{{\rm before},i}|,\quad m_p=m_f(e^{\Delta v/(g_0 I_{sp})}-1)`,
 'Move the target circular orbit, then scrub the transfer between its two tangential burns. The two impulses add to the delta-v budget. Changing specific impulse alters the propellant budget while the ideal two-body track stays fixed.',
 ([target,isp,dry,progress],time)=>{
  const m=transferOrbit(target,isp,dry),fraction=Math.min(1,progress/100+time*.055),scale=.52/Math.max(target,initialOrbit),center:Point=[-.26,.075];
  const at=([x,,z]:XYZ):Point=>[center[0]+x*scale,center[1]+z*scale];
  const orbit=(r:number)=>path(100,u=>at([r*Math.cos(tau*u),0,r*Math.sin(tau*u)]));
  const h=rail('target orbit radius',0,target,6600,44000);
  const bar=(burn:number,y:number,color:string)=>L([[.34,y],[.34+.44*burn/2.6,y]],color,6);
  return {lines:[polygon(orbit(6378),'#28517b'),L(orbit(initialOrbit),dim,1.5),L(orbit(target),violet,2.3),
    L(path(110,u=>at(m.point(u))),gold,2.7),bar(m.burnA,.34,cyan),bar(m.burnB,.03,mint),track(h)],
   dots:[D(...at(m.point(0)),5,cyan),D(...at(m.point(1)),5,mint),D(...at(m.point(fraction)),5,gold),D(...h.at,5,gold),
    label(-.83,.86,'Coplanar transfer'),label(.33,.55,'Departure burn',cyan),label(.33,.15,'Arrival burn',mint)],
   handles:[h],metrics:[M('Departure delta-v',m.burnA,'km/s'),M('Arrival delta-v',m.burnB,'km/s'),
    M('Coast time',m.transferTime/3600,'h'),M('Propellant mass',m.propellant,'kg')],
   data:[{label:'Orbital radius (km) by coast time (h)',points:path(100,u=>[u*m.transferTime/3600,Math.hypot(...m.point(u))])}]};
 });

const segments:Point[][]=[
 [[-.60,-.42],[-.43,-.42],[-.43,.05],[-.60,.05]],
 [[-.60,.05],[-.43,.05],[-.32,.22],[-.46,.31]],
 [[-.46,.31],[-.32,.22],[0,.35],[0,.54]],
 [[0,.54],[0,.35],[.32,.22],[.46,.31]],
 [[.46,.31],[.32,.22],[.43,.05],[.60,.05]],
 [[.43,.05],[.60,.05],[.60,-.42],[.43,-.42]]
];
export function installationPieces(spread:number,misalign:number){
 return segments.map((shape,i)=>{
  const z=1.51+spread*(i%2?.58:-.37)+(i-2.5)*.075;
  return shape.map(([x,y]):XYZ=>[x*z+(i===3?misalign:0),y*z,z]);
 });
}
const projection=([x,y,z]:XYZ,eye:number):Point=>[(x-eye)/z,y/z];
add(11,[
 P('Observer position',-.72,.72,.01,.18),P('Depth separation',.05,.86,.01,.56),
 P('Move one arch piece',-.38,.38,.01,.09),select('Evidence',['Projected installation','Projection and depth view'],1)
],String.raw`u=(X-X_e)/Z,\quad v=Y/Z`,
 'Slide the viewing point until the separated pieces read as a single arch. Move one piece to break its joint, then use the depth view to see why the other seams can match even when the pieces do not touch.',
 ([eye,spread,misalign,show])=>{
  const pieces=installationPieces(spread,misalign),projected=pieces.map(p=>p.map(q=>projection(q,eye)));
  const colors=['#77d3de','#599bbf','#b2a3db','#e2aa77','#75d4bc','#78a6cd'];
  const at=([x,y]:Point):Point=>[(show?-.34:0)+x*(show?.62:.91),.16+y*.79];
  const seams:[[number,number],[number,number]][]=[[[0,3],[1,0]],[[1,3],[2,0]],[[2,3],[3,0]],[[3,3],[4,0]],[[4,2],[5,0]]];
  const separation=seams.map(([[a,b],[c,d]])=>Math.hypot(projected[a][b][0]-projected[c][d][0],projected[a][b][1]-projected[c][d][1]));
  const top=([x,,z]:XYZ):Point=>[.53+x*.21,-.49+z*.35],h=rail('observer position',0,eye,-.72,.72);
  return {lines:[rect(show?-.85:-.82,-.51,show?1.00:1.65,1.24,panel),
    ...projected.map((points,i)=>polygon(points.map(at),colors[i],white)),
    ...(show?pieces.map((p,i)=>L(p.map(top),colors[i],3)):[]),track(h)],
   dots:[D(...h.at,5,gold),label(-.82,.86,'View through the aperture'),...(show?[label(.29,.86,'Plan depth'),D(...top([eye,0,0]),5,gold)]:[])],
   handles:[h],metrics:[M('Largest projected seam',Math.max(...separation)),M('Observer shift',eye)],
   data:[{label:'Projected seam separation by joint',points:separation.map((x,i)=>[i+1,x])}]};
 });

export function navigationDrift(altitude:number,reference:number){
 const r=6378+altitude,ref=reference?r:6378,c=299792.458;
 const potential=earthMu*(1/ref-1/r)/(c*c),speed=-(earthMu/r-(reference?earthMu/ref:0))/(2*c*c);
 return {potential,speed,net:potential+speed};
}
add(12,[
 P('Satellite altitude',250,35786,1,20200,'km'),P('Time since synchronization',0,36,.25,24,'h'),
 select('Compare with',['Stationary surface clock','Matching circular-orbit clock']),
 select('Corrections',['Both terms','Gravitational only','Velocity only'])
],String.raw`\Delta\dot\tau\simeq\Delta\Phi/c^2-\Delta v^2/(2c^2)`,
 'Synchronize two ideal clocks and advance them together. Compare the positive gravitational term with the velocity term for a circular Earth orbit. The surface reference is stationary and the model omits Earth rotation and transmission time.',
 ([altitude,elapsed,reference,mode])=>{
  const drift=navigationDrift(altitude,reference),factor=elapsed*3600*1e6;
  const gravity=mode===2?0:drift.potential*factor,speed=mode===1?0:drift.speed*factor,total=gravity+speed;
  const h=rail('time since synchronization',1,elapsed,0,36),scale=Math.max(52,Math.abs(gravity),Math.abs(speed),Math.abs(total));
  const faces=[[-.52,.22],[.40,.22]],colors=[cyan,gold],nudge=(phase:number)=>Math.PI/2-phase;
  const face=(cx:number,cy:number,phase:number,i:number)=>{
   const at=(a:number,r:number):Point=>[cx+r*Math.cos(a),cy+r*Math.sin(a)];
   return [polygon(path(64,u=>at(u*tau,.275)),panel,colors[i]),
    ...Array.from({length:12},(_,j)=>L([at(j*tau/12,.23),at(j*tau/12,.26)],dim,1)),
    L([[cx,cy],at(nudge(phase),.21)],colors[i],2.8)];
  };
  const bar=(y:number,value:number,color:string)=>L([[-.10,y],[-.10+(value/scale)*.57,y]],color,5);
  return {lines:[...faces.flatMap(([x,y],i)=>face(x,y,i?total/scale*1.2:0,i)),
    bar(-.33,gravity,mint),bar(-.48,speed,violet),bar(-.62,total,gold),L([[-.10,-.70],[-.10,-.25]],dim),track(h)],
   dots:[D(...h.at,5,gold),label(-.81,.79,'Reference clock',cyan),label(.12,.79,'Orbit clock',gold),
    label(-.79,-.34,'Gravity',mint),label(-.79,-.49,'Velocity',violet),label(-.79,-.64,'Combined',gold)],
   handles:[h],metrics:[M('Gravity contribution',gravity,'μs'),M('Velocity contribution',speed,'μs'),M('Displayed clock difference',total,'μs')],
   data:[{label:'Combined clock difference (μs) by elapsed hour',points:path(72,u=>[36*u,36*u*3600*1e6*(mode===0?drift.net:mode===1?drift.potential:drift.speed)])}]};
 });

const phiClamp=(x:number)=>Math.acos(clamp(x,-1,1));
const sphere=(u:number,v:number):XYZ=>[Math.cos(v)*Math.cos(u),Math.sin(v),Math.cos(v)*Math.sin(u)];
const torus=(u:number,v:number):XYZ=>[(.82+.31*Math.cos(v))*Math.cos(u),.31*Math.sin(v),(.82+.31*Math.cos(v))*Math.sin(u)];
const norm=(p:XYZ)=>Math.hypot(...p);
const dot=(a:XYZ,b:XYZ)=>a.reduce((s,e,i)=>s+e*b[i],0);
const dist=(a:XYZ,b:XYZ)=>norm(a.map((v,i)=>v-b[i]) as XYZ);
const wrapped=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function geometryGeodesic(kind:number,targetLon:number,targetLat:number,refinement:number){
 let a:Point=[-.78,.42],b:Point=[targetLon*rad,(kind?180/72:1)*targetLat*rad];
 const coord=kind?torus:sphere;
 let route:XYZ[]=[],length=0;
 if(!kind){
  const start=sphere(...a),end=sphere(...b),d=dot(start,end),angle=phiClamp(d),raw=end.map((v,i)=>v-start[i]*d) as XYZ;
  const onAxis=Math.abs(start[1])>.8?[0,0,1]:[0,1,0];
  const tangent=(norm(raw)>1e-9?raw:onAxis.map((v,i)=>v-dot(onAxis as XYZ,start)*start[i])) as XYZ;
  const n=norm(tangent);
  route=Array.from({length:91},(_,i)=>start.map((v,j)=>v*Math.cos(angle*i/90)+tangent[j]/n*Math.sin(angle*i/90)) as XYZ);
  length=angle;
 }else{
  const uCount=refinement*3,vCount=refinement*2,size=uCount*vCount;
  const index=(u:number,v:number)=>((v+vCount)%vCount)*uCount+(u+uCount)%uCount;
  const nearest=([u,v]:Point)=>index(Math.round(u/tau*uCount),Math.round(v/tau*vCount));
  const p=Array.from({length:size},(_,i)=>torus(tau*(i%uCount)/uCount,tau*Math.floor(i/uCount)/vCount));
  const start=nearest(a),end=nearest(b),done=new Uint8Array(size),distance=p.map(()=>Infinity),parent=p.map(()=>-1);
  const angles=(i:number):Point=>[tau*(i%uCount)/uCount,tau*Math.floor(i/uCount)/vCount];
  a=angles(start);b=angles(end);
  distance[start]=0;
  for(let count=0;count<size;count++){
   let i=-1,best=Infinity;
   for(let j=0;j<size;j++)if(!done[j]&&distance[j]<best){best=distance[j];i=j;}
   if(i<0||i===end)break;
   done[i]=1;
   const x=i%uCount,y=Math.floor(i/uCount);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    const j=index(x+dx,y+dy),test=best+dist(p[i],p[j]);
    if(!done[j]&&test<distance[j]){parent[j]=i;distance[j]=test;}
   }
  }
  for(let i=end;i>=0;i=parent[i])route.unshift(p[i]);
  length=distance[end];
 }
 const reference=Array.from({length:91},(_,i)=>coord(a[0]+wrapped(b[0]-a[0])*i/90,a[1]+wrapped(b[1]-a[1])*i/90));
 const map=([x,y,z]:XYZ):Point=>kind?[Math.atan2(z,x),Math.atan2(y,Math.hypot(x,z)-.82)]:[Math.atan2(z,x),Math.asin(clamp(y,-1,1))];
 return {route,reference,length,map,referenceLength:reference.slice(1).reduce((s,p,i)=>s+dist(reference[i],p),0)};
}
add(13,[
 select('Surface',['Unit sphere','Torus mesh']),P('Finish longitude',-180,180,1,101,'°'),P('Finish latitude / tube angle control',-72,72,1,31,'°'),
 P('Torus mesh refinement',6,15,1,9)
],String.raw`s_{\rm sphere}=\arccos(a\cdot b),\quad s_{\rm mesh}\approx\min_{\cal P}\sum_i\|x_i-x_{i+1}\|`,
 'Move the finish marker and compare the shortest path on the sphere with its flat map trace. The torus uses a shortest path over periodic mesh edges and snaps endpoints to mesh vertices. Increase mesh refinement to inspect sensitivity to that discretization.',
 ([kind,lon,lat,refine])=>{
  const g=geometryGeodesic(kind,lon,lat,refine),p=(u:number,v:number):Point=>[u*.237,v*(kind?.193:.38)+.045];
  const spans=(world:XYZ[])=>world.map(g.map).slice(1).flatMap((b,i)=>{
   const a=g.map(world[i]);return Math.abs(a[0]-b[0])>Math.PI||Math.abs(a[1]-b[1])>Math.PI?[]:[[p(...a),p(...b)] as [Point,Point]];
  });
  const h=rail('finish longitude',1,lon,-180,180),latitudeLimit=kind?Math.PI:Math.PI/2;
  return {lines:[rect(-.75,-.56,1.50,1.21,panel),
    ...Array.from({length:7},(_,i)=>L([p(-Math.PI,latitudeLimit*(i/3-1)),p(Math.PI,latitudeLimit*(i/3-1))],dim,.7)),
    ...Array.from({length:7},(_,i)=>L([p(-Math.PI+i*Math.PI/3,-latitudeLimit),p(-Math.PI+i*Math.PI/3,latitudeLimit)],dim,.7)),
    ...spans(g.reference).map(l=>L(l,violet,1.65)),...spans(g.route).map(l=>L(l,gold,3.2)),track(h)],
   dots:[D(...p(...g.map(g.route[0])),5,cyan),D(...p(...g.map(g.route.at(-1)!)),5,gold),D(...h.at,5,gold),
    label(-.79,.83,'Angular map with wrapped edges'),label(-.80,-.66,'Gold · computed path',gold)],
   handles:[h],metrics:[M('Computed path length',g.length),M('Straight angular-route length',g.referenceLength)],
   data:[{label:'Computed route in wrapped angular coordinates (rad)',points:g.route.map(g.map)}]};
 });
