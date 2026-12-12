import { circle,curve } from '../../geometry-engine';
import { integrate } from '../../numerical-engine';
import { magnitude,pointField,scale,unit } from '../../physics-engine/phase2';
import { arrow,cyan,D,gold,L,M,model,P,pink,S,violet,white,type Model,type Point } from './tools';

export const advancedPhysics:Record<string,Model>={
 'PHY-036':model([P('Length',.3,3,.05,1,'m'),P('Coupling stiffness per mass',0,8,.1,1.2,'s⁻²'),P('Initial angular displacement',.02,.35,.01,.25,'rad')],
 '\u005comega_+=\u005csqrt{g/l},\u005cqquad\u005comega_-=\u005csqrt{g/l+2k/m}',
 'Two identical small-angle pendulums coupled by a linear spring. An initial displacement of the left pendulum excites both normal modes equally.',
 ([l,k,a],t)=>{
   const w=Math.sqrt(9.81/l),z=Math.sqrt(w*w+2*k);
   const at=(s:number,sign:number)=>a*(Math.cos(w*s)+sign*Math.cos(z*s))/2;
   const xy=(i:number):Point=>[(i?1:-1)*.42+.7*Math.sin(at(t,i?-1:1)),.53-.7*Math.cos(at(t,i?-1:1))];
   const b=[xy(0),xy(1)];
   return {lines:[L([[-.83,.53],[.83,.53]],white),L([[-.42,.53],b[0]],cyan,3),L([[.42,.53],b[1]],pink,3),L(b,violet)],dots:[D(...b[0],10,cyan),D(...b[1],10,pink)],metrics:[M('Symmetric angular frequency',w,'rad/s'),M('Antisymmetric angular frequency',z,'rad/s'),M('Left angle',at(t,1),'rad'),M('Right angle',at(t,-1),'rad')],data:[S('Left angle (rad) vs time (s)',12,s=>at(s,1)),S('Right angle (rad) vs time (s)',12,s=>at(s,-1))]};
 }),
 'PHY-037':model([P('Initial first angle',-.85,.85,.01,.58,'rad'),P('Initial second angle',-.85,.85,.01,-.22,'rad'),P('Rod length',.6,2,.05,1,'m'),P('Second-to-first mass ratio',.3,3,.05,1)],
 '\u005cmathbf M(\u005ctheta)\u005cddot{\u005ctheta}=\u005cmathbf b(\u005ctheta,\u005cdot{\u005ctheta})',
 'A planar double pendulum with equal massless rod lengths and point masses. RK4 integrates both angles using the coupled equations of motion. No damping is included.',
 ([a,b,l,m],t)=>{
   const state=integrate([a,b,0,0],t,([x,y,u,v])=>{
     const delta=x-y,co=Math.cos(delta),si=Math.sin(delta),p=1+m,q=m*co,r=m;
     const one=-p*9.81/l*Math.sin(x)-m*v*v*si,two=-m*9.81/l*Math.sin(y)+m*u*u*si;
     const determinant=p*r-q*q;
     return [u,v,(r*one-q*two)/determinant,(p*two-q*one)/determinant];
   },1/150);
   const [x,y,u,v]=state;
   const first:Point=[.53*Math.sin(x),.69-.53*Math.cos(x)],second:Point=[first[0]+.53*Math.sin(y),first[1]-.53*Math.cos(y)];
   return {lines:[L([[0,.69],first],cyan,3),L([first,second],pink,3)],dots:[D(...first,9,cyan),D(...second,11,gold)],metrics:[M('First angle',x,'rad'),M('Second angle',y,'rad'),M('First angular velocity',u,'rad/s'),M('Second angular velocity',v,'rad/s')]};
 }),
 'PHY-060':model([P('Conductor radius',.14,.44,.01,.28,'m'),P('External source distance',.5,.9,.01,.68,'m'),P('Line source strength',.2,3,.1,1)],
 'd_{image}=R^2/d',
 'Cross section of an infinite grounded conducting cylinder near a parallel line charge. The exterior solution uses a negative image line charge. The conductor is an equipotential with zero electrostatic field inside.',
 ([r,d,q])=>{
   const relative=(x:number,y:number)=>{
     const a:Point=[x-d,y],b:Point=[x-r*r/d,y];
     const f=magnitude(a)**2+.001,g=magnitude(b)**2+.001;
     return unit([q*(a[0]/f-b[0]/g),q*(a[1]/f-b[1]/g)]);
   };
   const lines=[L(circle(0,0,r),white,4)];
   for(let i=0;i<15;i++){
     const a=i*2*Math.PI/15,path:Point[]=[[d+.025*Math.cos(a),.025*Math.sin(a)]];
     while(path.length<95){
       const [x,y]=path.at(-1)!;
       if(Math.abs(x)>.97||Math.abs(y)>.86||Math.hypot(x,y)<=r)break;
       const [dx,dy]=relative(x,y);path.push([x+.014*dx,y+.014*dy]);
     }
     lines.push(L(path,cyan,1.5));
   }
   return {lines,dots:[D(d,0,10,pink,'External line charge')],metrics:[M('Conductor field',0,'N/C'),M('Image position',r*r/d,'m'),M('Relative source strength',q)]};
 }),
 'PHY-061':model([P('Dipole strength',.1,5,.05,1),P('Axis angle',0,180,1,15,'°'),P('Probe distance',.25,1,.01,.6,'m')],
 '\u005cmathbf B\u005cpropto[3(\u005cmathbf m\u005ccdot\u005chat r)\u005chat r-\u005cmathbf m]/r^3',
 'A bar magnet is represented by its exterior dipole field. The preview excludes the central region where that point-dipole approximation is invalid.',
 ([m,a,r],t)=>{
   const theta=a*Math.PI/180,axis:Point=[Math.cos(theta),Math.sin(theta)];
   const at=([x,y]:Point):Point=>{const s=Math.max(.14,Math.hypot(x,y)),q=(x*axis[0]+y*axis[1])/s;return [(3*q*x/s-axis[0])*m/s**3,(3*q*y/s-axis[1])*m/s**3];};
   const lines=[L([scale(axis,-.15),scale(axis,.15)],pink,10)];
   for(let i=0;i<14;i++){
     const a=theta-.61+1.22*i/13,path:Point[]=[[.19*Math.cos(a),.19*Math.sin(a)]];
     while(path.length<180){
       const p=path.at(-1)!;
       if(magnitude(p)>.93||(path.length>8&&magnitude(p)<.157))break;
       const [x,y]=scale(unit(at(p)),.013);path.push([p[0]+x,p[1]+y]);
     }
     lines.push(L(path,i%2?cyan:violet,1.5));
     const j=Math.floor(t*12+i*8)%path.length;
     lines.push(L(path.slice(j,j+6),gold,2));
   }
   const probe=scale(axis,r);
   return {lines,dots:[D(...scale(axis,.15),6,pink,'N'),D(...scale(axis,-.15),6,cyan,'S'),D(...probe,5,gold,'Probe')],metrics:[M('Relative field at probe',magnitude(at(probe))),M('Probe distance',r,'m')]};
 }),
 'PHY-088':model([P('Parcel temperature excess',-15,25,.1,8,'K'),P('Ambient temperature',270,360,1,295,'K'),P('Drag coefficient per mass',.1,3,.05,.5,'s⁻¹')],
 'a=g\u005cDelta T/T-bv',
 'A small buoyant parcel in still air under a constant temperature contrast. The linear drag term limits its speed. This is a parcel model rather than a convection-cell fluid simulation.',
 ([delta,ambient,b],t)=>{
  const thrust=9.81*delta/ambient,velocity=(s:number)=>thrust/b*(1-Math.exp(-b*s));
  const position=(s:number)=>thrust/b*(s-(1-Math.exp(-b*s))/b),clock=t%8;
  const y=.66*Math.tanh(position(clock)/3);
  return {lines:[...arrow([0,y],[0,y+.28*Math.sign(thrust)]),L([[-.8,-.8],[-.8,.8],[.8,.8],[.8,-.8],[-.8,-.8]],white,1)],dots:[D(0,y,16,delta>=0?pink:cyan,'Parcel')],metrics:[M('Buoyant acceleration',thrust,'m/s²'),M('Parcel velocity',velocity(clock),'m/s'),M('Parcel displacement',position(clock),'m')],data:[S('Vertical velocity (m/s) vs time (s)',8,velocity)]};
 })
};

export const fieldBuilder=model([P('Charge one',-6,6,.1,3),P('Charge two',-6,6,.1,-3),P('Charge three',-6,6,.1,2),P('Charge four',-6,6,.1,0)],
 '\u005cmathbf E\u005cpropto\u005csum_i q_i\u005cmathbf r_i/(r_i^2+a^2)^{3/2}',
 'Place up to four charges by selecting the canvas in order. Use the charge controls to set polarity and magnitude; zero removes that source. The model softens fields within 4 cm.',
 (values,_t,points)=>{
  const defaults:Point[]=[[-.46,-.2],[.46,-.2],[0,.5],[0,-.55]];
  const positions=defaults.map((p,i):Point=>points[i]?[(points[i][0]-.5)*2.25,(.5-points[i][1])*2.25]:p);
  const sources=positions.flatMap((position,i)=>values[i]===0?[]:[{position,strength:values[i]}]);
  const lines=[];
  for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++){
   const p:Point=[i*.16,j*.18],field=pointField(p,sources,.04).field;
   if(!magnitude(field))continue;
   const [x,y]=scale(unit(field),.074);
   lines.push(...arrow(p,[p[0]+x,p[1]+y],magnitude(field)>16?pink:cyan));
  }
  return {lines,dots:sources.map(s=>D(...s.position,10,s.strength>0?pink:cyan,s.strength.toFixed(1))),metrics:[M('Active sources',sources.length),M('Potential at origin',pointField([0,0],sources,.04).potential,'normalized units')]};
 });
export const forceBuilder=model([P('Applied force',0,35,.25,12,'N'),P('Object mass',.2,8,.1,2,'kg'),P('Second mass',.2,8,.1,3,'kg'),P('Friction',0,.8,.01,.18),P('Gravity',1,18,.1,9.8,'m/s²'),P('Restitution',0,1,.01,.65)],
 'a=\u005cmax(0,F/m-\u005cmu g)',
 'Two objects start on a level track. The first accelerates under the net applied force until contact. At impact the selected restitution sets the outgoing velocities. External forces are switched off at contact.',
 ([f,m,n,mu,g,e],t,points)=>{
   const gap=points.length?Math.max(.2,points.at(-1)![0]*3):1.5,a=Math.max(0,f/m-mu*g),impact=a>0?Math.sqrt(2*gap/a):Infinity,clock=t%5;
   const initial=a>0?Math.sqrt(2*gap*a):0,one=(m-e*n)*initial/(m+n),two=(1+e)*m*initial/(m+n),after=Math.max(0,clock-impact);
   const x1=clock<impact?-.65+.53*(.5*a*clock*clock/gap):-.12+.58*Math.tanh(one*after/5);
   const x2=.07+.69*Math.tanh(two*after/5);
   return {lines:[L([[-.9,-.24],[.9,-.24]],white),...arrow([x1,.15],[x1+.19, .15],gold)],dots:[D(x1,-.12,11,cyan),D(x2,-.12,13,pink)],metrics:[M('Pre-impact acceleration',a,'m/s²'),M('Approach distance',gap,'m'),M('Outgoing speed one',one,'m/s'),M('Outgoing speed two',two,'m/s')]};
 });
export const circuitBuilder=model([P('Supply voltage',.1,24,.1,9,'V'),P('Resistor one',1,120,1,20,'Ω'),P('Resistor two',1,120,1,30,'Ω'),P('Parallel branch (0 series · 1 parallel)',0,1,1,1),P('Switch (0 open · 1 closed)',0,1,1,1)],
 'I=V/R_{eq}',
 'A configurable two-resistor network. Choose series or parallel wiring and open or close the source switch. Current markers show conventional current direction.',
 ([volts,a,b,parallel,closed],t)=>{
  const eq=parallel?1/(1/a+1/b):a+b,current=closed?volts/eq:0;
  const rails=[L([[-.7,-.55],[-.7,.55],[-.2,.55]],cyan),L([[.2,.55],[.7,.55],[.7,-.55],[.25,-.55]],cyan),L([[-.25,-.55],[-.7,-.55]],cyan),L([[-.25,-.55],[.25,closed?-.55:-.31]],gold)];
  rails.push(L(curve(32,u=>[u*.4-.2,.55+Math.sin(u*9*Math.PI)*.055]),pink,3));
  if(parallel)rails.push(L([[-.7,.04],[.7,.04]],violet),L(curve(32,u=>[u*.44-.22,.04+Math.sin(u*10*Math.PI)*.063]),pink,3));
  return {lines:rails,dots:[D(-.7,0,8,gold,'Source'),...(closed?[D(.7,.55-1.1*((t*current)%1),6,cyan)]:[])],metrics:[M('Equivalent resistance',eq,'Ω'),M('Supply current',current,'A'),M('Resistor one voltage',parallel?volts*closed:current*a,'V'),M('Resistor two current',parallel?volts*closed/b:current,'A')]};
 });
