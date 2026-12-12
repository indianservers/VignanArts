import {D,L,M,P,S,lab,model,rad,response,select,cyan,gold,green,pink,violet,white,type Bank,type Point} from './tools';
import {externalFrame,mutualOrbit} from './cosmic-views';
import {earthProcess} from './earth-process-views';

const tau=2*Math.PI;
export const cosmic:Bank={},earth:Bank={},ecosystem:Bank={};
const planets=[
 ['Mercury',.3871,.2056,.24085,77.46,252.25],['Venus',.7233,.0068,.6152,131.60,181.98],['Earth',1,.0167,1,102.94,100.46],['Mars',1.5237,.0934,1.8808,336.06,355.45],['Jupiter',5.2029,.0484,11.862,14.73,34.4],['Saturn',9.5367,.0539,29.447,92.60,49.94],['Uranus',19.189,.0473,84.02,170.95,313.23],['Neptune',30.07,.0086,164.79,44.96,304.88]
] as const;
export function orbit(index:number,year:number):Point{
 const [,a,e,p,peri,longitude]=planets[index];
 const mean=((longitude-peri)*rad+tau*year/p)%tau;
 let E=mean;
 for(let i=0;i<7;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));
 const x=a*(Math.cos(E)-e),y=a*Math.sqrt(1-e*e)*Math.sin(E),w=peri*rad;
 return [x*Math.cos(w)-y*Math.sin(w),x*Math.sin(w)+y*Math.cos(w)];
}
const frames=['Heliocentric','Earth-centered','Solar-system barycentric','Planet-centered','Moving solar system','Planetary mandala','Tilted 3D trajectory projection','Period ratios','Light-travel delay','Galactocentric','Local Group reference','Microwave background reference','Expanding universe','Cosmic web schematic','Cosmic scale explorer','Large-scale flow','Multi-planet connections','Custom observer','Spacetime worldlines','N-body demonstration'];
const masses=[1.66e-7,2.45e-6,3.00e-6,3.23e-7,.0009548,.0002859,.0000437,.0000515];
export const cosmicBuilder=model([select('View',frames),select('First planet',planets.map(p=>p[0]),2),select('Second planet',planets.map(p=>p[0]),1),P('Epoch offset',-80,80,.05,0,'yr'),P('Trail span',.2,30,.1,8,'yr'),P('Connection samples',12,180,1,80),P('Inclination of view',0,85,1,45,'°'),P('Years per playback second',.05,5,.05,.5),P('Observer x velocity',-2,2,.05,.35,'AU/yr'),P('Observer y velocity',-2,2,.05,-.1,'AU/yr')],String.raw`M=E-e\sin E,\qquad \mathbf r'=\mathbf r-\mathbf r_{\rm origin}`,'Fixed coplanar Kepler ellipses use approximate J2000 elements. Galactic and expansion views use explicit illustrative scales and velocities. N-body uses softened pairwise gravity for a toy system. No frame is absolutely stationary.',([mode,i,j,epoch,span,count,tilt,speed,vx,vy],time)=>{
 const now=epoch+time*speed,lightYearsPerAU=499.0048/31557600;
 const external=externalFrame(mode,Math.max(0,time*speed),span);
 if(external)return external;
 if(mode===19){
  const years=Math.min(12,span),[p,q]=mutualOrbit(years,1600,.003+Math.abs(vx)*.01,.001+Math.abs(vy)*.012);
  const scale=Math.max(3,...p.concat(q).map(([x,y])=>Math.hypot(x,y)));
  const plot=([x,y]:Point):Point=>[.9*x/scale,.9*y/scale];
  return {lines:[L(p.map(plot),cyan,2),L(q.map(plot),gold,2)],dots:[D(0,0,5,white,'Primary'),D(...plot(p[Math.floor(time*speed*130)%p.length])),D(...plot(q[Math.floor(time*speed*130)%q.length]),5,cyan)],metrics:[M('Integration span',years,'yr'),M('Integration time step',years/1600,'yr')],data:[{label:'Inner body position (AU)',points:p},{label:'Outer body position (AU)',points:q}]};
 }
 const origin=(t:number):Point=>{
  if(mode===1||mode===3)return orbit(mode===1?2:i,t);
  if(mode===2){const total=1+masses.reduce((a,b)=>a+b,0);return planets.reduce<Point>((acc,_,k)=>{const q=orbit(k,t);return [acc[0]+q[0]*masses[k]/total,acc[1]+q[1]*masses[k]/total];},[0,0]);}
  if(mode===4)return [-.7*(t-now),0];
  if(mode===8)return orbit(2,t);
  if(mode===15)return [-1.35*(t-now),-.54*(t-now)];
  if(mode===17)return [vx*(t-epoch),vy*(t-epoch)];
  return [0,0];
 };
 const coords=(k:number,t:number):Point=>{
  const o=origin(t),q=orbit(k,t);
  const p=mode===8?orbit(k,t-Math.hypot(q[0]-o[0],q[1]-o[1])*lightYearsPerAU):q;
  return [p[0]-o[0],(p[1]-o[1])*(mode===6?Math.cos(tilt*rad):1)];
 };
 if(mode===7){
  const ratios=planets.map((p,k)=>({label:p[0],ratio:p[3]/planets[i][3],k}));
  const max=Math.max(...ratios.map(p=>Math.log10(p.ratio))),min=Math.min(...ratios.map(p=>Math.log10(p.ratio)));
  const x=(r:number)=>-.8+1.6*(Math.log10(r)-min)/(max-min);
  return {lines:[L([[-.8,0],[.8,0]],white)],dots:ratios.map(p=>D(x(p.ratio),p.k%2?.14:-.14,p.k===j?7:4,p.k===j?gold:cyan,p.label)),metrics:[M('Second / first period',planets[j][3]/planets[i][3])],data:[{label:'Period ratio by planet index',points:ratios.map(p=>[p.k,p.ratio])}]};
 }
 const ts=Array.from({length:count+1},(_,k)=>now-span+span*k/count);
 if(mode===18){
  const series=[i,j].map(k=>({label:planets[k][0]+' x (AU)',points:ts.map(t=>[t,orbit(k,t)[0]] as Point)}));
  const scale=Math.max(...series.flatMap(s=>s.points.map(([,x])=>Math.abs(x))),.1);
  return {lines:series.map((s,k)=>L(s.points.map(([t,x])=>[.78*x/scale,-.8+1.6*(t-now+span)/span]),k?gold:cyan,2)),dots:[D(0,.8,4,white,'Present')],metrics:[M('Time window',span,'yr'),M('Epoch at top',now,'yr')],data:series};
 }
 const a=ts.map(t=>coords(i,t)),b=ts.map(t=>coords(j,t));
 const scale=Math.max(.1,...a.concat(b,mode===16?ts.map(t=>coords((j+1)%planets.length,t)):[]).flatMap(p=>p.map(Math.abs)))*1.18;
 const project=([x,y]:Point):Point=>[x/scale,y/scale*.84];
 const first=orbit(i,now),second=orbit(j,now),dist=Math.hypot(first[0]-second[0],first[1]-second[1]);
 const third=(j+1)%planets.length;
 const c=mode===16?ts.map(t=>coords(third,t)):[];
 return {lines:[L(a.map(project),cyan,2),L(b.map(project),gold,2),...(mode===5?a.map((p,k)=>L([project(p),project(b[k])],violet,1)):[]),...(mode===16?c.map((p,k)=>L([project(a[k]),project(b[k]),project(p),project(a[k])],violet,1)):[])],dots:[D(...project(a.at(-1)!),6,cyan,planets[i][0]),D(...project(b.at(-1)!),6,gold,planets[j][0]),D(0,0,4,white,'Origin')],metrics:[M('Years from J2000',now,'yr'),M('Simultaneous separation',dist,'AU'),M('Light crossing time',dist*499.0048/60,'min')],data:[{label:planets[i][0]+' path (AU)',points:a},{label:planets[j][0]+' path (AU)',points:b},...(c.length?[{label:planets[third][0]+' path (AU)',points:c}]:[])]};
});
lab(cosmic,'Cosmic Motion Lab',cosmicBuilder);
lab(cosmic,'Hill sphere of a moon',response([P('Orbital radius',1e4,1e6,1000,384000,'km'),P('Moon / planet mass',.0001,.1,.0001,.0123)],String.raw`r_H\approx a(m/(3M))^{1/3}`,'Circular restricted three-body approximation for a small secondary.','km','Hill radius','km',([,ratio],a)=>a*Math.cbrt(ratio/3)));
lab(cosmic,'Galactic rotation curve',response([P('Radius',.1,30,.1,8,'kpc'),P('Asymptotic speed',50,300,1,220,'km/s'),P('Turnover radius',.1,10,.1,2,'kpc')],String.raw`v=v_\infty r/\sqrt{r^2+r_c^2}`,'Illustrative flat rotation curve with a softened inner region. Parameters describe a toy galaxy.','kpc','Orbital speed','km/s',([,v,core],r)=>v*r/Math.hypot(r,core)));
lab(cosmic,'Hubble expansion scale',response([P('Distance',0,180,.5,50,'Mpc'),P('Expansion rate',60,82,.1,70,'km/s/Mpc')],String.raw`v=H_0d`,'Linear nearby-universe approximation. Peculiar velocities and observational uncertainties are outside the calculation.','Mpc','Recession speed','km/s',([,h],x)=>h*x));
lab(cosmic,'Stellar mass–luminosity',response([P('Mass',.5,2,.01,1,'solar masses')],String.raw`L/L_\odot\approx(M/M_\odot)^{3.5}`,'A rough power-law comparison for main-sequence stars in a limited mass range.','solar masses','Luminosity','solar luminosities',(_,x)=>x**3.5));

export const earthBuilder=model([select('Plate boundary',['Convergent','Divergent','Transform','Convergent · oceanic–oceanic','Convergent · continental collision']),P('Plate speed',.5,12,.1,4,'cm/year'),P('Elapsed time offset',0,12,.1,2,'Myr'),P('Subduction dip',15,70,1,35,'°'),select('3D highlighted layer',['Exterior','Mantle','Outer core','Inner core'])],String.raw`d=10 v\,t\;\mathrm{km},\qquad z=x\tan\theta`,'Plate displacement and planar slab depth use the equations above. Terrain, uplift, melt pathways and earthquake markers are illustrative. The cross-section exaggerates depth. Transform motion is shown in plan view. The globe shows the layers of Earth.',([mode,v,offset,dip],time)=>{
 const years=offset+time,d=v*years*10,shift=(d%200)/450,subduction=mode===0||mode===3;
 const slab=(x:number)=>.05-x*Math.tan(dip*rad)*.45;
 const lines=mode===4?[L([[-.93,.12],[-.5,.13],[-.29,.22],[-.1,.48+shift],[.16,.29],[.45,.15],[.94,.12]],gold,6),L([[-.93,-.03],[-.48,-.11],[-.1,-.3-shift],[.41,-.09],[.94,-.03]],cyan,5)]:subduction?[L([[-.93,.13],[-.1,.13],[.18,slab(.18)],[.8,slab(.8)]],cyan,7),L([[.03,.16],[.94,.16]],gold,8),L([[.08,.18],[.38,.44],[.48,.23],[.8,.16]],white,2)]:mode===1?[L([[-.95,.13],[-.45,.13],[-.18,.02],[0,.25],[.18,.02],[.45,.13],[.95,.13]],cyan,6),L([[0,-.82],[0,.18]],pink,3)]:[L([[0,-.8],[0,.8]],gold,2),L([[-.78,-.22+shift],[-.08,-.22+shift]],cyan,4),L([[.08,-.22-shift],[.78,-.22-shift]],violet,4)];
 const dots=mode===4?[]:Array.from({length:8},(_,k)=>{const x=.12+k*.09;return subduction?D(x,slab(x),3,pink):D((mode===1?(k%2?-1:1)*x:k%2?.37:-.37),mode===1?.12:-.65+k*.17,3,pink);});
 return {lines,dots,metrics:[M('Elapsed time',years,'Myr'),M('Plate displacement',d,'km'),...(subduction?[M('Idealized depth at 100 km',100*Math.tan(dip*rad),'km')]:[])],data:[S('Plate displacement (km)',Math.max(12,years),x=>10*v*x)]};
});
lab(earth,'Dynamic Earth Simulator',earthBuilder);
lab(earth,'P/S wave arrival separation',earthProcess(response([P('Source distance',0,750,1,100,'km'),P('P wave speed',5,9,.1,6,'km/s'),P('S wave speed',2.5,4.5,.1,3.5,'km/s')],String.raw`\Delta t=d(1/v_S-1/v_P)`,'Straight rays at constant speed model an ideal uniform crust.','km','Arrival separation','s',([,p,s],x)=>x*(1/s-1/p)),'waves'));
lab(earth,'Groundwater Darcy flow',earthProcess(response([P('Hydraulic gradient',.001,.25,.001,.02),P('Hydraulic conductivity',.01,40,.01,2,'m/day')],String.raw`|q|=Ki`,'Compare specific discharge in a saturated homogeneous medium.','fraction','Specific discharge','m/day',([,k],x)=>k*x),'groundwater'));
lab(earth,'Moment magnitude scaling',earthProcess(response([P('Moment magnitude',1,9,.1,5)],String.raw`M_0=10^{1.5 M_w+9.1}\;\mathrm{N\,m}`,'Compare seismic moment across magnitudes. Moment is a source-size quantity.','Mw','Seismic moment','N·m',(_,x)=>10**(1.5*x+9.1)),'moment'));
lab(earth,'Sediment settling velocity',earthProcess(response([P('Grain radius',1,40,1,10,'µm'),P('Grain density',1500,3200,10,2650,'kg/m³')],String.raw`v=2r^2(\rho_s-\rho_w)g/(9\mu)`,'Stokes settling in still water for fine spherical particles.','µm','Settling velocity','mm/s',([,rho],r)=>1000*2*(r*1e-6)**2*(rho-1000)*9.80665/.009),'settling'));

export function trophic(prey:number,predator:number,growth:number,capacity:number,attack:number,conversion:number,mortality:number){
 const points:[number,number,number][]=[[0,prey,predator]];
 for(let i=1;i<=700;i++){
  const dt=.035;
  const dp=growth*(1-prey/capacity)-attack*predator;
  const dq=conversion*attack*prey-mortality;
  prey*=Math.exp(dp*dt);predator*=Math.exp(dq*dt);
  if(i%5===0)points.push([i*dt,prey,predator]);
 }
 return points;
}
export const ecosystemBuilder=model([P('Starting prey',2,200,1,60),P('Starting predators',0,80,1,12),P('Prey growth rate',.1,1.5,.05,.8,'1/day'),P('Carrying capacity',30,300,1,150),P('Attack coefficient',.001,.035,.001,.012),P('Conversion efficiency',.05,.55,.01,.25),P('Predator mortality',.05,.8,.01,.2,'1/day')],String.raw`\dot N=rN(1-N/K)-aNP,\quad \dot P=eaNP-mP`,'Compare a density-limited prey population and a dependent predator. A fixed-step integration tracks positive populations. Counts represent continuous expected populations.',(v,time)=>{
 const points=trophic(v[0],v[1],v[2],v[3],v[4],v[5],v[6]),max=Math.max(1,...points.flatMap(([,x,y])=>[x,y])),end=points.at(-1)![0];
 const at=points[Math.min(points.length-1,Math.floor((time%end)/.175))],x=-.9+at[0]/end*1.8;
 const project=(y:number)=>-.71+1.4*y/max;
 return {lines:[L(points.map(([t,n])=>[-.9+t/end*1.8,project(n)]),green,2),L(points.map(([t,,p])=>[-.9+t/end*1.8,project(p)]),gold,2)],dots:[D(x,project(at[1]),5,green,'Prey'),D(x,project(at[2]),5,gold,'Predator')],metrics:[M('Model time',at[0],'days'),M('Prey population',at[1]),M('Predator population',at[2])],data:[{label:'Prey vs. time (days)',points:points.map(([t,n])=>[t,n])},{label:'Predators vs. time (days)',points:points.map(([t,,p])=>[t,p])}]};
});
lab(ecosystem,'Create Your Own Ecosystem',ecosystemBuilder);
lab(ecosystem,'Carrying Capacity',response([P('Population',0,300,1,50),P('Carrying capacity',20,300,1,100),P('Intrinsic growth',.1,2,.05,.8,'1/day')],String.raw`\dot N=rN(1-N/K)`,'Instantaneous net growth in a closed density-limited population. Negative growth occurs above carrying capacity.','individuals','Net growth','individuals/day',([,k,r],x)=>r*x*(1-x/k)));
lab(ecosystem,'Exponential versus logistic growth',response([P('Elapsed time',0,30,.1,8,'days'),P('Growth rate',.01,.2,.01,.12,'1/day'),P('Initial population',2,40,1,12),select('Growth model',['Exponential','Logistic'])],String.raw`N_{\exp}=N_0e^{rt},\quad N_{\log}=K/[1+(K/N_0-1)e^{-rt}]`,'Compare unlimited growth and density-dependent growth with a fixed carrying capacity of 100.','days','Population','individuals',([,r,n,mode],t)=>mode?100/(1+(100/n-1)*Math.exp(-r*t)):n*Math.exp(r*t)));
lab(ecosystem,'Shannon and Simpson diversity',response([P('First species share',.01,.99,.01,.33),select('Metric',['Shannon entropy','Gini–Simpson'])],String.raw`H=-\sum_i p_i\ln p_i,\qquad D=1-\sum_i p_i^2`,'Compare three species. The second and third species split the remaining share equally.','fraction','Diversity index','',([,mode],q)=>{const p=[q,(1-q)/2,(1-q)/2];return mode?1-p.reduce((a,b)=>a+b*b,0):-p.reduce((a,b)=>a+b*Math.log(b),0);}));
lab(ecosystem,'Age-specific survivorship',response([P('Age',0,50,.1,12,'years'),P('Scale age',2,30,.1,14,'years'),P('Shape',.4,4,.1,1.5)],String.raw`S(t)=\exp[-(t/\lambda)^k]`,'A Weibull survivorship curve for a hypothetical cohort.','years','Surviving fraction','',([,scale,shape],x)=>Math.exp(-Math.pow(x/scale,shape))));




