import {D,L,M,P,S,model,response,select,cyan,gold,type Model,type Point} from './combined/tools';
import {spectroscope} from './upcoming-spectroscope';
import {crossFinalBuilt} from './combined/architecture-final-c';
import {crossFinalGeometry} from './cross-final-geometry';
import {crossFinalObservation} from './cross-final-observation';

const drift=model([P('Step size',.01,.25,.01,.09,'s'),P('Frequency',.1,2,.05,.5,'Hz'),select('Integrator',['Forward Euler','Symplectic Euler','Velocity Verlet'])],String.raw`E=(v^2+\omega^2x^2)/2`,'Compare computed energy error for a unit-mass harmonic oscillator. The explicit method may diverge as the step grows.',([dt,hz,method])=>{
 const omega2=(2*Math.PI*hz)**2,energy=omega2/2;
 let x=1,v=0;const points:Point[]=[[0,0]];
 for(let i=1;i<=120;i++){
  if(method===0){const a=-omega2*x;x+=v*dt;v+=a*dt;}
  else if(method===1){v-=omega2*x*dt;x+=v*dt;}
  else{v-=omega2*x*dt/2;x+=v*dt;v-=omega2*x*dt/2;}
  points.push([i*dt,((v*v+omega2*x*x)/(2*energy)-1)*100]);
 }
 const scale=Math.max(1,...points.map(p=>Math.abs(p[1])));
 const omega=Math.sqrt(omega2),phase=Math.atan2(-v/omega,x)-120*dt*omega;
 return {lines:[L(points.map(([t,e])=>[-.8+1.6*t/(120*dt),.75*e/scale]),cyan),L([[-.8,0],[.8,0]],gold,1)],dots:[],data:[{label:'Relative energy error (%)',points}],metrics:[M('End energy error',points.at(-1)![1],'%'),M('Wrapped phase error',Math.atan2(Math.sin(phase),Math.cos(phase)),'rad')]};
});
const room=model([P('Length',6,35,.5,18,'m'),P('Width',5,24,.5,12,'m'),P('Height',3,12,.5,7,'m'),P('Absorption coefficient',.05,.8,.01,.32)],String.raw`f_{n_xn_yn_z}={c\over2}\sqrt{(n_x/L)^2+(n_y/W)^2+(n_z/H)^2},\quad T_{60}=0.161V/A`,'Rectangular room modes use rigid boundaries. Sabine reverberation assumes diffuse sound and uniform equivalent absorption. These outputs describe idealized resonances.',([l,w,h,a])=>{
 const modes=[];
 for(let x=0;x<=4;x++)for(let y=0;y<=4;y++)for(let z=0;z<=4;z++)if(x+y+z)modes.push(171.5*Math.hypot(x/l,y/w,z/h));
 modes.sort((x,y)=>x-y);
 const list=modes.slice(0,26),top=list.at(-1)!,tx=.161*l*w*h/(a*2*(l*w+l*h+w*h));
 return {lines:list.map(f=>L([[-.8+1.6*f/top,-.65],[-.8+1.6*f/top,.5]],cyan,2)),dots:[],metrics:[M('Lowest modeled mode',list[0],'Hz'),M('Sabine T60',tx,'s')],data:[{label:'Lowest modal frequencies (Hz)',points:list.map((x,i)=>[i+1,x])}]};
});
const polarization=model([P('Analyzer angle',0,180,1,45,'°'),P('Incident photons',20,1000,20,200)],String.raw`I/I_0=\cos^2\theta,\quad E[N]=Np,\quad \sigma_N=\sqrt{Np(1-p)}`,'Compare the normalized classical power with a single-photon transmission probability. Counts are expected values for independent trials.',([angle,n])=>{
 const f=(x:number)=>Math.cos(x*Math.PI/180)**2,p=f(angle),data=S('Transmission probability',180,f);
 return {lines:[L(data.points.map(([a,v])=>[-.8+1.6*a/180,-.7+1.4*v]),cyan,3)],dots:[D(-.8+1.6*angle/180,-.7+1.4*p)],metrics:[M('Classical power fraction',p),M('Photon probability',p),M('Expected transmitted photons',n*p),M('Count standard deviation',Math.sqrt(n*p*(1-p)))],data:[data]};
});
const daylight=response([P('Solar altitude',5,85,1,45,'°'),P('Window area',1,20,.1,5,'m²'),P('Overhang depth',0,2,.05,.55,'m'),P('Window height',.5,3,.05,1.6,'m'),P('Solar heat-gain coefficient',.15,.9,.01,.52)],String.raw`Q=A I SHGC \cos\alpha\, [1-\min(1,d\tan\alpha/h)]`,'Direct beam only, with solar azimuth normal to the facade, 800 W/m² direct irradiance, and a thin overhang immediately above the window. The result describes instantaneous heat gain.','°','Direct solar heat gain','W',([,area,depth,height,shgc],altitude)=>{const a=altitude*Math.PI/180;return area*800*shgc*Math.cos(a)*(1-Math.min(1,depth*Math.tan(a)/height));});
const molecularMotion=model([P('Temperature',80,1200,5,295,'K'),P('Molar mass',2,150,.5,28,'g/mol')],String.raw`f(v)=4\pi\left(\frac{M}{2\pi RT}\right)^{3/2}v^2e^{-Mv^2/(2RT)}`,'The Maxwell distribution describes molecular speeds for a classical ideal gas in thermal equilibrium. The average translational kinetic energy depends on temperature alone.',([temperature,mass])=>{
 const gas=8.314462618,molarMass=mass/1000,scale=Math.sqrt(gas*temperature/molarMass);
 const mode=Math.SQRT2*scale,mean=Math.sqrt(8/Math.PI)*scale,rms=Math.sqrt(3)*scale;
 const density=(v:number)=>Math.sqrt(2/Math.PI)*(v/scale)**2*Math.exp(-.5*(v/scale)**2)/scale;
 const max=5*scale,peak=density(mode),data=S('Speed probability density (s/m)',max,density);
 const plot=([x,y]:Point):Point=>[-.8+1.6*x/max,-.68+1.35*y/peak];
 return {lines:[L(data.points.map(plot),cyan,3),L([plot([mean,0]),plot([mean,density(mean)])],gold,1)],dots:[D(...plot([mode,peak]),5,gold,'Mode')],metrics:[M('Most probable speed',mode,'m/s'),M('Mean speed',mean,'m/s'),M('RMS speed',rms,'m/s'),M('Mean translational energy',1.5*gas*temperature/1000,'kJ/mol')],data:[data]};
});
const transmission=model([P('Output speed command',20,250,5,105,'rpm'),P('Reduction ratio',1,6,.1,3),P('Load torque after two seconds',0,18,.5,5,'N·m'),P('Proportional gain',.04,1.5,.02,.38),P('Integral gain',.04,2,.02,.55)],String.raw`J_{eq}\dot\omega_m=T_m-B\omega_m-T_L/(\eta g),\quad \omega_o=\omega_m/g`,'A PI speed controller drives a rigid, fixed-ratio transmission with a torque-limited electric motor. Output load torque is reflected through the efficiency and ratio. A load step occurs at two seconds.',([speed,g,load,kp,ki],time)=>{
 const dt=.004,target=speed*2*Math.PI/60*g,efficiency=.92,inertia=.12+.23/(g*g);
 let omega=0,integral=0,torque=0;
 const output:Point[]=[[0,0]],demand:Point[]=[[0,0]];
 for(let i=1;i<=2000;i++){
  const error=target-omega,guess=kp*error+ki*integral;
  const limit=12*Math.max(.2,1-Math.abs(omega)/260);
  torque=Math.max(-limit,Math.min(limit,guess));
  if(guess===torque||error*(guess-torque)<0)integral+=dt*error;
  const external=i*dt>=2?load/(efficiency*g):0;
  omega+=(torque-.028*omega-external)*dt/inertia;
  if(i%16===0){output.push([i*dt,omega*60/(2*Math.PI*g)]);demand.push([i*dt,torque]);}
 }
 const ceiling=Math.max(speed,...output.map(p=>Math.abs(p[1]))),at=Math.min(output.length-1,Math.floor(time/.064)),point=output[at];
 const project=([t,n]:Point):Point=>[-.82+1.64*t/8,.7*n/ceiling-.48];
 return {lines:[L(output.map(project),cyan,3),L([project([0,speed]),project([8,speed])],gold,1)],dots:[D(...project(point))],metrics:[M('Command',speed,'rpm'),M('Output speed',point[1],'rpm'),M('Tracking error',speed-point[1],'rpm'),M('Motor torque',demand[at][1],'N·m')],data:[{label:'Output speed (rpm)',points:output},{label:'Motor torque (N·m)',points:demand}]};
});
const watershed=model([P('Channel velocity',.06,.8,.01,.34,'m/s'),P('Longitudinal dispersion',.01,.5,.01,.13,'m²/s'),P('Elapsed time',.5,30,.1,12,'s'),P('Observation station',2,24,.25,11,'m')],String.raw`C(x,t)=\frac{\exp[-(x-Ut)^2/(4Dt)]}{\sqrt{4\pi Dt}}`,'A unit pulse of inert dye in a synthetic watershed is modeled with one-dimensional uniform advection and dispersion. The outline is schematic, the channel is effectively unbounded, and the computation is educational.',([u,d,elapsed,station],time)=>{
 const t=Math.min(32,elapsed+.18*time),centre=u*t,sigma=Math.sqrt(2*d*t);
 const concentration=(x:number)=>Math.exp(-.5*((x-centre)/sigma)**2)/(Math.sqrt(2*Math.PI)*sigma);
 const extent=Math.max(station,centre+4*sigma)+2,trace=S('Tracer line density (relative units/m)',extent,concentration,-4*sigma);
 const left=-4*sigma,position=(x:number)=>-.82+1.64*(x-left)/(extent-left),peak=concentration(centre);
 const outline:Point[]=[[-.91,.23],[-.76,.59],[-.4,.63],[-.19,.48],[.16,.58],[.55,.48],[.88,.24],[.72,.05],[.44,-.14],[.15,-.12],[-.04,-.27],[-.44,-.21],[-.7,-.31],[-.91,.23]];
 return {lines:[L(outline,'#9f88cd',2),L([[-.82,-.36],[.82,-.36]],gold,1),L(trace.points.map(([x,y])=>[position(x),-.36+.65*y/peak]),cyan,3)],dots:[D(position(centre),.29,6,cyan,'Pulse center'),D(position(station),-.36+.65*concentration(station)/peak,6,gold,'Station')],metrics:[M('Pulse center',centre,'m'),M('Spread (standard deviation)',sigma,'m'),M('Tracer line density at station',concentration(station),'relative units/m'),M('Elapsed time',t,'s')],data:[trace]};
});
export const crossModels:Record<string,Model>={'cross.1':drift,'cross.2':molecularMotion,'cross.3':transmission,'cross.4':watershed,'cross.5':spectroscope,'cross.10':room,'cross.15':polarization,'cross.19':daylight,
 ...crossFinalBuilt,...crossFinalGeometry,...crossFinalObservation};
