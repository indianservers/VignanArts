import { circle,curve } from '../../geometry-engine';
import { addVelocity,boost,gamma,interval,pointLens,properTime,schwarzschild,stationaryClock } from '../../physics-engine/phase2';
import { arrow,cyan,D,gold,graph,L,M,model,P,pink,rad,S,violet,white,type Model } from './tools';

const beta=P('Relative speed',0,.99,.005,.65,'c');
const duration=P('Coordinate time',1,18,.1,8,'s');
const stellarMass=P('Central mass',1,100,.5,10,'solar masses');
const radiusRatio=P('Radius',1.05,30,.05,3,'rₛ');
const axes=[L([[-.9,0],[.9,0]],white,1),L([[0,-.9],[0,.9]],white,1)];
const cone=[L([[-.85,-.85],[.85,.85]],cyan),L([[-.85,.85],[.85,-.85]],cyan)];
const clock=(x:number,y:number,time:number,color:string)=>[L(circle(x,y,.19),color),L([[x,y],[x+.15*Math.sin(time*2*Math.PI),y+.15*Math.cos(time*2*Math.PI)]],white)];

function special(kind:number){
 const eventTime=kind>=12&&kind<=18;
 const v=kind===6?[beta,P('Second velocity',-.95,.95,.005,.55,'c')]:eventTime?[beta,P('Event position',-.8,.8,.01,.32,'light-s'),P('Event time',-.8,.8,.01,.55,'s')]:[beta,duration];
 const formulas:Record<number,string>={
  2:'\u005cgamma=(1-\u005cbeta^2)^{-1/2}',3:'L=L_0/\u005cgamma',4:'\u005cDelta t\u005cprime=\u005cgamma(\u005cDelta t-\u005cbeta\u005cDelta x)',5:'(x\u005cprime,t\u005cprime)=\u005cgamma(x-\u005cbeta t,t-\u005cbeta x)',6:'u\u005cprime=(u+v)/(1+uv)',7:'\u005cDelta t=\u005cgamma\u005cDelta\u005ctau',8:'\u005cDelta t\u005cprime=-\u005cgamma\u005cbeta\u005cDelta x',9:'\u005ctau_{traveler}=T\u005csqrt{1-\u005cbeta^2}',10:'P=\u005cexp(-t/(\u005cgamma\u005ctau_0))'
 };
 const summary:Record<number,string>={
   2:'The Lorentz factor depends only on the magnitude of the relative velocity between inertial frames.',
   3:'A moving rod is shorter when both ends are measured at the same time in the observer frame. Proper length is measured in its rest frame.',
   4:'Two spatially separated events simultaneous in one inertial frame generally have different times in another.',
   5:'The boost maps one event into a moving frame. Here x is measured in light-seconds and c=1.',
   6:'Collinear velocities add relativistically. For two subluminal inputs the result remains subluminal.',
   7:'The moving light clock follows a diagonal path in the observer frame. Its round trip lasts longer in coordinate time than in the clock rest frame.',
   8:'The observer frame receives flashes from two positions. The moving observer assigns different emission times to events that were simultaneous in the stationary frame.',
   9:'Travelers follow symmetric inertial outbound and return legs with idealized instantaneous turnaround. At reunion each clock reads its integrated proper time.',
   10:'A population of muons with mean rest lifetime 2.197 microseconds has a longer mean lifetime in a frame where the particles move. This model omits energy loss.',
   12:'An inertial boost tilts the moving frame axes. The light cone and invariant interval remain unchanged.',
   13:'Timelike separations admit a massive-object worldline. The signed interval uses the time-positive convention.',
   14:'Spacelike separations have no possible causal signal between the events. Some boosted frames can reverse their temporal ordering.',
   15:'Signals at light speed follow null trajectories with zero interval.',
   16:'Place the final event on the diagram. A straight timelike worldline represents an inertial trajectory between the origin and that event.',
   17:'Proper time along a straight timelike worldline is the square root of its positive signed interval.',
   18:'The time coordinate and invariant interval determine whether an event is in the causal past, future, or outside the light cone.'
 };
 return model(v,formulas[kind]??'s^2=t^2-x^2,\u005cquad\u005ctau=\u005csqrt{s^2}',summary[kind],([b,u,y],t,points)=>{
   const g=gamma(b);
   if(kind===2)return graph(S('Lorentz factor vs speed (c)',.99,gamma),[b,g],[M('Lorentz factor',g),M('Relative speed',b,'c')]);
   if(kind===3){
     const x=.84/g;
     return {lines:[L([[-.84,.36],[.84,.36]],white,8),L([[-x,-.36],[x,-.36]],cyan,8)],dots:[D(-.84,.36,5,white,'Rest frame'),D(-x,-.36,5,cyan,'Observer frame')],metrics:[M('Proper length',u,'m'),M('Observed length',u/g,'m'),M('Lorentz factor',g)]};
   }
   if(kind===6){const out=addVelocity(b,u);return graph(S('Combined speed (c) vs second velocity (c)',.99,s=>addVelocity(b,s),-.99),[u,out],[M('Galilean sum',b+u,'c'),M('Relativistic sum',out,'c')]);}
   if(kind===7||kind===9){
     const now=t%u,moving=properTime(now,b);
     if(kind===7){
       const period=2*g,phase=(now%period)/period,x=-.7+1.4*phase,yy=.42*(1-Math.abs(4*phase-2));
       return {lines:[L([[-.76,.42],[.76,.42]],white),L([[-.76,-.42],[.76,-.42]],white),L([[-.7,-.42],[0,.42],[.7,-.42]],cyan)],dots:[D(x,yy,8,gold,'Light pulse')],metrics:[M('Light-clock proper period',2,'s'),M('Observer period',period,'s'),M('Clock reading',moving,'s')]};
     }
     return {lines:[...clock(-.45,.2,now,white),...clock(.45,.2,moving,cyan),L([[-.65,-.67],[0,-.35],[.65,-.67]],pink)],dots:[D(0,-.35,6,gold,'Turnaround')],metrics:[M('Earth clock at reunion',u,'s'),M('Traveler clock at reunion',u/g,'s'),M('Elapsed age difference',u-u/g,'s')]};
   }
   if(kind===10){const lifetime=2.197*g,at=(s:number)=>Math.exp(-s/lifetime);return graph(S('Surviving fraction vs laboratory time (µs)',u,at),[t%u,at(t%u)],[M('Lab mean lifetime',lifetime,'µs'),M('Rest mean lifetime',2.197,'µs')]);}
   let x=eventTime?u:Math.min(.8,u/24),time=eventTime?y:kind===5?.42:0;
   if(eventTime&&points.length){
     const [px,py]=points.at(-1)!;
     x=(px-.5)*2.2;time=(.5-py)*2.2;
   }
   if(kind===13){time=Math.sign(time||1)*Math.min(.88,Math.max(Math.abs(time),Math.abs(x)+.025));x=Math.sign(x)*Math.min(Math.abs(x),Math.abs(time)-.01);}
   if(kind===14){x=Math.sign(x||1)*Math.min(.88,Math.max(Math.abs(x),Math.abs(time)+.025));time=Math.sign(time)*Math.min(Math.abs(time),Math.abs(x)-.01);}
   if(kind===15)time=Math.abs(x);
   const [xp,tp]=boost(x,time,b),s2=interval(x,time);
   const label=Math.abs(s2)<1e-8?'Null':s2>0?'Timelike':'Spacelike';
   const lines=[...axes,...cone,L([[-.85,-.85*b],[.85,.85*b]],violet),L([[-.85*b,-.85],[.85*b,.85]],violet),L([[0,0],[x,time]],gold)];
   const dots=[D(x,time,8,gold,'Event')];
   if(kind===4||kind===8){dots.push(D(-x,time,7,pink,'Second event'));lines.push(L([[-x,time],[x,time]],white,1));}
   return {lines,dots,metrics:[M('Observer position',x,'light-s'),M('Observer time',time,'s'),M('Moving-frame position',xp,'light-s'),M('Moving-frame time',tp,'s'),M('Signed interval',s2,'s²'),['Causal classification',label],...(s2>0?[M('Inertial proper time',Math.sqrt(s2),'s')]:[]),...(kind===4||kind===8?[M('Moving-frame time difference',-2*g*b*x,'s')]:[])]};
 });
}

function energy(kind:number){
 return model([beta,P('Rest mass',.1,8,.1,1,'mass units')],kind===24||kind===25?'E^2=p^2c^2+m^2c^4':'p=\u005cgamma mv,\u005cqquad K=(\u005cgamma-1)mc^2',
   kind===26?'A symmetric head-on collision conserves four-momentum. Two identical incoming particles stick. Their kinetic energy becomes internal energy in the composite rest mass.':'Units use c=1. Momentum is reported in mass·c units and energy in mass·c² units. The Newtonian comparison is valid only at low relative speeds.',
   ([b,m],t)=>{
     const g=gamma(b),p=g*m*b,k=(g-1)*m,classic=.5*m*b*b;
     if(kind===26){
       const offset=Math.max(0,.8-(t%4)*.4*b);
       const merged=offset===0;
       return {lines:[L([[-.94,0],[.94,0]],white)],dots:merged?[D(0,0,14,gold,'Composite')]:[D(-offset,0,9,cyan),D(offset,0,9,pink)],metrics:[M('Total incoming energy',2*g*m,'mass·c²'),M('Composite rest mass',2*g*m,'mass'),M('Total momentum',0,'mass·c'),M('Internal energy added',2*k,'mass·c²')]};
     }
     const fn=(s:number)=>kind===21?m*gamma(s)*s:kind===23?m:kind===24||kind===25?m*gamma(s):m*(gamma(s)-1);
     return graph(S((kind===21?'Momentum (mass·c)':'Energy (mass·c²)')+' vs speed (c)',.99,fn),[b,fn(b)],[M('Lorentz factor',g),M('Momentum',p,'mass·c'),M('Kinetic energy',k,'mass·c²'),M('Total energy',m*g,'mass·c²'),M('Newtonian kinetic energy',classic,'mass·c²')]);
   });
}
function doppler(kind:number){
 return model([beta,P('Source-frame ray angle',0,180,1,35,'°')],kind===19?'\u005cnu/\u005cnu_0=\u005cgamma(1+\u005cbeta\u005ccos\u005ctheta\u005cprime)':'\u005ccos\u005ctheta=(\u005ccos\u005ctheta\u005cprime+\u005cbeta)/(1+\u005cbeta\u005ccos\u005ctheta\u005cprime)',
   'The source moves in the positive x direction. The input angle is measured in the source rest frame, and the output is measured in the observer frame.',
   ([b,a])=>{
     const mu=Math.cos(a*rad),out=(mu+b)/(1+b*mu),theta=Math.acos(Math.max(-1,Math.min(1,out))),ratio=gamma(b)*(1+b*mu);
     return {lines:[...axes,...arrow([0,0],[.65*mu,.65*Math.sin(a*rad)],pink),...arrow([0,0],[.77*out,.77*Math.sin(theta)],cyan)],dots:[D(0,0,7)],metrics:[M('Source-frame angle',a,'°'),M('Observer angle',theta/rad,'°'),M('Observed frequency ratio',ratio)]};
   });
}
function gravity(kind:number){
 return model([stellarMass,radiusRatio],kind===33?'1+z=(1-r_s/r)^{-1/2}':'r_s=2GM/c^2,\u005cqquad d\u005ctau/dt=\u005csqrt{1-r_s/r}',
   'Exterior Schwarzschild model for a spherical, nonrotating mass. The local clock is held stationary. The reference clock is far away. The circular diagram shows coordinate radii rather than apparent observed size.',
   ([mass,r])=>{
     const rs=schwarzschild(mass)/1000,clockRate=stationaryClock(r);
     const rings=[L(circle(0,0,.30),pink,3)],dots=[D(0,0,12,violet,'Mass'),D(Math.min(.82,.30*Math.sqrt(r)),0,6,gold,'Stationary observer')];
     if(kind===42||kind===43)rings.push(L(circle(0,0,kind===42?.45:.67),cyan,2.6));
     const metrics=[M('Schwarzschild radius',rs,'km'),M('Local clock rate',clockRate),M('Redshift to infinity',1/clockRate-1)];
     if(kind===42)metrics.push(M('Photon sphere radius',1.5*rs,'km'));
     if(kind===43)metrics.push(M('ISCO radius',3*rs,'km'));
     if(kind===44){metrics.push(M('Shadow impact parameter',Math.sqrt(27)*rs/2,'km'));rings.push(L(circle(0,0,.75),gold,3));}
     if(kind===46)metrics.push(M('Radial tidal gradient',299792458**2/(rs*1000)**2/r**3,'s⁻²'));
     return {lines:rings,dots,metrics,data:[S(kind===33?'Redshift vs radius (rₛ)':'Local clock rate vs radius (rₛ)',30,s=>kind===33?1/stationaryClock(s)-1:stationaryClock(s),1.05)]};
   });
}
export const lensing=model([P('Lens mass',.1,25,.1,2,'solar masses'),P('Lens distance',.2,8,.1,2,'kpc'),P('Source distance behind lens',.2,10,.1,5,'kpc'),P('Source offset',-4,4,.01,.40,'mas')],
  '\u005ctheta_\u005cpm=(\u005cbeta\u005cpm\u005csqrt{\u005cbeta^2+4\u005ctheta_E^2})/2',
  'Thin point-mass gravitational lens in the weak-field approximation. The source offset is an unlensed angle. Exact alignment produces a ring; a point source outside alignment produces two images.',
  ([mass,dl,dls,offset],_t,points)=>{
    if(points.length)offset=(points.at(-1)![0]-.5)*8;
    const distanceConversion=3.085677581e19;
    const theta=Math.sqrt(2*schwarzschild(mass)*dls/(distanceConversion*dl*(dl+dls)))*206264806.247;
    const [a,b]=pointLens(offset,theta),scale=.72/Math.max(1,Math.abs(a),Math.abs(b),theta);
    const lines=[L(circle(0,0,theta*scale),Math.abs(offset)<.015?goldviolet:violet,Math.abs(offset)<.015?5:1),L([[-.87,0],[.87,0]],white,1)];
    const dots=[D(0,0,6,white,'Lens')];
    if(Math.abs(offset)>=.015)dots.push(D(a*scale,0,9,gold,'Primary-side image'),D(b*scale,0,7,pink,'Opposite-side image'));
    dots.push(D(offset*scale,-.24,5,cyan,'Unlensed source'));
    return {lines,dots,metrics:[M('Einstein angular radius',theta,'mas'),M('Positive image angle',a,'mas'),M('Negative image angle',b,'mas'),M('Source alignment angle',offset,'mas')]};
  });
const goldviolet='#ffae65';
export const relativity:Record<string,Model>={};
for(const i of [2,3,4,5,6,7,8,9,10,12,13,14,15,16,17,18])relativity['REL-'+String(i).padStart(3,'0')]=special(i);
for(const i of [19,20])relativity['REL-'+String(i).padStart(3,'0')]=doppler(i);
for(const i of [21,22,23,24,25,26,30])relativity['REL-'+String(i).padStart(3,'0')]=energy(i);
for(const i of [32,33,34,41,42,43,44,46])relativity['REL-'+String(i).padStart(3,'0')]=gravity(i);
relativity['REL-039']=lensing;
relativity['REL-040']=lensing;
relativity['REL-047']=model([P('Dimensionless strain scale',.01,.35,.01,.12),P('Frequency',.2,3,.05,1.2,'Hz'),P('Polarization angle',0,90,1,0,'°')],
 'h_+=h_0\u005ccos(2\u005cpi f t)',
 'A ring of freely falling test masses responds to a plane transverse wave in the linearized approximation. The rendered strain is exaggerated for visibility.',
 ([amplitude,f,a],t)=>{
  const h=amplitude*Math.cos(2*Math.PI*f*t),r=a*rad;
  const points=curve(32,u=>{const x=.63*Math.cos(2*Math.PI*u),y=.63*Math.sin(2*Math.PI*u);return [x+h*(x*Math.cos(2*r)+y*Math.sin(2*r))/2,y+h*(x*Math.sin(2*r)-y*Math.cos(2*r))/2];});
  return {lines:[L(circle(0,0,.63),white,1),L(points,cyan)],dots:points.slice(0,-1).filter((_,i)=>i%2===0).map(([x,y])=>D(x,y,4,pink)),metrics:[M('Instantaneous strain',h),M('Wave frequency',f,'Hz')],data:[S('Strain vs time (s)',4,s=>amplitude*Math.cos(2*Math.PI*f*s))]};
 });
