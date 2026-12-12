import {linkIntersection,mechanical} from './mechanical';
import {circle,curve} from '../../geometry-engine';
import {D,L,M,P,S,cyan,gold,graph,lab,model,rad,response,select,type Point} from './tools';

const add=(name:string,...args:Parameters<typeof response>)=>lab(mechanical,name,response(...args));
const tau=2*Math.PI;
const polar=(r:number,a:number):Point=>[r*Math.cos(a),r*Math.sin(a)];
const violet='#dc91ff';
const phase=(deg:number,time:number,rate=1)=>((deg*rad+time*rate)%tau+tau)%tau;
const timeTrace=(data:{label:string;points:Point[]},index:number,metrics:[string,string][])=>graph(data,data.points[index],metrics);

lab(mechanical,'Quick-return linkage',model([P('Crank angle',0,360,1,25,'°'),P('Crank radius',.15,.75,.01,.49),P('Rocker pivot offset',1,1.6,.01,1.2)],String.raw`\beta=\operatorname{atan2}(r\sin\theta,d+r\cos\theta)`,'A Whitworth slotted rocker follows the crank pin. The extreme angles occur when the chord from rocker pivot to crank circle is tangent.',([angle,r,d],time)=>{
 const a=phase(angle,time),[x,y]=polar(r,a),beta=Math.atan2(y,d+x),ratio=(Math.PI+2*Math.asin(r/d))/(Math.PI-2*Math.asin(r/d));
 const pivot:Point=[-.67,0],centre:Point=[-.67+.69*d,0],pin:Point=[centre[0]+.69*x,.69*y];
 return {lines:[L(circle(...centre,.69*r),violet,1),L([centre,pin],gold,4),L([pivot,[pivot[0]+1.28*Math.cos(beta),1.28*Math.sin(beta)]],cyan,5)],dots:[D(...pivot),D(...pin,7)],metrics:[M('Rocker angle',beta/rad,'°'),M('Slow / quick stroke time ratio',ratio)],data:[S('Rocker angle (degrees)',360,t=>Math.atan2(r*Math.sin(t*rad),d+r*Math.cos(t*rad))/rad)]};
}));
lab(mechanical,'Geneva indexer',model([P('Crank angle',0,360,1,220,'°'),P('Wheel slots',3,10,1,6),P('Centre distance',60,150,1,100,'mm')],String.raw`r=C\sin(\pi/N),\quad \psi=\operatorname{atan2}(r\sin\alpha,C-r\cos\alpha)`,'Ideal external radial-slot Geneva mechanism. The driven wheel dwells outside the engagement interval. The view repeats a single indexing increment.',([angle,n,d],time)=>{
 const a=phase(angle,time)-Math.PI,r=Math.sin(Math.PI/n),bound=Math.PI/2-Math.PI/n;
 const driven=(t:number)=>{const x=Math.max(-bound,Math.min(bound,t));return Math.atan2(r*Math.sin(x),1-r*Math.cos(x));};
 const p=driven(a),driver:Point=[.38,0],wheel:Point=[-.38,0],pin:Point=[driver[0]-.76*r*Math.cos(a),.76*r*Math.sin(a)];
 const slots=Array.from({length:n},(_,i)=>{const v=p+i*tau/n;return L([[wheel[0]+.09*Math.cos(v),.09*Math.sin(v)],[wheel[0]+.53*Math.cos(v),.53*Math.sin(v)]],cyan,3);});
 return {lines:[L(circle(...wheel,.53),violet,2),...slots,L([driver,pin],gold,4)],dots:[D(...driver),D(...pin,7)],metrics:[['State',Math.abs(a)<=bound?'Engaged':'Dwell'],M('Wheel angle in step',p/rad,'°'),M('Crank radius',d*r,'mm')],data:[S('Driven angular position (°)',180,t=>driven(t*rad)/rad,-180)]};
}));
lab(mechanical,'Vehicle quarter-car suspension',model([P('Road step height',0,.11,.005,.055,'m'),P('Suspension damping',300,3500,50,1200,'N·s/m'),P('Sprung mass',180,550,10,300,'kg')],String.raw`m_s\ddot z_s=-k_s(z_s-z_u)-c_s(\dot z_s-\dot z_u)`,'Linear two-mass quarter car includes an unsprung mass of 42 kg, suspension stiffness 18 kN/m and tire stiffness 170 kN/m. Displacements are relative to static equilibrium.',([road,c,m],time)=>{
 let x=0,y=0,u=0,v=0;const body:Point[]=[[0,0]],wheel:Point[]=[[0,0]];
 const dt=.0015;
 for(let i=1;i<=2160;i++){
  const f=18000*(x-y)+c*(u-v);
  u-=f/m*dt;v+=(f+170000*(road-y))/42*dt;x+=u*dt;y+=v*dt;
  if(i%18===0){body.push([i*dt,x]);wheel.push([i*dt,y]);}
 }
 const i=Math.min(body.length-1,Math.floor(time/.027)),amplitude=Math.max(.005,...body.concat(wheel).map(([,d])=>Math.abs(d)));
 const project=([t,d]:Point):Point=>[-.8+1.6*t/3.24,.7*d/amplitude];
 return {lines:[L(body.map(project),cyan,3),L(wheel.map(project),gold,2)],dots:[D(...project(body[i]))],metrics:[M('Road step',road,'m'),M('Body displacement',body[i][1],'m'),M('Wheel displacement',wheel[i][1],'m')],data:[{label:'Body displacement (m)',points:body},{label:'Wheel displacement (m)',points:wheel}]};
}));
lab(mechanical,'Cam profile acceleration limits',model([P('Cam speed',20,480,5,140,'rpm'),P('Follower lift',2,30,.5,12,'mm'),P('Rise angle',35,180,1,95,'°'),select('Rise law',['Cycloidal','Half cosine'])],String.raw`a=\frac{d^2s}{du^2}\left(\frac{\omega}{\beta}\right)^2`,'Rigid translating follower over a prescribed rise. A half-cosine rise can introduce acceleration jumps at dwell boundaries.',([rpm,h,b,law],time)=>{
 const accel=(u:number)=>h/1000*(tau*rpm/(60*b*rad))**2*(law?.5*Math.PI**2*Math.cos(Math.PI*u):tau*Math.sin(tau*u));
 const data=S('Follower acceleration (m/s²)',1,accel),i=Math.floor(time*20)%data.points.length;
 return timeTrace(data,i,[M('Peak magnitude',Math.abs(h/1000*(tau*rpm/(60*b*rad))**2*(law?.5*Math.PI**2:tau)),'m/s²'),M('Current acceleration',data.points[i][1],'m/s²')]);
}));
lab(mechanical,'Ratchet and pawl',model([P('Lever travel',10,110,1,64,'°'),P('Ratchet teeth',8,36,1,16),P('Strokes per second',.2,2,.05,.85)],String.raw`N_{\rm advance}=\left\lfloor\phi_{\rm lever}/(2\pi/N)\right\rfloor`,'An ideal one-way ratchet advances by whole teeth on the drive stroke and holds through the return. Compliance, backlash and engagement transients are excluded.',([angle,n,hz],t)=>{
 const steps=Math.floor(angle*n/360),cycle=t*hz,q=cycle%1,travel=angle*rad*(q<.5?2*q:2-2*q);
 const position=(Math.floor(cycle)*steps+Math.min(steps,Math.floor(2*q*angle*n/360)))*tau/n;
 const teeth=curve(n*5,u=>polar((Math.floor(u*n*5)%5<2?.57:.64),tau*u+position));
 return {lines:[L(teeth,cyan,3),L([[0,0],polar(.86,travel)],gold,4)],dots:[D(...polar(.62,travel))],metrics:[M('Teeth per stroke',steps),M('Advance per stroke',steps*360/n,'°')],data:[S('Cumulative advance per completed stroke (°)',8,x=>Math.floor(x)*steps*360/n)]};
}));
lab(mechanical,'Tuned mass damper',model([P('Forcing frequency',2,22,.1,10,'Hz'),P('Absorber mass ratio',.01,.25,.01,.08),P('Absorber natural frequency',5,16,.1,9.4,'Hz'),P('Absorber damping ratio',.02,.35,.01,.13)],String.raw`H_{11}(\omega)=|(K-\omega^2M+i\omega C)^{-1}_{11}|`,'Two coupled masses, primary natural frequency 10 Hz and primary damping ratio 0.04. The graph reports force-to-displacement gain normalized by primary static compliance.',([frequency,m,absorber,z])=>{
 const k1=(tau*10)**2,k2=m*(tau*absorber)**2,c1=.08*tau*10,c2=2*z*m*tau*absorber;
 const gain=(f:number)=>{
  const w=tau*f,a=k1+k2-w*w,b=w*(c1+c2),c=k2-m*w*w,d=w*c2;
  return k1*Math.hypot(c,d)/Math.hypot(a*c-b*d-k2*k2+d*d,a*d+b*c-2*k2*d);
 };
 const data=S('Normalized primary gain',22,gain,2),y=gain(frequency);
 return graph(data,[frequency,y],[M('Primary normalized gain',y),M('Absorber mass ratio',m)]);
}));
lab(mechanical,'Clearance envelope for linkages',model([P('Output pivot x',.35,.62,.01,.48),P('Crank radius',.12,.26,.01,.19),P('Obstacle x',-.3,.75,.01,.39),P('Obstacle height',-.6,.65,.01,.12)],String.raw`c_{\rm min}=\min_{\theta}\min_{s\in[0,1]}\|\mathbf a+s(\mathbf b-\mathbf a)-\mathbf o\|-r_o`,'Sampled planar four-bar clearance between its coupler centerline and a circular obstacle of radius 0.1. Samples approximate the swept envelope.',([pivot,r,ox,oy],time)=>{
 const obstacle:Point=[ox,oy],anchor:Point=[-.5,0],base:Point=[pivot,0],states=Array.from({length:145},(_,i)=>{
  const a=tau*i/144,h:Point=[anchor[0]+r*Math.cos(a),r*Math.sin(a)],j=linkIntersection(base,h,.72,.73);
  if(!j)return {h,j,distance:1.5};
  const dx=j[0]-h[0],dy=j[1]-h[1],f=Math.max(0,Math.min(1,((ox-h[0])*dx+(oy-h[1])*dy)/(dx*dx+dy*dy)));
  return {h,j,distance:Math.hypot(ox-h[0]-dx*f,oy-h[1]-dy*f)-.1};
 });
 const current=states[Math.floor(time*24)%145],points=states.map(({distance},i):Point=>[i*2.5,distance]);
 const best=Math.min(...states.map(state=>state.distance));
 return {lines:[L(circle(...obstacle,.1),gold,2),L(states.flatMap(s=>s.j?[s.j]:[]),violet,2),...(current.j?[L([anchor,current.h,current.j,base],cyan,5)]:[])],dots:[D(...obstacle,4)],metrics:[M('Minimum sampled clearance',best),M('Current clearance',current.distance)],data:[{label:'Clearance by crank angle (degrees)',points}]};
}));
lab(mechanical,'Oldham coupling',model([P('Shaft offset',0,24,.5,10,'mm'),P('Input angle',0,360,1,45,'°'),P('Input rotation rate',10,120,1,50,'rpm')],String.raw`\mathbf P=\mathbf A+[(\mathbf B-\mathbf A)\cdot\mathbf u]\mathbf u`,'The middle-disc center is the intersection of the perpendicular sliding axes. Ideal input and output shafts rotate at the same speed.',([offset,angle,rpm],t)=>{
 const a=phase(angle,t,rpm*tau/60),gap=offset/31,r=Math.max(.11,gap/2),x=gap*Math.cos(a)**2-gap/2,y=gap*Math.cos(a)*Math.sin(a),c:Point=[x,y];
 const track=(x:number,y:number,q:number,hue:string)=>L([[x-.55*Math.cos(q),y-.55*Math.sin(q)],[x+.55*Math.cos(q),y+.55*Math.sin(q)]],hue,3);
 return {lines:[L(circle(0,0,r),violet,1),track(-gap/2,0,a,cyan),track(gap/2,0,a+Math.PI/2,gold)],dots:[D(...c,8)],metrics:[M('Offset',offset,'mm'),M('Centre orbit radius',offset/2,'mm'),M('Output speed',rpm,'rpm')],data:[S('Horizontal disc displacement (mm)',360,u=>offset*(Math.cos(u*rad)**2-.5))]};
}));
add('Chain drive polygonal effect',[P('Phase through tooth engagement',-1,1,.02,.4),P('Pitch',6,35,.5,15.5,'mm'),P('Sprocket teeth',8,40,1,15),P('Rotation speed',30,600,5,200,'rpm')],String.raw`v=\omega R\cos(\pi u/N),\quad R=p/[2\sin(\pi/N)]`,'The polygonal chain wrap moves over a pitch-circle tangent. One normalized engagement interval covers the chordal speed ripple.','fraction','Instantaneous chain speed','m/s',([,p,n,rpm],x)=>tau*rpm/60*(p/1000)/(2*Math.sin(Math.PI/n))*Math.cos(Math.PI*x/n));
lab(mechanical,'Fourier bearing diagnostics',model([P('Defect events per shaft turn',1,8,1,4),P('Shaft speed',6,36,.5,15,'Hz'),P('Impact amplitude',.1,3,.05,1)],String.raw`X_k=\sum_{n=0}^{N-1}x_n e^{-2\pi i kn/N}`,'Deterministic synthetic bearing vibration with periodic decaying impacts plus a shaft-frequency sinusoid. The spectrum diagnoses this teaching signal.',([order,f,amp])=>{
 const n=192,fs=f*64,samples=Array.from({length:n},(_,i)=>.25*Math.sin(tau*i/64)+amp*Math.exp(-14*((i*order/64)%1)));
 const data={label:'Single-sided magnitude spectrum',points:Array.from({length:80},(_,k):Point=>{
  let r=0,j=0;
  for(let i=0;i<n;i++){const a=tau*k*i/n;r+=samples[i]*Math.cos(a);j-=samples[i]*Math.sin(a);}
  return [k*fs/n,(k===0?1:2)*Math.hypot(r,j)/n];
 })};
 const peak=Math.max(.01,...data.points.map(([,y])=>y));
 return {lines:data.points.slice(1).map(([x,y])=>L([[-.8+1.6*x/data.points[79][0],-.68],[-.8+1.6*x/data.points[79][0],-.68+1.35*y/peak]],cyan,2)),dots:[],metrics:[M('Synthetic event frequency',order*f,'Hz'),M('DFT bin spacing',fs/n,'Hz')],data:[data]};
}));
add('Two-inertia driveline torsion',[P('Shaft torsional stiffness',80,4000,20,540,'N·m/rad'),P('Input inertia',.05,2,.05,.45,'kg·m²'),P('Output inertia',.05,3,.05,.8,'kg·m²')],String.raw`f_n=\sqrt{k(1/J_1+1/J_2)}/(2\pi)`,'Undamped torsional relative mode of two free inertias joined by an elastic shaft. The common rigid-body mode is at zero frequency.','N·m/rad','Relative mode frequency','Hz',([,a,b],x)=>Math.sqrt(x*(1/a+1/b))/tau);
lab(mechanical,'Pantograph scaling',model([P('Scaling ratio',.3,2.5,.05,1.55),P('Tracer radius',.07,.27,.01,.24),P('Rotation angle',0,360,1,40,'°')],String.raw`\mathbf p_{\rm out}-\mathbf o=s(\mathbf p_{\rm in}-\mathbf o)`,'The ideal parallelogram pantograph implements a fixed homothety about its anchor. The diagram emphasizes the tracing points and proportional displacement.',([s,r,deg],t)=>{
 const a=phase(deg,t),p=polar(r,a),q=polar(s*r,a),v:Point=[r*.5*Math.sin(a),-r*.5*Math.cos(a)];
 const data={label:'Scaled trace coordinates',points:curve(96,u=>polar(r*s,tau*u))};
 return {lines:[L(circle(0,0,r),cyan,1),L(data.points,gold,2),L([[0,0],[p[0]*.5+v[0],p[1]*.5+v[1]],p,[p[0]*.5-v[0],p[1]*.5-v[1]],[0,0]],cyan,2),L([[0,0],q],gold,3)],dots:[D(...p,5,cyan),D(...q,7,gold)],metrics:[M('Input radius',r),M('Scaled radius',s*r)],data:[data]};
}));
lab(mechanical,'Peaucellier straight-line mechanism',model([P('Crank angle',-72,72,1,18,'°'),P('Crank radius',.15,.28,.01,.23),P('Inversion product',.15,.42,.01,.27)],String.raw`OP\cdot OQ=L^2-b^2,\quad Q_x=(L^2-b^2)/(2r)`,'The exact inversion cell transforms a circle through the fixed pivot into a line. The rhombus and equal pivot links are constructed from the inverse-point pair.',([a,r,k])=>{
 const point=(az:number):Point=>[r*(1+Math.cos(az*rad)),r*Math.sin(az*rad)];
 const inPoint=point(a),dist2=inPoint[0]**2+inPoint[1]**2,q:Point=[k*inPoint[0]/dist2,k*inPoint[1]/dist2],b=.8;
 const dx=q[0]-inPoint[0],dy=q[1]-inPoint[1],sep=Math.hypot(dx,dy),u=dist2<k?1:-1;
 const angle=Math.atan2(inPoint[1],inPoint[0]),h=Math.sqrt(Math.max(0,b*b-sep*sep/4)),m:Point=[(inPoint[0]+q[0])/2,(inPoint[1]+q[1])/2];
 const joints:Point[]=[-u,u].map(s=>[m[0]-s*h*Math.sin(angle),m[1]+s*h*Math.cos(angle)]);
 const scale=.67/Math.max(1,q[0]),plot=([x,y]:Point):Point=>[-.64+scale*x,scale*y];
 return {lines:[L([[k/(2*r),-.72],[k/(2*r),.72]].map(p=>plot(p as Point)),violet,1),L([[0,0],joints[0],inPoint,joints[1],q,joints[0]].map(p=>plot(p as Point)),cyan,3),L([plot([0,0]),plot(joints[1])],cyan,2),L([plot([r,0]),plot(inPoint)],gold,3)],dots:[D(...plot(q),8)],metrics:[M('Output x',q[0]),M('Output y',q[1]),M('Expected straight-line x',k/(2*r))],data:[S('Output vertical displacement',72,t=>k*Math.tan(t*rad/2)/(2*r),-72)]};
}));
lab(mechanical,'Modal hammer response',model([P('Natural frequency',8,90,1,28,'Hz'),P('Damping ratio',.015,.35,.005,.08),P('Velocity impulse',.05,2,.05,.55,'m/s')],String.raw`x(t)=\frac{v_0}{\omega_d}e^{-\zeta\omega_n t}\sin(\omega_dt)`,'An instantaneous modal velocity impulse excites one underdamped mode. Displacement is evaluated analytically.',([f,z,v],t)=>{
 const w=tau*f,d=w*Math.sqrt(1-z*z),limit=8/f,data=S('Modal displacement (mm)',limit,x=>1000*v/d*Math.exp(-z*w*x)*Math.sin(d*x));
 return timeTrace(data,Math.min(data.points.length-1,Math.floor((t%limit)/limit*(data.points.length-1))),[M('Damped frequency',d/tau,'Hz'),M('Initial modal velocity',v,'m/s'),M('Envelope e-fold time',1/(z*w),'s')]);
}));
lab(mechanical,'Radiator fan curve',model([P('System resistance',100,1800,10,550,'Pa/(m³/s)²'),P('Shutoff pressure',60,500,5,220,'Pa'),P('Free delivery flow',.25,1.5,.05,.85,'m³/s')],String.raw`\Delta p_f=P_0(1-(Q/Q_0)^2),\quad \Delta p_s=KQ^2`,'The operating point is the intersection of an ideal fan curve and a quadratic system pressure loss.',([k,p,q])=>{
 const at=Math.sqrt(p/(k+p/q**2)),pressure=k*at*at,ylim=Math.max(p,k*q*q);
 const fan=S('Fan pressure (Pa)',q,x=>p*(1-(x/q)**2)),system=S('System pressure (Pa)',q,x=>k*x*x);
 const project=([x,y]:Point):Point=>[-.8+1.6*x/q,-.65+1.35*y/ylim];
 return {lines:[L(fan.points.map(project),cyan,3),L(system.points.map(project),gold,2)],dots:[D(...project([at,pressure]))],metrics:[M('Operating flow',at,'m³/s'),M('Pressure rise',pressure,'Pa')],data:[fan,system]};
}));
add('Coupling misalignment measurement',[P('Angular misalignment',0,3,.01,.75,'°'),P('Face indicator radius',10,90,1,35,'mm')],String.raw`TIR_{\rm face}=2r\tan\alpha`,'Ideal rigid coupling sweep. Face variation is driven by the coupling angle.','°','Face total indicated variation','mm',([,r],x)=>2*r*Math.tan(x*rad));
add('Toggle clamp force',[P('Link angle from dead centre',3,65,.5,24,'°'),P('Transverse input force',5,150,1,40,'N')],String.raw`F_{\rm end}=F_{\rm in}/(2\tan\alpha)`,'Force balance in a symmetric two-link toggle with input perpendicular to the end-slider motion. Real compliance limits gain near dead center.','°','Ideal slider force','N',([,f],x)=>f/(2*Math.tan(x*rad)));
add('Torque converter speed ratio',[P('Turbine / pump speed ratio',0,.98,.01,.55),P('Stall torque ratio',1.2,3,.05,2.2)],String.raw`\eta=s[1+(TR_0-1)(1-s)^2]`,'An illustrative torque-converter teaching map in which torque multiplication decays smoothly from stall toward coupling, and efficiency is speed ratio times torque ratio.','ratio','Illustrative efficiency','',([,t],x)=>x*(1+(t-1)*(1-x)**2));
lab(mechanical,'Bearing defect frequency',model([P('Shaft speed',60,4000,10,1200,'rpm'),P('Rolling elements',5,18,1,9),P('Ball / pitch diameter',.12,.45,.01,.26),P('Contact angle',0,40,1,15,'°')],String.raw`BPFO=\frac{Nf_r}{2}(1-d\cos\alpha/D),\quad BPFI=\frac{Nf_r}{2}(1+d\cos\alpha/D)`,'Kinematic frequencies for an inner race turning and an outer race fixed, with ideal rolling and no slip.',([rpm,n,d,a])=>{
 const f=rpm/60,c=d*Math.cos(a*rad),values=[f/2*(1-c),n*f/2*(1-c),n*f/2*(1+c),f/(2*d)*(1-c*c)];
 const names=['Cage frequency','Outer race pass','Inner race pass','Ball spin'],max=Math.max(...values);
 return {lines:values.map((x,i)=>L([[-.68+i*.45,-.67],[-.68+i*.45,-.67+1.34*x/max]],i%2?gold:cyan,6)),dots:[],metrics:names.map((name,i)=>M(name,values[i],'Hz')),data:[{label:'Frequency by mode (Hz)',points:values.map((v,i)=>[i+1,v])}]};
}));
lab(mechanical,'Gauge repeatability study',model([P('Sample replicates',5,50,1,15),P('Nominal gauge repeatability σ',.001,.09,.001,.014,'mm'),P('Seed',1,999,1,74),P('True dimension',5,120,.1,32,'mm')],String.raw`s=\sqrt{\frac{\sum (x_i-\bar x)^2}{n-1}}`,'Seeded repeat readings on a single unchanged part with normally distributed synthetic gauge noise. This isolates repeatability, not operator reproducibility.',([n,s,seed,x])=>{
 let state=seed;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return (state+1)/4294967297;};
 const points=Array.from({length:n},(_,i):Point=>[i+1,x+s*Math.sqrt(-2*Math.log(rand()))*Math.cos(tau*rand())]);
 const mean=points.reduce((a,p)=>a+p[1],0)/n,sd=Math.sqrt(points.reduce((a,p)=>a+(p[1]-mean)**2,0)/(n-1));
 const project=([i,y]:Point):Point=>[-.8+1.6*(i-1)/(n-1),.34*(y-x)/Math.max(sd,s)];
 return {lines:[L([[-.8,0],[.8,0]],gold,1)],dots:points.map(p=>D(...project(p),4,cyan)),metrics:[M('Sample count',n),M('Mean',mean,'mm'),M('Sample standard deviation',sd,'mm')],data:[{label:'Repeat measurements (mm)',points}]};
}));
lab(mechanical,'Roberts approximate straight-line linkage',model([P('Left rocker swing',-15,15,.5,8,'°'),P('Tracing-point depth',.55,1.15,.01,.87),P('Link scale',.5,1.5,.05,1)],String.raw`\|\mathbf B-\mathbf A\|=\|\mathbf C-\mathbf D\|=\|\mathbf C-\mathbf B\|=L`,'Symmetric Roberts-type four-bar with ground spacing twice the equal side and coupler length. The adjustable triangular coupler extension traces an approximately straight segment.',([q,h,s])=>{
 const left:Point=[-s,0],right:Point=[s,0];
 const at=(a:number)=>{
  const theta=(60+a)*rad,b:Point=[left[0]+s*Math.cos(theta),s*Math.sin(theta)],c=linkIntersection(b,right,s,s)!;
  const p:Point=[(b[0]+c[0])/2+h*(c[1]-b[1]),(b[1]+c[1])/2-h*(c[0]-b[0])];
  return {b,c,p};
 };
 const {b,c,p}=at(q),trace=curve(72,u=>at(-15+30*u).p),center=at(0).p[1],plot=([x,y]:Point):Point=>[x*.65/s,(y-.39*s)*.7/s];
 return {lines:[L([left,b,c,right].map(plot),cyan,4),L([b,p,c].map(plot),gold,2),L(trace.map(plot),violet,2)],dots:[D(...plot(p))],metrics:[M('Tracer x',p[0]),M('Tracer y',p[1]),M('Deviation from central horizontal',p[1]-center)],data:[{label:'Coupler trace',points:trace}]};
}));
add('Continuously variable transmission',[P('Effective driver radius',16,85,1,46,'mm'),P('Input speed',300,2100,10,1200,'rpm'),P('Nominal sum of radii',110,160,1,130,'mm')],String.raw`n_2=n_1r_1/(S-r_1)`,'Ideal opposed variable pulleys with prescribed constant sum of effective radii and no slip. This is a kinematic approximation to a fixed belt length.','mm','Output speed','rpm',([,n,s],x)=>n*x/(s-x));
lab(mechanical,'Contact pattern inspection',model([P('Contact centroid offset',-.65,.65,.01,.24),P('Contact patch half-width',.08,.55,.01,.27),P('Face misalignment slope',-1,1,.02,.32)],String.raw`p(x)\propto \sqrt{\max(0,1-u^2)}[1+\alpha u],\quad u=(x-c)/w`,'Geometry-based pressure footprint for interpreting heel-to-toe contact position. This synthetic footprint is not computed from tooth elasticity.',([offset,w,a])=>{
 const fn=(x:number)=>{const u=(x-offset)/w;return Math.abs(u)>=1?0:Math.sqrt(1-u*u)*(1+a*u);};
 const data=S('Relative contact intensity',1,fn,-1),edge=Math.max(0,Math.abs(offset)+w-1);
 return graph(data,[offset,fn(offset)],[M('Contact centroid setting',offset),M('Edge overhang fraction of half-width',edge/w)]);
}));
add('Spring surge',[P('Wire diameter',2,10,.1,4,'mm'),P('Mean coil diameter',20,90,1,42,'mm'),P('Active coils',4,18,1,8),select('End condition',['Both constrained','One free'])],String.raw`f_{1,\rm fixed}=\frac{d}{2\pi D^2 N}\sqrt{\frac{G}{2\rho}}`,'Ideal distributed close-coiled steel spring. The fixed-free fundamental is half the fixed-fixed value. Damping, end coils and coil contact are omitted.','mm','First axial surge frequency','Hz',([,d,n,free],x)=>1000*x*Math.sqrt(79e9/(2*7850))/(tau*d*d*n*(free?2:1)));
lab(mechanical,'Three-point fixture location',model([P('Third support height',-6,6,.1,2,'mm'),P('Second support height',-6,6,.1,1,'mm'),P('Support spacing',40,240,1,125,'mm')],String.raw`z(x,y)=z_A+(z_B-z_A)x/L+(z_C-z_A)y/L`,'Three non-collinear point supports define a rigid datum plane. Shows its tilt from nominal and the height along a diagonal traverse.',([h,b,d])=>{
 const plane=(x:number)=>x*(h+b)/d,angle=Math.atan(Math.hypot(h,b)/d)/rad,data=S('Diagonal datum height (mm)',d,plane);
 return graph(data,[d,plane(d)],[M('Plane tilt',angle,'°'),M('Diagonal end height',plane(d),'mm'),M('Third support height',h,'mm')]);
}));
lab(mechanical,'Elliptical gears',model([P('Input phase',0,360,1,30,'°'),P('Pitch ellipse eccentricity',0,.65,.01,.32),P('Centre distance',50,180,1,95,'mm')],String.raw`r_1=a(1-e^2)/(1-e\cos\theta),\quad \omega_2/\omega_1=-r_1/(2a-r_1)`,'Identical single-lobe elliptical pitch curves rotate about their foci. The conjugate contact radius comes from the fixed centre distance and no-slip condition.',([degree,e,d],t)=>{
 const a=phase(degree,t),at=(q:number)=>(1-e*e)/(1-e*Math.cos(q)),r=at(a),s=2-r;
 const left:Point=[-.67,0],right:Point=[.67,0],scale=.67;
 const first=curve(120,u=>{const q=tau*u;return [left[0]+scale*at(q)*Math.cos(q-a),scale*at(q)*Math.sin(q-a)];});
 const cos=e?Math.max(-1,Math.min(1,(1-(1-e*e)/s)/e)):0,b=(a>Math.PI?-1:1)*Math.acos(cos);
 const second=curve(120,u=>{const q=tau*u;return [right[0]-scale*at(q)*Math.cos(q-b),scale*at(q)*Math.sin(q-b)];});
 return {lines:[L(first,cyan,3),L(second,gold,3)],dots:[D(left[0]+r*scale,0,7)],metrics:[M('Signed instantaneous speed ratio',-r/s),M('Driver contact radius',d*r/2,'mm'),M('Driven contact radius',d*s/2,'mm')],data:[S('Signed speed ratio',360,u=>{const x=at(u*rad);return -x/(2-x);})]};
}));
lab(mechanical,'Engine firing orders',model([P('Crank angle',0,720,1,120,'°'),select('Even-fire cylinder schedule',['Inline 4 • 1-3-4-2','Inline 6 • 1-5-3-6-2-4','V8 example • 1-8-4-3-6-5-7-2']),P('Engine speed',500,7200,50,1800,'rpm')],String.raw`\Delta\theta=720^\circ/N,\quad \Delta t=120/(N\,RPM)`,'Compare evenly spaced firing events over a four-stroke cycle. The listed firing orders are examples; the model does not solve crankshaft torsion.',([degree,kind,rpm],time)=>{
 const order=[[1,3,4,2],[1,5,3,6,2,4],[1,8,4,3,6,5,7,2]][kind],n=order.length,a=(degree+time*rpm*6)%720,index=Math.floor(a*n/720);
 return {lines:[L([[-.85,0],[.85,0]],cyan,2),...order.map((_,i)=>L([[-.85+1.7*i/n,-.3],[-.85+1.7*i/n,.3]],i===index?gold:violet,4))],dots:[D(-.85+1.7*a/720,0,7,gold)],metrics:[M('Most recent cylinder',order[index]),M('Angular interval',720/n,'°'),M('Time interval',120000/(n*rpm),'ms')],data:[{label:'Firing sequence by crank angle (°)',points:order.map((c,i)=>[i*720/n,c])}]};
}));
