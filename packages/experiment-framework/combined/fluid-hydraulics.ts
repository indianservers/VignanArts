import {fluid} from './water-air';
import {D,L,M,P,S,cyan,gold,graph,lab,model,rad,response,select,type Point} from './tools';

const add=(name:string,...args:Parameters<typeof response>)=>lab(fluid,name,response(...args));
const gravity=9.80665,airGamma=1.4;
export const friction=(re:number,roughness:number)=>{
 const laminar=64/re,turbulent=.25/Math.log10(roughness/3.7+5.74/re**.9)**2;
 const blend=Math.max(0,Math.min(1,(re-2300)/1700));
 return laminar*(1-blend)+turbulent*blend;
};
const head=(q:number,length:number,d:number,rough:number)=>{
 const v=4*q/(Math.PI*d*d),re=Math.max(1,v*d/1e-6);
 return friction(re,rough)*length/d*v*v/(2*gravity);
};
add('Hydraulic Jump',[P('Upstream Froude number',1,9,.05,3),P('Upstream depth',.05,.6,.01,.18,'m')],String.raw`y_2/y_1=(\sqrt{1+8Fr_1^2}-1)/2`,'Conjugate depths across a stationary jump in a wide rectangular horizontal channel. Pressure is hydrostatic outside the jump.','dimensionless','Downstream depth','m',([,y],x)=>y*(Math.sqrt(1+8*x*x)-1)/2);
lab(fluid,'Pipe Flow',model([P('Volume flow',.2,20,.1,5,'L/s'),P('Pipe diameter',.025,.22,.005,.08,'m'),P('Pipe length',1,70,1,24,'m'),P('Relative roughness',0,.04,.0005,.002)],String.raw`h_f=f\frac{L}{D}\frac{v^2}{2g}`,'Darcy–Weisbach loss for water with fixed kinematic viscosity. Friction blends between 2300 and 4000 as an illustrative transition.',([q,d,l,r])=>{
 const v=4*q*.001/(Math.PI*d*d),re=v*d/1e-6,loss=head(q*.001,l,d,r);
 return graph(S('Friction head loss (m)',20,x=>head(x*.001,l,d,r),.2),[q,loss],[M('Reynolds number',re),M('Darcy friction factor',friction(re,r)),M('Loss',loss,'m')]);
}));
add('Surface Tension',[P('Droplet radius',.1,5,.1,1.1,'mm'),P('Interfacial tension',.02,.1,.001,.072,'N/m')],String.raw`\Delta p=2\gamma/R`,'Young–Laplace pressure jump for a single spherical liquid-gas interface. The pressure difference decreases with the radius.','mm','Inside pressure excess','Pa',([,s],x)=>2*s/(.001*x));
export const areaMach=(m:number,g=airGamma)=>((2/(g+1))*(1+(g-1)*m*m/2))**((g+1)/(2*(g-1)))/m;
add('De Laval nozzle area ratio',[P('Local Mach number',.12,4,.02,1.8),P('Heat capacity ratio',1.2,1.67,.01,1.4)],String.raw`A/A^*=\frac1M\left[\frac{2}{\gamma+1}(1+\frac{\gamma-1}{2}M^2)\right]^{(\gamma+1)/(2\gamma-2)}`,'Isentropic quasi-one-dimensional perfect-gas flow. The minimum is sonic and either branch may exist for the same area ratio.','Mach','Area / sonic area','',([,g],x)=>areaMach(x,g));
add('Darcy friction factor',[P('Reynolds number',600,200000,100,15000),P('Relative roughness',0,.05,.0005,.004)],String.raw`f_l=64/Re,\quad f_t=0.25[\log_{10}(\epsilon/(3.7D)+5.74/Re^{0.9})]^{-2}`,'Laminar result and explicit Swamee–Jain turbulent approximation with a continuous teaching blend between 2300 and 4000.','dimensionless','Darcy friction factor','',([,r],x)=>friction(x,r));
add('Drag polar by aspect ratio',[P('Lift coefficient',0,1.6,.02,.65),P('Aspect ratio',3,16,.1,8),P('Span efficiency',.5,1,.01,.82),P('Zero-lift drag coefficient',.01,.08,.001,.022)],String.raw`C_D=C_{D0}+C_L^2/(\pi e AR)`,'Parabolic attached-flow drag polar with fixed zero-lift drag and span efficiency. Stall is outside the model.','dimensionless','Drag coefficient','',([,ar,e,d],x)=>d+x*x/(Math.PI*e*ar));
add('Open-channel Manning relation',[P('Bed slope',.0002,.025,.0001,.004),P('Channel width',.6,12,.1,3),P('Water depth',.12,3,.02,.82),P('Manning coefficient',.012,.08,.001,.028)],String.raw`Q=AR_h^{2/3}\sqrt S/n`,'Uniform steady flow in a rectangular open channel with a prescribed depth and roughness.','slope','Volume discharge','m³/s',([,w,d,n],s)=>w*d*(w*d/(w+2*d))**(2/3)*Math.sqrt(s)/n);
export function normalShock(m:number,g=airGamma){
 const pressure=1+2*g/(g+1)*(m*m-1),density=(g+1)*m*m/(2+(g-1)*m*m);
 return {pressure,density,temperature:pressure/density,mach:Math.sqrt((1+(g-1)*m*m/2)/(g*m*m-(g-1)/2))};
}
lab(fluid,'Normal shock jump',model([P('Upstream Mach number',1,5,.05,2),P('Heat capacity ratio',1.2,1.67,.01,1.4)],String.raw`p_2/p_1=1+\frac{2\gamma}{\gamma+1}(M_1^2-1)`,'One-dimensional stationary normal shock in a calorically perfect gas. The jump vanishes at upstream Mach one.',([m,g])=>{
 const j=normalShock(m,g);
 return graph(S('Pressure ratio',5,x=>normalShock(x,g).pressure,1),[m,j.pressure],[M('Pressure ratio',j.pressure),M('Density ratio',j.density),M('Temperature ratio',j.temperature),M('Downstream Mach',j.mach)]);
}));
add('Rotameter force balance',[P('Float speed at annulus',.2,5,.05,1.3,'m/s'),P('Projected float area',10,160,1,70,'mm²'),P('Drag coefficient',.4,1.4,.02,.85)],String.raw`F_D=\tfrac12\rho C_D A v^2`,'Local annular velocity and a fixed drag coefficient approximate water loading on the float. At equilibrium drag balances apparent weight.','m/s','Upward drag','N',([,a,c],x)=>.0005*a*c*x*x);
add('Minor losses in elbows',[P('Mean pipe speed',.1,6,.1,1.7,'m/s'),P('Loss coefficient per elbow',.1,2,.05,.6),P('Elbows',1,10,1,3)],String.raw`h_m=nK v^2/(2g)`,'Add local losses for identical fittings with sufficient spacing and a common pipe velocity.','m/s','Total minor head loss','m',([,k,n],x)=>n*k*x*x/(2*gravity));
export const deflection=(m:number,beta:number,g=airGamma)=>Math.atan(2/Math.tan(beta)*(m*m*Math.sin(beta)**2-1)/(m*m*(g+Math.cos(2*beta))+2));
lab(fluid,'Oblique shock angle',model([P('Wedge deflection',0,35,.5,12,'°'),P('Upstream Mach',1.2,5,.05,2.4),select('Attached branch',['Weak','Strong'])],String.raw`\tan\theta=2\cot\beta\frac{M^2\sin^2\beta-1}{M^2(\gamma+\cos2\beta)+2}`,'The oblique-shock relation gives weak and strong attached solutions for a perfect gas. Above the peak deflection, this attached-shock model has no solution.',([theta,m,branch])=>{
 const start=Math.asin(1/m),at=(b:number)=>deflection(m,b)/rad;
 let lo=start,hi=Math.PI/2;
 for(let i=0;i<50;i++){const a=(2*lo+hi)/3,b=(lo+2*hi)/3;if(at(a)<at(b))lo=a;else hi=b;}
 const peak=(lo+hi)/2,data=S('Wedge deflection (°)',90,x=>at(x*rad),start/rad);
 if(theta>at(peak))return graph(data,[peak/rad,at(peak)],[['Attached solution','None'],M('Maximum deflection',at(peak),'°')]);
 lo=branch?peak:start;hi=branch?Math.PI/2:peak;
 for(let i=0;i<50;i++){const b=(lo+hi)/2;if((at(b)<theta)!==Boolean(branch))lo=b;else hi=b;}
 const beta=(lo+hi)/2;
 return graph(data,[beta/rad,theta],[M('Shock angle',beta/rad,'°'),M('Normal Mach component',m*Math.sin(beta)),M('Wedge deflection',theta,'°')]);
}));
lab(fluid,'Parallel pipe flow split',model([P('Total volume flow',.15,3,.05,1.25,'L/s'),P('Pipe length A',4,55,1,18,'m'),P('Diameter A',.028,.12,.002,.06,'m'),P('Diameter B',.028,.12,.002,.045,'m')],String.raw`Q_A+Q_B=Q,\quad h_A(Q_A)=h_B(Q_B)`,'Two smooth parallel water branches. Branch B is 22 m long. A bisection solver enforces equal friction head and conservation of flow.',([q,l,a,b])=>{
 const total=q*.001,delta=(x:number)=>head(x,l,a,0)-head(total-x,22,b,0);
 let lo=0,hi=total;
 for(let i=0;i<55;i++){const mid=(lo+hi)/2;if(delta(mid)>0)hi=mid;else lo=mid;}
 const x=(lo+hi)/2;
 return graph(S('Branch A minus branch B head (m)',q,f=>delta(f*.001)),[1000*x,delta(x)],[M('Branch A flow',1000*x,'L/s'),M('Branch B flow',q-1000*x,'L/s'),M('Shared head',head(x,l,a,0),'m')]);
}));
export const prandtlMeyer=(m:number,g=airGamma)=>{
 const x=Math.sqrt(m*m-1),a=Math.sqrt((g+1)/(g-1));return a*Math.atan(x/a)-Math.atan(x);
};
add('Prandtl–Meyer fan',[P('Downstream Mach',1,6,.05,2.9),P('Upstream Mach',1,4,.05,1.8)],String.raw`\theta=\nu(M_2)-\nu(M_1)`,'The isentropic perfect-gas expansion turn is the difference of Prandtl–Meyer angles. Negative results identify a compression turn, which a smooth expansion fan cannot represent.','Mach','Signed turn angle','°',([,m],x)=>(prandtlMeyer(x)-prandtlMeyer(m))/rad);
add('Series pipe head loss',[P('Flow rate',.1,12,.1,3.5,'L/s'),P('Length of each section',2,50,1,20,'m'),P('First diameter',.03,.15,.005,.075,'m'),P('Second diameter',.03,.15,.005,.05,'m')],String.raw`h_{\rm series}=h_1(Q)+h_2(Q)`,'Water passes through two smooth pipes in series with equal lengths. Local connector losses are omitted.','L/s','Series friction head','m',([,l,a,b],x)=>head(x*.001,l,a,0)+head(x*.001,l,b,0));
add('Meniscus curvature',[P('Contact angle',5,175,1,45,'°'),P('Circular tube radius',.1,3,.05,.65,'mm'),P('Surface tension',.02,.09,.001,.072,'N/m')],String.raw`p_g-p_l=2\gamma\cos\theta/r`,'Spherical-cap approximation in a narrow circular tube. The contact angle is measured through the liquid.','°','Gas-minus-liquid pressure','Pa',([,r,s],x)=>2000*s*Math.cos(x*rad)/r);
add('Rotating tank Ekman layer',[P('Tank rotation',.1,2,.05,.6,'rad/s'),P('Kinematic viscosity',.4,6,.1,1.2,'mm²/s')],String.raw`\delta_E=\sqrt{2\nu/f}=\sqrt{\nu/\Omega}`,'Laminar Ekman depth scale for a uniformly rotating tank with a flat bottom. The Coriolis parameter is twice the rotation rate.','rad/s','Ekman e-folding depth','mm',([,v],x)=>Math.sqrt(v/x));
add('Choked mass flow',[P('Total pressure',100,600,5,230,'kPa'),P('Throat area',.3,12,.1,2.8,'cm²'),P('Total temperature',240,640,5,310,'K')],String.raw`\dot m=A^*p_0\sqrt{\gamma/(RT_0)}[2/(\gamma+1)]^{(\gamma+1)/(2(\gamma-1))}`,'Ideal sonic throat mass flow for air, assuming the downstream pressure is low enough to choke the flow.','kPa','Choked mass flow','kg/s',([,a,t],x)=>x*a*.1*Math.sqrt(1.4/(287.05*t))*(2/2.4)**3);
lab(fluid,'Dye tracer residence time',model([P('Time since tracer pulse',0,60,.25,12,'s'),P('Tank volume',10,300,5,60,'L'),P('Throughflow',2,30,.5,7,'L/s')],String.raw`E(t)=\tau^{-1}e^{-t/\tau},\;\tau=V/Q`,'An ideal perfectly mixed vessel gives an exponential exit-age density after an instantaneous conservative tracer pulse.',([t,v,q])=>{
 const residence=v/q,p=(x:number)=>Math.exp(-x/residence)/residence;
 return graph(S('Exit-age density (1/s)',Math.max(60,5*residence),p),[t,p(t)],[M('Mean residence time',residence,'s'),M('Exited fraction',1-Math.exp(-t/residence)),M('Exit-age density',p(t),'1/s')]);
}));
lab(fluid,'Pump operating point',model([P('System resistance coefficient',.05,1.5,.01,.35,'m/(L/s)²'),P('Pump shutoff head',5,35,.5,18,'m'),P('Static elevation head',0,18,.25,4,'m'),P('Pump curve coefficient',.12,.9,.01,.45,'m/(L/s)²')],String.raw`H_p=H_0-aQ^2,\quad H_s=H_z+kQ^2`,'A quadratic pump characteristic meets the static-plus-friction system curve. If static elevation reaches shutoff head there is no positive operating flow.',([k,h,z,a])=>{
 const limit=Math.sqrt(h/a),q=Math.sqrt(Math.max(0,h-z)/(a+k)),p=(x:number)=>h-a*x*x,s=(x:number)=>z+k*x*x;
 const pump=S('Pump head (m)',limit,p),system=S('System head (m)',limit,s),top=Math.max(h,s(limit));
 const map=([x,y]:Point):Point=>[-.8+1.6*x/limit,-.65+1.35*y/top];
 return {lines:[L(pump.points.map(map),cyan),L(system.points.map(map),gold)],dots:h>z?[D(...map([q,p(q)]))]:[],metrics:[M('Operating flow',q,'L/s'),M('Static head',z,'m'),['Operating point',h>z?'Positive flow':'No positive flow']],data:[pump,system]};
}));
add('Compressibility correction for airfoils',[P('Mach number',.1,.68,.01,.45),P('Incompressible pressure coefficient',-.9,.2,.01,-.48)],String.raw`C_p=C_{p0}/\sqrt{1-M^2}`,'Linear subsonic Prandtl–Glauert approximation for small disturbances, away from transonic shocks.','Mach','Corrected pressure coefficient','',([,c],x)=>c/Math.sqrt(1-x*x));
add('Reynolds similitude',[P('Model length scale',.08,1,.01,.3),P('Prototype speed',.2,4,.05,.8,'m/s'),P('Model / prototype viscosity ratio',.25,2,.05,1)],String.raw`U_m/U_p=(\nu_m/\nu_p)(L_p/L_m)`,'Match Reynolds numbers using geometrically similar lengths and independently prescribed fluid viscosities. Other similarity conditions are separate.','ratio','Required model speed','m/s',([,v,r],x)=>v*r/x);
add('Cavitation number',[P('Reference flow speed',2,28,.25,12,'m/s'),P('Absolute liquid pressure',20,220,1,105,'kPa'),P('Vapor pressure',1,12,.1,2.3,'kPa')],String.raw`\sigma=(p_\infty-p_v)/(\rho U^2/2)`,'Reference cavitation number using water density 1000 kg/m³. Actual vapor inception depends on local pressure and nucleation.','m/s','Cavitation number','',([,p,v],x)=>2*(p-v)/(x*x));
add('Froude-scale hydraulic model',[P('Model / prototype length',.04,1,.02,.2),P('Prototype speed',.3,10,.1,2.1,'m/s')],String.raw`U_m=U_p\sqrt{L_m/L_p}`,'Free-surface gravity similitude at equal gravitational acceleration. Viscous effects are not independently matched.','ratio','Required model water speed','m/s',([,v],x)=>v*Math.sqrt(x));
add('Transient water hammer',[P('Rapid velocity reduction',0,3,.05,1,'m/s'),P('Effective wave speed',250,1400,10,950,'m/s')],String.raw`\Delta p=\rho a\Delta U`,'Initial Joukowsky surge for rapid deceleration in a filled pipe carrying water of density 1000 kg/m³. Reflections and cavitation are outside this estimate.','m/s','Initial pressure rise','kPa',([,a],x)=>a*x);
add('Bingham plug radius',[P('Pressure gradient',200,11000,100,1800,'Pa/m'),P('Yield stress',1,50,1,13,'Pa'),P('Tube radius',.01,.12,.005,.045,'m')],String.raw`r_p=\min(R,2\tau_y/|dp/dz|)`,'Fully developed Bingham flow in a circular tube. If the whole section is below yield, the displayed radius equals the tube radius.','Pa/m','Unyielded core radius','m',([,t,r],x)=>Math.min(r,2*t/x));
add('Pressure drops in a porous bed',[P('Superficial water velocity',.001,.2,.001,.035,'m/s'),P('Porosity',.25,.65,.01,.4),P('Particle diameter',.5,12,.1,3.5,'mm')],String.raw`\Delta p/L=\frac{150\mu(1-\epsilon)^2U}{\epsilon^3d_p^2}+\frac{1.75\rho(1-\epsilon)U^2}{\epsilon^3d_p}`,'Ergun packed-bed pressure gradient for water with fixed viscosity and density, using an equivalent spherical particle diameter.','m/s','Pressure gradient','Pa/m',([,e,m],x)=>{const d=m*.001;return 150*.001*(1-e)**2*x/(e**3*d*d)+1750*(1-e)*x*x/(e**3*d);});
add('Noncircular hydraulic diameter',[P('Duct width',.08,1.2,.01,.4,'m'),P('Duct height',.06,.7,.01,.22,'m')],String.raw`D_h=4A/P_w=2wh/(w+h)`,'Hydraulic diameter of a filled rectangular duct. The entire perimeter is wetted.','m','Hydraulic diameter','m',([,h],w)=>2*w*h/(w+h));
