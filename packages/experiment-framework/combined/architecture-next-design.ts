import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,surface,violet,white,type Bank,type Point,type XYZ} from './tools';

export const architectureNextDesign:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureNextDesign,name,model(...args));
const tau=2*Math.PI, dim='#546984', navy='#22344f', mint='#78e2bc', coral='#ff9b88';
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1.15),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const rail=(label:string,index:number,v:number,min:number,max:number,y=-.79)=>({
 label,parameter:index,at:[-.76+1.52*(v-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.4);
const distance=(a:Point,b:Point)=>Math.hypot(b[0]-a[0],b[1]-a[1]);

const bars:[number,number][]=[[0,1],[1,2],[3,4],[0,3],[3,1],[1,4],[4,2]];
const unit=(a:Point,b:Point):Point=>[(b[0]-a[0])/distance(a,b),(b[1]-a[1])/distance(a,b)];
function solve(equations:number[][]){
 const n=equations.length,m=equations.map(row=>row.slice());
 for(let i=0;i<n;i++){
  let pivot=i;
  for(let j=i+1;j<n;j++)if(Math.abs(m[j][i])>Math.abs(m[pivot][i]))pivot=j;
  [m[i],m[pivot]]=[m[pivot],m[i]];
  const factor=m[i][i];
  for(let j=i;j<=n;j++)m[i][j]/=factor;
  for(let k=0;k<n;k++)if(k!==i){
   const q=m[k][i];
   for(let j=i;j<=n;j++)m[k][j]-=q*m[i][j];
  }
 }
 return m.map(row=>row[n]);
}
export function trussEquilibrium(span:number,rise:number,force:number,loadJoint:number){
 const nodes:Point[]=[[0,0],[span/2,0],[span,0],[span/4,rise],[3*span/4,rise]];
 const equations=Array.from({length:10},()=>Array<number>(11).fill(0));
 bars.forEach(([i,j],k)=>{
  const [x,y]=unit(nodes[i],nodes[j]);
  equations[2*i][k]=x;equations[2*i+1][k]=y;
  equations[2*j][k]=-x;equations[2*j+1][k]=-y;
 });
 equations[0][7]=equations[1][8]=equations[5][9]=1;
 equations[2*loadJoint+1][10]=force;
 const result=solve(equations),residual=Math.max(...equations.map(row=>Math.abs(row.slice(0,10).reduce((s,x,i)=>s+x*result[i],0)-row[10])));
 return {nodes,result,residual};
}
add('Truss Force Diagram',[
 P('Downward joint load',0,50,1,24,'kN'),select('Loaded joint',['Left upper','Center lower','Right upper'],1),
 P('Truss rise',1.1,4.3,.05,2.40,'m'),P('Member to inspect',1,7,1,4)
],String.raw`\sum F_x=0,\quad\sum F_y=0\quad\text{at every free pin joint}`,
 'Move the load between joints and trace the load path through a pin-jointed truss. Cyan marks tension and coral marks compression. The diagram resolves seven axial member forces and three support reactions. It omits bending, connection flexibility, and member capacity.',
 ([force,where,rise,selected])=>{
  const loadJoint=[3,1,4][where],{nodes,result,residual}=trussEquilibrium(10,rise,force,loadJoint),at=([x,y]:Point):Point=>[-.79+x*.157,-.10+y*.148];
  const tip=at(nodes[loadJoint]),h=rail('member to inspect',3,selected,1,7);
  const max=Math.max(1,...result.slice(0,7).map(Math.abs));
  return {lines:[...bars.map(([a,b],i)=>L([at(nodes[a]),at(nodes[b])],result[i]>1e-8?cyan:result[i]<-1e-8?coral:dim,i===selected-1?6:2+3*Math.abs(result[i])/max)),
    ...(force?arrow([tip[0],tip[1]+.20],tip,gold):[]),...([0,2] as const).flatMap((j,i)=>{
     const [x,y]=at(nodes[j]);return result[i+8]===0?[]:arrow([x,y-.19],[x,y-.017],mint);
    }),L([[-.66,-.48],[.65,-.48]],dim),...result.slice(0,7).map((f,i)=>L([[-.60+i*.20,-.48],[-.60+i*.20,-.48+f/max*.13]],f>=0?cyan:coral,i===selected-1?7:4)),track(h)],
   dots:[...nodes.map(n=>D(...at(n),5,white)),D(...h.at,5,gold),mark(-.79,.84,'Pin-jointed elevation'),mark(-.79,-.39,'Signed member forces')],
   handles:[h],metrics:[M('Selected member force',result[selected-1],'kN'),M('Left vertical reaction',result[8],'kN'),M('Right vertical reaction',result[9],'kN'),M('Largest force residual',residual,'kN')],
   data:[{label:'Axial force by member (kN)',points:result.slice(0,7).map((p,i)=>[i+1,p])}]};
 });

function shellOffset(mm:number,load:number){return mm/1000/(1-load);}
export function shellSurface([radius,height,mm,load]:number[]){
 return surface(48,22,(u,v)=>{
  const angle=tau*u,r=radius+4*shellOffset(mm,load)*Math.cos(5*angle)*Math.sin(Math.PI*v);
  return [r*Math.cos(angle),height*v,r*Math.sin(angle)];
 });
}
add('Shell Buckling',[
 P('Cylinder radius',.65,1.8,.05,1.20,'m'),P('Cylinder height',1.6,4.5,.1,2.8,'m'),P('Initial mode imperfection',0,6,.10,2.6,'mm'),
 P('Normalized axial load',0,.94,.01,.77)
],String.raw`a/a_0=(1-N/N_{\mathrm{lin}})^{-1}`,
 'Add a small five-lobed imperfection to a cylindrical shell, then approach the model’s linear bifurcation load. Compare the circular reference rings with the amplified mode. This one-mode response uses a prescribed reference load and magnifies the displayed displacement fourfold.',
 (values)=>{
  const [radius,height,mm,load]=values,mesh=shellSurface(values),scale=1.56/Math.max(2*radius,height),
   at=([x,y,z]:XYZ):Point=>[-.37+(x+.31*z)*scale*.55,.04+(y-height/2+.32*z)*scale*.83];
  const h=rail('normalized axial load',3,load,0,.94);
  const point=(p:number,a:number):Point=>[.20+.61*p/.94,-.54+.98*a/Math.max(1,1000*shellOffset(mm,.94))];
  return {lines:[...Array.from({length:12},(_,i)=>L(mesh.vertices.slice(i*98,i*98+49).map(at),i===5?coral:cyan,i===5?2.4:1)),
    ...Array.from({length:16},(_,i)=>L(Array.from({length:23},(_,j)=>at(mesh.vertices[j*49+i*3])),dim,.8)),
    ...[0,height].map(y=>L(path(60,u=>at([radius*Math.cos(tau*u),y,radius*Math.sin(tau*u)])),white)),
    L(path(100,u=>point(.94*u,1000*shellOffset(mm,.94*u))),violet,2.6),L([point(0,0),point(.94,0)],dim),track(h)],
   dots:[D(...point(load,1000*shellOffset(mm,load)),5,gold),D(...h.at,5,gold),mark(-.82,.86,'Imperfection mode'),mark(.18,.86,'Mode amplitude',violet)],
   handles:[h],metrics:[M('Initial imperfection',mm,'mm'),M('Mode amplification',1/(1-load),'×'),M('Mode amplitude',1000*shellOffset(mm,load),'mm')],
   data:[{label:'Mode amplitude (mm) by normalized load',points:path(100,u=>[.94*u,1000*shellOffset(mm,.94*u)])}]};
 });

const windowWidth=2.9,windowSill=.80,windowHead=2.45;
const windowCorners:XYZ[]=[[-1.45,.80,0],[1.45,.80,0],[1.45,2.45,0],[-1.45,2.45,0]];
const roomPlan:Point[]=[[-2,0],[2,0],[2,6],[-2,6]];
function clipPlan(points:Point[],axis:0|1,limit:number,sign:number){
 return points.flatMap((a,i)=>{
  const b=points[(i+1)%points.length],inA=sign*(a[axis]-limit)>=0,inB=sign*(b[axis]-limit)>=0;
  if(inA===inB)return inA?[a]:[];
  const t=(limit-a[axis])/(b[axis]-a[axis]),cross:Point=[mix(a[0],b[0],t),mix(a[1],b[1],t)];
  return inA?[a,cross]:[cross];
 });
}
function skyFactor(x:number,z:number,height:number,width:number,transmission:number){
 const n=18,m=10,dx=width/n,dy=(windowHead-windowSill)/m;
 let f=0,omega=0;
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  const sx=(i+.5)*dx-width/2-x,sy=windowSill+(j+.5)*dy-height,r2=sx*sx+sy*sy+z*z;
  const domega=z*dx*dy/r2**1.5;omega+=domega;
  f+=Math.max(0,sy)*domega/Math.sqrt(r2)/Math.PI;
 }
 return {factor:100*transmission*f,omega};
}
export function daylightGeometry([alt,az,depth,transmission]:number[]){
 const a=alt*rad,b=az*rad,beam:Point=[Math.sin(b)/Math.tan(a),Math.cos(b)/Math.tan(a)];
 const footprint=windowCorners.map(([x,y]):Point=>[x+beam[0]*y,beam[1]*y]);
 let clipped=clipPlan(footprint,0,-2,1);clipped=clipPlan(clipped,0,2,-1);clipped=clipPlan(clipped,1,6,-1);
 const rawHeight=depth/beam[1],rawX=-rawHeight*beam[0];
 const direct=transmission>0&&Math.abs(rawX)<=windowWidth/2&&rawHeight>=windowSill&&rawHeight<=windowHead;
 return {window:windowCorners,patch:clipped.map(([x,z]):XYZ=>[x,.002,z]),probe:[0,0,depth] as XYZ,room:roomPlan,
  transmission,beam,lit:direct,direct:direct?transmission*82000*Math.sin(a):0,diffuse:skyFactor(0,depth,0,windowWidth,transmission).factor*115};
}
add('Daylight Analysis',[
 P('Sun elevation',9,72,1,32,'°'),P('Sun direction off window normal',-70,70,1,20,'°'),P('Floor probe depth',.20,5.8,.05,2.35,'m'),
 P('Glazing transmission',0,1,.01,.70)
],String.raw`E_{\rm beam}=\tau E_\perp\sin\alpha\,\mathbf1_{\text{ray passes aperture}}`,
 'Aim a beam through the window and move the floor probe through its projected footprint. Gold marks the direct patch and the inspector compares beam and diffuse sky contributions. The room has one planar window, a uniform sky luminance, no furnishings, and no reflected light.',
 (values)=>{
  const scene=daylightGeometry(values),at=([x,z]:Point):Point=>[-.34+x*.22,-.61+z*.209],p=at([0,scene.probe[2]]);
  const h={label:'floor probe depth',parameter:2,at:p,min:at([0,.20]),max:at([0,5.8])};
  return {lines:[polygon(roomPlan.map(at),navy,dim),L([at([-1.45,0]),at([1.45,0])],cyan,4),
    ...[1,2,3,4,5].map(z=>L([at([-2,z]),at([2,z])],'#344964')),
    ...(scene.patch.length>2&&scene.transmission?[polygon(scene.patch.map(([x,,z])=>at([x,z])),'#9a744b',gold)]:[]),L([h.min,h.max],dim),
    rect(.27,.09,.54,.085,'#354565'),rect(.27,-.14,.54,.085,'#354565'),
    rect(.27,.09,.54*scene.direct/82000,.085,gold),rect(.27,-.14,.54*scene.diffuse/11500,.085,cyan)],
   dots:[D(...p,6,scene.lit?gold:cyan),mark(-.81,.85,'Floor plan and sun patch'),mark(.27,.37,'Direct beam',gold),mark(.27,-.30,'Diffuse sky',cyan)],
   handles:[h],metrics:[M('Direct illuminance',scene.direct,'lx'),M('Diffuse illuminance',scene.diffuse,'lx'),['Beam at probe',scene.lit?'Present':'Absent']],
   data:[{label:'Diffuse illuminance (lx) by floor depth (m)',points:path(70,u=>{const z=mix(.2,5.8,u);return [z,115*skyFactor(0,z,0,windowWidth,values[3]).factor];})}]};
 });

export function diffusionPattern(frequency:number,maxDepth:number,incident:number,mode:number){
 const depths=Array.from({length:11},(_,i)=>mode?maxDepth*(i*i%11)/10:0),k=tau*frequency/343,alpha=incident*rad;
 const amplitude=(angle:number)=>{
  let real=0,imag=0;
  depths.forEach((d,i)=>{
   const x=(i-5)*.085,phase=k*(x*(Math.sin(angle)-Math.sin(alpha))+d*(Math.cos(alpha)+Math.cos(angle)));
   real+=Math.cos(phase);imag+=Math.sin(phase);
  });
  return (real*real+imag*imag)/depths.length**2;
 };
 return {depths,pattern:path(160,u=>[mix(-80,80,u),amplitude(mix(-80,80,u)*rad)])};
}
add('Acoustic Diffusion',[
 P('Incident angle',-50,50,1,19,'°'),P('Frequency',180,3000,20,1340,'Hz'),P('Maximum well depth',.025,.26,.005,.16,'m'),
 select('Reflector',['Flat panel','Stepped diffuser'],1)
],String.raw`I(\theta)=\left|n^{-1}\sum_j e^{i k[x_j(\sin\theta-\sin\alpha)+d_j(\cos\alpha+\cos\theta)]}\right|^2`,
 'Steer an incident wave onto a flat panel or a stepped array. The wells change reflected phase, distributing the modeled reflected intensity across angles. The polar diagram shows a coherent, single-frequency array calculation with ideal reflecting wells. It omits absorption and edge interactions.',
 ([incident,frequency,well,mode])=>{
  const {depths,pattern}=diffusionPattern(frequency,well,incident,mode),base:Point=[.37,-.32];
  const polar=([a,g]:Point):Point=>[base[0]+.44*g*Math.sin(a*rad),base[1]+.88*g*Math.cos(a*rad)];
  const h=rail('incident angle',0,incident,-50,50),weights=pattern.map(p=>p[1]),max=Math.max(...weights),sum=weights.reduce((a,b)=>a+b,0);
  return {lines:[...depths.flatMap((d,i)=>[rect(-.86+i*.078,-.36,.069,.45,'#354766'),rect(-.86+i*.078,.09-d*1.1,.069,d*1.1,'#131f39')]),
    L(path(60,u=>polar([mix(-80,80,u),1])),dim),
    ...[.2,.4,.6,.8].map(r=>L(path(48,u=>polar([mix(-80,80,u),r])),dim,.75)),
    L(pattern.map(polar),mint,2.7),...arrow([-.45-.28*Math.sin(incident*rad),.58],[-.45,.21],gold),track(h)],
   dots:[D(...base,4,white),D(...h.at,5,gold),mark(-.85,.83,'Incident ray and well section'),mark(.10,.75,'Reflected energy bins',mint)],
   handles:[h],metrics:[M('Peak outgoing angle',pattern[weights.indexOf(max)][0],'°'),M('Peak normalized intensity',max),
    M('Effective occupied bins',sum*sum/weights.reduce((a,b)=>a+b*b,0))],
   data:[{label:'Normalized reflected intensity by angle (deg)',points:pattern}]};
 });

export function tensileSurface([raised,prestress,load,sag]:number[]){
 const n=16,spacing=4/n,heights=Array.from({length:n+1},(_,j)=>Array.from({length:n+1},(_,i)=>{
  const u=i/n,v=j/n;
  return 2.8+.56*(1-2*u)*(1-2*v)+raised*u*v-(i===0||i===n?4*sag*v*(1-v):j===0||j===n?4*sag*u*(1-u):sag);
 }));
 const rhs=load/prestress*spacing**2;
 for(let sweep=0;sweep<700;sweep++)for(let j=1;j<n;j++)for(let i=1;i<n;i++){
  const next=(heights[j][i-1]+heights[j][i+1]+heights[j-1][i]+heights[j+1][i]-rhs)/4;
  heights[j][i]+=(next-heights[j][i])*1.67;
 }
 let residual=0;
 for(let j=1;j<n;j++)for(let i=1;i<n;i++){
  residual=Math.max(residual,Math.abs((heights[j][i-1]+heights[j][i+1]+heights[j-1][i]+heights[j+1][i]-4*heights[j][i]-rhs)/spacing**2));
 }
 const mesh=surface(n,n,(u,v)=>[4*u-2,heights[Math.round(v*n)][Math.round(u*n)],4*v-2]);
 const supports=[mesh.vertices[0],mesh.vertices[n],mesh.vertices.at(-1)!,mesh.vertices[n*(n+1)]];
 return {mesh,supports,residual};
}
add('Tensile Canopy',[
 P('Lift far corner',0,1.15,.01,.37,'m'),P('Membrane prestress',.8,5,.05,2.7,'kN/m'),P('Downward pressure',0,.72,.01,.35,'kPa'),
 P('Edge cable sag',0,.32,.01,.09,'m')
],String.raw`T(\partial_{xx}h+\partial_{zz}h)=p\quad\text{with fixed cable profiles}`,
 'Lift a corner or relax the edge cable and inspect how the membrane reshapes. The mesh solves a small-slope, uniformly prestressed membrane equilibrium with prescribed cable profiles. The residual checks the discrete equation. It omits wrinkling and large-deformation changes in tension.',
 (values)=>{
  const {mesh,supports,residual}=tensileSurface(values), projected=([x,y,z]:XYZ):Point=>[.247*x+.124*z,.49*(y-2.7)-.11*z];
  const row=(j:number)=>mesh.vertices.slice(j*17,j*17+17).map(projected);
  const column=(i:number)=>Array.from({length:17},(_,j)=>projected(mesh.vertices[j*17+i]));
  const h=rail('raised corner',0,values[0],0,1.15);
  const center=mesh.vertices[8*17+8],baseMean=supports.reduce((a,b)=>a+b[1],0)/4;
  return {lines:[...[0,2,4,6,8,10,12,14,16].slice().reverse().map(j=>L(row(j),j%16?cyan:gold,j%16?1.2:2.75)),
   ...[0,2,4,6,8,10,12,14,16].map(i=>L(column(i),i%16?violet:gold,i%16?1.2:2.75)),
   ...supports.map(p=>L([projected(p),projected([p[0],1.80,p[2]])],dim,2)),track(h)],
   dots:[...supports.map((p,i)=>D(...projected(p),5,i===2?coral:gold)),D(...projected(center),4,mint),D(...h.at,5,gold),mark(-.82,.84,'Pretensioned membrane and edge cables')],
   handles:[h],metrics:[M('Center elevation',center[1],'m'),M('Center below mean corner elevation',baseMean-center[1],'m'),M('Largest normalized residual',residual,'1/m')],
   data:[{label:'Centerline membrane height (m)',points:mesh.vertices.slice(8*17,9*17).map(([x,y])=>[x,y])}]};
 });

export function foldedSection([angle,,thickness]:number[]){
 const a=angle*rad, t=thickness/1000, slant=.62, n=8,length=4.4;
 const stepX=slant*Math.cos(a),stepY=slant*Math.sin(a);
 const profile:Point[]=Array.from({length:n+1},(_,i)=>[(i-n/2)*stepX,(i%2-.5)*stepY]);
 const inertia=n*slant*t*(stepY**2+(t*Math.cos(a))**2)/12;
 return {profile,length,inertia,flatInertia:n*slant*t**3/12};
}
add('Folded plate canopy',[
 P('Fold angle',0,55,1,30,'°'),P('Transverse load position',0,1,.01,.61),P('Plate thickness',1,22,.5,8,'mm')
],String.raw`I=\int_A(y-\bar y)^2\,\mathrm dA`,
 'Fold an equal-width strip and move the load marker across its crest and valley sequence. Compare the vertical second moment of the folded cross-section with its flat baseline. This is a thin-strip geometric calculation about the section centroid. Crease flexibility, local buckling, and overall structural resistance are omitted.',
 (values)=>{
  const [angle,load]=values,{profile,inertia,flatInertia}=foldedSection(values),at=([x,y]:Point):Point=>[x*.31,y*1.62+.05];
  const i=Math.min(7,Math.floor(load*8)),u=load*8-i;
  const point=at([mix(profile[i][0],profile[i+1][0],u),mix(profile[i][1],profile[i+1][1],u)]);
  const h=rail('transverse load position',1,load,0,1),baseline:Point[]=[[-.77,-.38],[.77,-.38]];
  const major=Math.min(.70,.12+Math.log10(inertia/flatInertia)*.16);
  return {lines:[L(profile.map(at),cyan,4),L(baseline,violet,2),L([[-.77,.05],[.77,.05]],dim,.8),
    ...arrow([point[0],point[1]+.24],point,gold),L([[-.72,-.57],[-.72+major,-.57]],mint,4),track(h)],
   dots:[...profile.map(p=>D(...at(p),3,cyan)),D(...h.at,5,gold),mark(-.82,.86,'Folded cross-section'),mark(-.77,-.34,'Flat baseline',violet),mark(.06,-.56,'Log stiffness ratio',mint)],
   handles:[h],metrics:[M('Fold angle',angle,'°'),M('Cross-section second moment',inertia,'m⁴'),M('Flat second moment',flatInertia,'m⁴'),M('Second moment ratio',inertia/flatInertia,'×')],
   data:[{label:'Folded profile x and elevation (m)',points:profile}]};
 });

export function solarPosition(latitude:number,declination:number,time:number){
 const lat=latitude*rad,dec=declination*rad,h=(time-12)*15*rad;
 const east=-Math.cos(dec)*Math.sin(h);
 const north=Math.sin(dec)*Math.cos(lat)-Math.cos(dec)*Math.cos(h)*Math.sin(lat);
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(h);
 return {east,north,up,altitude:Math.asin(clamp(up,-1,1))/rad};
}
add('Solar exposure over seasons',[
 P('Latitude',-60,60,1,33,'°'),P('Solar declination',-23.4,23.4,.1,16,'°'),P('Local solar hour',0,24,.1,14.4,'h'),
 P('Collector tilt',0,70,1,26,'°')
],String.raw`\sin\alpha=\sin\phi\sin\delta+\cos\phi\cos\delta\cos H`,
 'Sweep local solar time along several seasonal sun paths, then tilt a south-facing roof collector. The plan shows the shadow of a vertical marker, clipped at the plot boundary near the horizon. The exposure readout uses the cosine of incidence on the collector, with no atmosphere or shading model.',
 ([latitude,dec,hour,tilt])=>{
  const h=rail('local solar hour',2,hour,0,24),timeline=([t,alt]:Point):Point=>[.15+.68*t/24,-.04+Math.max(0,alt)*.008];
  const sky=(d:number)=>path(110,u=>[24*u,solarPosition(latitude,d,24*u).altitude]);
  const solar=solarPosition(latitude,dec,hour),above=solar.up>0;
  const exposure=above?Math.max(0,solar.up*Math.cos(tilt*rad)-solar.north*Math.sin(tilt*rad)):0;
  const origin:Point=[-.44,-.09], k=Math.max(.16,solar.up), shadow:Point=[origin[0]-clamp(solar.east/k,-1.5,1.5)*.22,origin[1]-clamp(solar.north/k,-1.5,1.5)*.30];
  const face:Point[]=[[-.83,-.20],[-.20,-.20],[-.04,-.46],[-.69,-.46]];
  return {lines:[polygon(face,'#273b54',dim),L([[-.55,-.36],[-.31,-.36+Math.sin(tilt*rad)*.20]],cyan,6),
    ...(above?[L([origin,shadow],gold,3.2),L([origin,[origin[0],origin[1]+.25]],white,2)]:[]),
    ...[-23.4,0,23.4].map((d,i)=>L(sky(d).map(timeline),[violet,dim,coral][i],1.2)),L(sky(dec).map(timeline),cyan,2.6),
    L([[.15,-.04],[.83,-.04]],dim),track(h)],
   dots:[D(...timeline([hour,solar.altitude]),5,gold),D(...h.at,5,gold),mark(-.82,.80,'Roof and gnomon shadow'),mark(.12,.87,'Seasonal sun paths'),mark(.14,-.16,'Local solar hour')],
   handles:[h],metrics:[M('Sun altitude',solar.altitude,'°'),M('Incidence factor',exposure),['Day status',above?'Sun above horizon':'Night']],
   data:[{label:'Sun altitude (deg) by local solar hour',points:sky(dec)}]};
 });

function terrain(x:number,y:number,grade:number,ridge:number,position:number){
 const d=x-position-.22*y,e=Math.exp(-((d/.30)**2+y*y*.4));
 return grade*(.49*x+.26*y)+ridge*e;
}
function contour(level:number,height:(x:number,y:number)=>number){
 const lines:Point[][]=[],n=26;
 for(let i=0;i<n*n;i++){
  const x=-1+(i%n)*2/n,y=-1+Math.floor(i/n)*2/n,dx=2/n;
  const corners:Point[]=[[x,y],[x+dx,y],[x+dx,y+dx],[x,y+dx]];
  const hs=corners.map(p=>height(...p));
  const crossing=corners.flatMap((a,j)=>{
   const k=(j+1)%4,b=corners[k],f=hs[j],g=hs[k];
   if((f<level)===(g<level))return [];
   const u=(level-f)/(g-f),p:Point=[mix(a[0],b[0],u),mix(a[1],b[1],u)];return [p];
  });
  for(let j=0;j+1<crossing.length;j+=2)lines.push([crossing[j],crossing[j+1]]);
 }
 return lines;
}
add('Contour-based grading',[
 P('Background grade',.05,.65,.01,.26),P('Ridge relief',-.38,.62,.01,.29),P('Ridge location',-.70,.70,.01,.11),
 select('Overlay',['Contours and drainage','Contours only'])
],String.raw`\mathbf v=-\nabla z,\quad z=g(0.49x+0.26y)+h\,e^{-[(x-x_r-0.22y)/0.30]^2-0.4y^2}`,
 'Shift a proposed ridge and see how contour lines bend and water paths fork. Three tracers follow the negative height gradient. When configured as a retaining swale the shape can stall a tracer. The modeled plan omits infiltration and surface roughness.',
 ([grade,ridge,position,mode])=>{
  const height=(x:number,y:number)=>terrain(x,y,grade,ridge,position),at=([x,y]:Point):Point=>[.76*x,.68*y+.05];
  const grad=(p:Point):Point=>[(height(p[0]+.001,p[1])-height(p[0]-.001,p[1]))/.002,(height(p[0],p[1]+.001)-height(p[0],p[1]-.001))/.002];
  const seeds:Point[]=[[-.55,.82],[.23,.80],[.80,.58]],routes=seeds.map(p=>{
   let x=p[0],y=p[1];const route:Point[]=[[x,y]];
   for(let i=0;i<130;i++){
    const [a,b]=grad([x,y]);
    x=clamp(x-a*.13,-1,1);y=clamp(y-b*.13,-1,1);
    route.push([x,y]);if(Math.abs(x)>=1||Math.abs(y)>=1)break;
   }
   return route;
  });
  const contours=Array.from({length:17},(_,i)=>-.46+i*.067).flatMap((level,i)=>contour(level,height).map(seg=>L(seg.map(at),i%3===0?mint:dim,i%3===0?1.4:.8)));
  const h=rail('ridge location',2,position,-.70,.70);
  return {lines:[polygon([[-1,-1],[1,-1],[1,1],[-1,1]].map(p=>at(p as Point)),navy,dim),...contours,
    ...(mode?[]:routes.map((r,i)=>L(r.map(at),[cyan,gold,coral][i],2.5))),track(h)],
   dots:[...(!mode?routes.flatMap((r,i)=>[D(...at(r[0]),4,[cyan,gold,coral][i]),D(...at(r.at(-1)!),5,[cyan,gold,coral][i])]):[]),
    D(...h.at,5,gold),mark(-.80,.87,'Contours and downhill paths')],
   handles:[h],metrics:[M('Tracers reaching the boundary',routes.filter(r=>r.at(-1)!.some(p=>Math.abs(p)>=1)).length),M('Elevation at center',height(0,0),'m')],
   data:[{label:'Elevation (m) across center section',points:path(100,u=>[mix(-1,1,u),height(mix(-1,1,u),0)])}]};
 });

export function reciprocalJoint(x:number,height:number,load:number,angle:number){
 const a=angle*rad,apex:Point=[x,height],left:Point=[-1,0],right:Point=[1,0],u=unit(apex,left),v=unit(apex,right);
 const f:Point=[load*Math.sin(a),-load*Math.cos(a)],det=u[0]*v[1]-v[0]*u[1];
 const A=(-f[0]*v[1]+v[0]*f[1])/det,B=(-u[0]*f[1]+f[0]*u[1])/det;
 const first:Point=[u[0]*A,u[1]*A],second:Point=[v[0]*B,v[1]*B];
 const tail:Point=[first[0]+second[0],first[1]+second[1]];
 return {apex,left,right,first,second,force:f,tail,axial:[A,B],residual:Math.hypot(tail[0]+f[0],tail[1]+f[1])};
}
add('Reciprocal frame geometry',[
 P('Apex horizontal shift',-.70,.70,.01,.30,'m'),P('Apex height',.45,1.7,.01,.92,'m'),P('Applied load',0,32,1,16,'kN'),P('Load leaning from down',-60,60,1,16,'°')
],String.raw`\mathbf F_1+\mathbf F_2+\mathbf F_{\mathrm{load}}=0`,
 'Slide the apex and rotate the load. Match the two struts in the form diagram to the corresponding parallel sides of a force polygon. The triangle closes when the two axial forces and the applied load are in balance at the free pin.',
 ([x,height,load,angle])=>{
  const f=reciprocalJoint(x,height,load,angle),place=([x,y]:Point):Point=>[-.48+.35*x,-.28+.46*y],p=place(f.apex);
  const scale=.51/Math.max(1,load,...f.axial.map(Math.abs)),sh=([x,y]:Point):Point=>[.46+x*scale,-.34+y*scale];
  const z:Point=[0,0],h=rail('load angle',3,angle,-60,60),head:Point=[p[0]-.19*Math.sin(angle*rad),p[1]+.19*Math.cos(angle*rad)];
  const drag={label:'apex horizontal position',parameter:0,at:p,min:place([-.70,height]),max:place([.70,height])};
  return {lines:[L([place(f.left),p],cyan,4),L([place(f.right),p],coral,4),...(load?arrow(head,p,gold):[]),
   ...(load?[L([sh(z),sh(f.first)],cyan,3),L([sh(f.first),sh(f.tail)],coral,3),L([sh(f.tail),sh(z)],gold,3)]:[]),track(h)],
   dots:[D(...place(f.left),5,cyan),D(...place(f.right),5,coral),D(...p,5,white),D(...sh(z),5,gold),D(...h.at,5,gold),
    mark(-.83,.80,'Form diagram'),mark(.16,.80,'Force polygon')],
   handles:[drag,h],metrics:[M('Left axial force',f.axial[0],'kN'),M('Right axial force',f.axial[1],'kN'),M('Force polygon residual',f.residual,'kN')],
   data:[{label:'Force vertices (kN)',points:[z,f.first,f.tail,z]}]};
 });

add('Daylight factor in a simplified room',[
 P('Desk depth',.30,5.80,.05,2.80,'m'),P('Aperture width',.40,3.4,.05,2.35,'m'),
 P('Window transmission',0,1,.01,.62),P('Interior reflectance proxy',0,.85,.01,.43)
],String.raw`DF=100E_{\mathrm{in}}/E_{\mathrm{out}},\quad f_{\mathrm{indirect}}=0.20\rho f_{\mathrm{sky}}/(1-0.5\rho)`,
 'Move a desk away from the window and watch its visible aperture shrink. The direct sky component integrates the aperture under a uniform diffuse sky. A clearly labeled interreflection proxy increases with the room reflectance. The calculation illustrates daylight factor without modeling a standard sky or room-specific interreflections.',
 ([depth,width,transmission,rho])=>{
  const atDepth=(z:number)=>-.80+1.59*(z-.3)/5.5;
  const value=(d:number)=>skyFactor(0,d,.76,width,transmission);
  const current=value(depth),indirect=(f:number)=>.20*rho*f/(1-.5*rho),total=current.factor+indirect(current.factor);
  const max=Math.max(8,value(.3).factor+indirect(value(.3).factor));
  const plot=(d:number,f:number):Point=>[atDepth(d),-.59+.62*f/max];
  const probe:Point=[atDepth(depth),.34],windowHalf=.14+.10*width;
  const h={label:'desk depth',parameter:0,at:probe,min:[atDepth(.3),.34] as Point,max:[atDepth(5.8),.34] as Point};
  const skyH=.46*Math.min(1,current.factor/28),bounceH=.46*Math.min(1,indirect(current.factor)/28);
  const lower:Point=[-.80,.34-windowHalf],upper:Point=[-.80,.34+windowHalf];
  return {lines:[rect(-.85,.07,1.70,.64,'#263957',dim),L([lower,upper],cyan,4),
    ...(transmission?[polygon([lower,upper,probe],'#3a5874',cyan)]:[]),L([h.min,h.max],dim,1),
    L(path(80,u=>{const d=mix(.3,5.8,u),f=value(d).factor;return plot(d,f);}),cyan,2),
    L(path(80,u=>{const d=mix(.3,5.8,u),f=value(d).factor;return plot(d,f+indirect(f));}),gold,2.4),
    rect(.64,-.61,.075,skyH,cyan),rect(.64,-.61+skyH,.075,bounceH,violet)],
   dots:[D(...probe,5,gold),D(...plot(depth,total),5,gold),mark(-.83,.87,'Window aperture and desk probe'),
    mark(-.83,-.01,'Daylight factor versus depth'),mark(.38,-.72,'Sky + bounce')],
   handles:[h],metrics:[M('Sky daylight factor',current.factor,'%'),M('Interreflection proxy',indirect(current.factor),'%'),
    M('Total daylight factor',total,'%'),M('Visible aperture solid angle',current.omega,'sr')],
   data:[{label:'Total daylight factor (%) by desk depth',points:path(80,u=>{const d=mix(.3,5.8,u),f=value(d).factor;return [d,f+indirect(f)];})}]};
 });
