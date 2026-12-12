import {D,L,M,P,arrow,cyan,gold,model,select,violet,white,type Model,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPlanetSoundTwo:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,definition:Model,spatial=false)=>{
 expansionPlanetSoundTwo.push({studioId,name,category,objective,model:definition,...(spatial?{spatial:true}:{})});
};
const tau=2*Math.PI,rad=Math.PI/180,mint='#70dbbd',rose='#f29b80',slate='#263b57',dim='#6983a3',deep='#172940';
const clamp=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const path=(n:number,p:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>p(i/n));
const note=(x:number,y:number,s:string,c=white)=>D(x,y,1,c,s);
const fill=(p:Point[],color:string,edge=color)=>({...L([...p,p[0]],edge,1.1),fill:color});
const box=(x:number,y:number,w:number,h:number,c:string)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],c);
const knob=(label:string,parameter:number,value:number,min:number,max:number,y=-.78)=>({label,parameter,
 at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point});
const rail=(h:ReturnType<typeof knob>)=>L([h.min,h.max],dim,1.35);
const color=(a:number[],b:number[],u:number)=>'rgb('+a.map((x,i)=>Math.round(mix(x,b[i],clamp(u)))).join(',')+')';

export function pointLensShift(along:number,impact:number,einstein:number){
 const u=Math.hypot(along,impact),denom=u*u+2;
 return {dx:einstein*along/denom,dy:einstein*impact/denom,magnification:denom/(u*Math.sqrt(u*u+4))};
}
add(6,'Astrometric microlensing loop','Gravitational lensing','Move the source through closest approach and compare astrometric shift with brightening.',model([
 P('Position along source path',-4,4,.05,-1.4),P('Closest approach',.16,2.2,.01,.58,'Einstein radii'),P('Einstein angle',.10,2.4,.05,.80,'mas')
],String.raw`\delta\boldsymbol\theta=\theta_E\boldsymbol u/(|\boldsymbol u|^2+2)`,
 'Move the source along a straight path past an unseen point lens. The centroid of the unresolved images traces a loop relative to the unlensed source. At closest approach the brightness peaks, while the maximum displacement occurs at a separation of √2 Einstein radii if the source passes that close.',
 ([u,b,e])=>{
  const g=pointLensShift(u,b,e),h=knob('position along source path',0,u,-4,4);
  const sky=(x:number,y:number):Point=>[-.48+x*.95,.03+y*.88];
  const track=path(130,t=>{const p=pointLensShift(12*t-6,b,1);return sky(p.dx,p.dy);});
  const history=path(100,t=>{const x=8*t-4;return [x,pointLensShift(x,b,e).magnification];});
  const peak=pointLensShift(0,b,e).magnification;
  const flux=([x,y]:Point):Point=>[.07+.78*(x+4)/8,-.28+.70*(y-1)/(peak-1)];
  return {lines:[box(-.87,-.44,.77,1.08,deep),box(.04,-.44,.84,1.08,slate),L([sky(-.39,0),sky(.39,0)],dim),
    L([sky(0,-.39),sky(0,.64)],dim),L(track,cyan,2.6),...arrow(sky(0,0),sky(g.dx/e,g.dy/e),gold),
    L(history.map(flux),mint,2.6),rail(h)],
   dots:[D(...sky(g.dx/e,g.dy/e),5,gold),D(...flux([u,g.magnification]),5,gold),D(...h.at,5,gold),
    note(-.83,.83,'Centroid offset loop'),note(.07,.83,'Brightness rise')],handles:[h],
   metrics:[M('Centroid displacement',Math.hypot(g.dx,g.dy),'mas'),M('Relative magnification',g.magnification)],
   data:[{label:'Magnification by path position',points:history},{label:'Centroid east and north offsets (mas)',points:path(100,t=>{const p=pointLensShift(8*t-4,b,e);return [p.dx,p.dy];})}]};
 }));

export function lightEcho(delay:number,sheet:number){
 return {radius:Math.sqrt(delay*delay+2*sheet*delay),delay,sheet,depthAt:(r:number)=>(r*r-delay*delay)/(2*delay)};
}
add(6,'Dust-sheet light echo','Transient astronomy','Advance the delay and match the observed ring to the moving isodelay intersection.',model([
 P('Time since direct flash',.08,2,.01,.64,'yr'),P('Dust sheet toward observer',.15,2.4,.01,1.1,'ly'),P('Dust patch radius',.5,4.5,.05,3.1,'ly')
],String.raw`\sqrt{r^2+z^2}-z=ct,\qquad r_{\rm echo}=\sqrt{(ct)^2+2zct}`,
 'Advance the arrival delay and watch the paraboloid of equal extra light travel time cut through a stationary dust sheet. The intersection makes an expanding ring. A fast-looking rim does not carry dust or a signal sideways. The thin sheet and distant observer are idealizations.',
 ([delay,sheet,aperture])=>{
  const g=lightEcho(delay,sheet),h=knob('time since direct flash',0,delay,.08,2);
  const cut=(r:number,z:number):Point=>[-.47+r*.079,-.18+z*.24];
  const angle=(u:number,r:number):Point=>[.44+.077*r*Math.cos(tau*u),.13+.104*r*Math.sin(tau*u)];
  const exists=g.radius<=aperture;
  const parabola=path(100,u=>{const r=9*u-4.5;return cut(r,clamp(g.depthAt(Math.abs(r)),-1.7,3.05));});
  return {lines:[box(-.86,-.60,.79,1.28,deep),L(parabola,cyan,2.7),
    L([cut(-aperture,sheet),cut(aperture,sheet)],violet,3),
    ...(exists?[L([cut(0,0),cut(g.radius,sheet)],gold,1.4),L([cut(0,0),cut(-g.radius,sheet)],gold,1.4)]:[]),
    fill(path(72,u=>angle(u,aperture)),slate,dim),
    ...(exists?[L(path(100,u=>angle(u,g.radius)),gold,2.9)]:[]),rail(h)],
   dots:[D(...cut(0,0),5,white),...(exists?[D(...cut(g.radius,sheet),4,gold),D(...cut(-g.radius,sheet),4,gold)]:[]),
    D(...h.at,5,gold),note(-.83,.84,'Equal-delay section'),note(.13,.84,'Face-on dust patch')],
   handles:[h],metrics:[M('Ring radius',g.radius,'ly'),['Illuminated ring',exists?'Inside the dust patch':'Beyond the dust patch']],
   data:[{label:'Ring radius (ly) by arrival delay (yr)',points:path(100,u=>{const t=.08+1.92*u;return [t,lightEcho(t,sheet).radius];})}]};
 }),true);

export function nodeDrift(altitude:number,inclination:number){
 const a=6378.137+altitude,n=Math.sqrt(398600.4418/a**3);
 return -1.5*.00108263*n*(6378.137/a)**2*Math.cos(rad*inclination)*86400/rad;
}
add(6,'Orbit node precession from oblateness','Orbital perturbations','Scrub time and reverse the drift by crossing polar inclination.',model([
 P('Time after reference pass',0,80,1,21,'days'),P('Circular orbit altitude',350,1700,10,650,'km'),P('Inclination',18,162,1,68,'°')
],String.raw`\dot\Omega=-\tfrac32J_2 n(R/a)^2\cos i`,
 'Compare the current and initial orbital planes around the schematic equator. Earth’s oblateness slowly rotates the ascending node. Take the inclination through 90° to see the secular drift vanish and reverse. The model retains the first-order J₂ term for circular orbits.',
 ([time,alt,i])=>{
  const speed=nodeDrift(alt,i),rotate=speed*time*rad,h=knob('time after reference pass',0,time,0,80);
  const project=(x:number,y:number,z:number):Point=>[-.33+.46*x,.12+.47*y+.20*z];
  const circle=(t:number,n:number)=>{
   const a=t*tau,x=Math.cos(a),z=Math.sin(a)*Math.cos(i*rad),y=Math.sin(a)*Math.sin(i*rad);
   return project(x*Math.cos(n)-z*Math.sin(n),y,x*Math.sin(n)+z*Math.cos(n));
  };
  const plan=(a:number,r:number):Point=>[.45+r*.30*Math.cos(a),.16+r*.43*Math.sin(a)];
  return {lines:[fill(path(94,u=>project(.58*Math.cos(tau*u),0,.58*Math.sin(tau*u))),slate,dim),
    L(path(90,u=>circle(u,0)),violet,1.9),L(path(90,u=>circle(u,rotate)),cyan,2.6),
    L(path(90,u=>plan(tau*u,1)),dim),L([plan(0,0),plan(0,1)],violet),L([plan(0,0),plan(rotate,1)],gold,2.6),
    L(path(60,u=>plan(u*rotate,.58)),gold,1.6),rail(h)],
   dots:[D(...plan(rotate,1),6,gold),D(...circle(0,rotate),5,gold),D(...h.at,5,gold),
    note(-.83,.84,'Reference and current plane'),note(.15,.83,'Node angle from above')],handles:[h],
   metrics:[M('Nodal drift rate',speed,'°/day'),M('Accumulated turn',speed*time,'°')],
   data:[{label:'Node angle change (degrees) by elapsed day',points:path(80,u=>[80*u,80*u*speed])}]};
 }));

function glacierSpeed(thick:number,slope:number){
 const stress=917*9.81*thick*Math.sin(rad*slope);
 return {stress,deformation:2*2.4e-24*stress**3*thick/4*31557600};
}
add(7,'Glacier sliding and internal deformation','Glacier mechanics','Change basal sliding and compare the velocity at the bed and surface.',model([
 P('Basal slip velocity',0,90,1,27,'m/yr'),P('Ice thickness',70,450,5,220,'m'),P('Surface slope',1,7,.1,3.2,'°')
],String.raw`u(z)=u_b+2A(\rho g\sin\alpha)^3[H^4-(H-z)^4]/4`,
 'Drag the basal slip speed and compare it with shear that builds upward from the bed. Sliding adds the same velocity everywhere. The shape of the deformation profile follows the cubic Glen law in an ideal uniform slab with fixed softness.',
 ([slip,thick,slope])=>{
  const g=glacierSpeed(thick,slope),h=knob('basal slip velocity',0,slip,0,90);
  const value=(u:number)=>slip+g.deformation*(1-(1-u)**4),surfaceSpeed=value(1),max=Math.max(1,surfaceSpeed);
  const y=(u:number)=>-.46+1.01*u;
  const X=(u:number,v:number):Point=>[.02+v*.80/max,y(u)];
  return {lines:[fill([[-.85,-.51],[-.16,-.42],[-.16,.48],[-.85,.59]],'#2c6680',cyan),
    L([[-.87,-.53],[-.15,-.46]],rose,3),...Array.from({length:8},(_,i)=>{
     const u=(i+.26)/8,x=-.78+value(u)*.54/max;
     return arrow([-.80,y(u)],[x,y(u)],mint);
    }).flat(),box(-.01,-.49,.87,1.09,deep),L([X(0,slip),X(1,slip)],violet,1.6),
    L(path(82,u=>X(u,value(u))),cyan,2.9),rail(h)],
   dots:[D(...X(0,slip),5,gold),D(...X(1,surfaceSpeed),5,gold),D(...h.at,5,gold),note(-.83,.83,'Ice slab motion'),note(.02,.83,'Velocity through depth')],
   handles:[h],metrics:[M('Basal shear stress',g.stress/1000,'kPa'),M('Surface speed',surfaceSpeed,'m/yr'),M('Sliding share',100*slip/surfaceSpeed,'%')],
   data:[{label:'Speed (m/yr) by height above bed (m)',points:path(100,u=>[u*thick,value(u)])}]};
 }));

function soilRetention(p:number,texture:number,wet:number){
 const alpha=([.080,.029,.008][texture])*(wet?1.65:1),n=[2.0,1.52,1.31][texture],m=1-1/n;
 return .05+.39/(1+(alpha*p)**n)**m;
}
add(7,'Soil water retention hysteresis','Soil physics','At the same suction compare wetting, drying and the filled pore fraction.',model([
 P('Suction scale',0,3,.01,1.38,'log decade'),select('Pore mixture',['Sandy','Loamy','Fine textured'],1),select('Selected branch',['Drying','Wetting'])
],String.raw`\theta(h)=\theta_r+(\theta_s-\theta_r)[1+(\alpha h)^n]^{-(1-1/n)}`,
 'Move the suction cursor across fitted wetting and drying branches. Under the same suction, the model retains a different water fraction depending on wetting history. The pore mosaic encodes saturation only; the paired van Genuchten curves are illustrative rather than a pore-scale simulation.',
 ([log,texture,wet])=>{
  const h=knob('suction scale',0,log,0,3),p=10**log-1,current=soilRetention(p,texture,wet);
  const graph=(x:number,y:number):Point=>[-.82+.33*x,-.43+2.26*(y-.05)];
  const branches=[0,1].map(w=>path(100,u=>[3*u,soilRetention(10**(3*u)-1,texture,w)]));
  const pores=Array.from({length:45},(_,i)=>{
   const x=.31+.086*(i%6),y=.58-.123*Math.floor(i/6),radius=.025+.011*((i*11)%7)/6;
   return D(x,y,radius*146,(i*17)%45<Math.round(45*(current-.05)/.39)?cyan:dim);
  });
  return {lines:[box(-.86,-.48,1.07,1.10,deep),L(branches[0].map(([x,y])=>graph(x,y)),mint,2.7),
    L(branches[1].map(([x,y])=>graph(x,y)),violet,2.7),L([graph(log,.05),graph(log,.44)],gold,1.4),
    box(.27,-.43,.55,1.07,slate),rail(h)],
   dots:[...pores,D(...graph(log,current),5,gold),D(...h.at,5,gold),note(-.82,.84,'Two moisture branches'),
    note(.29,.84,'Pore water proxy'),note(-.81,-.63,'Drying · mint'),note(-.13,-.63,'Wetting · violet')],
   handles:[h],metrics:[M('Suction',p,'kPa'),M('Selected water content',current),M('Drying minus wetting',soilRetention(p,texture,0)-soilRetention(p,texture,1))],
   data:branches.map((b,i)=>({label:i?'Wetting water fraction by suction (kPa)':'Drying water fraction by suction (kPa)',points:b.map(([x,y])=>[10**x-1,y])}))};
 }));

const strata=[-.38,-.13,.13,.38],rocks=['#74665d','#3d5779','#95736b','#547881'];
function foldSurface(x:number,along:number,amplitude:number,plunge:number){return amplitude*Math.cos(Math.PI*x)-along*Math.tan(rad*plunge);}
add(7,'Plunging fold outcrop pattern','Structural geology','Rotate the plunge and move a section to compare the subsurface fold and exposed contacts.',model([
 P('Axis plunge',18,65,1,33,'°'),P('Fold amplitude',.18,.55,.01,.35),P('Section along axis',-.82,.82,.01,.21)
],String.raw`z_j(x,y)=h_j+A\cos(\pi x)-y\tan i`,
 'Slide a cross-section along the fold axis. Changing plunge alters where each curved bed intersects the horizontal erosion surface, while the cross-section keeps the same folded shape and shifts vertically. The flat erosion plane and cylindrical geometry are idealized.',
 ([plunge,amp,along])=>{
  const map=(x:number,y:number):Point=>[-.45+x*.38,.07+y*.58];
  const section=(x:number,z:number):Point=>[.45+x*.35,.05+z*.40];
  const h=knob('section along axis',2,along,-.82,.82);
  const traces=strata.map(base=>path(100,u=>{const x=2*u-1;return [x,(base+foldSurface(x,0,amp,plunge))/Math.tan(rad*plunge)];}));
  const tiles=Array.from({length:24*23},(_,i)=>{
   const x=-1+2*(i%24)/24,y=-1+2*Math.floor(i/24)/23,z=-foldSurface(x,y,amp,plunge);
   const band=strata.filter(p=>z>p).length;
   return box(...map(x,y),.032,.051,rocks[band%rocks.length]);
  });
  return {lines:[...tiles,L([map(-1,along),map(1,along)],gold,2.8),box(.07,-.58,.76,1.24,deep),
    ...strata.map((base,i)=>L(path(72,u=>section(2*u-1,base+foldSurface(2*u-1,along,amp,plunge))),i%2?cyan:rose,2.3)),
    L([section(-1,0),section(1,0)],gold,1.5),rail(h)],
   dots:[D(...h.at,5,gold),note(-.83,.86,'Bed outcrops in plan'),note(.08,.86,'Fold section')],
   handles:[h],metrics:[M('Hinge plunge',plunge,'°'),M('Section height change',-along*Math.tan(rad*plunge))],
   data:traces.map((p,i)=>({label:'Map trace '+(i+1)+' in normalized coordinates',points:p}))};
 }));

const bell=(x:number,center:number,width:number)=>Math.exp(-.5*((x-center)/width)**2);
function floweringOpportunity(delay:number,plantWidth:number,visitorWidth:number){
 let overlap=0,flowerDays=0;
 const rows=Array.from({length:101},(_,i)=>{
  const flower=bell(i,50,plantWidth),visitor=bell(i,50+delay,visitorWidth);
  overlap+=flower*visitor;flowerDays+=flower;return {day:i,flower,visitor,contact:flower*visitor};
 });
 return {rows,coverage:overlap/flowerDays};
}
add(8,'Flowering and pollinator timing mismatch','Seasonal community interactions','Shift the visitor season and inspect the daily overlap with flowering.',model([
 P('Visitor season offset',-32,32,1,13,'days'),P('Flowering season width',4,20,.5,11,'days'),P('Visitor season width',4,21,.5,8,'days'),P('Day to inspect',0,100,1,55)
],String.raw`O(t)=F(t)V(t),\qquad \eta=\sum_t O(t)/\sum_t F(t)`,
 'Drag the visitor season relative to flowering. The shaded band is the product of their daily activity. A calendar shift can reduce overlap even if both seasons keep the same peak activity. The opportunity index is a synthetic timing measure.',
 ([delay,pw,vw,day])=>{
  const g=floweringOpportunity(delay,pw,vw),h=knob('visitor season offset',0,delay,-32,32);
  const at=(x:number,y:number):Point=>[-.86+x*.0171,-.31+y*.93];
  return {lines:[box(-.89,-.38,1.78,1.03,deep),
    fill([at(0,0),...g.rows.map(f=>at(f.day,f.contact)),at(100,0)],'#426d69'),
    L(g.rows.map(f=>at(f.day,f.flower)),rose,2.7),L(g.rows.map(f=>at(f.day,f.visitor)),cyan,2.7),
    L([at(day,0),at(day,1)],gold,1.3),rail(h)],
   dots:[D(...at(day,g.rows[day].contact),5,gold),D(...h.at,5,gold),note(-.84,.85,'Flowering · coral',rose),note(.07,.85,'Visitors · cyan',cyan),
    note(-.84,-.53,'Shaded area · daily overlap',mint)],handles:[h],
   metrics:[M('Weighted seasonal overlap',100*g.coverage,'%'),M('Contact opportunity on selected day',g.rows[day].contact)],
   data:[{label:'Daily flowering–pollinator overlap',points:g.rows.map(f=>[f.day,f.contact])}]};
 }));

function community(arrival:number,interaction:number,seed:number,reverse=false){
 let a=reverse?0:seed,b=reverse?seed:0;
 const data:{t:number;a:number;b:number}[]=[];
 for(let i=0;i<=400;i++){
  const t=i*.1;
  if(i===arrival*10){if(reverse)a=seed;else b=seed;}
  if(i%4===0)data.push({t,a,b});
  const da=.46*a*(1-a-interaction*b),db=.46*b*(1-b-interaction*a);
  a=Math.max(0,a+.1*da);b=Math.max(0,b+.1*db);
 }
 return data;
}
add(8,'Community assembly priority effects','Community assembly','Delay the second arrival and compare both arrival orders under identical competition.',model([
 P('Second arrival delay',0,24,1,9,'days'),P('Inhibition between species',.65,1.75,.01,1.34),P('Cover seeded at arrival',.025,.24,.005,.075),
 select('First arrival',['Species A','Species B'])
],String.raw`\dot a=ra(1-a-\alpha b),\qquad\dot b=rb(1-b-\alpha a)`,
 'Set how early the first colonist gets established, then swap which species arrives first. Near-identical competitors can reach very different outcomes when the first population suppresses the second. The curves solve a symmetric two-species competition model with timed introduction.',
 ([delay,c,seed,first])=>{
  const data=community(delay,c,seed,Boolean(first)),last=data.at(-1)!,h=knob('second arrival delay',0,delay,0,24);
  const at=(x:number,y:number):Point=>[-.86+.025*x,-.41+.98*y];
  const final=(cover:number,y:number,c:string)=>L([[.23,y],[.23+.56*cover,y]],c,11);
  return {lines:[box(-.89,-.47,1.08,1.09,slate),L([at(delay,0),at(delay,1)],gold,1.6),
    L(data.map(d=>at(d.t,d.a)),mint,2.7),L(data.map(d=>at(d.t,d.b)),violet,2.7),
    final(last.a,.24,mint),final(last.b,-.11,violet),rail(h)],
   dots:[D(...at(delay,seed),5,gold),D(...h.at,5,gold),note(-.83,.85,'Cover after introduction'),note(.23,.85,'Final cover'),
    note(.23,.41,'Species A',mint),note(.23,.06,'Species B',violet)],
   handles:[h],metrics:[M('A cover at day 40',last.a),M('B cover at day 40',last.b),M('Cover difference',last.a-last.b)],
   data:[{label:'Species A cover by day',points:data.map(d=>[d.t,d.a])},{label:'Species B cover by day',points:data.map(d=>[d.t,d.b])}]};
 }));

function acornBudget(period:number,mean:number,cap:number,pulse:number){
 const cycle=Array.from({length:period*2},(_,i)=>i%period===period-1?(mean*(1-pulse)+mean*pulse*period):mean*(1-pulse));
 return cycle.map(crop=>({crop,eaten:Math.min(cap,crop),left:Math.max(0,crop-cap)}));
}
add(8,'Mast years and predator satiation','Seed-predator interactions','Compress the same long-run seed budget into mast years and compare escaped seeds.',model([
 P('Mast interval',2,6,1,3,'yr'),P('Mean seed crop',20,130,1,62),P('Annual consumption ceiling',12,150,1,78),P('Crop shifted into mast years',0,1,.01,.71)
],String.raw`S_{\rm escape}=\max(0,S_{\rm crop}-C)`,
 'Shift production from regular years into occasional mast years. Two complete cycles show when the fixed annual consumption capacity is saturated and seeds remain. Average crop stays constant across the displayed years. The model holds predator abundance fixed.',
 ([period,mean,cap,pulse])=>{
  const data=acornBudget(period,mean,cap,pulse),ref=Math.max(0,mean-cap);
  const h=knob('crop shifted into mast years',3,pulse,0,1);
  const top=Math.max(cap,...data.map(p=>p.crop)),base=-.47,y=(p:number)=>base+(p/top)*1.02;
  const barStride=1.68/data.length,total=data.reduce((a,b)=>a+b.left,0);
  return {lines:[box(-.89,-.50,1.77,1.10,deep),...data.flatMap((d,i)=>{
    const x=-.84+i*barStride,width=barStride*.70;return [box(x,base,width,y(d.eaten)-base,'#6e69a5'),
     ...(d.left?[box(x,y(d.eaten),width,y(d.crop)-y(d.eaten),'#539f88')]:[])];
   }),L([[-.85,y(cap)],[.84,y(cap)]],gold,1.5),rail(h)],
   dots:[D(...h.at,5,gold),note(-.82,.85,'Two complete mast cycles'),note(-.78,-.61,'Consumed · violet'),note(.19,-.61,'Escaped · mint')],
   handles:[h],metrics:[M('Mean seeds escaping per year',total/data.length),M('Mean escaped in unpulsed years',ref),
    M('Mean annual crop',mean)],
   data:[{label:'Escaped seeds by year',points:data.map((d,i)=>[i+1,d.left])},{label:'Produced seeds by year',points:data.map((d,i)=>[i+1,d.crop])}]};
 }));

const foldVelocity=(v:number,n:number)=>((v+n)%(2*n)+2*n)%(2*n)-n;
add(9,'Doppler radar velocity unfolding','Atmospheric observing','Move a gate across a folded scan and test ambiguity in its likely velocity.',model([
 P('Nyquist velocity',8,38,1,19,'m/s'),P('Flow toward far gates',17,76,1,49,'m/s'),P('Gate position',0,100,1,65,'%'),P('Inferred fold count',-3,3,1,1)
],String.raw`v_{\rm obs}=(v+v_N)\bmod(2v_N)-v_N`,
 'Inspect the apparent jump in a smoothly accelerating radial wind. The instrument reports only a limited velocity interval. Try adding integer multiples of twice the Nyquist limit at the selected gate and compare with the known synthetic profile.',
 ([n,max,g,fold])=>{
  const actual=(u:number)=>-7+(max+7)*u**1.24;
  const chart=(u:number,v:number):Point=>[-.85+u*1.67,-.06+v*.008];
  const row=Array.from({length:121},(_,i)=>[i/120,actual(i/120)] as Point);
  const obs=row.map(([x,v]):Point=>[x,foldVelocity(v,n)]);
  const lines=obs.slice(1).flatMap((v,i)=>Math.abs(v[1]-obs[i][1])<n?[L([chart(...obs[i]),chart(...v)],cyan,2.1)]:[]);
  const h=knob('gate position',2,g,0,100),u=g/100,v=actual(u),seen=foldVelocity(v,n),chosen=seen+2*n*fold;
  return {lines:[box(-.89,-.69,1.77,1.39,deep),L([chart(0,n),chart(1,n)],dim),L([chart(0,-n),chart(1,-n)],dim),
    ...lines,L(row.map(p=>chart(...p)),rose,2.2),L([chart(u,-75),chart(u,79)],gold,1.3),rail(h)],
   dots:[D(...chart(u,seen),5,cyan),D(...chart(u,clamp(chosen,-75,79)),6,gold),D(...h.at,5,gold),
    note(-.84,.88,'Reference wind · coral',rose),note(.12,.88,'Folded reading · cyan',cyan)],
   handles:[h],metrics:[M('True gate velocity',v,'m/s'),M('Observed gate velocity',seen,'m/s'),M('Candidate unfolded velocity',chosen,'m/s'),M('Unfolding error',chosen-v,'m/s')],
   data:[{label:'Signed radial velocity (m/s) by normalized gate',points:row},{label:'Folded radar observation (m/s) by normalized gate',points:obs}]};
 }));

function snowAlbedo(t:number,fresh:number,aged:number,days:number){return aged+(fresh-aged)*Math.exp(-t/days);}
add(9,'Snow aging and absorbed sunlight','Snow energy budget','Scrub the days since snowfall and compare reflected and absorbed energy on fresh and aged patches.',model([
 P('Days after snowfall',0,24,.25,7.5),P('Albedo aging time',1,20,.25,5.5,'days'),P('Sunlight on patch',100,850,10,470,'W/m²'),
 select('Fresh-snow reflectivity',['Bright snow','Less reflective snow'])
],String.raw`\alpha(t)=\alpha_\infty+(\alpha_0-\alpha_\infty)e^{-t/\tau},\qquad Q_{\rm abs}=S(1-\alpha)`,
 'Move the age cursor from new snow to an older colored patch. A lower albedo shifts energy from reflection toward absorption at the same incoming sunlight. The exponential aging curve is prescribed and the balance includes shortwave sunlight only.',
 ([t,decay,sun,setting])=>{
  const initial=setting?.78:.91,aged=.49,a=snowAlbedo(t,initial,aged,decay);
  const h=knob('days after snowfall',0,t,0,24),at=(x:number,y:number):Point=>[.13+.69*x/24,-.48+.98*y];
  const patch=(cx:number,alpha:number)=>[
   box(cx-.152,-.32,.304,.23,color([93,116,147],[226,239,245],(alpha-.35)/.6)),
   ...arrow([cx-.072,.53],[cx-.072,-.05],gold),
   ...arrow([cx+.06,-.055],[cx+.06,-.055+alpha*.60],cyan),
   L([[cx,-.38],[cx,-.38-(1-alpha)*.30]],rose,3.3)
  ];
  return {lines:[...patch(-.66,initial),...patch(-.28,a),box(.09,-.51,.77,1.12,deep),
    L(path(100,u=>at(u*24,snowAlbedo(24*u,initial,aged,decay))),cyan,2.7),L([at(t,0),at(t,1)],dim),rail(h)],
   dots:[D(...at(t,a),5,gold),D(...h.at,5,gold),note(-.83,.84,'Shortwave energy split'),note(.13,.84,'Albedo through time'),
    note(-.79,-.58,'Fresh'),note(-.41,-.58,'Aged')],
   handles:[h],metrics:[M('Current albedo',a),M('Reflected power density',sun*a,'W/m²'),M('Absorbed power density',sun*(1-a),'W/m²')],
   data:[{label:'Absorbed shortwave (W/m²) by age (days)',points:path(100,u=>[24*u,sun*(1-snowAlbedo(24*u,initial,aged,decay))])}]};
 }));

function thermalWind(gradient:number,latitude:number,top:number){
 const f=1.4584e-4*Math.sin(latitude*rad);
 return -287*gradient/100000*Math.log(1000/top)/f;
}
add(9,'Layer thickness and thermal wind','Synoptic dynamics','Reverse the north–south temperature gradient and watch the geostrophic shear reverse.',model([
 P('Northward temperature gradient',-3.5,3.5,.05,-1.55,'K per 100 km'),P('Upper pressure level',400,850,5,550,'hPa'),
 select('Hemisphere latitude',['45° North','45° South','30° North','30° South']),P('Lower eastward wind',-22,27,.5,8,'m/s')
],String.raw`u_{g,t}-u_{g,b}=-(R/f)(\partial_y\overline T)\ln(p_b/p_t)`,
 'Tilt the thickness of a layer by changing its north–south mean temperature gradient. The resulting geostrophic shear depends on the pressure range and the sign of the Coriolis parameter. A uniform temperature field gives zero modeled shear.',
 ([gradient,top,hem,lower])=>{
  const lat=[45,-45,30,-30][hem],shear=thermalWind(gradient,lat,top),upper=lower+shear;
  const h=knob('northward temperature gradient',0,gradient,-3.5,3.5);
  const left:Point=[-.84,.48-gradient*.08],right:Point=[-.01,.48+gradient*.08];
  const limit=Math.max(18,Math.abs(lower),Math.abs(upper)),v=(a:number,y:number):Point=>[.45+.37*a/limit,y];
  return {lines:[fill([[-.84,-.46],[-.01,-.46],right,left],'#314d6b',cyan),
    ...Array.from({length:5},(_,i)=>L([[-.84,mix(-.46,left[1],i/5)],[-.01,mix(-.46,right[1],i/5)]],dim)),
    box(.04,-.46,.82,1.11,deep),...arrow(v(0,-.28),v(lower,-.28),violet),
    ...arrow(v(0,.40),v(upper,.40),cyan),L([v(0,-.42),v(0,.58)],dim),L([v(lower,-.28),v(upper,.40)],gold),rail(h)],
   dots:[D(...h.at,5,gold),note(-.82,.86,'Pressure-layer thickness'),note(.06,.85,'Eastward wind by level'),
    note(-.78,-.53,'South'),note(-.28,-.53,'North'),note(.10,.57,'Upper',cyan),note(.10,-.18,'Lower',violet)],
   handles:[h],metrics:[M('Geostrophic shear',shear,'m/s'),M('Upper eastward wind',upper,'m/s'),M('Lower eastward wind',lower,'m/s')],
   data:[{label:'Eastward geostrophic velocity (m/s) by pressure (hPa)',points:path(80,u=>{const p=mix(1000,top,u);return [p,lower+thermalWind(gradient,lat,p)];})}]};
 }));

const sampleRate=24000;
const volume=(x:number,a:number,b:number)=>Math.max(0,Math.min(1,(x-a)*65,(b-x)*65));
const pcm=(seconds:number,f:(t:number,i:number)=>number)=>{
 const channels=[Float32Array.from({length:Math.round(sampleRate*seconds)},(_,i)=>clamp(f(i/sampleRate,i),-.94,.94))];
 return {sampleRate,channels};
};
const vowels=[[730,1090,2440],[270,2290,3010],[300,870,2240]];
const weights=[1,.84,.49],widths=[120,158,185];
function formant(f:number,vowel:number,resonance:number){
 return .035+resonance*vowels[vowel].reduce((sum,f0,i)=>sum+weights[i]*Math.exp(-.5*((f-f0)/widths[i])**2),0);
}
const harmonics=(pitch:number,vowel:number,gain:number)=>Array.from({length:Math.floor(3400/pitch)},(_,i)=>({
 frequency:(i+1)*pitch,amplitude:formant((i+1)*pitch,vowel,gain)/Math.sqrt(i+1)
}));
const formantModel=model([
 P('Voice fundamental',82,245,1,123,'Hz'),select('Vowel target',['Open ah','Front ee','Back oo']),
 P('Resonance strength',.30,1.4,.01,.97)
],String.raw`A_n\propto H(nf_0)/\sqrt n`,
 'Slide the voice fundamental and listen to the note change. The harmonics spread apart while the selected vowel’s resonance bands stay in the same places. Switch vowel target to move the envelope instead. This is a synthetic voiced source and resonant envelope.',
 ([pitch,vowel,gain])=>{
  const tones=harmonics(pitch,vowel,gain),h=knob('voice fundamental',0,pitch,82,245);
  const at=(f:number,a:number):Point=>[-.86+f*.000489,-.45+.99*a/(1.41*gain+.08)];
  const shape=path(150,u=>[u*3500,formant(u*3500,vowel,gain)]);
  return {lines:[box(-.89,-.50,1.77,1.20,deep),L(shape.map(p=>at(...p)),mint,2.7),
    ...tones.map(t=>L([at(t.frequency,0),at(t.frequency,t.amplitude)],gold,2.2)),
    ...vowels[vowel].map(f=>L([at(f,0),at(f,.55*gain)],dim)),
    rail(h)],
   dots:[D(...h.at,5,gold),note(-.84,.87,'Envelope and sampled harmonics'),note(-.80,-.62,'Resonance · mint'),note(.24,-.62,'Harmonics · gold')],
   handles:[h],metrics:[M('Fundamental',pitch,'Hz'),...vowels[vowel].map((f,i)=>M('Formant '+(i+1),f,'Hz'))],
   data:[{label:'Resonant envelope by frequency (Hz)',points:shape},{label:'Harmonic amplitude by frequency (Hz)',points:tones.map(t=>[t.frequency,t.amplitude])}]};
 });
add(10,'Vocal formants at different pitches','Source-filter synthesis','Move harmonic spacing under a fixed resonant envelope and hear pitch and vowel change independently.',{...formantModel,audition:([pitch,vowel,gain])=>{
 const tones=harmonics(pitch,vowel,gain),normal=Math.max(1.35,Math.sqrt(tones.reduce((s,t)=>s+t.amplitude**2,0))*2.4);
 return pcm(2.3,t=>{
  const fundamental=t+.0012*Math.sin(tau*4.6*t);
  return .46*volume(t,0,2.28)*tones.reduce((s,h,i)=>s+h.amplitude*Math.sin(tau*h.frequency*fundamental+i*.13),0)/normal;
 });
}});

const targetTone=900;
function masker(octave:number,width:number,level:number){
 const center=targetTone*2**octave,rms=.10*10**(level/20);
 const frequencies=Array.from({length:37},(_,i)=>center-width*.5+width*(i+.3+((i*11)%17)/37)/37);
 const power=frequencies.filter(f=>Math.abs(f-targetTone)<=100).length/frequencies.length*rms*rms;
 return {frequencies,center,rms,inBand:power};
}
const maskingModel=model([
 P('Masker offset from tone',-1.10,1.10,.02,.02,'octaves'),P('Noise bandwidth',100,650,10,330,'Hz'),
 P('Masker relative RMS',-22,14,1,5,'dB'),select('Audition',['Tone then tone with masker','Masker at the selected offset'])
],String.raw`\mathrm{SNR}_{\rm bin}=10\log_{10}(P_{\rm tone}/P_{\rm masker,bin})`,
 'Slide the noise band away from the tone and audition the two intervals. When the noise covers the same frequencies, the tone is harder to pick out. The highlighted strip and SNR measure a fixed frequency bin as a proxy, without predicting anyone’s audibility threshold.',
 ([offset,width,level])=>{
  const g=masker(offset,width,level),h=knob('masker offset from tone',0,offset,-1.10,1.10),x=(f:number)=>-.85+f*.00072;
  const base=-.36,y=.35,markers=g.frequencies.map((f,i)=>L([[x(f),base],[x(f),base+(.13+((i*7)%9)*.019)*Math.min(2,g.rms/.10)]],violet,1.55));
  return {lines:[box(-.89,-.42,1.77,.99,deep),box(x(800),-.40,x(1000)-x(800),.94,'#344b63'),
    ...markers,L([[x(targetTone),base],[x(targetTone),y]],gold,4),rail(h)],
   dots:[D(x(targetTone),y,5,gold),D(...h.at,5,gold),note(-.83,.85,'Frequency overlap'),note(x(800)-.11,.71,'Tone bin'),
    note(-.82,-.58,'Masker · violet'),note(.25,-.58,'Probe tone · gold')],
   handles:[h],metrics:[M('Masker center',g.center,'Hz'),
    ...(g.inBand?[M('Bin SNR',10*Math.log10(.01/g.inBand),'dB')]:[['Bin SNR','No masker power in bin'] as [string,string]])],
   data:[{label:'Masker band power per partial by frequency (Hz)',points:g.frequencies.map(f=>[f,g.rms*g.rms/g.frequencies.length])}]};
 });
add(10,'Auditory masking of a tone','Psychoacoustics','Move a noise band through a probe tone and compare the auditory and computed spectral overlap.',{...maskingModel,audition:([offset,width,level,mode])=>{
 const g=masker(offset,width,level),gain=.71/Math.max(1,g.rms/.20);
 return pcm(2.4,t=>{
  const first=mode?0:volume(t,.05,.86),second=volume(t,1.08,2.33),mask=mode?Math.max(volume(t,.05,.86),second):second;
  const noise=g.frequencies.reduce((s,f,i)=>s+Math.sin(tau*f*t+(i*i%31)*.671),0)*Math.sqrt(2/g.frequencies.length)*g.rms;
  return gain*(.1414*(first+(mode?0:second))*Math.sin(tau*targetTone*t)+noise*mask);
 });
}});

export function allpassTrain(stages:number,delayMs:number,gain:number,length:number,sr=3000){
 let x=new Float64Array(length);x[0]=1;
 for(let k=0;k<stages;k++){
  const d=Math.max(1,Math.round(sr*delayMs*.001*(1+k*.237))),y=new Float64Array(length);
  for(let i=0;i<length;i++)y[i]=-gain*x[i]+(i>=d?x[i-d]+gain*y[i-d]:0);
  x=y;
 }
 return x;
}
const echoModel=model([
 P('Diffusion stages',1,5,1,3),P('First echo spacing',5,31,.5,13,'ms'),P('All-pass feedback magnitude',.15,.82,.01,.62),
 select('Audition',['Dry then diffused','Diffused clicks only'])
],String.raw`y[n]=-g\,x[n]+x[n-d]+g\,y[n-d]`,
 'Add all-pass stages and audition short clicks. Each stage redistributes an impulse into several delayed replicas while its ideal frequency-magnitude response stays flat. The energy strip groups actual output samples into small time buckets, making echo density easier to see.',
 ([stages,delay,g])=>{
  const response=allpassTrain(stages,delay,g,750),h=knob('diffusion stages',0,stages,1,5);
  const window=Array.from({length:75},(_,i)=>Math.sqrt(response.slice(i*10,i*10+10).reduce((a,x)=>a+x*x,0)));
  const max=Math.max(...window,1e-12),at=(i:number,x:number):Point=>[-.84+i*.0225,-.42+x*.78/max];
  return {lines:[box(-.89,-.45,1.77,1.02,deep),...window.map((v,i)=>L([at(i,0),at(i,v)],i?cyan:violet,2)),
    L([[-.84,.69],[-.84,.52]],rose,3),rail(h)],
   dots:[D(...h.at,5,gold),note(-.82,.88,'Dry click · coral',rose),note(.05,.79,'Diffused energy · cyan',cyan),note(-.81,-.58,'First quarter second')],
   handles:[h],metrics:[M('Occupied 3.33 ms bins',window.filter(x=>x>1e-3).length),
    M('Relative impulse energy in view',response.reduce((a,x)=>a+x*x,0)),['Ideal magnitude response','1.0']],
   data:[{label:'Energy amplitude by time (ms)',points:window.map((x,i)=>[i*10/3,x])}]};
 });
add(10,'Schroeder all-pass echo diffusion','Digital reverberation','Add cascaded stages to a click and compare energy spreading with unchanged ideal spectral magnitude.',{...echoModel,audition:([stages,delay,g,mode])=>{
 const impulse=allpassTrain(stages,delay,g,Math.round(sampleRate*1.1),sampleRate),output=new Float64Array(Math.round(2.6*sampleRate));
 const click=Array.from({length:22},(_,i)=>Math.sin(tau*i/8)*Math.exp(-i/6));
 for(const [second,wet] of [[.20,mode],[.74,mode],[1.34,1],[1.96,1]]){
  const start=Math.round(second*sampleRate);
  if(wet){
   for(let j=0;j<impulse.length&&start+j<output.length;j++){
    if(Math.abs(impulse[j])<1e-6)continue;
    for(let k=0;k<click.length&&start+j+k<output.length;k++)output[start+j+k]+=.37*impulse[j]*click[k];
   }
  }else for(let k=0;k<click.length;k++)output[start+k]+=.37*click[k];
 }
 return pcm(2.6,(t,i)=>output[i]*Math.min(1,(2.6-t)*28));
}});
