import { circle,curve } from '../../geometry-engine';
import { boost,interval,properTime,schwarzschild,stationaryClock } from '../../physics-engine/phase2';
import { arrow,cyan,D,gold,graph,L,M,model,P,pink,rad,S,violet,white,type Model,type Point } from './tools';
const mass=P('Central mass',1,70,.5,10,'solar masses');
const start=P('Starting radius',1.05,14,.05,3.5,'rₛ');
export const advancedRelativity:Record<string,Model>={};

for(const i of [27,28,29])advancedRelativity['REL-0'+i]=model([P('Proper acceleration',.1,2,.05,.8,'c/year'),P('Crew time',.5,5,.05,2.2,'years')],
 't=(c/a)\u005csinh(a\u005ctau/c),\u005cquad x=(c^2/a)[\u005ccosh(a\u005ctau/c)-1]',
 'A one-way trajectory from rest at constant proper acceleration. Units set c=1 light-year per year. The rocket illustration is kinematic and does not model fuel or a braking phase.',
 ([a,trip],t)=>{
    const at=(s:number)=>Math.sinh(a*s)/a,x=(s:number)=>(Math.cosh(a*s)-1)/a,clock=trip*Math.min(1,(t%6)/4);
    const s=S(i===29?'Observer elapsed time (yr) vs crew time (yr)':'Distance from departure (ly) vs crew time (yr)',trip,i===29?at:x);
    return graph(s,[clock,(i===29?at:x)(clock)],[M('Crew time',clock,'yr'),M('Observer time',at(clock),'yr'),M('Distance',x(clock),'ly'),M('Relative speed',Math.tanh(a*clock),'c')]);
 });
advancedRelativity['REL-031']=model([P('Cabin acceleration',.5,18,.1,9.8,'m/s²'),P('Light-crossing display time',.1,.6,.01,.4,'s, exaggerated')],
 'y=-at^2/2',
 'Local equivalence-principle illustration: in an accelerating cabin, a straight inertial trajectory appears displaced downward. Light-crossing time is deliberately exaggerated here so the displacement is visible.',
 ([a,d],t)=>{
  const clock=Math.min(d,t%1);
  const points=curve(80,u=>[1.56*u-.78,.5-.94*Math.tanh(.5*a*(u*d)**2)]);
  return {lines:[L([[-.83,-.76],[.83,-.76],[.83,.76],[-.83,.76],[-.83,-.76]],white),L(points,cyan,3),...arrow([.86,0],[.86,.46],gold)],dots:[D(...points[Math.round(80*clock/d)],7,pink)],metrics:[M('Cabin acceleration',a,'m/s²'),M('Displacement after crossing',-.5*a*d*d,'m')]};
 });
for(const i of [35,36,49])advancedRelativity['REL-0'+i]=model([mass,start,P('View azimuth',-60,60,1,28,'°')],
 i===49?'z/r_0=\u005cpm\u005cmathrm{arcosh}(r/r_0)':'z=\u005cpm2\u005csqrt{r_s(r-r_s)}',
 i===49?'Hypothetical equatorial spatial embedding with a catenoid-like profile. This geometric surface is not evidence of a traversable structure. The control changes the throat scale.':'Flamm embedding of a constant-time equatorial slice of exterior Schwarzschild space. The vertical dimension is an embedding coordinate rather than a gravitational potential.',
 ([m,r,angle])=>{
  const phi=angle*rad;
  const project=(radius:number,theta:number,sign:number):Point=>{
   const z=i===49?Math.acosh(radius):2*Math.sqrt(radius-1);
   return [.16*radius*Math.cos(theta+phi),.07*radius*Math.sin(theta+phi)+sign*.21*z-.27];
  };
  const lines=[];
  for(const sign of i===49?[-1,1]:[1]){
   for(let k=0;k<12;k++){const radius=1+k*.35;lines.push(L(curve(110,u=>project(radius,u*2*Math.PI,sign)),k%2?cyan:violet,1.35));}
   for(let k=0;k<22;k++)lines.push(L(curve(70,u=>project(1+3.9*u,k*Math.PI/11,sign)),violet,1));
  }
  const rs=schwarzschild(m)/1000,metrics=[M(i===49?'Illustrative throat radius':'Schwarzschild radius',rs,'km')];
  if(i!==49){
   metrics.push(M('Local clock rate at selected radius',stationaryClock(r)),M('Kretschmann scalar',12/(rs*1000)**4/r**6,'m⁻⁴'));
   lines.push(L(curve(110,u=>project(Math.min(r,4.9),u*2*Math.PI,1)),gold,2.5));
  }else lines.push(L(curve(110,u=>project(Math.min(r,4.9),u*2*Math.PI,-1)),gold,2.5));
  return {lines,dots:[],metrics};
 });
advancedRelativity['REL-037']=model([P('Semimajor axis',.15,1,.001,.387,'AU'),P('Eccentricity',.02,.7,.005,.206),P('Central mass',.4,2,.01,1,'solar masses')],
 '\u005cDelta\u005cvarpi=6\u005cpi GM/[a(1-e^2)c^2]',
 'Leading-order general relativistic perihelion advance in a weak-field bound orbit. The picture exaggerates the angle: one drawn arc represents a century rather than one orbit.',
 ([a,e,m],t)=>{
   const rs=schwarzschild(m),advance=3*Math.PI*rs/(a*149597870700*(1-e*e));
   const years=a**1.5/Math.sqrt(m),century=advance*100/years/rad*3600;
   const orbit=(spin:number)=>curve(140,u=>{const x=u*2*Math.PI,r=.61*(1-e*e)/(1+e*Math.cos(x));return [r*Math.cos(x+spin),r*Math.sin(x+spin)];});
   return {lines:[L(orbit(0),violet,1.2),L(orbit(.01*century*(t%4)/4),gold,2.4)],dots:[D(0,0,10,pink,'Central mass')],metrics:[M('Advance per orbit',advance/rad*3600,'arcsec'),M('Advance per century',century,'arcsec'),M('Newtonian orbital period',years,'yr')]};
 });
advancedRelativity['REL-038']=model([mass,P('Impact distance',8,100,.5,21,'rₛ')],
 '\u005calpha\u005csimeq4GM/(bc^2)=2r_s/b',
 'Leading weak-field bending angle for a ray passing a point mass. The drawn corner is a thin-lens approximation, and the angle is exaggerated to make the comparison visible.',
 ([m,b])=>{
   const angle=2/b;
   return {lines:[L([[-.9,.30],[.9,.30]],white,1),L([[-.9,.30],[0,.30],[.90,.30-.90*Math.tan(3*angle)]],gold,3)],dots:[D(0,0,10,violet,'Lens')],metrics:[M('Predicted deflection',angle/rad,'°'),M('Impact distance',schwarzschild(m)*b/1000,'km')]};
 });
export function nullGeodesic(impact:number){
  const start=1/30,initialSlope=Math.sqrt(Math.max(0,1/impact**2-start**2+2*start**3));
  let u=start,p=initialSlope,phi=0;
  const points:Point[]=[];
  const deriv=(v:number)=>3*v*v-v,dt=.008;
  for(let step=0;step<1700;step++){
    const r=1/u;
    points.push([r*Math.cos(phi)/30,r*Math.sin(phi)/30]);
    if(u>=.5)return {points,outcome:'Reached the coordinate horizon',radius:r};
    if(step>5&&u<start&&p<0)return {points,outcome:'Escaped to the display boundary',radius:r};
    const a=p,b=deriv(u),c=p+b*dt/2,d=deriv(u+a*dt/2),e=p+d*dt/2,f=deriv(u+c*dt/2),g=p+f*dt,j=deriv(u+e*dt);
    u+=dt*(a+2*c+2*e+g)/6;p+=dt*(b+2*d+2*f+j)/6;phi+=dt;
    if(!Number.isFinite(u)||u<=0)break;
  }
  return {points,outcome:'Stopped at integration limit',radius:1/u};
}
advancedRelativity['REL-045']=model([P('Impact parameter',3.5,11,.025,5.30,'GM/c²')],
 'u\u005cprime\u005cprime+u=3u^2,\u005cquad u=GM/(rc^2)',
 'A null equatorial geodesic in nonrotating Schwarzschild geometry. The trajectory uses fixed-step RK4 in azimuth, with an explicit horizon stop and a finite observation radius.',
 ([impact],t)=>{
  const ray=nullGeodesic(impact),p=ray.points[Math.min(ray.points.length-1,Math.floor((t%6)/6*ray.points.length))];
  return {lines:[L(circle(0,0,2/30),pink,3),L(circle(0,0,3/30),violet,1),L(ray.points,gold,2.5)],dots:[D(...p,7,cyan)],metrics:[M('Critical impact parameter',Math.sqrt(27),'GM/c²'),M('Integration endpoint',ray.radius,'GM/c²'),['Outcome',ray.outcome]]};
 });
advancedRelativity['REL-048']=model([P('Mass one',3,50,.5,12,'solar masses'),P('Mass two',3,50,.5,9,'solar masses'),P('Initial wave frequency',12,55,1,23,'Hz')],
 '\u005cdot f=\u005cfrac{96}{5}\u005cpi^{8/3}(G\u005cmathcal M/c^3)^{5/3} f^{11/3}',
 'Leading quadrupole approximation for a circular binary inspiral. The trace stops before the formal coalescence singularity. It omits spin, merger, and ringdown.',
 ([m,n,f],t)=>{
  const chirp=(m*n)**.6/(m+n)**.2,K=96/5*Math.PI**(8/3)*(4.92549095e-6*chirp)**(5/3),remaining=3/(8*K*f**(8/3));
  const end=.62*remaining,at=(s:number)=>(f**(-8/3)-8*K*s/3)**(-3/8),s=end*(t%5)/5;
  return graph(S('Wave frequency (Hz) vs elapsed time (s)',end,at),[s,at(s)],[M('Chirp mass',chirp,'solar masses'),M('Current frequency',at(s),'Hz'),M('Displayed time span',end,'s')]);
 });
advancedRelativity['REL-050']=model([P('Event position',-12,12,.1,2.1,'light-s'),P('Event time',-12,12,.1,3.5,'s')],
 'U=\u005ctan^{-1}(t-x),\u005cquad V=\u005ctan^{-1}(t+x)',
 'Conformal compactification of flat 1+1 dimensional Minkowski spacetime. Spatial and temporal infinity map to the boundary. Light rays retain their 45-degree slope.',
 ([x,t])=>{
   const map=(x:number,t:number):Point=>[(Math.atan(t+x)-Math.atan(t-x))/Math.PI,(Math.atan(t+x)+Math.atan(t-x))/Math.PI];
   const lines=[L([[-1,0],[0,1],[1,0],[0,-1],[-1,0]],cyan,2.9)];
   for(const s of [-5,-2,-1,0,1,2,5]){
     lines.push(L(curve(96,u=>map(s,30*Math.tan((u-.5)*3.08))),violet,1),L(curve(96,u=>map(30*Math.tan((u-.5)*3.08),s)),pink,1));
   }
   return {lines,dots:[D(...map(x,t),7,gold,'Event')],metrics:[M('Compact outgoing null coordinate',Math.atan(t-x),'rad'),M('Compact incoming null coordinate',Math.atan(t+x),'rad'),M('Original signed interval',interval(x,t),'s²')]};
 });

const scenarios=['Moving observers','Twin journey','Light clock','Proper acceleration','Signal exchange'];
export const scenarioBuilder=model([
  {...P('Scenario',0,4,1,0),choices:scenarios},
  P('Observer relative velocity',-.95,.95,.005,.6,'c'),
  P('Event coordinate time',1,12,.1,5,'s'),
  P('Event coordinate position',-8,8,.1,3,'light-s'),
  P('Traveler speed magnitude',0,.95,.005,.7,'c'),
  P('Traveler starting position',-4,4,.1,0,'light-s'),
  P('Proper acceleration',.02,.8,.01,.20,'c/s')
 ],
 '(x\u005cprime,t\u005cprime)=\u005cgamma(x-\u005cbeta t,t-\u005cbeta x)',
 'Set a measurement event and choose a moving frame. Use the preset scenario control for inertial clocks, a symmetric twin journey, a light clock, proper acceleration or a one-way signal exchange. Units use c=1.',
 ([kind,v,t,x,speed,x0,a],clock,points)=>{
  if(points.length){const p=points.at(-1)!;t=(.5-p[1])*20;x=(p[0]-.5)*20;}
  const [px,pt]=boost(x,t,v),sample=Math.min(Math.abs(t),clock);
  const base=Math.max(10,1.15*Math.abs(t),1.15*Math.abs(x));
  const axes=[L([[-.9,0],[.9,0]],white),L([[0,-.9],[0,.9]],white),L([[-.82,-.82],[.82,.82]],cyan),L([[-.82,.82],[.82,-.82]],cyan),
    L([[-.85,-.85*v],[.85,.85*v]],violet),L([[-.85*v,-.85],[.85*v,.85]],violet)];
  const lines=[...axes];
  const ticks:ReturnType<typeof D>[]=[];
  let travelerX=x0+sample*speed,travelerClock=properTime(sample,speed);
  const readings=[M('Observer event time',t,'s'),M('Moving event time',pt,'s'),M('Moving event position',px,'light-s'),M('Event signed interval',interval(x,t),'s²')];
  if(kind===1){
    const fin=Math.max(.1,Math.abs(t)),turn=fin/2;
    travelerX=x0+speed*Math.min(sample,fin-sample);
    lines.push(L([[x0/base,0],[(x0+speed*turn)/base,turn/base],[x0/base,fin/base]],pink,3));
    readings.push(M('Turnaround',turn,'s'),M('Twin age difference at reunion',fin-properTime(fin,speed),'s'));
  }else if(kind===2){
    const g=1/Math.sqrt(1-speed*speed),period=2*g;
    lines.push(L([[x0/base,0],[(x0+speed*base)/base,1]],pink,2));
    for(let tick=period;tick<base;tick+=period)ticks.push(D((x0+speed*tick)/base,tick/base,4,cyan));
    const phase=(sample%period)/period;
    readings.push(M('Light-clock laboratory period',period,'s'),M('Rest period',2,'s'),M('Round-trip phase',phase));
  }else if(kind===3){
    const position=(time:number)=>x0+(Math.sqrt(1+(a*time)**2)-1)/a;
    travelerX=position(sample);
    travelerClock=Math.asinh(a*sample)/a;
    lines.push(L(curve(126,u=>[position(u*base)/base,u]),pink,3));
    readings.push(M('Instantaneous relative speed',a*sample/Math.hypot(1,a*sample),'c'));
  }else{
    lines.push(L([[x0/base,0],[(x0+speed*base)/base,1]],pink,3));
    if(kind===4){
      const reception=Math.abs(x0)/(1-Math.sign(x0)*speed);
      const contact=x0+speed*reception;
      lines.push(L([[0,0],[contact/base,reception/base]],gold,2.5));
      readings.push(M('Reception time',reception,'s'),M('Reception position',contact,'light-s'));
    }
  }
  readings.push(M('Traveler proper time',travelerClock,'s'),M('Observer clock',sample,'s'));
  return {lines,dots:[...ticks,D(x/base,t/base,8,gold,'Event'),D(0,sample/base,6,white,'Observer'),D(travelerX/base,sample/base,6,pink,'Traveler')],metrics:readings};
 });
