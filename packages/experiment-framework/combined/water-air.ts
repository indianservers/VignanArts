import {D,L,M,P,S,lab,model,rad,response,select,cyan,gold,violet,white,type Bank,type Point} from './tools';

const gravity=9.80665;
export const fluid:Bank={},ocean:Bank={},weather:Bank={};

export const flowBuilder=model([P('Cylinder radius',.1,.45,.01,.25),P('Freestream speed',.2,4,.1,1,'m/s'),P('Flow direction',-180,180,1,0,'°')],String.raw`\psi=U(r-a^2/r)\sin\theta`,'Inspect ideal incompressible potential flow. Its streamlines exclude viscosity, wake separation and drag. Colored particles follow a steady velocity field.',([a,u,heading],time)=>{
 const rotate=(x:number,y:number):Point=>[x*Math.cos(heading*rad)-y*Math.sin(heading*rad),x*Math.sin(heading*rad)+y*Math.cos(heading*rad)];
 const lines=[],dots=[];
 for(let j=-5;j<=5;j++){
  const b=j===0?.018:j*.13;
  const streamline=Array.from({length:120},(_,i)=>{
   const x=-1+2*i/119;
   let lo=Math.abs(x)<a?Math.sqrt(a*a-x*x):0,hi=1.5;
   for(let k=0;k<17;k++){const y=(lo+hi)/2;if(y*(1-a*a/(x*x+y*y))<Math.abs(b))lo=y;else hi=y;}
   return rotate(x,(hi+lo)/2*Math.sign(b));
  });
  lines.push(L(streamline,cyan,1.2));
  const index=Math.floor(((time*u*.16+j*j*.017)%1)*119);
  dots.push(D(...streamline[index],3,gold));
 }
 lines.push(L(Array.from({length:81},(_,i)=>rotate(a*Math.cos(i*Math.PI/40),a*Math.sin(i*Math.PI/40))),white,3));
 return {lines,dots,metrics:[M('Freestream speed',u,'m/s'),M('Peak cylinder surface speed',2*u,'m/s')],data:[S('Surface speed (m/s)',360,x=>Math.abs(2*u*Math.sin(x*rad)))]};
});
lab(fluid,'Flow Studio',flowBuilder);
lab(fluid,'Venturi Flow',response([P('Throat diameter',.03,.2,.001,.08,'m'),P('Volume flow',.001,.03,.001,.005,'m³/s')],String.raw`v=4Q/(\pi d^2)`,'Steady incompressible flow through a circular throat. The model calculates mean velocity using conservation of volume.','m','Mean velocity','m/s',([,q],d)=>4*q/(Math.PI*d*d)));
lab(fluid,'Poiseuille velocity profile',response([P('Normalized radius',0,1,.01,.6),P('Peak speed',.1,4,.1,2,'m/s')],String.raw`u=U_{max}(1-(r/R)^2)`,'Fully developed laminar flow in a circular pipe.','fraction','Local velocity','m/s',([,u],r)=>u*(1-r*r)));
lab(fluid,'Pitot-static probe',response([P('Flow speed',0,100,1,20,'m/s'),P('Density',.5,2,.01,1.225,'kg/m³')],String.raw`\Delta p=\rho v^2/2`,'Ideal incompressible stagnation pressure relative to static pressure.','m/s','Pressure difference','Pa',([,rho],x)=>.5*rho*x*x));
lab(fluid,'Stokes drag on a sphere',response([P('Sphere radius',.1,2,.1,.5,'mm'),P('Viscosity',.1,2,.01,1,'Pa s'),P('Speed',.001,.05,.001,.01,'m/s')],String.raw`F=6\pi\mu rv`,'Linear drag in the creeping-flow limit. Compare sensitivity to radius, viscosity and speed.','mm','Drag','N',([,mu,v],r)=>6*Math.PI*mu*r*.001*v));
lab(fluid,'Capillary rise at a contact angle',response([P('Contact angle',0,150,1,30,'°'),P('Capillary radius',.1,2,.1,.5,'mm')],String.raw`h=2\gamma\cos\theta/(\rho gr)`,'Ideal vertical capillary with water at fixed surface tension and density. Negative values indicate depression.','°','Rise','cm',([,r],a)=>100*.144*Math.cos(a*rad)/(1000*gravity*r*.001)));

export function waveProperties(period:number,depth:number){
 const frequency=2*Math.PI/period;
 let lo=0,hi=Math.max(1,2*frequency**2/gravity,2*frequency/Math.sqrt(gravity*depth));
 for(let i=0;i<60;i++){const k=(lo+hi)*.5;if(gravity*k*Math.tanh(k*depth)<frequency**2)lo=k;else hi=k;}
 const k=(lo+hi)*.5,q=2*k*depth;
 return {k,length:2*Math.PI/k,phase:frequency/k,group:.5*frequency/k*(1+q/Math.sinh(q))};
}
export function waveElevation(x:number,z:number,time:number,values:number[],primary:number,secondary:number){
 const [period,,amplitude,blend]=values;
 return amplitude*(Math.cos(primary*x-2*Math.PI*time/period)+blend*Math.cos(secondary*(.8*x+.6*z)-2*Math.PI*time/(period*.79)));
}
export const waveBuilder=model([P('Wave period',2,20,.1,8,'s'),P('Water depth',1,200,.5,30,'m'),P('Amplitude',.1,2,.1,.8,'m'),P('Second wave weight',0,1,.05,.35)],String.raw`\omega^2=gk\tanh(kd)`,'Explore linear surface gravity waves at constant depth. The second component has a shorter period. The model excludes breaking and forecasts.',([period,depth,amp,blend],time)=>{
 const first=waveProperties(period,depth),second=waveProperties(period*.79,depth);
 const profile=(x:number)=>waveElevation(x,0,time,[period,depth,amp,blend],first.k,second.k);
 const data=S('Surface elevation (m)',first.length*3,profile);
 const scale=.6/(amp*(1+blend));
 return {lines:[L(data.points.map(([x,y])=>[-.9+1.8*x/(first.length*3),scale*y]),cyan,3),L([[-.9,0],[.9,0]],white,1)],dots:[D(0,profile(first.length*1.5)*scale,5)],metrics:[M('Wavelength',first.length,'m'),M('Phase speed',first.phase,'m/s'),M('Group speed',first.group,'m/s')],data:[data]};
});
lab(ocean,'Ocean Dynamics Studio',waveBuilder);
lab(ocean,'Wave group velocity',response([P('Water depth',1,200,.5,30,'m'),P('Wave period',2,20,.1,8,'s')],String.raw`c_g=\frac{c}{2}(1+2kd/\sinh(2kd))`,'Group velocity from finite-depth linear dispersion. The curve holds wave period fixed.','m','Group speed','m/s',([,period],d)=>waveProperties(period,d).group));
const tides=model([P('Lunar amplitude',.1,3,.05,1,'m'),P('Solar amplitude',0,2,.05,.45,'m'),P('Solar phase',0,360,1,20,'°')],String.raw`\eta=A_M\cos(2\pi t/12.42)+A_S\cos(2\pi t/12+\phi)`,'Illustrative interference between M2 and S2 constituents. The amplitudes and phases are hypothetical.',([m,s,p],time)=>{
 const fn=(h:number)=>m*Math.cos(2*Math.PI*h/12.42)+s*Math.cos(2*Math.PI*h/12+p*rad);
 const x=time%48;
 const data=S('Water level (m)',48,fn);
 return {lines:[L(data.points.map(([h,y])=>[-.88+1.76*h/48,.65*y/(m+s)]),cyan,2)],dots:[D(-.88+1.76*x/48,.65*fn(x)/(m+s))],metrics:[M('Time',x,'h'),M('Modeled level',fn(x),'m')],data:[data]};
});
lab(ocean,'Tidal Harmonics',tides);
lab(ocean,'Spring and neap tides',response([P('Relative phase',0,360,1,90,'°'),P('Lunar amplitude',.1,3,.05,1,'m'),P('Solar amplitude',0,2,.05,.5,'m')],String.raw`A=|A_M+A_Se^{i\phi}|`,'Compare the envelope as the two semidiurnal constituents move in and out of phase.','°','Envelope amplitude','m',([,m,s],p)=>Math.hypot(m+s*Math.cos(p*rad),s*Math.sin(p*rad))));
lab(ocean,'Ocean heat content',response([P('Layer thickness',1,700,1,100,'m'),P('Temperature anomaly',-3,5,.1,1,'K')],String.raw`Q/A=\rho c_p d\Delta T`,'A uniform seawater layer with fixed density and specific heat.','m','Heat anomaly per square metre','MJ/m²',([,t],d)=>1025*3990*d*t/1e6));

export function dewPoint(t:number,rh:number){const a=17.625,b=243.04,g=Math.log(rh/100)+a*t/(b+t);return b*g/(a-g);}
export const weatherBuilder=model([P('Surface temperature',-10,40,.1,24,'°C'),P('Relative humidity',15,100,1,65,'%'),P('Environmental lapse rate',2,10,.1,6.5,'°C/km'),P('Parcel altitude',0,5,.05,1,'km'),select('Ascent',['Dry then moist','Dry throughout'])],String.raw`z_{LCL}\approx125(T-T_d)\;\mathrm{m}`,'Compare a lifted parcel with a prescribed environment. Condensation altitude is an approximation and moist cooling uses a fixed lapse rate.',([temp,rh,lapse,z,mode])=>{
 const dew=dewPoint(temp,rh),base=.125*(temp-dew),parcel=(h:number)=>temp-9.8*Math.min(h,mode?5:base)-5.5*Math.max(0,h-(mode?5:base));
 const env=(h:number)=>temp-lapse*h;
 const project=(h:number,t:number):Point=>[(t-temp)/37+.65,h*.31-.77];
 const parcelData=S('Parcel temperature (°C)',5,parcel),envData=S('Environmental temperature (°C)',5,env);
 return {lines:[L(parcelData.points.map(([h,t])=>project(h,t)),cyan,3),L(envData.points.map(([h,t])=>project(h,t)),gold,2),...(base<=5?[L([[-.85,base*.31-.77],[.85,base*.31-.77]],violet,1)]:[])],dots:[D(...project(z,parcel(z)))],metrics:[M('Surface dew point',dew,'°C'),M('Estimated cloud base',base,'km'),M('Parcel temperature',parcel(z),'°C'),M('Temperature excess',parcel(z)-env(z),'°C')],data:[parcelData,envData]};
});
lab(weather,'Atmosphere Studio',weatherBuilder);
lab(weather,'Dew Point',response([P('Relative humidity',5,100,1,65,'%'),P('Air temperature',-10,40,.1,24,'°C')],String.raw`\gamma=\ln(RH/100)+17.625T/(243.04+T)`,'Magnus approximation over liquid water.','%','Dew point','°C',([,t],x)=>dewPoint(t,x)));
lab(weather,'Lifting condensation level comparison',response([P('Relative humidity',15,100,1,65,'%'),P('Air temperature',-10,40,.1,24,'°C')],String.raw`z_{LCL}\approx125(T-T_d)`,'Estimate cloud-base height for a lifted parcel using the surface temperature and dew-point spread.','%','Estimated condensation height','m',([,t],x)=>125*(t-dewPoint(t,x))));
lab(weather,'Geostrophic wind across isobars',response([P('Latitude',15,85,1,40,'°'),P('Pressure gradient',.1,3,.1,1,'Pa/km')],String.raw`U_g=|\nabla p|/(\rho|2\Omega\sin\phi|)`,'Ideal geostrophic balance in the free atmosphere away from the equator and strong curvature.','°','Wind speed','m/s',([,p],x)=>p*.001/(1.2*2*7.292115e-5*Math.sin(x*rad))));
lab(weather,'Cloud droplet settling',response([P('Droplet radius',2,30,1,12,'µm')],String.raw`v_t=2r^2(\rho_w-\rho_a)g/(9\mu)`,'Stokes settling in still air for small spherical cloud droplets.','µm','Settling speed','cm/s',(_,x)=>100*2*(x*1e-6)**2*998*gravity/(9*1.81e-5)));
