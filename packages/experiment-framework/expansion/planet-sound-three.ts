import {D,L,M,P,arrow,cyan,gold,model,violet,white,type Model,type Point,type XYZ} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPlanetSoundThree:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,definition:Model,spatial=false)=>{
 expansionPlanetSoundThree.push({studioId,name,category,objective,model:definition,...(spatial?{spatial:true}:{})});
};
const tau=2*Math.PI,rad=Math.PI/180;
const mint='#71dec1',rose='#f49a8b',dim='#718bab',slate='#243853',dark='#1a2841';
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const sample=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const area=(p:Point[],c:string,stroke=c)=>({...L([...p,p[0]],stroke,1),fill:c});
const panel=(x:number,y:number,w:number,h:number,color=dark)=>area([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
const polar=(center:Point,r:number,a:number):Point=>[center[0]+r*Math.cos(a),center[1]+r*Math.sin(a)];
const oval=(center:Point,rx:number,ry:number)=>sample(78,u=>[center[0]+rx*Math.cos(tau*u),center[1]+ry*Math.sin(tau*u)]);
const handle=(label:string,parameter:number,at:Point,min:Point,max:Point)=>({label,parameter,at,min,max});
const timeRail=(label:string,parameter:number,fraction:number,y=-.78)=>handle(label,parameter,[mix(-.75,.75,fraction),y],[-.75,y],[.75,y]);
const mark=(h:ReturnType<typeof handle>)=>D(...h.at,5,gold);
const track=(h:ReturnType<typeof handle>)=>L([h.min,h.max],dim,1.4);
const tint=(u:number)=>'rgb('+[Math.round(mix(44,112,clamp(u))),Math.round(mix(74,212,clamp(u))),Math.round(mix(102,188,clamp(u)))].join(',')+')';

export function synodicOrbit(radius:number){
 const period=radius**1.5;
 return {period,synodic:1/(1-1/period)};
}
add(6,'Synodic return of an outer planet','Planetary geometry','Advance the orbital clock and find the next opposition after Earth overtakes the outer planet.',model([
 P('Elapsed time',0,5,.025,.54,'yr'),P('Outer orbit radius',1.22,4.8,.01,1.52,'AU')
],String.raw`P=a^{3/2}\ {\rm yr},\qquad S=(1/P_\oplus-1/P)^{-1}`,
 'Begin with both planets on the same side of the Sun. Earth runs around the inner track faster and gains one full lap before the next opposition. The outer planet has completed only a fraction of its own sidereal orbit at that point.',
 ([time,radius])=>{
  const {period,synodic}=synodicOrbit(radius),centre:Point=[-.39,.09],outer=.27+.18*(radius-1.22)/3.58;
  const inner=polar(centre,.193,tau*time),exterior=polar(centre,outer,tau*time/period);
  const h=timeRail('orbital clock',0,time/5),rate=1-1/period;
  const sweep=(t:number,laps:number):Point=>[.09+.78*t/5,-.34+.90*laps/Math.max(1,5*rate)];
  const cycles=Array.from({length:Math.floor(5/synodic)},(_,i)=>(i+1)*synodic);
  return {lines:[panel(.07,-.43,.83,1.05),L(oval(centre,outer,outer),dim,1.8),L(oval(centre,.193,.193),cyan,1.6),
    L([centre,inner],cyan),L([centre,exterior],rose),L([sweep(0,0),sweep(5,5*rate)],mint,2.4),
    ...cycles.map(t=>L([sweep(t,0),sweep(t,t*rate)],dim)),track(h)],
   dots:[D(...centre,9,gold),D(...inner,5,cyan),D(...exterior,7,rose),D(...sweep(time,time*rate),5,gold),mark(h),
    ...cycles.map(t=>D(...sweep(t,t*rate),3,rose)),label(-.86,.79,'Solar system from above'),label(.10,.79,'Laps gained by Earth'),
    label(-.84,-.49,'Earth',cyan),label(-.49,-.49,'Outer planet',rose)],
   handles:[h],metrics:[M('Sidereal period',period,'yr'),M('Opposition interval',synodic,'yr'),M('Relative laps gained',time*rate,'')],
   data:[{label:'Relative laps by elapsed year',points:sample(100,u=>[5*u,5*u*rate])}]};
 }));

export function laplacePlane(radius:number,obliquity:number){
 const tilt=obliquity*rad,ratio=radius**5;
 const mid=.5*Math.atan2(Math.sin(2*tilt),ratio+Math.cos(2*tilt));
 const ring=(r:number,a:number):XYZ=>{
  const i=laplacePlaneTilt(r,tilt);
  return [r*Math.cos(a),r*Math.sin(a)*Math.sin(i),r*Math.sin(a)*Math.cos(i)];
 };
 return {tilt,mid,ratio,ring};
}
function laplacePlaneTilt(radius:number,tilt:number){
 return .5*Math.atan2(Math.sin(2*tilt),radius**5+Math.cos(2*tilt));
}
add(6,'Laplace plane of a satellite','Satellite dynamics','Move a circular satellite orbit through the region where planetary flattening and stellar gravity compete.',model([
 P('Satellite orbital radius',.35,2.2,.01,.89,'Laplace radii'),P('Planet obliquity',5,60,1,42,'°')
],String.raw`\sin 2(\epsilon-i)= (a/r_L)^5\sin 2i`,
 'A tilted planet’s equatorial bulge controls the orientation of nearby circular orbits. The star’s tidal torque favors the planet’s orbital plane farther away. The equilibrium ring turns between these planes as the distance grows. The circular quadrupole model uses modest obliquities and defines the Laplace radius where the two torque coefficients match.',
 ([radius,obliquity])=>{
  const g=laplacePlane(radius,obliquity),left:Point=[-.50,.05];
  const project=(x:number,y:number,z:number):Point=>[left[0]+.19*(x+.29*z),left[1]+.23*(y+.37*z)];
  const orbit=(r:number)=>sample(83,u=>project(...g.ring(r,tau*u)));
  const xy=(r:number,i:number):Point=>[.08+.81*(r-.35)/1.85,-.39+.98*i/(60*rad)];
  const h=handle('satellite orbital radius',0,xy(radius,g.mid),[.08,xy(radius,g.mid)[1]],[.89,xy(radius,g.mid)[1]]);
  return {lines:[panel(.05,-.48,.87,1.15),L([[-.96,left[1]],[.00,left[1]]],violet,1.1),
    ...[.46,.68,.95,1.30,1.63,2].map(r=>L(orbit(r),dim,1.3)),L(orbit(radius),gold,3),
    L(sample(100,u=>{const r=mix(.35,2.2,u);return xy(r,laplacePlaneTilt(r,g.tilt));}),cyan,2.5),
    L([xy(1,0),xy(1,60*rad)],violet),L([xy(radius,0),h.at],gold,1.3)],
   dots:[D(...left,11,rose),mark(h),label(-.89,.81,'Tilted rings'),label(.08,.81,'Equilibrium tilt'),
    label(.35,-.59,'Laplace radius',violet)],handles:[h],
   metrics:[M('Tilt to planet’s orbit',g.mid/rad,'°'),M('Stellar / planet torque coefficient',g.ratio,'')],
   data:[{label:'Equilibrium inclination (degrees) by radius (Laplace radii)',points:sample(120,u=>{const r=mix(.35,2.2,u);return [r,laplacePlaneTilt(r,g.tilt)/rad];})}]};
 }),true);

const eulerSolarSeconds=4.92549095e-6;
function chirpFrequency(mass:number,remaining:number){
 return (5/(256*remaining))**(3/8)/(Math.PI*(mass*eulerSolarSeconds)**(5/8));
}
add(6,'Gravitational-wave chirp mass','Gravitational-wave astronomy','Move through the final inspiral and compare the motion of the binary with its tightening wave train.',model([
 P('Time prior to merger',.10,1.5,.01,.63,'s'),P('Chirp mass',5,36,.5,18,'solar masses'),P('Mass ratio (lighter / heavier)',.25,1,.01,.65)
],String.raw`f(\tau)=\pi^{-1}(5/(256\tau))^{3/8}(G\mathcal M/c^3)^{-5/8},\quad \mathcal M=M\eta^{3/5}`,
 'Two orbiting masses lose orbital energy to gravitational radiation. The leading-order inspiral gets louder and faster as the separation shrinks. At a given frequency, a higher chirp mass sweeps upward faster. This normalized sketch stops before coalescence and omits merger, ringdown and distance.',
 ([remaining,mass,q])=>{
  const f=chirpFrequency(mass,remaining),total=mass*((1+q)**2/q)**.6;
  const endFrequency=chirpFrequency(mass,.10);
  const integrated=(t:number)=>tau*(8/5)*chirpFrequency(mass,1)*t**(5/8);
  const x=(t:number)=>-.02+.92*(1.5-t)/1.40;
  const strain=(t:number)=>(chirpFrequency(mass,t)/endFrequency)**(2/3)*Math.sin(integrated(t));
  const wave=(t:number):Point=>[x(t),.13+.37*strain(t)];
  const h=handle('time prior to merger',0,[x(remaining),-.41],[x(.10),-.41],[x(1.5),-.41]);
  const centre:Point=[-.54,.09],distance=.23*(remaining/1.5)**.25,phase=integrated(remaining)/2;
  const p=polar(centre,distance*q/(1+q),phase),s=polar(centre,distance/(1+q),phase+Math.PI);
  return {lines:[panel(-.06,-.46,.97,1.05),L(oval(centre,distance,distance),dim),
    L([p,s],mint,1.4),L(sample(720,u=>wave(mix(1.5,.10,u))),cyan,1.65),L([h.at,[x(remaining),.55]],gold,1.4),track(h)],
   dots:[D(...centre,2,dim),D(...p,13,rose),D(...s,5+q*8,violet),D(...wave(remaining),4,gold),mark(h),
    label(-.87,.79,'Inspiraling binary'),label(-.01,.79,'Normalized strain'),label(.49,-.57,'Merger →',dim)],handles:[h],
   metrics:[M('Wave frequency',f,'Hz'),M('Frequency sweep',3*f/(8*remaining),'Hz/s'),M('Total mass',total,'solar masses')],
   data:[{label:'Wave frequency (Hz) by seconds before merger',points:sample(100,u=>{const t=mix(.10,1.5,u);return [t,chirpFrequency(mass,t)];})},
    {label:'Normalized strain by seconds before merger',points:sample(720,u=>{const t=mix(1.5,.10,u);return [t,strain(t)];})}]};
 }));

const freshDepth=(head:number,density:number)=>1000*head/(density-1000);
add(7,'Freshwater lens beneath an island','Coastal groundwater','Raise the water table and compare the freshwater head with the much larger depth of the interface.',model([
 P('Freshwater head at island center',.15,1.6,.01,.72,'m'),P('Saltwater density',1018,1035,1,1025,'kg/m³'),P('Island half-width',.4,3,.05,1.55,'km')
],String.raw`z=\frac{\rho_f}{\rho_s-\rho_f}h`,
 'Fresh groundwater floats above denser saline groundwater. The Ghyben–Herzberg approximation balances pressure at a sharp, static interface. Matching pressure makes a small rise in freshwater head support a much deeper interface. The two vertical scales are different so the shallow water table remains visible.',
 ([head,density,width])=>{
  const half=.35+.31*(width-.4)/2.6,depth=freshDepth(head,density);
  const top=(u:number)=>.15+.31*head/1.6*(1-u*u),base=(u:number)=>.15-.74*depth/90*(1-u*u);
  const sections=(fn:(u:number)=>number)=>sample(85,z=>{const u=2*z-1;return [u*half,fn(u)];});
  const h=handle('freshwater head',0,[0,top(0)],[0,.15+.31*.15/1.6],[0,.46]);
  return {lines:[panel(-.90,-.65,1.80,.80,slate),
    area([...sections(u=>.15+.46*(1-u*u)**.74),[half,.15],[-half,.15]],'#725e5e'),
    area([...sections(top),...sections(base).reverse()],'#398c93',cyan),L([[-.90,.15],[-half,.15]],cyan,1.3),L([[half,.15],[.90,.15]],cyan,1.3),
    L([[0,base(0)],h.at],gold,1.5),L([[-.84,.15],[.84,.15]],dim),L(sections(top),mint,2.4)],
   dots:[mark(h),D(0,base(0),4,gold),label(-.87,.79,'Coastal aquifer section'),label(.38,-.52,'Saline water',white),
    label(-.36,.04,'Freshwater lens',white),label(.46,.23,'Sea level',cyan)],handles:[h],
   metrics:[M('Interface depth',depth,'m below sea level'),M('Depth / head',depth/head,'×'),M('Island width',2*width,'km')],
   data:[{label:'Interface elevation (m) by distance from center (km)',points:sample(95,v=>{const u=2*v-1;return [width*u,-depth*(1-u*u)];})}]};
 }));

const retreatSpeed=(areaKm:number,k:number,m:number)=>k*areaKm**m;
function retreatDistance(t:number,k:number,m:number,areaKm:number){
 const n=1-m;
 return areaKm-(Math.max(0,areaKm**n-k*n*t))**(1/n);
}
add(7,'Knickpoint retreat under stream power','Landscape evolution','Advance the river clock and follow the upstream migration of a steep break in channel elevation.',model([
 P('Elapsed time',0,1.7,.01,.64,'kyr'),P('Erodibility coefficient',.02,.16,.005,.065),P('Drainage area exponent',.25,.70,.01,.52)
],String.raw`E=K A^m S,\qquad \frac{dx}{dt}=K A(x)^m`,
 'When the downstream boundary drops, the lower channel drops first and a steep break propagates upstream. With a stream-power slope exponent of one, the shape can be represented by an advected step. The front slows here because the drainage area contributing flow shrinks upstream. Distance and area are scaled in this toy profile.',
 ([time,k,m])=>{
  const areaKm=6,dist=retreatDistance(time,k,m,areaKm),speed=retreatSpeed(areaKm-dist,k,m),front=.70-1.58*dist;
  const profile=(x:number,step:number):Point=>[x,-.25+.47*(.84-x)/1.68-.42/(1+Math.exp(-33*(x-step)))];
  const h=timeRail('elapsed river time',0,time/1.7);
  const current=sample(110,u=>profile(mix(-.84,.84,u),front)),original=sample(110,u=>profile(mix(-.84,.84,u),.70));
  return {lines:[area([...current,[.84,-.67],[-.84,-.67]],'#537477'),L(original,dim,1.4),L(current,cyan,3.1),
    L([[front,-.62],[front,profile(front,front)[1]]],gold),...arrow([.70,.53],[front,.53],gold),track(h)],
   dots:[D(...profile(front,front),5,gold),mark(h),label(-.86,.81,'Longitudinal river profile'),label(-.84,.60,'Upstream'),
    label(.46,.66,'Earlier front',dim)],handles:[h],
   metrics:[M('Retreat distance',dist,'scaled units'),M('Local retreat speed',speed,'units/kyr'),M('Contributing area',areaKm-dist,'scaled units')],
   data:[{label:'Retreat distance by elapsed time (kyr)',points:sample(85,u=>[1.7*u,retreatDistance(1.7*u,k,m,areaKm)])}]};
 }));

const receiverDelays=(depth:number,vp:number,ratio:number,ray:number)=>{
 const qp=Math.sqrt(1/vp**2-ray**2),qs=Math.sqrt((ratio/vp)**2-ray**2);
 return {converted:depth*(qs-qp),multiple:depth*(qs+qp),negative:depth*2*qs};
};
add(7,'Crustal thickness from receiver functions','Seismic imaging','Move the crust–mantle boundary and compare the spacing of three seismic conversion arrivals.',model([
 P('Crust thickness',18,56,.5,35,'km'),P('Crustal P-wave speed',5.6,7.1,.05,6.35,'km/s'),P('P / S speed ratio',1.55,1.96,.01,1.76),P('Ray parameter',.02,.09,.002,.06,'s/km')
],String.raw`t_{Ps}=H(q_s-q_p),\quad t_{PpPs}=H(q_s+q_p),\quad q_i=(V_i^{-2}-p^2)^{1/2}`,
 'An incoming P wave converts some energy into an S wave at the Moho. The slower S wave produces a delayed pulse after direct P, while reflections in the crust make later pulses. Move the Moho in the cross-section and compare the pulse arrival times for one horizontal layer.',
 ([depth,vp,ratio,ray])=>{
  const d=receiverDelays(depth,vp,ratio,ray),base=(z:number)=>.34-.92*(z-18)/38;
  const h=handle('Moho depth',0,[-.52,base(depth)],[-.52,base(18)],[-.52,base(56)]);
  const waves=[{at:d.converted,a:.40,c:cyan},{at:d.multiple,a:.26,c:mint},{at:d.negative,a:-.24,c:rose}];
  const pulse=(t:number)=>waves.reduce((s,w)=>s+w.a*Math.exp(-(((t-w.at)/.41)**2)/2),0);
  const graph=(t:number):Point=>[.11+.79*t/40,-.06+pulse(t)];
  return {lines:[panel(-.85,-.62,.70,1.24,slate),panel(-.85,base(depth),.70,.62-base(depth),'#5a5066'),panel(.06,-.62,.86,1.24),
    L([[-.85,base(depth)],[-.15,base(depth)]],gold,2),L([[-.77,-.65],[-.70,base(depth)],[-.38,.62]],rose,2.2),
    L([[-.70,base(depth)],[-.54,.62]],cyan,2.2),L(sample(180,u=>graph(40*u)),white,2.2),
    ...waves.map(w=>L([[graph(w.at)[0],-.51],graph(w.at)],w.c,1))],
   dots:[D(-.54,.62,4,cyan),D(-.38,.62,4,rose),mark(h),...waves.map(w=>D(...graph(w.at),3,w.c)),
    label(-.84,.82,'Crust and Moho'),label(.09,.82,'Receiver trace'),label(.1,-.72,'Ps',cyan),label(.30,-.72,'PpPs',mint),label(.53,-.72,'PsPs + PpSs',rose)],
   handles:[h],metrics:[M('Ps delay',d.converted,'s'),M('PpPs delay',d.multiple,'s'),M('PsPs + PpSs delay',d.negative,'s')],
   data:[{label:'Modeled receiver amplitude by seconds after P',points:sample(240,u=>[40*u,pulse(40*u)])}]};
 }));

const survival=(distance:number,severity:number,scale:number)=>.82*Math.exp(-severity*Math.exp(-distance/scale));
add(8,'Distance-dependent seedling survival','Forest ecology','Move a seedling away from its parent and compare survival with local seed supply.',model([
 P('Distance from parent tree',0,30,.5,8,'m'),P('Enemy pressure near parent',.1,4,.05,2.7),P('Enemy pressure reach',2,14,.1,7,'m')
],String.raw`p_{\rm survive}(r)=p_\infty\exp[-\lambda_0e^{-r/\ell}]`,
 'Enemies specialized on a host can concentrate around a parent tree and suppress nearby seedlings. Seeds also tend to land close to their source. This Janzen–Connell example contrasts survival per arriving seed with expected recruits along a transect, which multiply survival by a declining seed supply.',
 ([distance,severity,scale])=>{
  const trunk:Point=[-.77,.13],r=(d:number)=>-.77+1.61*d/30,seed=(d:number)=>Math.exp(-d/11);
  const recruit=(d:number)=>seed(d)*survival(d,severity,scale),h=handle('distance from parent tree',0,[r(distance),.13],[r(0),.13],[r(30),.13]);
  const chart=(d:number,v:number):Point=>[r(d),-.66+.59*v];
  const cols=Array.from({length:29},(_,i)=>{
   const d=30*i/29,x=r(d),c=tint(.64*(1-Math.exp(-severity*Math.exp(-d/scale))));
   return panel(x,.09,.054,.25,c);
  });
  return {lines:[panel(-.83,-.70,1.72,.62),...cols,L([[trunk[0],.13],[trunk[0],.52]],'#ca9c75',5),
    L(sample(100,u=>chart(30*u,seed(30*u))),violet,1.9),L(sample(100,u=>chart(30*u,survival(30*u,severity,scale))),cyan,2.2),
    L(sample(100,u=>chart(30*u,recruit(30*u))),mint,2.5),L([[r(distance),-.70],[r(distance),.39]],gold,1.4)],
   dots:[D(-.77,.55,20,'#558f82'),D(-.83,.49,11,'#609987'),D(-.69,.49,12,'#609987'),mark(h),
    D(...chart(distance,recruit(distance)),4,mint),label(-.87,.81,'Distance from parent'),label(.09,.48,'Enemy exposure',mint),
    label(-.85,-.78,'Seed supply',violet),label(-.27,-.78,'Survival',cyan),label(.25,-.78,'Recruitment',mint)],handles:[h],
   metrics:[M('Survival per arriving seed',100*survival(distance,severity,scale),'%'),M('Relative recruitment',recruit(distance),'')],
   data:[{label:'Survival by distance (m)',points:sample(100,u=>[30*u,survival(30*u,severity,scale)])},
    {label:'Relative recruitment by distance (m)',points:sample(100,u=>[30*u,recruit(30*u)])}]};
 }));

add(8,'Ecological stoichiometry and limiting nutrients','Nutrient limitation','Allocate a fixed nutrient supply between nitrogen and phosphorus and find the highest biomass yield.',model([
 P('Nitrogen share of supplied atoms',.60,.99,.005,.87),P('Total nutrient supply',65,310,5,145,'µmol'),P('Biomass nitrogen / phosphorus ratio',6,28,1,16)
],String.raw`B=\min\!\left(N/k,P\right),\qquad k=N_{\rm cell}/P_{\rm cell}`,
 'Each unit of biomass requires a fixed number of nitrogen and phosphorus atoms. Adding more of the nutrient already in excess leaves growth unchanged. With a fixed total supply, the highest biomass occurs when the supply ratio matches the biomass recipe. Here biomass is measured as its incorporated phosphorus.',
 ([share,total,recipe])=>{
  const n=total*share/recipe,p=total*(1-share),yieldP=Math.min(n,p),best=recipe/(recipe+1);
  const x=(s:number)=>.06+.83*(s-.60)/.39,unit=Math.max(total*.4,1),bars=(v:number)=>1.04*v/unit;
  const graph=(s:number,y:number):Point=>[x(s),-.36+bars(y)];
  const h=handle('nitrogen share',0,[x(share),-.47],[x(.60),-.47],[x(.99),-.47]);
  const yMax=.61,left=-.89;
  return {lines:[panel(left,-.42,.78,1.10),panel(.02,-.42,.89,1.10),panel(left+.07,-.36,.13,bars(n),cyan),
    panel(left+.31,-.36,.13,bars(p),violet),panel(left+.55,-.36,.13,bars(yieldP),mint),
    L(sample(110,u=>{const s=mix(.60,.99,u);return graph(s,total*s/recipe);}),cyan,2),
    L(sample(110,u=>{const s=mix(.60,.99,u);return graph(s,total*(1-s));}),violet,2),
    L(sample(110,u=>{const s=mix(.60,.99,u);return graph(s,Math.min(total*s/recipe,total*(1-s)));}),mint,3),
    L([[x(best),-.39],[x(best),yMax]],dim),L([h.at,graph(share,yieldP)],gold,1.4),track(h)],
   dots:[mark(h),D(...graph(share,yieldP),4,gold),label(left,.81,'Biomass each could feed'),label(.02,.81,'Yield by supply ratio'),
    label(left+.08,-.47,'N',cyan),label(left+.32,-.47,'P',violet),label(left+.57,-.47,'Yield',mint)],handles:[h],
   metrics:[['Limiting nutrient',Math.abs(n-p)<.05?'Co-limited':n<p?'Nitrogen':'Phosphorus'],M('Biomass P incorporated',yieldP,'µmol'),M('Optimal N share',best*100,'%')],
   data:[{label:'Biomass P (µmol) by nitrogen share',points:sample(100,u=>{const s=mix(.60,.99,u);return [s,Math.min(total*s/recipe,total*(1-s))];})}]};
 }));

function refuges(dispersal:number,good:number,bad:number){
 const history:Point[]=[[.55,.55]];
 for(let i=0;i<14;i++){
  const [a,b]=history[i],growthA=i%2?good:bad,growthB=i%2?bad:good;
  const nextA=growthA*a/(1+.7*a),nextB=growthB*b/(1+.7*b);
  history.push([mix(nextA,nextB,dispersal),mix(nextB,nextA,dispersal)]);
 }
 return history;
}
add(8,'Temporal rescue under alternating refuges','Spatial population dynamics','Connect two patches that take turns being favorable and compare their population history with isolation.',model([
 P('Dispersal between patches',0,.5,.01,.23),P('Growth in favorable years',1.65,3.2,.05,2.7),P('Growth in unfavorable years',.15,.65,.01,.28),P('Year in the comparison',0,14,1,7)
],String.raw`N'_i=\frac{r_iN_i}{1+0.7N_i},\qquad N_{i,t+1}=(1-d)N'_i+dN'_j`,
 'Two habitats alternate between good and bad years. When movement follows growth, a patch that just had a good year can replenish the patch that just had a bad year. Compare the connected total with the same habitats in isolation. The starting populations match and the favorable habitat switches every year.',
 ([dispersal,good,bad,year])=>{
  const linked=refuges(dispersal,good,bad),isolated=refuges(0,good,bad),current=linked[year];
  const xy=(i:number,v:number):Point=>[.10+.77*i/14,-.48+.99*v/4];
  const total=(p:Point)=>p[0]+p[1],h=handle('fraction dispersing',0,[-.56,.53-1.02*dispersal],[-.56,.53],[-.56,.02]);
  const nodes:Point[]=[[-.78,.27],[-.31,.27]];
  return {lines:[panel(.06,-.52,.85,1.05),L([nodes[0],nodes[1]],dim,1.1+dispersal*14),
    L(oval(nodes[0],.16,.17),year%2===0?cyan:dim,2),L(oval(nodes[1],.16,.17),year%2===1?cyan:dim,2),
    L(linked.map((p,i)=>xy(i,total(p))),mint,2.5),L(isolated.map((p,i)=>xy(i,total(p))),rose,2.2),
    L([xy(year,0),xy(year,total(current))],gold,1.4),track(h)],
   dots:[D(...nodes[0],9+current[0]*14,violet),D(...nodes[1],9+current[1]*14,cyan),D(...xy(year,total(current)),5,gold),mark(h),
    label(-.87,.80,'Alternating habitats'),label(-.86,-.50,'Widen the corridor',dim),label(.07,.80,'Total population'),
    label(.10,-.69,'Connected',mint),label(.52,-.69,'Isolated',rose)],
   handles:[h],metrics:[M('Connected population',total(current),'relative units'),M('Isolated population',total(isolated[year]),'relative units')],
   data:[{label:'Connected population by year',points:linked.map((p,i)=>[i,total(p)])},{label:'Isolated population by year',points:isolated.map((p,i)=>[i,total(p)])}]};
 }));

const vaporLevels=[1000,900,800,700,600,500,400,300,200];
const moistureAt=(p:number,base:number)=>base*Math.exp(-(1000-p)/200)*.001;
const windAt=(p:number,peak:number,jet:number)=>4+peak*Math.exp(-(((p-jet)/148)**2)/2);
function vaporFlux(base:number,peak:number,jet:number){
 const layers=vaporLevels.slice(1).map((p,i)=>{
  const q=(p+vaporLevels[i])/2;
  return moistureAt(q,base)*windAt(q,peak,jet)*10_000/9.81;
 });
 return {layers,total:layers.reduce((a,b)=>a+b,0)};
}
add(9,'Integrated vapor transport','Atmospheric rivers','Move a wind maximum through the moisture profile and compare the layer contributions to vapor transport.',model([
 P('Pressure at wind maximum',450,970,10,825,'hPa'),P('Near-surface specific humidity',5,23,.25,16,'g/kg'),P('Peak wind above background',6,37,.5,24,'m/s')
],String.raw`\mathrm{IVT}\simeq\sum_i q_i U_i\,\Delta p_i/g`,
 'A column transports more vapor when strong wind coincides with a moist part of the profile. The layer strips show each contribution to the vertical sum. This column uses a single horizontal wind direction and a midpoint approximation in pressure layers.',
 ([jet,base,peak])=>{
  const y=(p:number)=>-.64+1.35*(1000-p)/800,w=(p:number)=>-.39+windAt(p,peak,jet)/41*.45;
  const q=(p:number)=>-.85+moistureAt(p,base)/.023*.37,{layers,total}=vaporFlux(base,peak,jet);
  const h=handle('pressure at wind maximum',0,[w(jet),y(jet)],[w(jet),y(450)],[w(jet),y(970)]);
  const strips=layers.map((value,i)=>panel(.18,y(vaporLevels[i])+.012,.66*value/820,.145,tint(value/420)));
  return {lines:[panel(-.88,-.65,.94,1.37),panel(.13,-.65,.74,1.37),...strips,
    L(sample(95,u=>{const p=1000-800*u;return [q(p),y(p)];}),mint,2.5),
    L(sample(95,u=>{const p=1000-800*u;return [w(p),y(p)];}),violet,2.3),
    L([[-.88,y(jet)],[.90,y(jet)]],gold,1.15)],
   dots:[mark(h),label(-.86,.86,'Humidity',mint),label(-.39,.86,'Wind',violet),label(.14,.86,'Layer transport'),
    label(-.84,-.77,'Surface',dim)],handles:[h],
   metrics:[M('Integrated vapor transport',total,'kg/(m·s)'),M('Lowest layer contribution',layers[0],'kg/(m·s)')],
   data:[{label:'Layer vapor transport (kg/(m·s)) by midpoint pressure (hPa)',points:layers.map((v,i)=>[(vaporLevels[i]+vaporLevels[i+1])/2,v])}]};
 }));

function brightBand(height:number,freezing:number,width:number,boost:number){
 return 23-10*clamp((height-freezing)/.60)+boost*Math.exp(-(((height-freezing+.24)/width)**2)/2);
}
add(9,'Radar bright band beneath the melting level','Radar meteorology','Sweep the radar beam up through a column of precipitation and locate the strong echo where snow melts.',model([
 P('Beam center altitude',.3,4.6,.05,2.3,'km'),P('Freezing level',1.15,3.65,.05,2.85,'km'),P('Melting-layer width scale',.13,.50,.01,.29,'km'),P('Melting echo enhancement',3,16,.5,11,'dB')
],String.raw`Z_{\rm dBZ}(z)=Z_{\rm base}(z)+A e^{-(z-z_m)^2/(2\sigma^2)}`,
 'Melting snowflakes can look unusually reflective to weather radar. Their outer water coating scatters like liquid water while the particles are still large. Scan across the modeled bright band just below the freezing level. A strong echo there can overstate the rain rate reaching the ground.',
 ([beam,freezing,width,boost])=>{
  const y=(z:number)=>-.57+1.21*z/5,zAt=(z:number)=>brightBand(z,freezing,width,boost),gx=(v:number)=>.19+.66*(v-10)/30;
  const h=handle('beam center altitude',0,[-.46,y(beam)],[-.46,y(.3)],[-.46,y(4.6)]);
  const layers=Array.from({length:42},(_,i)=>{const z=5*i/42;return panel(-.81,y(z),.64,1.21/42+.002,tint((zAt(z)-9)/27));});
  const graph=sample(140,u=>[gx(zAt(5*u)),y(5*u)]);
  return {lines:[...layers,panel(.13,-.61,.76,1.29),L(graph,cyan,2.8),L([[-.85,y(freezing)],[.87,y(freezing)]],violet),
    L([[-.84,y(beam)],[gx(zAt(beam)),y(beam)]],gold,1.4)],
   dots:[mark(h),D(gx(zAt(beam)),y(beam),5,gold),label(-.84,.82,'Precipitation column'),label(.15,.82,'Reflectivity'),
    label(-.85,-.71,'Gold · radar beam',gold),label(.12,-.71,'Violet · freezing level',violet)],handles:[h],
   metrics:[M('Sampled reflectivity',zAt(beam),'dBZ'),M('Melting enhancement center',freezing-.24,'km'),M('Beam above freezing level',beam-freezing,'km')],
   data:[{label:'Radar reflectivity (dBZ) by altitude (km)',points:sample(130,u=>[5*u,zAt(5*u)])}]};
 }));

add(9,'Bowen ratio and sensible heating','Surface energy budget','Divide the available energy between evaporation and warming the air, and compare the two fluxes.',model([
 P('Evaporative fraction',.05,.90,.01,.39),P('Net radiation',170,710,5,465,'W/m²'),P('Ground heat flux share',.03,.33,.01,.13)
],String.raw`R_n=G+H+LE,\qquad B=\frac{H}{LE}=\frac{1-f}{f}`,
 'After heat flows into the ground, the surface can warm the air directly or use energy to evaporate water. The Bowen ratio compares sensible to latent heat flux. Drag the split between the two atmospheric fluxes. Their sum stays fixed while net radiation and ground storage stay fixed.',
 ([fraction,net,groundShare])=>{
  const ground=net*groundShare,available=net-ground,sensible=available*(1-fraction),latent=available*fraction;
  const a=-.80,b=.80,width=1.60,x=(f:number)=>a+width*(1-groundShare)*f;
  const h=handle('evaporative fraction',0,[x(fraction),-.13],[x(.05),-.13],[x(.90),-.13]);
  const landY=-.40, rise=(flux:number)=>.40+flux*.48/710;
  return {lines:[panel(a-.04,landY- .11,width+.08,.11,'#80685c'),
    panel(a,-.24,x(fraction)-a,.22,'#348b91'),panel(x(fraction),-.24,x(1)-x(fraction),.22,'#ae716a'),
    panel(x(1),-.24,b-x(1),.22,'#8276aa'),L([[a,.73],[a,.24]],gold,2.35),
    ...arrow([-.55,.00],[-.55,rise(latent)],cyan),...arrow([.16,.00],[.16,rise(sensible)],rose),
    ...arrow([.62,landY],[.62,-.65-ground*.20/710],violet),
    ...sample(15,u=>[-.78+1.54*u,landY-.055]).map(([x,y])=>L([[x-.035,y-.032],[x+.027,y+.032]],'#967b70',1))],
   dots:[mark(h),label(-.83,.85,'Net radiation',gold),label(-.66,.67,'Evaporation',cyan),label(.04,.70,'Warmer air',rose),
    label(.48,-.76,'Ground storage',violet)],handles:[h],
   metrics:[M('Sensible heat',sensible,'W/m²'),M('Latent heat',latent,'W/m²'),M('Ground heat',ground,'W/m²'),M('Bowen ratio',sensible/latent,'')],
   data:[{label:'Heat flux components (1 ground, 2 sensible, 3 latent)',points:[[1,ground],[2,sensible],[3,latent]]}]};
 }));
