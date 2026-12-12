import { astar, integrate } from '../numerical-engine';
import { lorentz, pointLoad, projectile, refract } from '../physics-engine';
import { circle, curve, tau, type Point } from '../geometry-engine';

export type Parameter = { label:string; min:number; max:number; step:number; value:number; unit:string; choices?:readonly string[] };
type Line = {points:Point[];color?:string;width?:number;fill?:string};
type Dot = {point:Point;radius:number;color?:string;label?:string};
export type ViewHandle = {label:string;at:Point;parameter:number;min:Point;max:Point};
export type Frame = {lines:Line[];dots:Dot[];metrics:[string,string][]; data?:{label:string;points:Point[]}[];handles?:ViewHandle[]};
export type Interaction = Point[];
export type AudioPreview = {sampleRate:number;channels:Float32Array[]};
export type Model = {parameters:Parameter[]; formula:string; explanation:string; frame:(values:number[],t:number,interaction:Interaction)=>Frame; audition?:(values:number[])=>AudioPreview; stimulus?:boolean; spatial?:boolean};
const P=(label:string,min:number,max:number,step:number,value:number,unit=''):Parameter=>({label,min,max,step,value,unit});
const F=(lines:Line[],dots:Dot[]=[],metrics:Frame['metrics']=[],data?:Frame['data']):Frame=>({lines,dots,metrics,data});
const L=(points:Point[],color?:string,width?:number):Line=>({points,color,width});
const D=(x:number,y:number,radius:number,color?:string,label?:string):Dot=>({point:[x,y],radius,color,label});
const metric=(name:string,x:number,unit=''): [string,string]=>[name,x.toFixed(3)+(unit?' '+unit:'')];
const rad=Math.PI/180;
const cyan='#50ddfa', pink='#ec87ff', gold='#ffd16d', green='#66f0a4', white='#e4e8ff';
const series=(label:string,seconds:number,fn:(t:number)=>number)=>({label,points:curve(95,u=>[seconds*u,fn(seconds*u)])});
const orbits=[.387,.723,1,1.524,5.203,9.537,19.191,30.069];
const periods=[.241,.615,1,1.881,11.86,29.46,84.0,164.8];
const planetNames=['Mercury','Venus','Earth','Mars','Jupiter','Saturn','Uranus','Neptune'];
const wave=(theta:number,type:number)=>[Math.sin(theta), Math.sin(theta)>=0?1:-1,2/Math.PI*Math.asin(Math.sin(theta)),2*((theta/tau+50.5)%1)-1][type];
function gear(x:number,r:number,teeth:number,a:number) {
  return curve(teeth*4,u=>{const angle=u*tau+a, radius=r*(Math.round(u*teeth*4)%4<2?1.08:.92);return [x+radius*Math.cos(angle),radius*Math.sin(angle)];});
}
function gravityState(m:number,v:number,t:number,points:Interaction) {
  const start=[-1,0,1,0,0,v,0,-v,...points.slice(-4).flatMap(([x,y])=>[4*x-2,2-4*y,0,0])];
  const bodies=start.length/4;
  return integrate(start,t,s=>s.flatMap((_,k)=>{
    const i=k-k%4;
    if(k%4<2)return [s[k+2]];
    let a=0;
    for(let j=0;j<bodies*4;j+=4)if(j!==i){const dx=s[j]-s[i],dy=s[j+1]-s[i+1];a+=(j===0?m:1)*(k%4===2?dx:dy)/(dx*dx+dy*dy+.04)**1.5;}
    return [a];
  }),1/100);
}
const model=(parameters:Parameter[],formula:string,explanation:string,frame:Model['frame']):Model=>({parameters,formula,explanation,frame});
export const models:Record<string,Model>={
'1.1':model([P('Length',.3,3,.01,1.3,'m'),P('Gravity',1,20,.01,9.81,'m/s²'),P('Initial angle',5,120,1,35,'°'),P('Damping',0,1,.01,.05,'s⁻¹')],String.raw`\ddot\theta=-\frac{g}{L}\sin\theta-b\dot\theta`,'A point mass on a rigid, massless rod. Fourth-order Runge–Kutta integrates the nonlinear equation with fixed maximum step.',([l,g,a,b],t)=>{
  const sample=(time:number)=>integrate([a*rad,0],time,([q,v])=>[v,-g/l*Math.sin(q)-b*v]);
  const [q,v]=sample(t), r=.68*l/3+.17, x=r*Math.sin(q), y=.48-r*Math.cos(q);
  const energy=(q:number,v:number)=>g*l*(1-Math.cos(q))+.5*(l*v)**2;
  return F([L([[-.4,.48],[.4,.48]],white),L([[0,.48],[x,y]],cyan,3)],[D(0,.48,5),D(x,y,17,pink)],[metric('Angle',q/rad,'°'),metric('Energy per mass',energy(q,v),'J/kg')],[series('Angle (°)',6,s=>sample(s)[0]/rad),series('Energy per mass (J/kg)',6,s=>energy(...sample(s) as [number,number]))]);
}),
'1.2':model([P('Launch speed',4,40,.1,20,'m/s'),P('Launch angle',5,85,1,45,'°'),P('Gravity',1,20,.01,9.81,'m/s²')],String.raw`y=v_0t\sin\theta-\frac{gt^2}{2}`,'Uniform gravity, level ground and no air resistance.',([v,a,g],t)=>{
  const p=projectile(v,a*rad,g), s=Math.max(p.range/1.6,p.height/.94), map=(time:number):Point=>{const [x,y]=p.at(time);return [-.8+x/s,-.52+y/s];};
  const [x,y]=map(t%(p.duration+.0001));
  return F([L([[-1,-.52],[1,-.52]],white),L(curve(100,u=>map(u*p.duration)),cyan)],[D(x,y,9,pink)],[metric('Range',p.range,'m'),metric('Peak height',p.height,'m'),metric('Flight time',p.duration,'s')],[series('Height (m)',p.duration,s=>p.at(s)[1])]);
}),
'2.2':model([P('Molecule (1 water, 2 methane, 3 ammonia, 4 carbon dioxide)',1,4,1,1),P('Rotation',0,360,1,10,'°')],String.raw`\cos\theta=\frac{\mathbf{u}\cdot\mathbf{v}}{|\mathbf{u}|\,|\mathbf{v}|}`,'Idealized reference geometries for common molecules. Drag the rotation control to change the projection.',([m,r])=>{
  const angle=[104.5,109.47,107,180][m-1], a=r*rad;
  const sites:number[][]=m===1?[[-Math.sin(angle*rad/2),-.6,0],[Math.sin(angle*rad/2),-.6,0]]:m===2?[[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]]:m===3?Array.from({length:3},(_,i)=>[Math.cos(i*tau/3),-.39,Math.sin(i*tau/3)]):[[-1,0,0],[1,0,0]];
  const pts=sites.map(([x,y,z]):Point=>[(x*Math.cos(a)+z*Math.sin(a))*.59,(y+.26*(-x*Math.sin(a)+z*Math.cos(a)))*.48]);
  return F(pts.map(p=>L([[0,0],p],white,5)),[D(0,0,25,m===1?'#ff676e':m===3?cyan:pink,['O','C','N','C'][m-1]),...pts.map(([x,y])=>D(x,y,14,m===4?'#ff676e':white,m===4?'O':'H'))],[metric('Reference bond angle',angle,'°')]);
}),
'3.1':model([P('Driver teeth',10,38,1,20),P('Driven teeth',10,38,1,28),P('Driver speed',5,90,1,30,'rpm')],String.raw`\omega_2=-\frac{N_1}{N_2}\omega_1`,'External spur gear pitch geometry with ideal torque multiplication. Tooth profiles are schematic.',([a,b,rpm],t)=>{
  const r=.78*a/(a+b),s=.78-r, q=t*rpm*tau/60;
  return F([L(gear(-s,r,a,q),cyan,2),L(gear(r,s,b,-q*a/b+Math.PI/b),gold,2),L(circle(-s,0,.07)),L(circle(r,0,.07))],[D(-s,0,6,cyan),D(r,0,6,gold)],[metric('Driven speed',-rpm*a/b,'rpm'),metric('Ideal torque ratio',b/a)]);
}),
'3.2':model([P('Crank radius',.1,.8,.01,.38,'m'),P('Rod length',.9,2.8,.01,1.4,'m'),P('Speed',10,120,1,35,'rpm')],String.raw`x=r\cos\theta+\sqrt{l^2-r^2\sin^2\theta}`,'An offset-free slider–crank with a rigid rod and constant angular speed.',([r,l,rpm],t)=>{
  const w=rpm*tau/60, x=(q:number)=>r*Math.cos(q)+Math.sqrt(l*l-r*r*Math.sin(q)**2), q=t*w, scale=1.48/(l+2*r), pin:Point=[-.68+scale*r*Math.cos(q),scale*r*Math.sin(q)], end:Point=[-.68+x(q)*scale,0];
  const v=(q:number)=>w*(-r*Math.sin(q)-r*r*Math.sin(q)*Math.cos(q)/Math.sqrt(l*l-r*r*Math.sin(q)**2));
  return F([L(circle(-.68,0,r*scale),'#7871a6'),L([[-.88,0],[.94,0]],white),L([[-.68,0],pin,end],cyan,4)],[D(...pin,9,pink),D(...end,13,gold)],[metric('Position',x(q),'m'),metric('Velocity',v(q),'m/s')],[series('Displacement (m)',60/rpm,s=>x(s*w)),series('Velocity (m/s)',60/rpm,s=>v(s*w))]);
}),
'4.1':model([P('Wave speed',.2,2,.02,.65),P('Frequency',.5,6,.05,2.2)],String.raw`y(r,t)\sim \sin(kr-\omega t)\,e^{-\alpha r}`,'Radial pulses are an illustrative damped traveling-wave approximation. Tap the canvas to add a source.',([speed,frequency],t,points)=>{
  const sources=points.length?points.slice(-5):[[.5,.5]];
  const lines=sources.flatMap(([x,y])=>Array.from({length:13},(_,i)=>L(circle(x*2-1,1-y*2,(i+(t*frequency)%1)*speed/frequency/3+.004),i%2?cyan:'#5388ff',1)));
  return F(lines,sources.map(([x,y])=>D(x*2-1,1-y*2,6,pink)),[metric('Relative wavelength',speed/frequency)]);
}),
'4.2':model([P('Obstacle radius',.12,.46,.01,.28),P('Flow speed',.1,3,.02,1,'m/s')],String.raw`\psi=U\left(r-\frac{a^2}{r}\right)\sin\theta`,'Inviscid incompressible potential flow around a circular cylinder. Viscosity and turbulence are excluded.',([a,u],t)=>{
  const vel=(x:number,y:number):Point=>{const r2=x*x+y*y;return [u*(1-a*a*(x*x-y*y)/r2**2),-2*u*a*a*x*y/r2**2];};
  const lines:Line[]=[L(circle(0,0,a),white,3)], dots:Dot[]=[];
  for(let j=-8;j<=8;j++){
    const points:Point[]=[[-1.04,j*.092+(j===0?.025:0)]];
    for(let i=1;i<180;i++){const [x,y]=points[i-1], [dx,dy]=vel(x,y);points.push([x+dx*.014/u,y+dy*.014/u]);}
    lines.push(L(points,j%2?cyan:pink,1)); const [x,y]=points[Math.floor((t*u*31+(j+8)*7)%points.length)];dots.push(D(x,y,3,gold));
  }
  return F(lines,dots,[metric('Free stream',u,'m/s'),metric('Surface speed at 90°',2*u,'m/s')]);
}),
'5.1':model([P('Incidence angle',0,85,1,40,'°'),P('Incident index',1,2.4,.01,1),P('Transmitted index',1,2.4,.01,1.5)],String.raw`n_1\sin\theta_1=n_2\sin\theta_2`,'Angles are measured from the interface normal. When Snell’s law has no real transmitted angle, the demonstration shows total internal reflection.',([a,n1,n2],_,points)=>{
  const source=points.at(-1);
  const i=source?Math.atan2(Math.abs(source[0]-.5),Math.max(.015,.5-source[1])):a*rad;
  const r=refract(i,n1,n2), ray=(q:number,x:number,y:number):Point=>[x*.78*Math.sin(q),y*.78*Math.cos(q)];
  return F([L([[-1,0],[1,0]],white),L([[0,-.91],[0,.91]],'#5a628f'),L([ray(i,-1,1),[0,0]],pink,3),L([[0,0],ray(i,1,1)],gold,3),...(r===null?[]:[L([[0,0],ray(r,1,-1)],cyan,3)])],[],[metric('Incidence',i/rad,'°'),['Transmission',r===null?'Total internal reflection':(r/rad).toFixed(2)+'°']]);
}),
'5.2':model([P('Incidence',20,64,1,42,'°'),P('Prism apex',20,55,1,42)],String.raw`n(\lambda)=1.5046+\frac{0.0042}{\lambda^2}`,'Illustrative crown-glass Cauchy coefficients. Snell’s law is applied at both faces. Wavelength is in micrometers. The prism drawing is schematic.',([a,p])=>{
  const lines=[L([[-.46,-.46],[0,.68],[.42,-.46],[-.46,-.46]],white,2),L([[-.99,.06],[-.22,.06]],white,4)];
  let spread=0;
  for(let i=0;i<33;i++){
    const wavelength=.4+i*.009375, n=1.5046+.0042/wavelength**2;
    const inside=refract(a*rad,1,n)!, out=refract(p*rad-inside,n,1);
    if(out!==null){const dev=a*rad+out-p*rad;if(i===0)spread=dev;if(i===32)spread-=dev;
    lines.push(L([[-.22,.06],[.18,.01],[.94,-Math.tan(dev)*1.1]],'hsl('+ (274-i*8.56) +' 100% 65%)',1));}
  }
  return F(lines,[],[metric('Violet–red spread',spread/rad,'°')]);
}),
'6.1':model([P('Years per second',.02,2,.02,.2),P('Selected planet',1,8,1,3),P('Show orbit paths',0,1,1,1)],String.raw`\theta=\frac{2\pi t}{T}`,'Approximate circular heliocentric orbits. Orbital radii are compressed logarithmically, inclinations and eccentricities are omitted, and planet sizes are exaggerated.',([speed,planet,show],t)=>{
  const lines:Line[]=[], dots=[D(0,0,17,gold,'Sun')];
  orbits.forEach((a,i)=>{const r=.11+.8*Math.log(1+a)/Math.log(32), p=t*speed*tau/periods[i]+i; if(show)lines.push(L(curve(100,u=>[r*Math.cos(u*tau),r*.71*Math.sin(u*tau)]),i+1===planet?cyan:'#67608d')); dots.push(D(r*Math.cos(p),r*.71*Math.sin(p),i+1===planet?10:5,i%2?gold:cyan,i+1===planet?planetNames[i]:undefined));});
  return F(lines,dots,[['Planet',planetNames[planet-1]],metric('Orbital radius',orbits[planet-1],'AU'),metric('Period',periods[planet-1],'years')]);
}),
'6.2':model([P('Primary mass',.4,5,.05,1),P('Initial orbital speed',.15,1.4,.01,.49)],String.raw`\ddot{\mathbf r}_i=G\sum_{j\ne i}\frac{m_j(\mathbf r_j-\mathbf r_i)}{(|\mathbf r_j-\mathbf r_i|^2+\epsilon^2)^{3/2}}`,'Newtonian n-body integration in normalized units with Plummer softening. Tap to introduce an initially stationary unit-mass body.',([m,v],t,pts)=>{
  const state=gravityState(m,v,t,pts), dots=[];
  for(let i=0;i<state.length;i+=4)dots.push(D(state[i]*.43,state[i+1]*.43,i===0?15:8,i===0?gold:cyan));
  return F([],dots,[['Bodies',String(dots.length)],metric('Primary separation',Math.hypot(state[2]-state[0],state[3]-state[1]))]);
}),
'7.1':model([P('Layer (1 crust, 2 mantle, 3 outer core, 4 inner core)',1,4,1,2)],String.raw`r=R_\oplus-d`,'Schematic cutaway. The crust line is exaggerated for readability. Depth boundaries are approximate and depend on location.',([layer])=>{
  const names=['Crust','Mantle','Liquid outer core','Solid inner core'], depths=[0,35,2890,5150], colors=[green,gold,'#f99158',pink];
  return F([.9,.86,.49,.17].flatMap((r,i)=>[L(curve(95,u=>{const a=.33+u*(tau-.65);return [r*Math.cos(a),r*Math.sin(a)]}),colors[i],layer===i+1?7:2),L([[0,0],[r*.94,r*.324]],colors[i])]),[],[['Layer',names[layer-1]],['Typical top depth',depths[layer-1]+' km']]);
}),
'7.2':model([P('Boundary (1 convergent, 2 divergent, 3 transform)',1,3,1,1),P('Relative speed',.1,1,.01,.45)],String.raw`\mathbf{x}(t)=\mathbf{x}_0+\mathbf{v}t`,'Conceptual plate cross section for convergence or divergence and a map view for transform motion. Scale and speeds are illustrative.',([mode,s],t)=>{
  const move=(t*s)%.24;
  const a=mode===1?-.23+move:mode===2?-.04-move:-.035, b=-a;
  const y=mode===3?move:0;
  return F([L([[-.96,.12+y],[a,.12+y],[a,-.1+y],[-.96,-.1+y]],cyan,7),L([[.96,.12-y],[b,.12-y],[mode===1?b-.31:b,-.21-y],[.96,-.18-y]],gold,7),...(mode===1?[L([[a,.12],[.18,-.2],[.53,-.6]],pink,4)]:mode===2?[L([[0,-.68],[0,-.06],[a,.12]],pink,4),L([[0,-.06],[b,.12]],pink,4)]:[])],[],[['Boundary',['Convergent','Divergent','Transform'][mode-1]]]);
}),
'8.1':model([P('Prey growth',.1,1.3,.01,.72),P('Predation rate',.01,.1,.001,.043),P('Predator mortality',.1,1,.01,.57),P('Predator response',.01,.09,.001,.026)],String.raw`\dot x=\alpha x-\beta xy,\qquad\dot y=\delta xy-\gamma y`,'Lotka–Volterra model with no resource limitation and a closed two-species system.',([a,b,g,d],t)=>{
  const at=(s:number)=>integrate([35,12],s,([x,y])=>[a*x-b*x*y,d*x*y-g*y],.04);
  const [x,y]=at(t), prey=series('Prey population',20,s=>at(s)[0]), pred=series('Predator population',20,s=>at(s)[1]), max=Math.max(1,...prey.points.map(p=>p[1]),...pred.points.map(p=>p[1]));
  return F([prey,pred].map((s,i)=>L(s.points.map(([u,v])=>[u/10-1,v/max*1.55-.7]),i?pink:green)),[D(t/10-1,x/max*1.55-.7,6,green),D(t/10-1,y/max*1.55-.7,6,pink)],[metric('Prey',x),metric('Predator',y)],[prey,pred]);
}),
'8.2':model([P('Trophic transfer',1,30,1,10,'%'),P('Producer energy',100,3000,10,1000,'a.u.')],String.raw`E_n=E_0\eta^n`,'A conceptual energy pyramid. Select two points to connect custom species. A fixed transfer efficiency illustrates energy loss between trophic levels.',([eta,energy],_,p)=>{
  const sites:Point[]=[[-.72,-.65],[.64,-.65],[-.45,.0],[.4,.07],[0,.63],...p.map(([x,y]):Point=>[2*x-1,1-2*y])];
  const links=[[0,2],[1,2],[1,3],[2,4],[3,4],...p.map((_,i)=>i%2?[i+4,i+5]:[]).filter(pair=>pair.length)];
  return F(links.map(([a,b])=>L([sites[a],sites[b]],green,2)),sites.map(([x,y],i)=>D(x,y,10,i<2?green:i<4?gold:pink,['Grass','Seeds','Hare','Mouse','Hawk'][i]??'Species '+(i-4))),[metric('Primary consumer energy',energy*eta/100),metric('Secondary consumer energy',energy*(eta/100)**2)]);
}),
'9.1':model([P('Surface temperature',0,38,1,25,'°C'),P('Relative humidity',20,100,1,65,'%'),P('Parcel rise',0,4,.02,2,'km')],String.raw`T(z)=T_0-9.8z`,'A dry-adiabatic parcel before saturation. Dew point is estimated with the Magnus formula and decreases by approximately 2 °C/km during ascent.',([t,rh,z])=>{
  const k=Math.log(rh/100)+17.62*t/(243.12+t), dew=243.12*k/(17.62-k), base=(t-dew)/7.8, y=-.72+z*.36;
  return F([L([[-.95,-.72],[.95,-.72]],green),L([[0,-.72],[0,y]],white),L([[-.9,-.72+base*.36],[.9,-.72+base*.36]],pink)],z>=base?Array.from({length:15},(_,i)=>D(.44*Math.sin(i*2.1),y+.13*Math.cos(i*3),12+i%3*5,cyan)):[D(0,y,12,cyan)],[metric('Estimated cloud base',base,'km'),metric('Dry extrapolated temperature',t-9.8*z,'°C'),['Saturation',z>=base?'Reached':'Below cloud base']]);
}),
'9.2':model([P('Peak radius',10,100,1,35,'km'),P('Peak wind',5,85,1,30,'m/s'),P('Rotation direction',-1,1,2,1),P('Eye pressure deficit',5,95,1,48,'hPa')],String.raw`v_\theta=V_{\max}\min(r/R,R/r)`,'Idealized Rankine vortex with an independently specified exponential pressure anomaly. The model describes a schematic wind field.',([r,v,d,pressure],t)=>{
  const lines:Line[]=[],dots:Dot[]=[D(0,0,5,gold)];
  for(let i=1;i<=12;i++){const a=i*.07,km=a*120,w=v*Math.min(km/r,r/km)/km;lines.push(L(circle(0,0,a),i%2?cyan:pink));for(let j=0;j<5;j++){const q=j*tau/5+i+d*t*w; dots.push(D(a*Math.cos(q),a*Math.sin(q),3,cyan));}}
  return F(lines,dots,[metric('Peak wind',v,'m/s'),metric('Central pressure anomaly',-pressure,'hPa')],[series('Pressure anomaly (hPa)',180,s=>-pressure*Math.exp(-s/r))]);
}),
'10.1':model([P('Frequency',80,880,1,220,'Hz'),P('Wave (1 sine, 2 square, 3 triangle, 4 sawtooth)',1,4,1,1)],String.raw`x(t)=A\sin(2\pi ft)\quad\text{(sine mode)}`,'The plot samples the selected waveform. The spectrum is computed by a discrete Fourier analysis over one period. Audio requires explicit activation.',([f,type],t)=>{
  const w=(s:number)=>wave(s*tau,type-1);
  const harmonics=Array.from({length:14},(_,i):Point=>{const n=i+1;let a=0,b=0;for(let k=0;k<128;k++){a+=w(k/128)*Math.cos(tau*k*n/128);b+=w(k/128)*Math.sin(tau*k*n/128);}return [f*n,Math.hypot(a,b)/64];});
  return F([L(curve(240,u=>[u*1.85-.925,.52*w(u*f*.012+t*.3)]),pink,2.5)],[],[metric('Fundamental',f,'Hz')],[{label:'Magnitude by frequency (Hz)',points:harmonics}]);
}),
'10.2':model([P('Tempo',45,180,1,96,'BPM'),P('Meter (1 tintal, 2 dadra, 3 western 4/4)',1,3,1,1)],String.raw`T_{cycle}=\frac{60N}{\mathrm{BPM}}`,'Simple synthesized rhythm patterns. Tintal has sixteen beats in four groups. Dadra has six beats in two groups. Use Enable Audio to listen.',([bpm,m],t)=>{
  const n=[16,6,4][m-1], beat=Math.floor(t*bpm/60)%n;
  return F([L(circle(0,0,.69),pink)],Array.from({length:n},(_,i)=>D(.69*Math.sin(i*tau/n),.69*Math.cos(i*tau/n),i===beat?15:7,i===beat?gold:cyan,String(i+1))),[['Beat',String(beat+1)],metric('Cycle duration',n*60/bpm,'s')]);
}),
'11.1':model([P('Segment length',80,260,1,175,'px model'),P('Arrow angle',16,74,1,34,'°'),P('Flip arrow orientations',0,1,1,0)],String.raw`L_1=L_2`,'Both horizontal segments have identical length. The surrounding fins can change your perception of their size.',([len,angle,flip])=>{
  const width=len/340, a=angle*rad;
  const lines=[-.38,.38].flatMap((y,i)=>[L([[-width,y],[width,y]],white,3),...[-1,1].flatMap(s=>[-1,1].map(k=>L([[s*width,y],[s*width+s*(i===flip?1:-1)*.19*Math.cos(a),y+k*.19*Math.sin(a)]],i?pink:cyan,3)))]);
  return F(lines,[],[['Actual length ratio','1 : 1'],metric('Equal model length',len)]);
}),
'11.2':model([P('View rotation',-85,85,1,0,'°')],String.raw`x'=x\cos\alpha+z\sin\alpha`,'A deliberately disconnected three-segment arrangement. At the alignment angle, depth offsets disappear in projection and the endpoints overlap visually.',([angle])=>{
  const map=([x,y,z]:number[]):Point=>[x*Math.cos(angle*rad)+z*Math.sin(angle*rad)*.7,y];
  const edges=[[[-.66,-.54,-.6],[0,.68,-.6]],[[0,.68,.45],[.66,-.54,.45]],[[.66,-.54,0],[-.66,-.54,0]]];
  return F(edges.flatMap((line,i)=>[L(line.map(map),[pink,cyan,gold][i],22),L(line.map(p=>map([p[0],p[1]+.034,p[2]])),white,2)]),[],[['View',angle===0?'Aligned projection':'Separated depth layers']]);
}),
'12.1':model([P('Relative speed',0,.99,.001,.8,'c')],String.raw`\gamma=\frac{1}{\sqrt{1-v^2/c^2}},\quad\tau=t/\gamma`,'Coordinate time is measured in the stationary inertial frame. Proper time is tracked by the clock moving at constant speed in that frame.',([v],t)=>{
  const time=t/lorentz(v);
  return F([[-.48,t],[.48,time]].flatMap(([x,s],i)=>[L(circle(x,0,.32),i?pink:cyan,3),L([[x,0],[x+.25*Math.sin(s*tau/5),.25*Math.cos(s*tau/5)]],white,3)]),[D(-.48,0,5,cyan,'Stationary clock'),D(.48,0,5,pink,'Moving clock')],[metric('Lorentz factor',lorentz(v)),metric('Coordinate time',t,'s'),metric('Proper time',time,'s')],[series('Moving clock (s)',12,s=>s/lorentz(v))]);
}),
'12.2':model([P('Event separation',-.8,.8,.01,.28,'light-s'),P('Time separation',-.8,.8,.01,.56,'s')],String.raw`\Delta s^2=(c\Delta t)^2-\Delta x^2`,'The origin represents one event. Time is vertical in units with c = 1. Events within the cone can have a causal relationship with the origin.',([x,t],_,points)=>{
  if(points.length){const p=points.at(-1)!; x=2*p[0]-1;t=1-2*p[1];}
  const interval=t*t-x*x;
  return F([L([[-1,0],[1,0]],white),L([[0,-1],[0,1]],white),L([[-.86,-.86],[.86,.86]],cyan,2),L([[-.86,.86],[.86,-.86]],cyan,2),L([[0,0],[x,t]],pink,2)],[D(x,t,8,gold,'Event')],[metric('Interval',interval,'light-s²'),['Separation',Math.abs(interval)<1e-6?'Lightlike':interval>0?'Timelike':'Spacelike']]);
}),
'13.1':model([P('Amplitude',.1,1,.01,.78),P('Petal frequency',1,12,1,5),P('Phase',0,360,1,22,'°')],String.raw`r=a\cos(k\theta+\phi)`,'An integer-frequency polar rose. Odd k produces k petals and even k produces 2k petals.',([a,k,p],t)=>{
  const at=(q:number):Point=>[a*Math.cos(k*q+p*rad)*Math.cos(q),a*Math.cos(k*q+p*rad)*Math.sin(q)];
  return F([L(curve(650,u=>at(u*tau)),pink,2.6)],[D(...at(t),7,cyan)],[metric('Petals',k%2?k:k*2)]);
}),
'13.2':model([P('Outer reference planet (1 Mercury … 8 Neptune)',1,8,1,2),P('Window',1,20,.1,8,'years'),P('Sample interval',.03,.65,.01,.09,'years')],String.raw`\mathbf{p}(t)=a\,\big(\cos(2\pi t/T),\sin(2\pi t/T)\big)`,'Earth is stitched to a selected planet using approximate circular orbits. The Venus–Earth pattern nearly repeats in eight years.',([planet,years,step],t)=>{
  const i=planet-1,a=orbits[i],scale=.83/Math.max(a,1), at=(r:number,p:number,s:number):Point=>[scale*r*Math.cos(s*tau/p),scale*r*Math.sin(s*tau/p)];
  const lines=[L(circle(0,0,scale),cyan),L(circle(0,0,a*scale),gold)];
  const n=Math.min(Math.floor(years/step),200);
  for(let j=0;j<=n;j++){const s=j*step;lines.push(L([at(1,1,s),at(a,periods[i],s)],j%4?'#a073f77d':'#e391ffbc',.8));}
  return F(lines,[D(...at(1,1,t),8,cyan),D(...at(a,periods[i],t),8,gold)],[['Planet',planetNames[i]],['Chord count',String(n+1)]]);
}),
'14.1':model([P('Organelle (1 nucleus, 2 mitochondria, 3 Golgi, 4 lysosome)',1,4,1,1),P('View angle',-35,35,1,3,'°')],String.raw`\text{Membrane}\to\text{cytoplasm}\to\text{organelles}`,'Conceptual projection of a representative animal cell. Organelle abundance and dimensions vary between cell types.',([organ,a])=>{
  const sites:[number,number,number,string,string][]=[[0,.1,27,pink,'Nucleus'],[-.46,.33,12,gold,'Mitochondrion'],[.48,.21,12,cyan,'Golgi'],[.39,-.34,11,green,'Lysosome']];
  const dots=sites.map(([x,y,r,c,n],i)=>D(x*Math.cos(a*rad)-y*Math.sin(a*rad),y*Math.cos(a*rad)+x*Math.sin(a*rad),i+1===organ?r*1.36:r,c,n));
  return F([L(curve(120,u=>[.84*Math.cos(tau*u),.68*Math.sin(tau*u)]),green,5),L(curve(120,u=>[.79*Math.cos(tau*u),.63*Math.sin(tau*u)]),cyan,2)],dots,[['Organelle',sites[organ-1][4]],['Function',['Stores cellular genetic material','Produces most cellular ATP','Modifies and sorts proteins','Breaks down cellular material'][organ-1]]]);
}),
'14.2':model([P('Base pairs',4,24,1,16),P('Toy sequence pattern',1,4,1,1),P('View angle',0,360,1,12,'°')],String.raw`\mathrm{A\leftrightarrow T,\qquad C\leftrightarrow G}`,'Idealized educational helix using recurring example base patterns. The strands run in opposite directions. Geometry omits molecular bonding detail.',([n,pattern,a])=>{
  const pair=['ATGC','GCAT','AATT','CGCG'][pattern-1], comp:Record<string,string>={A:'T',T:'A',C:'G',G:'C'};
  const at=(s:number,i:number):Point=>[.46*Math.cos(s*tau/10.5+i*Math.PI+a*rad),.74-1.48*s/(n-1)];
  const lines=[0,1].map(i=>L(curve(200,u=>at(u*(n-1),i)),i?pink:cyan,3)),dots:Dot[]=[];
  for(let i=0;i<n;i++){const p=at(i,0),q=at(i,1);lines.push(L([p,q],i%2?green:gold,1.4)); dots.push(D(...p,4,cyan,pair[i%4]),D(...q,4,pink,comp[pair[i%4]]));}
  return F(lines,dots,[['Strand 1','5′ → 3′'],['Strand 2','3′ → 5′']]);
}),
'15.1':model([P('Polar angle θ',0,180,1,58,'°'),P('Azimuth φ',0,360,1,52,'°')],String.raw`|\psi\rangle=\cos(\theta/2)|0\rangle+e^{i\phi}\sin(\theta/2)|1\rangle`,'The surface represents pure qubit states. The state projection is schematic. Measurement probabilities apply in the computational basis.',([th,ph])=>{
  const q=th*rad,p=ph*rad,x=Math.sin(q)*Math.cos(p),y=Math.sin(q)*Math.sin(p),z=Math.cos(q), tip:Point=[.7*(.88*x+.38*y),.7*(z-.24*y)];
  return F([L(circle(0,0,.72),cyan),L(curve(100,u=>[.72*Math.cos(u*tau),.24*Math.sin(u*tau)]),pink),L([[0,-.8],[0,.8]],white),L([[0,0],tip],gold,4)],[D(...tip,8,gold)],[metric('P(0)',Math.cos(q/2)**2),metric('P(1)',Math.sin(q/2)**2),metric('Re(β)',Math.cos(p)*Math.sin(q/2)),metric('Im(β)',Math.sin(p)*Math.sin(q/2))]);
}),
'15.2':model([P('Input polar angle',0,180,1,65,'°'),P('Input phase',0,360,1,45,'°'),P('Gate (1 X, 2 Y, 3 Z, 4 H, 5 Rz)',1,5,1,4),P('Rz rotation',0,360,1,30,'°')],String.raw`|\psi_{out}\rangle=U|\psi_{in}\rangle`,'Applies a unitary gate to a single pure qubit. Probabilities are computed from the squared complex magnitudes.',([th,ph,gate,rot])=>{
  const a=Math.cos(th*rad/2),b=Math.sin(th*rad/2)*Math.cos(ph*rad),c=Math.sin(th*rad/2)*Math.sin(ph*rad), r=rot*rad/2;
  const [ar,ai,br,bi]=[[b,c,a,0],[c,-b,0,a],[a,0,-b,-c],[(a+b)/Math.SQRT2,c/Math.SQRT2,(a-b)/Math.SQRT2,-c/Math.SQRT2],[a*Math.cos(r),-a*Math.sin(r),b*Math.cos(r)-c*Math.sin(r),b*Math.sin(r)+c*Math.cos(r)]][gate-1];
  const p=ar*ar+ai*ai,q=br*br+bi*bi;
  return F([L([[-.36,-.61],[-.36,p*1.4-.61]],cyan,24),L([[.36,-.61],[.36,q*1.4-.61]],pink,24)],[D(-.36,-.71,3,cyan,'|0⟩'),D(.36,-.71,3,pink,'|1⟩')],[metric('P(0)',p),metric('P(1)',q),['α',ar.toFixed(3)+' + '+ai.toFixed(3)+'i'],['β',br.toFixed(3)+' + '+bi.toFixed(3)+'i']]);
}),
'16.1':model([P('Link one',.2,.7,.01,.53,'m'),P('Link two',.15,.65,.01,.39,'m'),P('Target x',-.9,.9,.01,.46,'m'),P('Target y',-.9,.9,.01,.46,'m')],String.raw`\cos\theta_2=\frac{x^2+y^2-L_1^2-L_2^2}{2L_1L_2}`,'Planar two-link arm. Tap the canvas to set the target. Unreachable targets project to the nearest reachable radius on the same bearing.',([a,b,x,y],_,pts)=>{
  if(pts.length){const [px,py]=pts.at(-1)!;x=(px-.5)*2.4;y=(.5-py)*2.4;}
  const c=(x*x+y*y-a*a-b*b)/(2*a*b), q=Math.acos(Math.max(-1,Math.min(1,c))), p=Math.atan2(y,x)-Math.atan2(b*Math.sin(q),a+b*Math.cos(q));
  const elbow:Point=[a*Math.cos(p),a*Math.sin(p)],end:Point=[elbow[0]+b*Math.cos(p+q),elbow[1]+b*Math.sin(p+q)];
  const map=([x,y]:Point):Point=>[x*.72,y*.72];
  return F([L(circle(0,0,(a+b)*.72),'#544979'),L(circle(0,0,Math.abs(a-b)*.72),'#544979'),L([[0,0],map(elbow),map(end)],gold,7)],[D(0,0,11),D(...map(elbow),11,pink),D(...map(end),8,cyan),D(...map([x,y]),5,green,'Target')],[metric('Shoulder',p/rad,'°'),metric('Elbow',q/rad,'°'),metric('End x',end[0],'m'),metric('End y',end[1],'m')]);
}),
'16.2':model([P('Start cell',0,143,1,13),P('Goal cell',0,143,1,130)],String.raw`f(n)=g(n)+|x-x_g|+|y-y_g|`,'A* with a Manhattan heuristic and four-connected, unit-cost moves. Tap a cell to toggle an obstacle. Start and goal use zero-based row-major indices.',([start,goal],t,pts)=>{
  const n=12,blocked=new Set<number>(), point=(i:number):Point=>[((i%n)+.5)/n*1.8-.9,.9-(Math.floor(i/n)+.5)/n*1.8];
  for(const [x,y] of pts){const i=Math.min(11,Math.floor(x*12))+12*Math.min(11,Math.floor(y*12)); if(blocked.has(i))blocked.delete(i);else if(i!==start&&i!==goal)blocked.add(i);}
  const route=astar(n,start,goal,blocked), path=route.map(point), moving=path[Math.min(path.length-1,Math.floor(t*5))];
  return F([...Array.from({length:n+1},(_,i)=>[-.9+i*.15,.9-i*.15]).flatMap(([x,y])=>[L([[x,-.9],[x,.9]],'#584779'),L([[-.9,y],[.9,y]],'#584779')]),L(path,cyan,3)],[...Array.from(blocked,i=>D(...point(i),6,pink)),D(...point(start),9,green),D(...point(goal),9,gold),...(moving?[D(...moving,7,white)]:[])],[['Route',route.length?String(route.length-1)+' steps':'Unreachable']]);
}),
'17.1':model([P('Input x₁',-2,2,.01,.8),P('Input x₂',-2,2,.01,.4),P('Weight w₁',-3,3,.01,1),P('Weight w₂',-3,3,.01,-.65),P('Bias',-3,3,.01,.15),P('Activation (1 sigmoid, 2 tanh, 3 ReLU)',1,3,1,1)],String.raw`y=f(w_1x_1+w_2x_2+b)`,'A single artificial neuron with two weighted scalar inputs and a bias. The chart evaluates the real selected activation function.',([x,y,a,b,c,fn])=>{
  const activate=(z:number)=>fn===1?1/(1+Math.exp(-z)):fn===2?Math.tanh(z):Math.max(0,z), z=x*a+y*b+c;
  return F([L([[-.7,.42],[0,0],[.74,0]],cyan,3),L([[-.7,-.42],[0,0]],pink,3)],[D(-.7,.42,12,cyan,'x₁'),D(-.7,-.42,12,pink,'x₂'),D(0,0,22,gold,'z'),D(.74,0,13,green,'y')],[metric('Weighted sum',z),metric('Output',activate(z))],[{label:'Activation by weighted input',points:curve(85,u=>[u*12-6,activate(u*12-6)])}]);
}),
'17.2':model([P('Training epochs',1,160,1,95),P('Learning rate',.01,.4,.01,.17),P('Dataset (1 XOR, 2 linear)',1,2,1,1)],String.raw`\mathcal L=-\frac1N\sum_i[y_i\log p_i+(1-y_i)\log(1-p_i)]`,'A deterministic 2–4–1 dense neural network trained by backpropagation and binary cross-entropy. Color indicates predicted class. Dots indicate training labels.',([epochs,lr,dataset],t)=>{
  const data=Array.from({length:28},(_,i)=>{const x=((i*47)%101)/50-.98,y=((i*71+17)%103)/51-1;return [x,y,dataset===1?Number(x*y>0):Number(x+y>.12)];});
  const w=Array.from({length:17},(_,i)=>1.1*Math.sin(i*7.13+.4));
  const predict=(x:number,y:number)=>{
    const h=Array.from({length:4},(_,j)=>Math.tanh(w[j*3]*x+w[j*3+1]*y+w[j*3+2]));
    return {h,p:1/(1+Math.exp(-(h.reduce((sum,v,j)=>sum+v*w[12+j],w[16]))))};
  };
  const loss:Point[]=[];
  const current=Math.min(epochs,Math.floor(t*25)+1);
  for(let e=0;e<current;e++){
    let sum=0;
    data.forEach(([x,y,label])=>{
      const {h,p}=predict(x,y),error=p-label;
      sum-=label*Math.log(Math.max(1e-12,p))+(1-label)*Math.log(Math.max(1e-12,1-p));
      h.forEach((v,j)=>{const d=error*w[12+j]*(1-v*v); w[j*3]-=lr*d*x;w[j*3+1]-=lr*d*y;w[j*3+2]-=lr*d;w[12+j]-=lr*error*v;});
      w[16]-=lr*error;
    });loss.push([e+1,sum/data.length]);
  }
  const dots=Array.from({length:20*20},(_,i)=>{const x=(i%20)/10-.95,y=Math.floor(i/20)/10-.95;return D(x*.88,y*.8,3,predict(x,y).p>.5?'#3fbabc':'#8455bc');});
  return F([],dots.concat(data.map(([x,y,l])=>D(x*.88,y*.8,5,l?cyan:pink))),[metric('Epoch',current),metric('Mean training loss',loss.at(-1)![1])],[{label:'Training loss by epoch',points:loss}]);
}),
'18.1':model([P('Amplitude',.05,.7,.01,.4,'m'),P('Wavelength',.7,8,.01,3.2,'m'),P('Frequency',.1,2,.01,.55,'Hz'),P('Secondary wave',0,1,.01,.37)],String.raw`\eta=A\sin(kx-\omega t)+bA\sin(1.7kx-1.3\omega t)`,'Prescribed wave superposition in one spatial dimension. Frequency and wavelength are independent for exploration.',([a,l,f,b],t)=>{
  const at=(x:number)=>a*(Math.sin(tau*(x/l-f*t))+b*Math.sin(tau*(1.7*x/l-1.3*f*t)));
  return F([L([[-1,0],[1,0]],'#5c6a9b'),...Array.from({length:6},(_,i)=>L(curve(150,u=>[2*u-1,at(u*10)*.68-i*.07]),i===0?cyan:'#427bc8',i===0?3:1))],[],[metric('Primary phase speed',l*f,'m/s')],[series('Surface height (m) by distance (m)',10,at)]);
}),
'18.2':model([P('Gyre strength',.1,2,.01,.8),P('Direction',-1,1,2,1)],String.raw`\psi=S\sin(\pi x)\sin(\pi y)`,'An idealized, bounded two-dimensional gyre. Tracers follow constant streamfunction contours. The plotted field is simulated.',([s,d],t)=>{
  const at=(x:number,y:number)=>[s*Math.PI*Math.sin(Math.PI*x)*Math.cos(Math.PI*y),-s*Math.PI*Math.cos(Math.PI*x)*Math.sin(Math.PI*y)];
  const lines:Line[]=[],dots:Dot[]=[];
  for(let i=1;i<=8;i++){
    const initial=[.5,i*.055];
    const points:Point[]=curve(195,u=>{const [x,y]=integrate(initial,u*2.4,(state)=>at(state[0],state[1]).map(v=>v*d),.025);return [1.82*x-.91,1.82*y-.91];});
    lines.push(L(points,i%2?cyan:green,1));
    for(let j=0;j<4;j++) {const [x,y]=integrate(initial,(t+j*.41)%12,(state)=>at(state[0],state[1]).map(v=>d*v),.025);dots.push(D(1.82*x-.91,1.82*y-.91,4,i%2?cyan:gold));}
  }
  return F(lines,dots,[metric('Streamfunction strength',s),['Direction',d===1?'Counterclockwise':'Clockwise']]);
}),
'19.1':model([P('Span',4,22,.1,12,'m'),P('Height',1,9,.1,4,'m'),P('Curvature',.2,2,.01,.8),P('Mesh density',5,23,1,12)],String.raw`z=H\sin^p(\pi u)\left(0.76+0.24\cos(2\pi v)\right)`,'A projected parametric canopy surface. Dimensions shape geometry only. Structural analysis is outside this model.',([span,height,p,n])=>{
  const map=(u:number,v:number):Point=>[(u-.5)*span*.09+(v-.5)*.43,(v-.5)*.73+height*Math.sin(u*Math.PI)**p*(.76+.24*Math.cos(v*tau))*.11-.36];
  return F(Array.from({length:n+1},(_,i)=>[L(curve(66,u=>map(u,i/n)),gold,1),L(curve(66,v=>map(i/n,v)),cyan,1)]).flat(),[],[metric('Span',span,'m'),metric('Peak height',height,'m'),['Mesh divisions',String(n)]]);
}),
'19.2':model([P('Span',1,12,.1,5,'m'),P('Load magnitude',100,20000,100,8000,'N or N/m'),P('Flexural rigidity',1e4,2e7,1e4,2e6,'N·m²'),P('Loading (1 center point, 2 uniformly distributed)',1,2,1,1)],String.raw`\delta_{\max}=\frac{PL^3}{48EI}\quad\text{(center point load)}`,'Educational linear Euler–Bernoulli model for a simply supported beam. Deflection is exaggerated in the canvas. Distributed load uses N/m.',([l,f,ei,type])=>{
  const at=(x:number)=>type===1?pointLoad(x,l,f,ei):f*x*(l**3-2*l*x*x+x**3)/(24*ei);
  const max=at(l/2), moment=(x:number)=>type===1?f*Math.min(x,l-x)/2:f*x*(l-x)/2;
  return F([L([[-.85,.24],[.85,.24]],white),L(curve(140,u=>[1.7*u-.85,.24-.53*at(u*l)/max]),cyan,4),L([[-.75,-.02],[-.85,.24],[-.95,-.02],[-.75,-.02]],gold,2),L([[.75,-.02],[.85,.24],[.95,-.02],[.75,-.02]],gold,2)],[],[metric('Maximum deflection',max*1000,'mm'),metric('Peak bending moment',moment(l/2),'N·m')],[series('Deflection (mm) by position (m)',l,x=>1000*at(x)),series('Bending moment (N·m) by position (m)',l,moment)]);
})
};
