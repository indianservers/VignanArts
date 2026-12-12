import {fluid} from './water-air';
import {D,L,M,P,S,cyan,gold,graph,lab,model,rad,response,select,type Point} from './tools';
import {ellipsePanels} from './fluid-panel';

const add=(name:string,...args:Parameters<typeof response>)=>lab(fluid,name,response(...args));
const tau=2*Math.PI,gravity=9.80665,violet='#d595ff';
add('Boundary Layers',[P('Distance from leading edge',.03,1.5,.01,.55,'m'),P('Freestream speed',.3,12,.1,3,'m/s'),P('Kinematic viscosity',8,40,.5,15,'mm²/s'),select('Thickness',['99-percent velocity','Displacement','Momentum'])],String.raw`\delta_j=C_j\sqrt{\nu x/U}`,'Blasius thickness scales for a laminar, zero-pressure-gradient flat plate. The three thickness definitions use distinct similarity coefficients.','m','Selected thickness','mm',([,u,nu,mode],x)=>[4.91,1.7208,.6641][mode]*Math.sqrt(nu*x/u));
lab(fluid,'Vortex Shedding',model([P('Freestream speed',.2,6,.1,1.4,'m/s'),P('Cylinder diameter',.025,.25,.005,.09,'m'),P('Strouhal number',.12,.25,.005,.2)],String.raw`f=St\,U/D`,'An alternating kinematic wake illustrates a prescribed Strouhal law. Vortex markers convect at a fixed fraction of freestream speed. This is a schematic wake, not a flow solver.',([u,d,s],time)=>{
 const f=s*u/d,travel=(time*f)%1,points=Array.from({length:18},(_,i)=>{
  const a=i+travel;return [-.56+.077*a,i%2?-.17:.17] as Point;
 });
 const border=Array.from({length:65},(_,i):Point=>[-.73+.11*Math.cos(tau*i/64),.11*Math.sin(tau*i/64)]);
 return {lines:[L(border,cyan,3)],dots:points.map(([x,y],i)=>D(x,y,6,i%2?gold:violet)),metrics:[M('Shedding frequency',f,'Hz'),M('Shedding period',1/f,'s')],data:[S('Alternating schematic signal',3/f,t=>Math.sin(tau*f*t))]};
}));
lab(fluid,'Rayleigh–Taylor Instability',model([P('Atwood number',.03,.85,.01,.35),P('Wavelength',.015,.5,.005,.18,'m'),P('Surface tension',0,.11,.001,.04,'N/m'),P('Combined density',130,2300,10,1250,'kg/m³')],String.raw`s^2=Agk-\frac{\gamma k^3}{\rho_1+\rho_2}`,'Linear inviscid interfacial growth with the heavier fluid above the lighter fluid. Surface tension suppresses short waves. Playback caps the amplitude before the model leaves its linear regime.',([a,l,s,rho],time)=>{
 const k=tau/l,squared=a*gravity*k-s*k**3/rho,growth=Math.sqrt(Math.max(0,squared));
 const relative=(t:number)=>.006*(squared>=0?Math.exp(Math.min(3,growth*t)):Math.cos(Math.sqrt(-squared)*t));
 const d=relative(time*.12),points=Array.from({length:96},(_,i):Point=>[-.9+1.8*i/95,3*d*Math.sin(3*tau*i/95)]);
 return {lines:[L([[-.9,0],[.9,0]],gold,1),L(points,cyan,3)],dots:[],metrics:[M('Growth rate',growth,'1/s'),M('Linear squared growth rate',squared,'1/s²'),['Mode',squared<0?'Oscillatory':'Growing or marginal']],data:[S('Relative interface amplitude',1,relative)]};
}));
lab(fluid,'Airfoil pressure coefficient',model([P('Incidence angle',-12,12,.25,5,'°'),P('Chord fraction for probe',.03,.97,.01,.35)],String.raw`\Delta C_p=4\alpha\sqrt{(1-x/c)/(x/c)}`,'Thin-airfoil pressure jump for an incompressible, inviscid, symmetric flat plate. The leading-edge singularity is excluded from the plotted chord.',([deg,where])=>{
 const at=(x:number)=>4*deg*rad*Math.sqrt((1-x)/x),y=at(where);
 return graph(S('Lower-minus-upper pressure coefficient',.99,at,.01),[where,y],[M('Pressure coefficient jump',y),M('Thin-airfoil lift coefficient',tau*deg*rad)]);
}));

const sheetCache=new Map<string,Point[][]>();
const sheetStep=.02;
function sheetHistory(strength:number,core:number){
 const key=strength+':'+core,saved=sheetCache.get(key);
 if(saved)return saved;
 const n=22,dt=sheetStep;
 let points=Array.from({length:n},(_,i):Point=>[i/n,.015*Math.sin(tau*2*i/n)+.003*Math.sin(tau*5*i/n)]);
 const history=[points];
 const velocity=(z:Point[])=>z.map(([x,y],i):Point=>{
  let u=0,v=0;
  for(let j=0;j<n;j++)if(j!==i){
   const dx=tau*(x-z[j][0]),dy=tau*(y-z[j][1]),den=Math.cosh(dy)-Math.cos(dx)+.5*(tau*core)**2;
   u-=strength/(2*n)*Math.sinh(dy)/den;v+=strength/(2*n)*Math.sin(dx)/den;
  }
  return [u,v];
 });
 for(let step=0;step<100;step++){
  const a=velocity(points),mid=points.map(([x,y],i):Point=>[x+dt*a[i][0]/2,y+dt*a[i][1]/2]),b=velocity(mid);
  points=points.map(([x,y],i)=>[x+dt*b[i][0],y+dt*b[i][1]]);
  history.push(points);
 }
 if(sheetCache.size>=4)sheetCache.delete(sheetCache.keys().next().value!);
 sheetCache.set(key,history);
 return history;
}
export function vortexSheet(strength:number,core:number,time:number){
 const history=sheetHistory(strength,core);
 const index=Math.max(0,Math.min(100,time/sheetStep)),i=Math.floor(index),f=index-i;
 const next=history[Math.min(i+1,100)];
 return history[i].map(([x,y],j):Point=>[x+f*(next[j][0]-x),y+f*(next[j][1]-y)]);
}
lab(fluid,'Kelvin–Helmholtz roll-up',model([P('Elapsed model time',0,2,.02,.85),P('Velocity jump',.3,1.5,.05,.8),P('Vortex core radius',.025,.12,.005,.06)],String.raw`\dot{\mathbf x}_i=\sum_{j\ne i}\mathbf u_j(\mathbf x_i)`,'A regularized periodic point-vortex sheet amplifies a small initial perturbation. This low-resolution inviscid model shows roll-up qualitatively and excludes viscosity and density stratification.',([time,jump,core],t)=>{
 const elapsed=Math.min(2,time+t*.15),p=vortexSheet(jump,core,elapsed),ys=p.map(([,y])=>y),scale=Math.max(.42,...ys.map(Math.abs));
 const data={label:'Periodic vortex positions',points:p.map(([x,y]):Point=>[(x%1+1)%1,y])};
 return {lines:[L([[-.85,0],[.85,0]],gold,1)],dots:data.points.map(([x,y],i)=>D(-.85+1.7*x,.7*y/scale,5,i%2?cyan:violet)),metrics:[M('Time',elapsed),M('Sheet vertical spread',Math.max(...ys)-Math.min(...ys)),M('Velocity jump',jump)],data:[data]};
}));
add('Buoyant plume entrainment',[P('Height above source',.25,12,.05,4,'m'),P('Reference volume flux at 1 m',.06,1.5,.01,.6,'m³/s')],String.raw`Q(z)=Q_1(z/1\,{\rm m})^{5/3}`,'Self-similar pure plume scaling for an unstratified ambient fluid, with a prescribed flux at one metre. This comparison excludes the source near field.','m','Entrainment-driven volume flux','m³/s',([,q],x)=>q*x**(5/3));
lab(fluid,'Laminar dye stretching',model([P('Shear rate',.15,2,.05,.8,'1/s'),P('Initial filament tilt',20,80,1,58,'°'),P('Initial length',.2,.65,.01,.43)],String.raw`x=x_0+\dot\gamma y_0t,\quad y=y_0`,'A passive filament stretches under steady simple shear. Diffusion and density differences are omitted.',([shear,tilt,length],time)=>{
 const t=Math.min(3,time+.5),vx=length*Math.cos(tilt*rad),vy=length*Math.sin(tilt*rad),dx=vx+shear*t*vy,s=.77/Math.max(.9,Math.hypot(dx,vy));
 const ratio=(x:number)=>Math.hypot(vx+shear*x*vy,vy)/length;
 return {lines:[L([[-vx*s,-vy*s],[vx*s,vy*s]],gold,2),L([[-dx*s,-vy*s],[dx*s,vy*s]],cyan,3)],dots:[D(dx*s,vy*s,6)],metrics:[M('Elapsed time',t,'s'),M('Stretch ratio',ratio(t))],data:[S('Filament stretch ratio',3,ratio)]};
}));
export function piv(displacement:number,contrast:number){
 const width=48,height=14;
 const speckles=Array.from({length:22},(_,i)=>[(i*13.17+5)%48,(i*5.73+2)%14, .4+(i%6)*.12]);
 const field=(x:number,y:number)=>speckles.reduce((z,[a,b,w])=>z+w*Math.exp(-((x-a)**2+(y-b)**2)/2.8),0);
 const before=Array.from({length:width*height},(_,i)=>field(i%width,Math.floor(i/width)));
 const after=Array.from({length:width*height},(_,i)=>contrast*field(i%width-displacement,Math.floor(i/width))+.018*Math.sin(i*8.9));
 const shifts=Array.from({length:17},(_,n):Point=>{
  const dx=n-8;let sa=0,sb=0,aa=0,bb=0,ab=0,count=0;
  for(let y=0;y<height;y++)for(let x=8;x<width-8;x++){
   const a=before[y*width+x],b=after[y*width+x+dx];sa+=a;sb+=b;aa+=a*a;bb+=b*b;ab+=a*b;count++;
  }
  return [dx,(ab-sa*sb/count)/Math.sqrt((aa-sa*sa/count)*(bb-sb*sb/count))];
 });
 return {shifts,estimate:shifts.reduce((a,b)=>a[1]>b[1]?a:b)};
}
lab(fluid,'Particle image velocimetry correlation',model([P('Applied image shift',-7,7,1,3,'px'),P('Second image intensity scale',.35,1.7,.05,.8),P('Frame separation',.005,.06,.005,.02,'s')],String.raw`\widehat{\Delta x}=\arg\max_\delta \operatorname{corr}[I_1(x),I_2(x+\delta)]`,'Construct two synthetic seeded particle images with a known translation, then recover the integer offset by normalized cross-correlation over the central interrogation window.',([d,c,dt])=>{
 const {shifts,estimate}=piv(d,c);
 return graph({label:'Cross-correlation by offset (pixels)',points:shifts},estimate,[M('Estimated displacement',estimate[0],'px'),M('Image-plane velocity',estimate[0]/dt,'px/s'),M('Peak correlation',estimate[1])]);
}));
lab(fluid,'Wake momentum deficit',model([P('Centerline velocity deficit',.04,.9,.01,.35),P('Freestream speed',1,18,.25,5,'m/s'),P('Wake standard deviation',.04,.7,.01,.21,'m')],String.raw`D'=\rho\int u(U-u)\,dy,\quad u=U(1-ae^{-y^2/(2\sigma^2)})`,'Infer momentum deficit per unit span from a prescribed Gaussian velocity wake in air with fixed density 1.225 kg/m³. Pressure recovery is assumed.',([a,u,s])=>{
 const speed=(y:number)=>u*(1-a*Math.exp(-.5*(y/s)**2)),drag=1.225*u*u*s*Math.sqrt(Math.PI)*(Math.SQRT2*a-a*a);
 return graph(S('Wake speed (m/s)',4*s,speed,-4*s),[0,speed(0)],[M('Centerline speed',speed(0),'m/s'),M('Momentum deficit per span',drag,'N/m')]);
}));
lab(fluid,'Taylor–Couette transitions',model([P('Inner-cylinder rotation',10,900,5,180,'rpm'),P('Gap width',.5,4,.1,2.2,'mm'),P('Inner radius',30,95,1,48,'mm'),P('Kinematic viscosity',.6,12,.1,1.5,'mm²/s')],String.raw`Ta=(\Omega_i^2r_i d^3)/\nu^2`,'Approximate narrow-gap Taylor-vortex onset for an inner rotating cylinder and a stationary outer cylinder. The classical benchmark in this convention is about 1708. Actual onset depends on curvature and end conditions.',([rpm,d,r,v])=>{
 const at=(x:number)=>(tau*x/60)**2*r*d**3/(v*v),number=at(rpm),critical=60/tau*Math.sqrt(1708*v*v/(r*d**3));
 return graph(S('Taylor number vs rotation rate (rpm)',900,at,10),[rpm,number],[M('Taylor number',number),M('Approximate onset speed',critical,'rpm'),['Narrow-gap comparison',number<1708?'Below onset estimate':'Above onset estimate']]);
}));
lab(fluid,'Smoke-wire streakline comparison',model([P('Elapsed flow time',0,5,.05,2.3,'s'),P('Mean horizontal speed',.4,1.5,.05,.85),P('Oscillation rate',.5,3,.05,1.8),P('Vertical speed amplitude',.1,.8,.05,.48)],String.raw`u=U,\quad v(t)=V\sin(\omega t)`,'In this uniform but unsteady flow, a streamline is tangent to the instantaneous velocity, a pathline follows one particle, and a streakline contains particles emitted from a fixed wire.',([duration,u,w,v],time)=>{
 const at=Math.min(5,duration+.25*time),xScale=.78/Math.max(1,u*5),yScale=.62/Math.max(.18,2*v/w,Math.abs(v*Math.sin(w*at)*at));
 const displacement=(start:number,end:number)=>v/w*(Math.cos(w*start)-Math.cos(w*end));
 const draw=(p:Point[]):Point[]=>p.map(([x,y])=>[-.8+xScale*x,y*yScale]);
 const sample=Array.from({length:72},(_,i)=>at*i/71);
 const streak=sample.map((age):Point=>[u*age,displacement(at-age,at)]),path=sample.map((t):Point=>[u*t,displacement(0,t)]);
 const stream=sample.map((t):Point=>[u*t,v*Math.sin(w*at)*t]);
 return {lines:[L(draw(streak),cyan,3),L(draw(path),gold,2),L(draw(stream),violet,1)],dots:[D(-.8,0,6)],metrics:[M('Elapsed time',at,'s'),M('Instantaneous vertical speed',v*Math.sin(w*at))],data:[{label:'Streakline',points:streak},{label:'Particle pathline',points:path},{label:'Instantaneous streamline',points:stream}]};
}));
lab(fluid,'Wingtip vortex pair',model([P('Circulation magnitude',2,28,.5,10,'m²/s'),P('Vortex separation',4,20,.5,9,'m'),P('Elapsed time',0,4,.05,2,'s')],String.raw`w=\Gamma/(2\pi b)`,'A symmetric counter-rotating point-vortex pair descends at constant mutual induction speed. Diffusion, ground effects and atmospheric turbulence are excluded.',([g,b,t])=>{
 const d=g/(tau*b),fall=d*t,k=.65/Math.max(b/2,1.5*d*4+.4);
 const points:Point[]=[[-b*k/2,-fall*k],[b*k/2,-fall*k]];
 const rings=points.map(([x,y])=>L(Array.from({length:65},(_,i):Point=>[x+.11*Math.cos(tau*i/64),y+.11*Math.sin(tau*i/64)]),cyan,2));
 return {lines:[...rings,L([[0,0],[0,-fall*k]],gold,2)],dots:points.map(([x,y],i)=>D(x,y,6,i===0?gold:violet)),metrics:[M('Downward speed',d,'m/s'),M('Descent',fall,'m')],data:[S('Descent (m)',4,x=>d*x)]};
}));
lab(fluid,'Separation under adverse pressure gradient',model([P('Velocity decay across plate',.08,.78,.01,.55),P('Leading-edge velocity',.6,9,.1,2),P('Kinematic viscosity',8,35,.5,15,'mm²/s')],String.raw`\theta^2=0.45\nu U_e^{-6}\int_0^x U_e^5\,ds,\quad \lambda=(\theta^2/\nu)dU_e/dx`,'Thwaites laminar integral method with a linearly decelerating outer speed over a 1 m plate. The usual approximate separation threshold is λ = −0.09.',([a,u,nu])=>{
 const theta2=(x:number)=>.45*nu*1e-6*(1-(1-a*x)**6)/(6*a*u*(1-a*x)**6),lambda=(x:number)=>-theta2(x)*a*u/(nu*1e-6),xs=(1-(1+.09*6/.45)**(-1/6))/a;
 return graph(S('Thwaites pressure-gradient parameter',1,lambda),[Math.min(1,xs),lambda(Math.min(1,xs))],[M('End-of-plate lambda',lambda(1)),['Separation estimate',xs<=1?M('',xs,'m')[1]:'Beyond sampled span'],M('Outlet momentum thickness',1000*Math.sqrt(theta2(1)),'mm')]);
}));
const bessel=(x:number)=>{
 let i0=1,i1=x/2,a=1,b=x/2;
 for(let k=1;k<18;k++){a*=x*x/(4*k*k);b*=x*x/(4*k*(k+1));i0+=a;i1+=b;}
 return i1/i0;
};
add('Rayleigh breakup of a jet',[P('Disturbance wavenumber × radius',.05,1.55,.01,.69),P('Jet radius',.3,4,.05,1.25,'mm'),P('Surface tension',.02,.12,.001,.072,'N/m')],String.raw`s^2=\frac{\gamma}{\rho a^3}ka[1-(ka)^2]\frac{I_1(ka)}{I_0(ka)}`,'Rayleigh–Plateau linear instability for an inviscid water jet in a dynamically passive surrounding gas. Positive growth exists only for ka below one.','dimensionless','Instability growth rate','1/s',([,r,g],x)=>Math.sqrt(Math.max(0,g/(1000*(r*.001)**3)*x*(1-x*x)*bessel(x))));
add('Mixing-layer thickness',[P('Downstream distance',0,5,.05,2.1,'m'),P('Velocity difference',.2,9,.1,3.6,'m/s'),P('Convection speed',.5,12,.1,5.1,'m/s'),P('Empirical spreading coefficient',.04,.17,.005,.095)],String.raw`\delta=\delta_0+C\,x\,\Delta U/U_c`,'Illustrative linear growth of a self-similar planar turbulent shear layer. Thickness starts at 10 mm, and the adjustable coefficient represents empirical variability.','m','Mixing layer thickness','m',([,d,u,c],x)=>.01+c*x*d/u);
function blasius(){
 let state=[0,0,.332057336],eta=0;
 const points:Point[]=[[0,0]],d=.025;
 const rhs=([f,u,v]:number[])=>[u,v,-.5*f*v];
 const advance=(z:number[],k:number[],h:number)=>z.map((v,i)=>v+h*k[i]);
 for(let i=0;i<320;i++){
  const a=rhs(state),b=rhs(advance(state,a,d/2)),c=rhs(advance(state,b,d/2)),e=rhs(advance(state,c,d));
  state=state.map((v,k)=>v+d*(a[k]+2*b[k]+2*c[k]+e[k])/6);eta+=d;points.push([eta,state[1]]);
 }
 return points;
}
const profile=blasius();
lab(fluid,'Laminar flat-plate profile',model([P('Probe height',0,5,.05,1.7,'mm'),P('Distance from leading edge',.06,1.5,.01,.5,'m'),P('Freestream speed',.5,12,.1,3.5,'m/s')],String.raw`f'''+\tfrac12 f f''=0,\quad u/U=f'(\eta)`,'Fourth-order Runge–Kutta integration of the Blasius similarity equation for a flat plate with zero pressure gradient. Uses air viscosity 15 mm²/s and a specified wall shooting value.',([y,x,u])=>{
 const scale=Math.sqrt(15*x/u),data={label:'Velocity ratio vs height (mm)',points:profile.map(([eta,v]):Point=>[eta*scale,v])};
 const k=y/(.025*scale),i=Math.min(319,Math.floor(k)),z=k>=320?1:profile[i][1]+(k-i)*(profile[i+1][1]-profile[i][1]);
 return graph(data,[Math.min(y,8*scale),z],[M('Local speed',z*u,'m/s'),M('Velocity ratio',z),M('99-percent thickness',4.91*scale,'mm')]);
}));
lab(fluid,'Dam-break wave front',model([P('Initial reservoir depth',.15,3,.05,1,'m'),P('Elapsed time',.2,8,.1,2.5,'s')],String.raw`c=(2c_0-x/t)/3,\quad h=c^2/g`,'Ritter solution on an initially dry horizontal bed with an ideal instantaneous release. This predicts an analytical front for a frictionless shallow-water teaching case.',([h,t],time)=>{
 const elapsed=Math.min(8,t+time*.2),c0=Math.sqrt(gravity*h),front=2*c0*elapsed,tail=-c0*elapsed,d=(x:number)=>x<tail?h:x>front?0:((2*c0-x/elapsed)/3)**2/gravity;
 const data=S('Water depth (m)',front*1.1,d,-front*.8);
 return graph(data,[front,0],[M('Front position',front,'m'),M('Front speed',2*c0,'m/s'),M('Elapsed time',elapsed,'s')]);
}));
export function doubleGyre(x:number,y:number,t:number,a:number,epsilon:number){
 const wiggle=epsilon*Math.sin(tau*t/5),f=wiggle*x*x+(1-2*wiggle)*x,d=2*wiggle*x+1-2*wiggle;
 return [-Math.PI*a*Math.sin(Math.PI*f)*Math.cos(Math.PI*y),Math.PI*a*Math.cos(Math.PI*f)*Math.sin(Math.PI*y)*d] as Point;
}
lab(fluid,'Chaotic double gyre advection',model([P('Oscillation amplitude',0,.3,.01,.18),P('Flow amplitude',.05,.35,.01,.15),P('Seed separation',.002,.08,.002,.02)],String.raw`\psi=A\sin(\pi f(x,t))\sin(\pi y)`,'Two passive tracers are integrated through a time-periodic incompressible double-gyre velocity field, using midpoint steps over a bounded time window.',([eps,a,delta],time)=>{
 let p:Point=[.8,.48],q:Point=[.8+delta,.48];
 const dt=.025,path:Point[]=[p],other:Point[]=[q],distance:Point[]=[[0,delta]];
 const advance=([x,y]:Point,t:number):Point=>{
  const [u,v]=doubleGyre(x,y,t,a,eps),[um,vm]=doubleGyre(x+dt*u/2,y+dt*v/2,t+dt/2,a,eps);
  return [x+dt*um,y+dt*vm];
 };
 for(let i=0;i<420;i++){p=advance(p,i*dt);q=advance(q,i*dt);if(i%3===2){path.push(p);other.push(q);distance.push([(i+1)*dt,Math.hypot(p[0]-q[0],p[1]-q[1])]);}}
 const project=([x,y]:Point):Point=>[.85*(x-1),1.48*(y-.5)],i=Math.min(path.length-1,20+Math.floor(time/.075));
 return {lines:[L(path.slice(0,i+1).map(project),cyan,2),L(other.slice(0,i+1).map(project),gold,2)],dots:[D(...project(path[i])),D(...project(other[i]),6,cyan)],metrics:[M('Initial tracer separation',delta),M('Current tracer separation',distance[i][1]),M('Time',distance[i][0])],data:[{label:'Tracer separation over time',points:distance}]};
}));
add('Power-law fluid in a tube',[P('Radial position / tube radius',0,1,.01,.43),P('Flow behavior exponent',.35,1.8,.05,.65),P('Centerline speed',.05,3,.05,1)],String.raw`u/u_{\max}=1-(r/R)^{(n+1)/n}`,'Normalized fully developed profile for an Ostwald–de Waele fluid in a round tube. Fixing the centerline speed isolates profile shape.','fraction','Axial velocity','m/s',([,n,v],r)=>v*(1-r**(1+1/n)));
lab(fluid,'Inviscid source–sink body',model([P('Source strength',.15,2,.05,.85),P('Uniform velocity',.4,2,.05,.95),P('Half-spacing',.1,.48,.01,.25)],String.raw`\psi=Uy+\frac{Q}{2\pi}[\operatorname{atan2}(y,x+a)-\operatorname{atan2}(y,x-a)]`,'A source and equal sink in a uniform planar flow form the Rankine oval separatrix. The upper surface is found by bisection.',([q,u,a])=>{
 const tip=Math.sqrt(a*a+q*a/(Math.PI*u)),points=Array.from({length:81},(_,i):Point=>{
  const x=tip*(2*i/80-1);
  let lo=0,hi=q/(2*u)+a;
  for(let j=0;j<40;j++){
   const y=(lo+hi)/2,s=u*y+q/tau*(Math.atan2(y,x+a)-Math.atan2(y,x-a));
   if(s<0)lo=y;else hi=y;
  }
  return [x,(lo+hi)/2];
 });
 const max=Math.max(...points.map(p=>p[1])),s=.77/Math.max(tip,max),project=([x,y]:Point):Point=>[x*s,y*s];
 return {lines:[L(points.map(project),cyan,3),L(points.map(([x,y])=>project([x,-y])),cyan,3)],dots:[D(-a*s,0),D(a*s,0,6,gold)],metrics:[M('Oval length',2*tip),M('Oval maximum thickness',2*max)],data:[{label:'Upper separatrix coordinates',points}]};
}));
lab(fluid,'Ship wake angle',model([P('Ship speed',1,22,.25,7.5,'m/s'),P('Observation distance astern',5,80,1,24,'m')],String.raw`\sin\theta_K=1/3,\quad \lambda_\perp=2\pi U^2/g`,'Classical deep-water Kelvin wedge for a steady translating disturbance. Finite depth and observed crest-amplitude envelopes can give different apparent angles.',([u,d])=>{
 const angle=Math.asin(1/3),w=d*Math.tan(angle),wavelength=tau*u*u/gravity;
 const points=Array.from({length:72},(_,i):Point=>[d*i/71,d*i/71*Math.tan(angle)]);
 return {lines:[L([[-.75,0],[.78,.6]],cyan,3),L([[-.75,0],[.78,-.6]],cyan,3),...Array.from({length:Math.min(25,Math.floor(d/wavelength))},(_,i)=>{const x=(i+1)*wavelength/d;return L([[-.75+1.53*x,-.6*x],[-.75+1.53*x,.6*x]],gold,1);})],dots:[D(-.75,0)],metrics:[M('Wedge half-angle',angle/rad,'°'),M('Half-width at observation',w,'m'),M('Transverse wavelength',wavelength,'m')],data:[{label:'Kelvin wedge half-width vs distance (m)',points}]};
}));
const erf=(x:number)=>{
 const z=Math.abs(x),t=1/(1+.3275911*z);
 return Math.sign(x)*(1-(((((1.061405429*t-1.453152027)*t+1.421413741)*t-.284496736)*t+.254829592)*t)*Math.exp(-z*z));
};
lab(fluid,'Flame sheet scalar analogy',model([P('Elapsed diffusion time',.05,5,.05,1.3,'s'),P('Scalar diffusivity',.1,6,.1,1.8,'mm²/s'),P('Sheet mixture fraction',.1,.9,.01,.36)],String.raw`Z(x,t)=\tfrac12[1+\operatorname{erf}(x/\sqrt{4Dt})]`,'An inert scalar diffuses between two initially separated half-spaces. A selected mixture-fraction surface illustrates a flame-sheet analogy without combustion, heat release, or chemical kinetics.',([t,d,z])=>{
 const width=Math.sqrt(4*d*t),fn=(x:number)=>.5*(1+erf(x/width));
 let lo=-5*width,hi=5*width;
 for(let i=0;i<45;i++){const mid=(lo+hi)/2;if(fn(mid)<z)lo=mid;else hi=mid;}
 const x=(lo+hi)/2;
 return graph(S('Mixture fraction',18,fn,-18),[x,z],[M('Selected sheet position',x,'mm'),M('Selected mixture fraction',z),M('Diffusive length',width,'mm')]);
}));
add('Spillway aeration concept',[P('Water discharge',.1,15,.1,4,'m³/s'),P('Illustrative air volume fraction',2,35,.5,12,'%')],String.raw`Q_{\rm air}=\frac{\alpha}{1-\alpha}Q_{\rm water}`,'Volume budget of an ideal aerated mixture with a prescribed air fraction and common mean velocity. Aeration inception, bubble transport and pressure changes are outside the model.','m³/s','Budgeted entrained air flow','m³/s',([,a],x)=>a*x/(100-a));
lab(fluid,'Panel-method flow around an ellipse',model([P('Ellipse thickness ratio',.3,1,.01,.55),P('Flow incidence',-25,25,1,12,'°'),select('Panel count',['24 panels','40 panels','64 panels'],1)],String.raw`\mathbf n_i\cdot(\mathbf U+\sum_j\sigma_j\mathbf v_j)=0,\quad C_p=1-u_t^2/U^2`,'Constant-strength source panels enforce zero normal velocity at polygon midpoints. Surface pressure follows Bernoulli in inviscid incompressible flow without circulation.',([aspect,angle,density])=>{
 const n=[24,40,64][density],result=ellipsePanels(aspect,angle*rad,n);
 const points=result.surface.map(({cp},i):Point=>[360*(i+.5)/n,cp]);
 const tint=({cp}:typeof result.surface[number])=>cp<0?cyan:gold;
 return {lines:[L(result.points.map(([x,y])=>[.78*x,.68*y]),violet,2)],dots:result.surface.map(p=>D(.78*p.position[0],.68*p.position[1],3+Math.min(6,Math.abs(p.cp)),tint(p))),metrics:[M('Minimum pressure coefficient',Math.min(...points.map(p=>p[1]))),M('Maximum normal residual',result.residual),M('Net source strength',result.netSource)],data:[{label:'Pressure coefficient by ellipse parameter (°)',points}]};
}));
