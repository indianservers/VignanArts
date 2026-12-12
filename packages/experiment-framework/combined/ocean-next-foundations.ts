import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,type Bank,type Point} from './tools';

export const oceanNextFoundations:Bank={};
const add=(name:string,...definition:Parameters<typeof model>)=>lab(oceanNextFoundations,name,model(...definition));
const foam='#e0f5f1', deep='#172848', coast='#876857', shallow='#23475b', mint='#79eabd', blue='#7c9bf5', coral='#ffa288', dark='#121c38', axis='#637a99';
const rho=1025,g=9.81,tau=2*Math.PI;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const box=(x:number,y:number,w:number,h:number,color:string)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
const poly=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const cap=(x:number,y:number,text:string,color=foam)=>D(x,y,1,color,text);
const construct=(label:string,parameter:number,value:number,min:number,max:number,a:Point,b:Point)=>{
 const u=(value-min)/(max-min);
 return {label,parameter,at:[a[0]+u*(b[0]-a[0]),a[1]+u*(b[1]-a[1])] as Point,min:a,max:b};
};
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.80)=>
 construct(label,parameter,value,min,max,[-.75,y],[.75,y]);
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],axis,1.2);
const blend=(a:number[],b:number[],u:number)=>'rgb('+a.map((x,i)=>Math.round(x+(b[i]-x)*clamp(u))).join(',')+')';
const ocean=(u:number)=>blend([19,36,75],[90,218,199],u);
const fnCor=(latitude:number)=>2*7.292115e-5*Math.sin(latitude*rad);

export function surfaceUpwelling([wind,hemisphere]:number[]){
 const stress=1.225*.0013*Math.abs(wind)*wind;
 const transport=stress/(rho*fnCor(hemisphere?-45:45)),w=-transport/22000;
 const section=(x:number,z:number):Point=>{
  const amp=transport/3.5;
  return [amp*Math.sin(Math.PI*x)*Math.cos(Math.PI*z),-amp*Math.cos(Math.PI*x)*Math.sin(Math.PI*z)];
 };
 return {transport,w,section};
}
export const upwellingDyeSeeds=[{seed:[.12,.77] as Point,color:blue},{seed:[.18,.17] as Point,color:mint}];
export function upwellingDyeTrack(start:Point,v:(x:number,z:number)=>Point,duration=2.7){
 const out:Point[]=[start];
 for(let i=0;i<90;i++){
  const [x,z]=out[i],a=v(x,z),dt=duration/90,b=v(x+a[0]*dt/2,z+a[1]*dt/2);
  out.push([clamp(x+b[0]*dt),clamp(z+b[1]*dt)]);
 }
 return out;
}
add('Surface Upwelling',[
 P('Alongshore wind',-14,14,.2,9,'m/s'),select('Hemisphere',['Northern · 45° N','Southern · 45° S']),P('Dye release progress',0,1,.01,.42)
],String.raw`M_x=\tau_y/(\rho f),\qquad w_{\rm down}=-M_x/L`,
 'Reverse the alongshore wind and watch the signed near-surface transport change direction. Positive northward wind in this coast-on-the-left Northern Hemisphere model moves surface water offshore and draws tagged deep water upward near the coast. The section is a closed, divergence-free teaching cell. Its vertical scale is exaggerated and the vertical speed is a bulk estimate across a 22 km strip.',
 (values,time)=>{
  const [wind,hemisphere,phase]=values,{transport,w,section}=surfaceUpwelling(values);
  const at=([x,z]:Point):Point=>[-.72+1.56*x,.22-1.00*z],plotTop=.72;
  const marks=upwellingDyeSeeds.map(({seed,color})=>{
   const points=upwellingDyeTrack(seed,section);return {points,color,head:points[Math.min(90,Math.floor(90*(phase+time*.12)%91))]};
  });
  const arrows=Array.from({length:15},(_,i)=>{
   const x=.10+.18*(i%5),z=.20+.30*Math.floor(i/5),v=section(x,z),a=at([x,z]);
   return Math.hypot(...v)<.002?[]:arrow(a,at([x+v[0]*.13,z+v[1]*.17]),'#609ca5');
  }).flat();
  const h=construct('wind along the coast',0,wind,-14,14,[-.55,.47],[-.55,.83]);
  return {lines:[box(-.87,.39,1.71,.55,shallow),box(-.87,.39,.16,.55,coast),
    box(-.87,-.80,1.71,1.04,deep),poly([[-.87,.28],[-.72,.27],[-.72,-.70],[.84,-.78],[.84,-.80],[-.87,-.80]],coast),
    L([[-.72,.23],[.84,.23]],cyan),...arrows,...marks.map(m=>L(m.points.map(at),m.color,2.4)),track(h),
    ...(Math.abs(transport)>.002?arrow([-.34,plotTop],[-.34+transport*.18,plotTop],mint):[])],
   dots:[D(...h.at,5,gold),cap(-.84,.94,'Coastal map'),cap(.05,.86,'Offshore transport',mint),cap(-.78,.36,'Dye in the coastal section'),
    ...marks.map(m=>D(...at(m.head),6,m.color))],handles:[h],
   metrics:[M('Alongshore wind',wind,'m/s'),M('Hemisphere',hemisphere?-45:45,'°'),M('Offshore transport',transport,'m²/s'),M('Bulk upwelling speed',-w*86400,'m/day')],
   data:marks.map((m,i)=>({label:i?'Surface dye x and depth (fraction)':'Deep dye x and depth (fraction)',points:m.points}))};
 });

function tankDensity(s:number,t:number){return 1026.8+.78*(s-35)-.20*(t-10);}
const tankLoop=(phase:number):Point=>{
 const a=tau*phase;
 return [.63*Math.cos(a),-.11+.47*Math.sin(a)];
};
add('Thermohaline Circulation',[
 P('Left reservoir temperature',1,28,1,8,'°C'),P('Right reservoir salinity',30,40,.1,35.5),P('Exchange playback phase',0,1,.01,.22),
 select('Reference pair',['Right 14 °C, left S 35','Right 10 °C, left S 35'])
],String.raw`\rho'=\rho_0+\beta(S-35)-\alpha(T-10),\quad Q\propto\operatorname{sgn}(\Delta\rho)\sqrt{|\Delta\rho|}`,
 'Heat the left reservoir or salt the right one. The denser end sinks in this two-reservoir model, and the return flow completes the overturning loop. Matching the two densities halts exchange. Temperatures and salinities are prescribed and the exchange scale is illustrative rather than a model of global circulation.',
 ([leftTemp,rightSalt,phase,ref],time)=>{
  const left=tankDensity(35,leftTemp),right=tankDensity(rightSalt,ref?10:14),diff=right-left;
  const signed=Math.sign(diff)*.42*Math.sqrt(Math.abs(diff)),s= Math.tanh(signed);
  const rotate=(u:number)=>s>0?1-u:u;
  const points=Array.from({length:15},(_,i)=>tankLoop(rotate(i/15+phase+Math.abs(s)*time*.15)));
  const h=construct('left reservoir heating',0,leftTemp,1,28,[-.79,-.63],[-.79,.65]);
  return {lines:[box(-.86,-.65,1.72,1.32,deep),box(-.72,-.62,.71,1.25,blend([37,83,115],[157,78,73],leftTemp/30)),
    box(.01,-.62,.72,1.25,blend([36,127,128],[38,57,96],(rightSalt-30)/10)),
    L(path(80,tankLoop),foam,1.4),track(h),...(Math.abs(s)>.0001?[...arrow(tankLoop(rotate(.11)),tankLoop(rotate(.20)),gold),...arrow(tankLoop(rotate(.61)),tankLoop(rotate(.70)),mint)]:[])],
   dots:[...points.map(([x,y],i)=>D(x,y,2.8,i%2?gold:mint)),D(...h.at,5,gold),cap(-.67,.79,'Heated reservoir',gold),cap(.10,.79,'Salted reservoir',mint)],
   handles:[h],metrics:[M('Left density',left,'kg/m³'),M('Right density',right,'kg/m³'),M('Right minus left density',diff,'kg/m³'),M('Signed exchange index',signed)],
   data:[{label:'Density (kg/m³) at left and right reservoirs',points:[[0,left],[1,right]]},{label:'Exchange index by left temperature (°C)',points:path(42,u=>{const t=1+27*u,d=right-tankDensity(35,t);return [t,Math.sign(d)*.42*Math.sqrt(Math.abs(d))];})}]};
 });

function stratified(s0:number,s1:number,z:number){return s0+(s1-s0)*(.5+.5*Math.tanh((z-12)/2));}
add('Salinity Stratification',[
 P('Upper salinity',27,38,.1,32),P('Lower salinity',27,38,.1,36),P('Probe depth',0,24,.2,9,'m'),P('Probe parcel salinity',27,38,.1,34.6)
],String.raw`N^2=\frac{g}{\rho_0}\frac{d\rho}{dz},\quad a_z=\frac{g}{\rho_0}(\rho_p-\rho(z))`,
 'Place a salt-tagged parcel in a two-layer tank and inspect its initial buoyancy. Denser, saltier water below fresher water is stable at fixed temperature. Exchange the layer salinities to make the modeled stratification unstable. The profile is prescribed and the probe arrow measures initial acceleration, without simulating overturning.',
 ([upper,lower,depth,salt])=>{
  const sal=stratified(upper,lower,depth),density=tankDensity(sal,12),parcel=tankDensity(salt,12),a=g*(parcel-density)/rho;
  const nSquared=g*.78*(lower-upper)/rho/4;
  const z=(d:number)=>.61-1.18*d/24;
  const test=construct('probe depth',2,depth,0,24,[-.50,z(0)],[-.50,z(24)]);
  const lines=Array.from({length:40},(_,i)=>box(-.84,z((i+1)*.6),.65,1.18/40+.002,ocean((stratified(upper,lower,(i+.5)*.6)-27)/11)));
  const profile=path(100,u=>[stratified(upper,lower,24*u),24*u]);
  const px=(s:number)=>.12+.66*(s-27)/11;
  return {lines:[...lines,L(profile.map(([s,d]):Point=>[px(s),z(d)]),mint,2.8),L([[.11,z(0)],[.11,z(24)],[.82,z(24)]],axis),
    L([[-.83,z(depth)],[.80,z(depth)]],foam,1.1),...((Math.abs(a)>.0001)?arrow([-.44,z(depth)],[-.27,z(depth)-clamp(a*8,-.18,.18)],gold):[])],
   dots:[D(...test.at,6,gold),D(px(sal),z(depth),5,mint),cap(-.84,.81,'Stratified tank'),cap(.11,.81,'Salinity with depth',mint)],
   handles:[test],metrics:[M('Water at probe',sal),M('Parcel minus water density',parcel-density,'kg/m³'),M('Downward acceleration',a,'m/s²'),M('Interface N²',nSquared,'s⁻²')],
   data:[{label:'Background salinity by depth (m)',points:profile.map(([s,d])=>[d,s])}]};
 });

const selectedLatitude=(choice:number)=>[45,-45,30,-30][choice];
export function ekmanCurrent([stress,latitude,viscosity]:number[],z:number):Point{
 const f=fnCor(selectedLatitude(latitude)),d=Math.sqrt(2*viscosity/Math.abs(f));
 const speed=stress/(rho*Math.sqrt(viscosity*Math.abs(f)))*Math.exp(-z/d);
 const a=Math.sign(f)*(Math.PI/4+z/d);
 return [speed*Math.sin(a),speed*Math.cos(a)];
}
add('Ekman Spiral',[
 P('Wind stress',.03,.28,.005,.14,'Pa'),select('Latitude',['45° N','45° S','30° N','30° S']),
 P('Eddy viscosity',.008,.050,.001,.023,'m²/s'),P('Current-meter depth',0,105,1,32,'m')
],String.raw`d_E=\sqrt{2A_z/|f|},\quad U(z)=U_0e^{-z/d_E},\quad \theta=\operatorname{sgn}(f)(\pi/4+z/d_E)`,
 'Lower a current meter and compare the local vector with the surface current and depth-integrated transport. Greater viscosity spreads the wind response deeper. Flipping hemisphere mirrors the spiral. This is the steady, constant-viscosity solution on a deep ocean with the wind pointing north.',
 (values)=>{
  const [stress,latitude,nu,depth]=values,f=fnCor(selectedLatitude(latitude));
  const d=Math.sqrt(2*nu/Math.abs(f)),integration=stress/(rho*f),surface=ekmanCurrent(values,0),current=ekmanCurrent(values,depth);
  const top=([x,y]:Point):Point=>[-.48+x*2.72,.14+y*2.72],side=(z:number,v:number):Point=>[.35+v*2.1,.60-z/90];
  const hod=path(140,u=>top(ekmanCurrent(values,u*105)));
  const meter=construct('current-meter depth',3,depth,0,105,[.26,.60],[.26,.60-105/90]);
  return {lines:[L([[-.84,.14],[-.10,.14]],axis),L([[-.48,-.37],[-.48,.65]],axis),
    L(hod,cyan,2.7),...arrow(top([0,0]),top(surface),foam),...arrow(top([0,0]),top(current),gold),
    ...arrow([-.47,-.52],[-.47+Math.sign(integration)*.25,-.52],mint),track(meter),
    L(path(120,u=>side(105*u,Math.hypot(...ekmanCurrent(values,105*u)))),cyan,2.4),
    L([meter.at,side(depth,Math.hypot(...current))],gold,1.3)],
   dots:[D(...meter.at,5,gold),D(...top(current),5,gold),cap(-.84,.86,'Current-vector spiral',cyan),
    cap(-.83,-.66,'Net transport',mint),cap(.23,.86,'Speed with depth',cyan)],
   handles:[meter],metrics:[M('Ekman decay depth',d,'m'),M('Meter speed',Math.hypot(...current),'m/s'),M('Eastward meter velocity',current[0],'m/s'),M('Eastward integrated transport',integration,'m²/s')],
   data:[{label:'Eastward current (m/s) by depth (m)',points:path(105,u=>[u*105,ekmanCurrent(values,105*u)[0]])},
    {label:'Northward current (m/s) by depth (m)',points:path(105,u=>[u*105,ekmanCurrent(values,105*u)[1]])}]};
 });

const soundSpeed=(axisDepth:number,depth:number)=>1480+2.1e-5*(depth-axisDepth)**2;
export function soundChannelRays([axisDepth,launchDepth,angle,range]:number[]):Point[][]{
 return [-3,-1.5,0,1.5,3].map(delta=>{
  const samples:Point[]=[[0,launchDepth]], step=range*1000/320;
  let z=launchDepth,p=Math.tan((angle+delta)*rad);
  const change=(z:number,p:number)=>-(1+p*p)*4.2e-5*(z-axisDepth)/soundSpeed(axisDepth,z);
  for(let j=1;j<=320;j++){
   const midP=p+step*change(z,p)/2,midZ=z+step*p/2;
   z+=step*midP;p+=step*change(midZ,midP);
   samples.push([j*range/320,clamp(z,0,2700)]);
   if(z<=0||z>=2700)break;
  }
  return samples;
 });
}
add('Ocean Sound Channels',[
 P('Sound-speed minimum depth',450,1550,10,950,'m'),P('Source depth',150,2250,10,800,'m'),P('Launch angle',-10,10,.2,4,'°'),
 P('Propagation range',10,110,1,65,'km')
],String.raw`c(z)=c_{\min}+k(z-z_0)^2,\qquad z''=-(1+z'^2)c'(z)/c(z)`,
 'Aim a fan of rays upward or downward and move the source relative to the sound-speed minimum. Rays that stay inside the model oscillate across the channel. Rays reaching the surface or bottom stop at that boundary. This uses geometric acoustics in an idealized, range-independent speed profile without reflection or attenuation.',
 (values)=>{
  const [center,depth,angle,range]=values,rays=soundChannelRays(values);
  const at=([x,z]:Point):Point=>[-.84+x/range*1.28,.60-z/2700*1.18];
  const profile=(z:number):Point=>[.55+(soundSpeed(center,z)-1480)/330,.60-z/2700*1.18];
  const src=construct('source depth',1,depth,150,2250,at([0,150]),at([0,2250]));
  const beam=rail('launch angle',2,angle,-10,10);
  const terminated=rays.filter(r=>r.length<321).length;
  return {lines:[box(-.85,-.59,1.30,1.21,deep),L([at([0,0]),at([range,0])],cyan),
    L([at([0,center]),at([range,center])],mint,1.4),L(path(110,u=>profile(u*2700)),mint,2),
    ...rays.map((r,i)=>L(r.map(at),[blue,cyan,gold,cyan,blue][i],i===2?2.4:1.15)),track(beam)],
   dots:[D(...src.at,6,coral),D(...beam.at,5,gold),D(...profile(center),4,mint),cap(-.83,.83,'Refracting ray fan'),cap(.48,.83,'Speed profile',mint)],
   handles:[src,beam],metrics:[M('Speed at source',soundSpeed(center,depth),'m/s'),M('Minimum speed',1480,'m/s'),M('Rays reaching a boundary',terminated),M('Central ray final depth',rays[2].at(-1)![1],'m')],
   data:rays.map((r,i)=>({label:'Ray '+(i+1)+' depth (m) by distance (km)',points:r}))};
 });

export function fetchWave(wind:number,fetchKm:number){
 const x=g*fetchKm*1000/(wind*wind);
 return {height:.283*wind*wind/g*Math.tanh(.0125*x**.42), period:7.54*wind/g*Math.tanh(.077*x**.25)};
}
add('Wind fetch and wave growth',[
 P('Wind speed at 10 m',4,24,.2,14,'m/s'),P('Water fetch',5,210,1,114,'km'),
 P('First buoy position',.08,.92,.01,.36),select('Sea display',['Wave packets','Fetch growth profile'])
],String.raw`\frac{gH_s}{U_{10}^2}=0.283\tanh\left[0.0125(gF/U_{10}^2)^{0.42}\right]`,
 'Move the upwind shore and place a buoy at a fraction of the available fetch. Compare its developing waves with the offshore buoy. For fixed wind speed, the bounded fetch curve rises toward a fully developed limit. The empirical relation assumes sustained wind over deep water and omits swell and duration limits.',
 ([wind,fetch,buoy,mode],time)=>{
  const front=(u:number)=>[-.80+u*1.6,.41] as Point;
  const at=(d:number,h:number):Point=>[-.80+d/210*1.60,-.60+h/10*.71];
  const station=fetch*buoy,stations=[station,fetch],measure=stations.map(x=>fetchWave(wind,x));
  const fetchHandle=rail('water fetch',1,fetch,5,210),buoyHandle=construct('first buoy along the fetch',2,buoy,.08,.92,front(.08),front(.92));
  const horizon=front(0)[1];
  const water=path(180,u=>{
   const local=fetchWave(wind,u*fetch),amplitude=.028*local.height;
   return [front(u)[0],horizon+amplitude*Math.sin(21*u-2.5*time+.8*u*u)];
  });
  return {lines:[poly([...water,[.80,-.11],[-.80,-.11]],shallow),
    L(water,cyan,2.2),box(-.88,-.12,.086,.66,coast),...arrow([-.73,.79],[.04,.79],foam),
    ...(mode?[L(path(90,u=>at(210*u,fetchWave(wind,210*u).height)),cyan,2.1),...stations.map((d,i)=>L([at(d,0),at(d,measure[i].height)],i?mint:gold,1.5))]:
     measure.flatMap(({height,period},i)=>{
      const cx=i?.45:-.38;
      return [L(path(82,u=>[cx-.31+.62*u,-.40+.03*height*Math.sin(tau*(u*18/period-time*.5))]),i?mint:gold,2)];
     })),track(fetchHandle)],
   dots:[D(...buoyHandle.at,6,gold),D(...front(1),6,mint),D(...fetchHandle.at,5,gold),cap(.07,.82,'Sustained wind'),
    cap(-.71,-.20,mode?'Growth along fetch':'First buoy',gold),...(!mode?[cap(.16,-.20,'Offshore buoy',mint)]:[])],
   handles:[buoyHandle,fetchHandle],metrics:[M('First buoy fetch',station,'km'),M('First buoy significant height',measure[0].height,'m'),M('Offshore significant height',measure[1].height,'m'),M('Offshore peak period',measure[1].period,'s')],
   data:[{label:'Significant height (m) by fetch (km)',points:path(120,u=>[u*fetch,fetchWave(wind,u*fetch).height])},
    {label:'Peak period (s) by fetch (km)',points:path(120,u=>[u*fetch,fetchWave(wind,u*fetch).period])}]};
 });

export function longshoreIndex(height:number,incidence:number){return height**2.5*Math.sin(2*incidence*rad);}
add('Longshore transport',[
 P('Breaking-wave angle',-48,48,1,26,'°'),P('Breaking height',.3,3.5,.05,1.65,'m'),P('Dye release progress',0,1,.01,.32),
 select('Pier',['Open shore','Pier traps drift'],1)
],String.raw`Q^*\propto H_b^{5/2}\sin(2\alpha_b)`,
 'Turn the breaking wave crests in plan view. The simulated sand tracer drifts with the signed alongshore transport. If a pier is present, the tracer stops on the side from which the sand arrives. The CERC-style transport index illustrates direction and sensitivity, without predicting a sediment volume.',
 ([degrees,height,phase,pier],time)=>{
  const q=longshoreIndex(height,degrees),dir=Math.sign(q),angle=degrees*rad;
  const transport=Math.tanh(q*.45);
  const initial=(i:number)=>-.70+i*.15;
  const tip=(i:number):Point=>[clamp(initial(i)+transport*(phase+time*.16),-.86,.85),.17+.07*Math.sin(i*.71)];
  const basePoints=Array.from({length:10},(_,i)=>{
   const [x,y]=tip(i); return [pier&&dir>0&&x>.32&&initial(i)<.32?.29:pier&&dir<0&&x<.32&&initial(i)>.32?.35:x,y] as Point;
  });
  const h=rail('breaking-wave angle',0,degrees,-48,48);
  return {lines:[box(-.87,-.59,1.74,.86,shallow),box(-.87,.29,1.74,.46,coast),L([[-.87,.27],[.87,.27]],foam,2),
    ...Array.from({length:8},(_,i)=>{
     const x=-.73+i*.20,y=-.35-(i%2)*.12;
     return L([[x-.09*Math.cos(angle),y+.10*Math.sin(angle)],[x+.09*Math.cos(angle),y-.10*Math.sin(angle)]],cyan,1.9);
    }),...(pier?[L([[.32,.52],[.32,-.34]],'#c9a28b',6)]:[]),
    ...(dir?arrow([-.12,-.20],[-.12+transport*.50,-.20],gold):[]),track(h)],
   dots:[...basePoints.map(p=>D(...p,3.5,gold)),D(...h.at,5,gold),cap(-.84,.88,'Shoreline plan'),cap(-.84,-.67,'Wave incidence',cyan),
    ...(pier?[cap(.38,.48,'Pier')]:[])],
   handles:[h],metrics:[M('Signed transport index',q),M('Wave angle',degrees,'°'),['Conceptual drift',dir>0?'Right along the coast':dir<0?'Left along the coast':'Zero alongshore flow']],
   data:[{label:'Signed transport index by incidence angle (°)',points:path(96,u=>[-48+96*u,longshoreIndex(height,-48+96*u)])}]};
 });

const horner=(t:number,coefficients:number[])=>coefficients.reduceRight((v,c)=>v*t+c,0);
export function seawaterEOS(t90:number,s:number,pressureDbar:number){
 const t=t90*1.00024,p=pressureDbar/10,s15=s*Math.sqrt(s);
 const pure=horner(t,[999.842594,6.793952e-2,-9.095290e-3,1.001685e-4,-1.120083e-6,6.536332e-9]);
 const atSurface=pure+s*horner(t,[.824493,-4.0899e-3,7.6438e-5,-8.2467e-7,5.3875e-9])
   +s15*horner(t,[-5.72466e-3,1.0227e-4,-1.6546e-6])+4.8314e-4*s*s;
 const k0=horner(t,[19652.21,148.4206,-2.327105,1.360477e-2,-5.155288e-5])
   + s*horner(t,[54.6746,-.603459,1.09987e-2,-6.1670e-5])+s15*horner(t,[7.944e-2,1.6483e-2,-5.3009e-4]);
 const a=horner(t,[3.239908,1.43713e-3,1.16092e-4,-5.77905e-7])
   +s*horner(t,[2.2838e-3,-1.0981e-5,-1.6078e-6])+1.91075e-4*s15;
 const b=horner(t,[8.50935e-5,-6.12293e-6,5.2787e-8])+s*horner(t,[-9.9348e-7,2.0816e-8,9.1697e-10]);
 return atSurface/(1-p/(k0+a*p+b*p*p));
}
add('Seawater equation-of-state concept',[
 P('Parcel temperature',0,32,.2,12,'°C'),P('Practical salinity',24,40,.1,35),P('Applied sea pressure',0,6000,50,1500,'dbar'),
 select('Reference parcel',['35 salinity, 15 °C','32 salinity, 8 °C'])
],String.raw`\rho(S,t,p)=\rho(S,t,0)/(1-p/K(S,t,p))`,
 'Move a parcel across the temperature–salinity map and compress it with the pressure slider. The marker and reference show different routes to the same density. The teaching model uses the UNESCO EOS-80 polynomial, Practical Salinity and in-situ ITS-90 temperature converted to IPTS-68. It does not use the modern TEOS-10 Absolute Salinity formulation.',
 ([temp,salt,p,ref])=>{
  const x=(s:number)=>-.80+1.23*(s-24)/16,y=(t:number)=>-.61+1.28*t/32;
  const lower=seawaterEOS(32,24,p),upper=seawaterEOS(0,40,p);
  const density=(t:number,s:number)=>seawaterEOS(t,s,p),value=density(temp,salt);
  const referenceTemp=ref?8:15,referenceSal=ref?32:35;
  const pressure=construct('sea pressure',2,p,0,6000,[.66,.59],[.66,-.56]);
  const heat=Array.from({length:24*20},(_,i)=>{
   const col=i%24,row=Math.floor(i/24),s=24+16*col/24,t=32*row/20;
   return box(x(s),y(t),1.23/24+.001,1.28/20+.001,ocean((density(t+.8,s+1/3)-lower)/(upper-lower)));
  });
  const contour=[.25,.50,.75].map(frac=>path(50,u=>{
   const t=32*u,target=lower+(upper-lower)*frac;
   let lo=20,hi=47;
   for(let i=0;i<20;i++){const mid=(lo+hi)/2;if(density(t,mid)<target)lo=mid;else hi=mid;}
   return [(lo+hi)/2,t];
  }).filter(([s])=>s>=24&&s<=40));
  return {lines:[...heat,...contour.map(c=>L(c.map(([s,t]):Point=>[x(s),y(t)]),foam,1)),track(pressure),
    L([[x(24),y(temp)],[x(salt),y(temp)],[x(salt),y(0)]],gold,1)],
   dots:[D(x(referenceSal),y(referenceTemp),5,foam),D(x(salt),y(temp),6,gold),D(...pressure.at,5,blue),
    cap(-.82,.86,'Temperature–salinity density map'),cap(.53,.75,'Pressure',blue),cap(-.82,-.71,'Fresher'),cap(.15,-.71,'Saltier')],
   handles:[{label:'parcel salinity',parameter:1,at:[x(salt),y(temp)],min:[x(24),y(temp)],max:[x(40),y(temp)]},pressure],
   metrics:[M('In-situ density',value,'kg/m³'),M('Reference density',density(referenceTemp,referenceSal),'kg/m³'),
    M('Same parcel at surface',seawaterEOS(temp,salt,0),'kg/m³'),M('Pressure',p,'dbar')],
   data:[{label:'Parcel density (kg/m³) by sea pressure (dbar)',points:path(120,u=>[6000*u,seawaterEOS(temp,salt,6000*u)])},
    {label:'Density (kg/m³) by Practical Salinity at selected pressure',points:path(80,u=>[24+16*u,density(temp,24+16*u)])}]};
 });

export function planktonGrowth(z:number,turbidity:number,light:number,nutrient:number){
 const localLight=light*Math.exp(-z*turbidity),nutrientLocal=nutrient*(.12+.88*(1-Math.exp(-z/19)));
 const lightFactor=localLight/(.18+localLight),nutrientFactor=nutrientLocal/(.45+nutrientLocal);
 return {lightFactor,nutrientFactor,rate:1.55*Math.min(lightFactor,nutrientFactor)};
}
add('Plankton light and nutrient limitation',[
 P('Bottle depth',0,72,1,18,'m'),P('Light attenuation',.025,.18,.005,.073,'m⁻¹'),P('Surface irradiance scale',0,2,.05,1.2),
 P('Deep nutrient supply',0,4,.1,1.65,'µmol/L')
],String.raw`I=I_0e^{-kz},\quad \mu=\mu_{\max}\min\left(\frac I{I+K_I},\frac N{N+K_N}\right)`,
 'Lower a virtual bottle from bright, nutrient-poor water into darker, nutrient-richer water. Compare its light and nutrient bars with the depth profile. The smaller factor sets the growth rate in this Liebig minimum model. A zero supply of either resource stops modeled growth.',
 ([depth,k,light,nutrient])=>{
  const run=(d:number)=>planktonGrowth(d,k,light,nutrient),current=run(depth);
  const profile=path(100,u=>[u*72,run(u*72).rate]),z=(d:number)=>.61-d/72*1.18;
  const h=construct('bottle depth',0,depth,0,72,[-.57,z(0)],[-.57,z(72)]);
  const tank=Array.from({length:36},(_,i)=>{
   const d=i*2+1,data=run(d);
   return box(-.81,z((i+1)*2),.56,1.18/36+.002,data.lightFactor<data.nutrientFactor?ocean(data.rate/1.55):
    blend([30,42,75],[124,122,55],data.rate/1.55));
  });
  const xp=(rate:number)=>-.04+rate*.32;
  const bars=[{name:'Light',f:current.lightFactor,color:gold},{name:'Nutrient',f:current.nutrientFactor,color:mint}];
  return {lines:[...tank,L([[.0,z(0)],[.0,z(72)],[.49,z(72)]],axis),
    L(profile.map(([d,v]):Point=>[xp(v),z(d)]),cyan,2.4),L([h.at,[xp(current.rate),z(depth)]],foam,1),
    ...bars.flatMap((b,i)=>[box(.53,.35-i*.44,.32,.09,dark),box(.53,.35-i*.44,.32*b.f,.09,b.color)])],
   dots:[D(...h.at,6,foam),D(xp(current.rate),z(depth),5,cyan),cap(-.81,.82,'Bottle in the water column'),
    cap(-.02,.68,'Growth',cyan),...bars.map((b,i)=>cap(.53,.52-i*.44,b.name,b.color))],
   handles:[h],metrics:[M('Light factor',current.lightFactor),M('Nutrient factor',current.nutrientFactor),M('Local growth',current.rate,'day⁻¹'),
    ['Limiting resource',Math.abs(current.lightFactor-current.nutrientFactor)<1e-7?'Both':current.lightFactor<current.nutrientFactor?'Light':'Nutrient']],
   data:[{label:'Growth rate (day⁻¹) by depth (m)',points:profile},{label:'Light factor by depth (m)',points:path(72,u=>[72*u,run(72*u).lightFactor])},
    {label:'Nutrient factor by depth (m)',points:path(72,u=>[72*u,run(72*u).nutrientFactor])}]};
 });

const bins=88,frequencyMin=.036,frequencyMax=.475,df=(frequencyMax-frequencyMin)/bins;
export function oceanSpectrum(swell:number,wind:number,gain:number){
 const shape=(height:number,peak:number,width:number)=>{
  const weights=Array.from({length:bins},(_,i)=>Math.exp(-.5*((frequencyMin+(i+.5)*df-peak)/width)**2));
  const norm=weights.reduce((a,b)=>a+b,0)*df;
  return weights.map(w=>(gain*height/4)**2*w/norm);
 };
 const a=shape(swell,.092,.020),b=shape(wind,.225,.062);
 return a.map((s,i)=>({f:frequencyMin+(i+.5)*df,swell:s,wind:b[i],energy:s+b[i]}));
}
add('Wave spectrum and significant height',[
 P('Swell component height',0,5,.1,2.1,'m'),P('Wind sea component height',0,5,.1,1.55,'m'),
 P('Brush frequency center',.044,.468,.002,.112,'Hz'),P('Brush half-width',.012,.165,.003,.061,'Hz'),P('Component amplitude scale',.5,2,.05,1)
],String.raw`m_0=\int E(f)\,df,\quad H_s=4\sqrt{m_0},\quad a_i=\sqrt{2E_i\Delta f}`,
 'Brush across the swell and wind-sea peaks. The gold trace reconstructs only the selected frequency bins. Its amplitude uses twice the variance per bin under a fixed phase convention. The significant height comes from spectral variance, so doubling all component amplitudes doubles the significant height.',
 ([swell,wind,center,half,gain],time)=>{
  const data=oceanSpectrum(swell,wind,gain),varAll=data.reduce((s,p)=>s+p.energy*df,0),band=data.filter(p=>Math.abs(p.f-center)<=half);
  const varBand=band.reduce((s,p)=>s+p.energy*df,0),max=Math.max(.01,...data.map(p=>p.energy));
  const fx=(f:number)=>-.83+1.66*(f-frequencyMin)/(frequencyMax-frequencyMin),fy=(e:number)=>.03+.58*e/max;
  const trace=(set:typeof data,t:number)=>set.reduce((sum,p)=>sum+Math.sqrt(2*p.energy*df)*Math.cos(tau*p.f*t+Math.sin((p.f-frequencyMin)/df*2.05)*9),0);
  const sample=path(210,u=>[u*50,trace(band,u*50+time)]),total=path(210,u=>[u*50,trace(data,u*50+time)]);
  const ymax=Math.max(.2,...sample.map(p=>Math.abs(p[1])),...total.map(p=>Math.abs(p[1])));
  const lineAt=([t,h]:Point):Point=>[-.83+1.66*t/50,-.48+.21*h/ymax];
  const h=construct('frequency brush',2,center,.044,.468,[fx(.044),-.12],[fx(.468),-.12]);
  const x0=fx(clamp(center-half,frequencyMin,frequencyMax)),x1=fx(clamp(center+half,frequencyMin,frequencyMax));
  return {lines:[box(-.84,.02,1.68,.62,deep),box(x0,.03,x1-x0,.60,'#51465b'),L(data.map(p=>[fx(p.f),fy(p.swell)]),blue,2.4),
    L(data.map(p=>[fx(p.f),fy(p.wind)]),mint,2.4),L(data.map(p=>[fx(p.f),fy(p.energy)]),foam,1.3),
    L(total.map(lineAt),'#657f9d',1.5),L(sample.map(lineAt),gold,2.4),track(h)],
   dots:[D(...h.at,5,gold),cap(-.82,.84,'Swell peak',blue),cap(.20,.84,'Wind sea peak',mint),cap(-.82,-.70,'Selected frequencies in the surface trace',gold)],
   handles:[h],metrics:[M('Total spectral variance',varAll,'m²'),M('Significant wave height',4*Math.sqrt(varAll),'m'),
    M('Band-equivalent significant height',4*Math.sqrt(varBand),'m'),M('Variance in selected band',varAll?100*varBand/varAll:0,'%')],
   data:[{label:'Spectrum (m²/Hz) by frequency (Hz)',points:data.map(p=>[p.f,p.energy])},
    {label:'Band-limited surface trace (m) by time (s)',points:sample}]};
 });
