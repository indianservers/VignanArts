import {cosmic} from './space-earth-life';
import {D,L,M,P,S,arrow,cyan,gold,green,lab,model,rad,select,violet,white,type Point} from './tools';
import type {ViewHandle} from '../models';

const tau=2*Math.PI, muted='#556685', ink='#293753';
const sample=(n:number,f:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>f(i/n));
const circle=(x:number,y:number,r:number,s=.72)=>sample(80,u=>[x+r*Math.cos(tau*u),y+r*s*Math.sin(tau*u)]);
const add=(name:string,...args:Parameters<typeof model>)=>lab(cosmic,name,model(...args));
const handle=(label:string,parameter:number,min:Point,max:Point,u:number):ViewHandle=>({label,parameter,min,max,at:[min[0]+(max[0]-min[0])*u,min[1]+(max[1]-min[1])*u]});
const track=(h:ViewHandle)=>L([h.min,h.max],muted,1);
const label=(x:number,y:number,text:string)=>D(x,y,2,white,text);
const segment=(x:number,y:number,w:number)=>L([[x,y],[x+w,y]],muted,1);
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));

add('Cepheid period–luminosity',[
 P('Separation of peak markers',2,50,.5,12,'days'),P('Distance ruler',2,30,.25,8,'Mpc'),select('Synthetic target',['Short period','Medium period','Long period'],1)
],String.raw`M_V=-2.76\log_{10}(P/\mathrm d)-1.40,\qquad m_V=M_V+5\log_{10}(d/10\,\mathrm{pc})`,
'Longer-period classical Cepheids are intrinsically brighter. Match the marker spacing to successive peaks, then align the predicted mean brightness with the recorded mean using the distance ruler. The illustrative V-band calibration assumes zero extinction.',([guess,d,target])=>{
 const period=[6,16,24][target], actualDistance=[5,12,22][target];
 const mv=(p:number)=>-2.76*Math.log10(p)-1.4;
 const mag=(p:number,mpc:number)=>mv(p)+25+5*Math.log10(mpc);
 const m=mag(period,actualDistance), predicted=mag(guess,d);
 const brightness=(day:number)=>m-.44*Math.cos(tau*day/period)+.125*Math.sin(2*tau*day/period);
 const strip=(day:number):Point=>[-.92+1.78*day/60,.46+(m-brightness(day))*.37];
 const peak=handle('the second peak marker',0,[-.92+1.78*2/60,.19],[-.92+1.78*50/60,.19],(guess-2)/48);
 const distance=handle('the distance ruler',1,[-.9,-.74],[.86,-.74],(d-2)/28);
 const calibration=(p:number):Point=>[-.88+.78*Math.log(p/2)/Math.log(25),-.56+(-mv(p)-2)*.088];
 return {lines:[L(sample(160,u=>strip(60*u)),cyan,2),L([[-.92,.46],[.86,.46]],ink),L([[-.92,.2],[-.92,.7]],muted),track(peak),track(distance),L([calibration(2),calibration(50)],violet,2),L([[peak.at[0],.24],[peak.at[0],.69]],gold,1)],
 dots:[label(-.9,.78,'Recorded light curve'),label(-.87,-.27,'Period → absolute magnitude'),D(...calibration(guess),5,gold),label(.22,-.18,'Observed '+m.toFixed(2)+' mag'),label(.22,-.40,'Predicted '+predicted.toFixed(2)+' mag')],
 metrics:[M('Brightness residual',predicted-m,'mag'),M('Measured period',guess,'days'),M('Inferred absolute magnitude',mv(guess),'mag')],
 data:[S('Recorded apparent magnitude',60,brightness),S('Calibration absolute magnitude',50,mv,2)],handles:[peak,distance]};
});

add('Dynamical friction',[
 P('Second satellite mass',.25,4,.05,2,'relative'),P('Drag strength',0,2,.05,1),P('Release elapsed time',0,20,.25,10)
],String.raw`\mathbf a_{\rm df}=-4\pi G^2 M\rho\ln\Lambda\,\frac{\mathbf v}{v^3}\left[\operatorname{erf}(X)-\frac{2X e^{-X^2}}{\sqrt\pi}\right]`,
'A satellite draws a trailing density wake, which removes orbital energy. Compare two masses released from the same orbit. The integration uses a cored fixed host and a local Chandrasekhar drag approximation with constant velocity dispersion and Coulomb logarithm. Wake contours illustrate the geometry.',([mass,strength,elapsed],time)=>{
 const duration=Math.min(20,elapsed+time*.6), dt=.04;
 function evolve(m:number){
  let x=1,y=0,vx=0,vy=.95;
  const history:Point[]=[[x,y]];
  for(let i=0;i<Math.floor(duration/dt);i++){
   const r2=x*x+y*y+.08,v=Math.hypot(vx,vy),X=v/.96;
   const z=1/(1+.3275911*X);
   const erf=1-(((((1.061405429*z-1.453152027)*z+1.421413741)*z-.284496736)*z+.254829592)*z)*Math.exp(-X*X);
   const bracket=Math.max(0,erf-2*X*Math.exp(-X*X)/Math.sqrt(Math.PI));
   const drag=.035*m*strength*bracket/(r2*Math.max(v,.01)**3);
   vx+=dt*(-x/r2-vx*drag);vy+=dt*(-y/r2-vy*drag);
   x+=dt*vx;y+=dt*vy;
   history.push([x,y]);
  }
  return {x,y,history,vx,vy,energy:.5*(vx*vx+vy*vy)+.5*Math.log(x*x+y*y+.08)};
 }
 const first=evolve(1),second=evolve(mass);
 const trails=[first,second].map((s,i)=>L(s.history.map(([x,y])=>[-.54+1.04*i+.33*x,.04+.37*y]),i?gold:cyan,2));
 const h=handle('elapsed time',2,[-.82,-.73],[.82,-.73],elapsed/20);
 const v=Math.hypot(second.vx,second.vy)||1, ux=second.vx/v,uy=second.vy/v;
 const sx=.50+.33*second.x,sy=.04+.37*second.y;
 const wake=Array.from({length:4},(_,i)=>L(circle(sx-ux*(i+1)*.044,sy-uy*(i+1)*.044,.019+i*.015),ink,2));
 return {lines:[L(circle(-.54,.04,.33,1.12),ink),L(circle(.50,.04,.33,1.12),ink),...trails,...(strength>0?[...wake,...arrow([sx,sy],[sx-ux*.18,sy-uy*.18],violet)]:[]),track(h)],
 dots:[label(-.84,.65,'Reference mass'),label(.18,.65,'Second satellite'),D(-.54,.04,5,white),D(.50,.04,5,white),D(-.54+.33*first.x,.04+.37*first.y,7,cyan),D(sx,sy,8,gold)],
 metrics:[M('Second satellite orbital energy',second.energy,'normalized'),M('Reference orbital energy',first.energy,'normalized'),M('Second satellite radius',Math.hypot(second.x,second.y),'normalized')],
 data:[{label:'Second orbit x and y (normalized)',points:second.history}],handles:[h]};
});

add('Occultation timing',[
 P('Middle station northing',-140,140,2,12,'km'),P('Shadow speed',10,40,1,20,'km/s'),P('Outline aspect ratio',.45,1,.05,.75)
],String.raw`\ell=2a\sqrt{1-y^2/b^2},\qquad \Delta t=\ell/v`,
'As the asteroid shadow passes, each station records a disappearance and reappearance. Their timing differences give chords through a projected ellipse. Move the middle station across the track. An uninterrupted signal marks a line the outline cannot cross.',([y,speed,aspect])=>{
 const a=105,b=a*aspect;
 const locations=[-110,-62,y,48,113], h=handle('the middle observing station',0,[-.43,-.70],[-.43,.70],(y+140)/280);
 const rows=locations.map((n,i)=>{
  const half=Math.abs(n)<=b?a*Math.sqrt(Math.max(0,1-(n/b)**2)):0;
  const row=.53-i*.24, start=.58-half*.036/speed,end=.58+half*.036/speed;
  return {n,half,line:L(half?[[.18,row],[start,row],[start,row-.09],[end,row-.09],[end,row],[.98,row]]:[[.18,row],[.98,row]],half?cyan:muted,2)};
 });
 return {lines:[{...L(circle(-.43,0,.32,b/200/.32),violet,2),fill:'#24254b'},...rows.flatMap((r,i)=>[L([[-.82,r.n/200],[.03,r.n/200]],ink,1),...(r.half?[L([[-.43-.32*r.half/a,r.n/200],[-.43+.32*r.half/a,r.n/200]],i===2?gold:cyan,3)]:[]),r.line]),track(h)],
 dots:[label(-.82,.84,'Shadow-plane chords'),label(.17,.84,'Station light strips'),...rows.map((r,i)=>D(-.43,r.n/200,4,i===2?gold:white))],
 metrics:[M('Middle station duration',2*rows[2].half/speed,'s'),M('Middle station chord',2*rows[2].half,'km'),M('Stations with events',rows.filter(r=>r.half>0).length)],
 data:[{label:'Station northing (km) and occultation duration (s)',points:rows.map(r=>[r.n,2*r.half/speed])}],handles:[h]};
});

add('Near-Earth encounter geometry',[
 P('Encounter time',-40,40,1,-12,'min'),P('Track elevation',-60,60,1,25,'°'),P('Plan-view offset',1,9,.25,4,'Earth radii')
],String.raw`\mathbf r(t)=\mathbf r_0+\mathbf v t,\qquad t_{\min}=-\frac{\mathbf r_0\cdot\mathbf v}{|\mathbf v|^2}`,
'Hunt for minimum separation by moving along an inclined synthetic flyby. The flat projection discards the vertical offset, so it can suggest a smaller miss distance. Motion is linear in an Earth-centered frame over this short window, with gravity omitted.',([minute,tilt,offset])=>{
 const z0=offset*Math.tan(tilt*rad), distance=(t:number)=>Math.hypot(t*.24,offset,z0), planar=(t:number)=>Math.hypot(t*.24,offset);
 const spatial=(t:number):Point=>[-.44+t*.011+offset*.015,.11+offset*.025+z0*.043];
 const flat=(t:number):Point=>[.47+t*.009,.11+offset*.045];
 const marker=handle('the encounter timestamp',0,spatial(-40),spatial(40),(minute+40)/80);
 return {lines:[L(circle(-.44,.11,.095),cyan),L(circle(.47,.11,.095),cyan),L([spatial(-40),spatial(40)],violet,3),L([flat(-40),flat(40)],muted,2),...arrow([-.44,.11],spatial(minute),gold),...arrow([.47,.11],flat(minute),cyan),L([spatial(0),flat(0)],ink,1)],
 dots:[D(-.44,.11,13,cyan),D(.47,.11,13,cyan),D(...marker.at,5,gold),D(...flat(minute),5,white),label(-.87,.69,'Elevated trajectory'),label(.12,.69,'Plan projection'),label(-.85,-.53,'Closest approach is at t = 0')],
 metrics:[M('True separation',distance(minute),'Earth radii'),M('Plan separation',planar(minute),'Earth radii'),M('Minimum true separation',distance(0),'Earth radii')],
 data:[S('Spatial separation (Earth radii)',40,distance,-40),S('Plan separation (Earth radii)',40,planar,-40)],handles:[marker]};
});

add('Primordial element abundance chart',[
 P('Baryon density cursor',3,9,.05,6.1,'η₁₀'),P('Pinned density',3,9,.05,4.6,'η₁₀')
],String.raw`\eta_{10}=10^{10}n_b/n_\gamma,\qquad 10^5\mathrm{D/H}\approx46.5\eta_{10}^{-1.6}`,
'Primordial light-element yields respond differently to the baryon-to-photon ratio. Line up the deuterium prediction with its observed band and inspect the other three panels at that density. The deuterium fit is from Steigman (2005). Other curves are rounded teaching approximations to the trends in the 2024 Particle Data Group review. Helium-4 is a mass fraction, while the other panels show scaled number ratios.',([eta,pin])=>{
 const panels=[
  {name:'Deuterium × 10⁵',f:(q:number)=>46.5*q**-1.6,lo:1,hi:8.2,color:cyan},
  {name:'Helium-4 mass fraction',f:(q:number)=>.248+.0016*(q-6),lo:.24,hi:.255,color:violet},
  {name:'Helium-3 / H × 10⁵',f:(q:number)=>1.05*(q/6)**-.58,lo:.7,hi:1.7,color:green},
  {name:'Lithium-7 / H × 10¹⁰',f:(q:number)=>4.7*(q/6)**2,lo:1,hi:11,color:gold}
 ];
 const x=(q:number)=>-.79+1.64*Math.log(q/3)/Math.log(3);
 const y=(i:number,q:number)=>.49-i*.39+.22*(q-panels[i].lo)/(panels[i].hi-panels[i].lo);
 const h=handle('the density cursor',0,[-.79,-.91],[.85,-.91],(eta-3)/6);
 const band={...L([[-.79,y(0,2.48)],[.85,y(0,2.48)],[.85,y(0,2.58)],[-.79,y(0,2.58)],[-.79,y(0,2.48)]],muted,1),fill:'#396566'};
 return {lines:[band,...panels.flatMap((p,i)=>[segment(-.79,.49-i*.39,1.64),L(sample(60,u=>[x(3+6*u),y(i,p.f(3+6*u))]),p.color,2)]),L([[x(pin),-.77],[x(pin),.75]],violet,1),L([[x(eta),-.77],[x(eta),.75]],white,1),track(h)],
 dots:panels.flatMap((p,i)=>[label(-.79,.79-i*.39,p.name),D(x(eta),y(i,p.f(eta)),4,p.color),D(x(pin),y(i,p.f(pin)),3,violet)]),
 metrics:[M('Deuterium / H × 10⁵',panels[0].f(eta)),...panels.slice(1).map(p=>M(p.name,p.f(eta)))],data:panels.map(p=>S(p.name,9,p.f,3)),handles:[h]};
});

add('Planetary escape speed',[
 P('Launch speed',1,25,.05,9,'km/s'),P('Planet mass',.25,4,.05,1,'Earth masses'),P('Launch radius',1,4,.05,1,'Earth radii')
],String.raw`\epsilon=\tfrac12v^2-GM/r,\qquad v_{\rm esc}=\sqrt{2GM/r}`,
'Pull the launch arrow to give the test particle an outward speed. Its specific energy decides if it can escape this isolated planet. A bound trajectory has a finite turning radius. The model omits air, rotation, and any thrust after launch.',([speed,mass,radius],time)=>{
 const gm=398600*mass,r=6371*radius,esc=Math.sqrt(2*gm/r),energy=speed*speed/2-gm/r;
 const end=energy<0?-gm/energy:Infinity, ratio=Number.isFinite(end)?end/r:10;
 const path=(q:number):Point=>[-.77+.52*clamp(Math.log(q)/Math.log(10),0,1),-.14+.54*clamp(Math.log(q)/Math.log(10),0,1)];
 const energyY=(e:number)=>.47*clamp(e/(gm/r),-1,1);
 const well=(q:number):Point=>[.06+.83*Math.log(q)/Math.log(10),energyY(-gm/(r*q))];
 let altitude=1,v=speed/Math.sqrt(gm/r);
 const dt=.012;
 for(let i=0;i<time*11;i++){
  v-=dt/(altitude*altitude);
  altitude=Math.max(1,altitude+dt*v);
 }
 const h=handle('the launch-speed arrow',0,[-.86,-.64],[-.14,-.64],(speed-1)/24);
 return {lines:[L(circle(-.77,-.24,.14,.92),cyan),L([path(1),path(Math.min(10,ratio))],energy>=0?gold:violet,3),...arrow(h.min,h.at,gold),track(h),
 L(sample(70,u=>well(10**u)),cyan,3),L([[.06,energyY(energy)],[.9,energyY(energy)]],gold,2),L([[.06,0],[.9,0]],muted,1)],
 dots:[D(-.77,-.24,17,cyan),D(...path(altitude),6,gold),label(-.89,.63,'Outward launch'),label(.06,.63,'Specific energy'),label(.43,.08,'Escape threshold')],
 metrics:[M('Specific orbital energy',energy,'km²/s²'),M('Escape speed',esc,'km/s'),['Trajectory',energy>=0?'Escaping':'Bound'],['Turning radius',Number.isFinite(end)?M('',end,'km')[1]:'Unbounded']],
 data:[S('Potential energy (km²/s²) vs radius (km)',10*r,q=>-gm/q,r)],handles:[h]};
});

function overlap(a:number,b:number,d:number){
 if(d>=a+b)return 0;
 if(d<=Math.abs(a-b))return Math.PI*Math.min(a,b)**2;
 const x=(d*d+a*a-b*b)/(2*d),y=Math.sqrt(Math.max(0,a*a-x*x));
 return a*a*Math.acos(clamp(x/a,-1,1))+b*b*Math.acos(clamp((d-x)/b,-1,1))-d*y;
}
add('Eclipsing binary light curve',[
 P('Orbital inclination',55,90,.5,84,'°'),P('Secondary radius / primary',.25,1,.01,.65),P('Secondary surface brightness',.1,1,.05,.42,'relative'),P('Orbital phase',0,360,1,10,'°')
],String.raw`F/F_0=1-\frac{I_{\rm rear}A_{\rm overlap}}{\pi (R_1^2I_1+R_2^2I_2)}`,
'Tilt the circular orbit until the stellar disks overlap in the sky. Scrub the photometer trace to compare which star lies behind at each minimum. Flux loss is the overlap area times the rear star’s surface brightness. The disks have uniform brightness.',([angle,ratio,intensity,degrees],time)=>{
 const a=1/3.3,b=a*ratio,incl=angle*rad,phase0=degrees/360,phase=(phase0+time*.065)%1;
 const sky=(q:number):Point=>[Math.sin(tau*q),Math.cos(tau*q)*Math.cos(incl)];
 const flux=(q:number)=>1-overlap(a,b,Math.hypot(...sky(q)))*(Math.cos(tau*q)>=0?1:intensity)/(Math.PI*(a*a+intensity*b*b));
 const phot=(q:number):Point=>[-.9+1.8*q,-.14-1.02*(1-flux(q))];
 const h=handle('the photometer cursor',3,[-.9,-.77],[.9,-.77],phase0);
 const [x,y]=sky(phase),p1:Point=[-.47-.21*x,.33-.21*y],p2:Point=[-.47+.21*x,.33+.21*y];
 const disk=(p:Point,r:number,color:string,fill:string)=>({...L(circle(...p,r,.85),color,1.5),fill});
 const primary=disk(p1,a*.42,gold,'#b96c2e'),secondary=disk(p2,b*.42,cyan,'#477dbc');
 const q=.16+.68*(angle-50)/40;
 return {lines:[...(Math.cos(tau*phase)>=0?[primary,secondary]:[secondary,primary]),L(circle(.43,.34,.28,Math.max(.03,Math.cos(incl))),muted,2),L([[-.9,-.14],[.9,-.14]],ink),L(sample(240,phot),cyan,2),L([[phot(phase)[0],-.74],[phot(phase)[0],-.11]],gold,1),track(h)],
 dots:[label(-.86,.69,'Detector view'),label(.16,.69,'Projected orbital ring'),label(-.86,-.04,'Relative flux'),D(...phot(phase),5,gold),D(.18+.57*q,.20,3,violet)],
 metrics:[M('Primary eclipse depth',(1-flux(0))*100,'%'),M('Secondary eclipse depth',(1-flux(.5))*100,'%'),M('Detector flux',flux(phase),'relative')],
 data:[S('Relative flux vs orbital phase',1,flux)],handles:[h]};
});

add('Dark matter halo models',[
 P('Radial probe',.5,40,.5,8,'kpc'),P('Halo scale radius',3,15,.25,7,'kpc'),P('Reference halo speed',100,250,5,165,'km/s'),P('Stellar contribution',0,120,5,55,'km/s')
],String.raw`v_c^2=GM(<r)/r+v_*^2,\quad M_{\rm NFW}\propto \ln(1+x)-x/(1+x),\quad M_{\rm core}\propto x-\arctan x`,
'A cusp and a core can have equal enclosed mass at the reference radius but different rotation speeds in the inner galaxy. Move the probe inward to compare the curves. The spherical halos share a normalization at 24 kpc and the same optional stellar speed contribution.',([radius,scale,ref,stellar])=>{
 const m=(r:number,i:number)=>{const x=r/scale;return i===0?Math.log1p(x)-x/(1+x):x-Math.atan(x);};
 const v=(r:number,i:number)=>Math.sqrt(ref**2*m(r,i)/m(24,i)*24/r+stellar**2*(r/4)**2*Math.exp(2-r/2));
 const x=(r:number)=>.02+.88*r/40;
 const project=(r:number,i:number):Point=>[x(r),-.49+v(r,i)/310];
 const h=handle('the radial probe',0,[x(.5),-.68],[x(40),-.68],(radius-.5)/39.5);
 const ellipses=Array.from({length:9},(_,i)=>L(circle(-.5,.03,.035+.039*i,.42+.03*i),i%2?muted:ink,1.5));
 return {lines:[...ellipses,L([[-.5,.03],[-.5+.36*radius/40,.03]],gold,2),segment(.02,-.49,.88),L([[x(24),-.49],[x(24),.53]],muted,1),
 L(sample(100,u=>project(.5+39.5*u,0)),cyan,2.5),L(sample(100,u=>project(.5+39.5*u,1)),violet,2.5),L([[x(radius),-.49],[x(radius),.52]],gold,1),track(h)],
 dots:[label(-.87,.64,'Halo cross-section'),label(.02,.64,'Cusp and core rotation speeds'),D(...project(radius,0),5,cyan),D(...project(radius,1),5,violet),label(x(24)-.16,-.36,'24 kpc')],
 metrics:[M('Cusp minus core speed',v(radius,0)-v(radius,1),'km/s'),M('NFW cusp speed',v(radius,0),'km/s'),M('Isothermal core speed',v(radius,1),'km/s')],
 data:[S('NFW circular speed (km/s)',40,r=>v(r,0),.5),S('Core circular speed (km/s)',40,r=>v(r,1),.5)],handles:[h]};
});

type Vector=[number,number,number];
const dot=(a:Vector,b:Vector)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a:Vector,b:Vector):Vector=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rotate(v:Vector,k:Vector,q:number):Vector{
 const c=Math.cos(q),s=Math.sin(q),d=dot(v,k)*(1-c),p=cross(k,v);
 return [v[0]*c+p[0]*s+k[0]*d,v[1]*c+p[1]*s+k[1]*d,v[2]*c+p[2]*s+k[2]*d];
}
add('Polar alignment error',[
 P('Azimuth adjustment',-30,30,1,14,'arcmin'),P('Elevation adjustment',-30,30,1,-8,'arcmin'),P('Exposure interval',1,30,1,12,'min')
],String.raw`\mathbf s_{\rm camera}(t)=R_{\hat p_{\rm mount}}(-\omega t)R_{\hat p_{\rm sky}}(\omega t)\mathbf s_0`,
'Compare two guide exposures. Drift near the meridian and eastern horizon helps isolate the two polar-axis errors. Turn the azimuth and elevation screws to flatten both traces. The ideal drive rotates at the sidereal rate and the detector reads residual tangent-plane displacement. Image offsets are magnified.',([az,alt,duration])=>{
 const a=az/60*rad,b=alt/60*rad, axis:Vector=[Math.sin(b)*Math.cos(a),Math.sin(a),Math.cos(b)*Math.cos(a)];
 const drift=(minutes:number,field:number)=>{
  const h=field?Math.PI/2:0,s:Vector=[Math.cos(h),Math.sin(h),0],q=tau*minutes/1436.07;
  return rotate(rotate(s,[0,0,1],q),axis,-q)[2]/rad*3600;
 };
 const h=handle('the azimuth screw',0,[-.83,-.77],[-.15,-.77],(az+30)/60);
 const g=handle('the elevation screw',1,[.15,-.77],[.83,-.77],(alt+30)/60);
 return {lines:[...Array.from({length:2},(_,i)=>{
  const left=i?.12:-.88;return [segment(left,.12,.75),L(sample(90,u=>[left+.75*u,.12+drift(duration*u,i)/200]),i?gold:cyan,2.6),L([[left,-.47],[left,.64]],muted,1)];
 }).flat(),track(h),track(g)],
 dots:[label(-.88,.66,'Meridian exposure pair'),label(.10,.66,'East exposure pair'),D(-.13,.12+drift(duration,0)/200,6,cyan),D(.87,.12+drift(duration,1)/200,6,gold),label(-.85,-.57,'Azimuth screw'),label(.14,-.57,'Elevation screw')],
 metrics:[M('Meridian declination drift',drift(duration,0),'arcsec'),M('East declination drift',drift(duration,1),'arcsec'),M('Axis separation',Math.hypot(az,alt),'arcmin')],
 data:[S('Meridian drift (arcsec)',duration,t=>drift(t,0)),S('East drift (arcsec)',duration,t=>drift(t,1))],handles:[h,g]};
});

add('Meteoroid entry heating',[
 P('Entry speed',12,45,.5,22,'km/s'),P('Entry angle below horizontal',10,80,1,38,'°'),P('Altitude probe',30,120,1,68,'km'),P('Starting mass',.05,2,.05,.35,'kg')
],String.raw`\rho=\rho_0e^{-h/H},\qquad P_h=\tfrac12 C_h\rho A v^3,\qquad \dot m=-P_h/Q`,
'Move the altitude probe to follow air density, speed, heat input, and remaining mass together. Atmospheric density rises during descent, while drag and ablation reduce speed and surface area. This single body uses exponential air density and constant coefficients. It models heat input and mass loss without fragmentation or luminosity.',([entry,angle,probe,startMass])=>{
 let speed=entry*1000,mass=startMass;
 const samples=Array.from({length:181},(_,i)=>{
  const altitude=120-i*.5,density=1.225*Math.exp(-altitude/7.2),area=.012*mass**(2/3);
  const power=.05*density*area*speed**3;
  const previous={altitude,density,speed:speed/1000,mass,power};
  const dt=500/(Math.max(500,speed)*Math.sin(angle*rad));
  speed=Math.max(0,speed-dt*.5*density*area*speed**2/Math.max(mass,1e-9));
  mass=Math.max(0,mass-dt*power/6e6);
  return previous;
 });
 const s=samples[(120-probe)*2],peak=samples.reduce((a,b)=>a.power>b.power?a:b);
 const y=(h:number)=>-.71+1.4*(h-30)/90;
 const path=(h:number):Point=>[-.89+.68*(120-h)/90*(1.1-angle/120),y(h)];
 const h=handle('the altitude ruler',2,[-.14,y(30)],[-.14,y(120)],(probe-30)/90);
 const graph=(power:number,altitude:number):Point=>[.08+.78*power/Math.max(1,peak.power),y(altitude)];
 return {lines:[...Array.from({length:9},(_,i)=>L([[-.94,y(30+10*i)],[-.22,y(30+10*i)]],i<4?muted:ink,1)),
 L(samples.map(p=>path(p.altitude)),violet,2),L(samples.map(p=>graph(p.power,p.altitude)),gold,2),L([[-.94,y(probe)],[.9,y(probe)]],cyan,1),track(h)],
 dots:[D(...path(probe),7,violet),D(...graph(s.power,probe),6,cyan),D(...graph(peak.power,peak.altitude),5,gold),label(-.89,.81,'Atmosphere cutaway'),label(.04,.81,'Deposited heating')],
 metrics:[M('Local heat input',s.power/1000,'kW'),M('Air density',s.density,'kg/m³'),M('Remaining mass',s.mass,'kg'),M('Local speed',s.speed,'km/s'),M('Peak heating altitude',peak.altitude,'km')],
 data:[{label:'Local heat input (kW) vs altitude (km)',points:samples.map(p=>[p.altitude,p.power/1000])}],handles:[h]};
});

add('Cosmic lookback time',[
 P('First emission redshift',0,12,.05,1.5),P('Second emission redshift',0,12,.05,6)
],String.raw`t_L(z)=H_0^{-1}\int_0^z\frac{dz'}{(1+z')\sqrt{0.3(1+z')^3+0.7}}`,
'Pin two emission events on the redshift ruler and follow their light to the observer. Equal steps in redshift correspond to unequal steps in elapsed time. The model uses flat matter-plus-Λ expansion with H₀ = 70 km/s/Mpc and neglects radiation over the displayed range.',([z1,z2],time)=>{
 const look=(z:number)=>{
  const n=96,delta=z/n;
  let total=0;
  for(let i=0;i<=n;i++){
   const a=1+i*delta;
   total+=(i===0||i===n?1:i%2?4:2)/(a*Math.sqrt(.3*a**3+.7));
  }
  return 13.96846*delta*total/3;
 };
 const x=(z:number)=>-.88+1.72*z/12, ageX=(z:number)=>-.88+1.72*look(z)/look(12);
 const h=handle('the first emission pin',0,[x(0),.47],[x(12),.47],z1/12);
 const g=handle('the second emission pin',1,[x(0),.25],[x(12),.25],z2/12);
 const colors=[cyan,gold],zs=[z1,z2];
 return {lines:[track(h),track(g),segment(-.88,-.49,1.72),...zs.map((z,i)=>L([[x(z),.25+.22*(1-i)],[ageX(z),-.49]],colors[i],2)),
 ...Array.from({length:7},(_,i)=>L([[x(2*i),.15],[ageX(2*i),-.40]],ink,1))],
 dots:[label(-.89,.69,'Redshift at emission'),label(-.89,-.66,'Observer · 0 Gyr'),label(.43,-.66,'Earlier emission'),
 ...zs.flatMap((z,i)=>[D(ageX(z),-.49,6,colors[i]),D(-.88+(ageX(z)+.88)*Math.max(0,1-time/6),-.43+i*.095,5,colors[i])])],
 metrics:[M('First lookback time',look(z1),'Gyr'),M('Second lookback time',look(z2),'Gyr'),M('Emission time interval',Math.abs(look(z2)-look(z1)),'Gyr')],
 data:[S('Lookback time (Gyr) vs redshift',12,look)],handles:[h,g]};
});

add('Obliquity and sunlight',[
 P('Collector latitude',-89,89,1,48,'°'),P('Axial tilt',0,50,.5,23.5,'°'),P('Solar hour',0,24,.25,12,'h')
],String.raw`I=S_0\max(0,\sin\phi\sin\delta+\cos\phi\cos\delta\cos H)`,
'Move the collector north or south and tilt the planet. Compare opposing solstices. Day length changes along with the noon angle and the area over which sunlight is spread. The collector is horizontal and receives parallel sunlight at the top of the atmosphere on a circular orbit.',([lat,tilt,hour])=>{
 const phi=lat*rad, a=tilt*rad, S0=1361;
 const intensity=(h:number,decl:number)=>S0*Math.max(0,Math.sin(phi)*Math.sin(decl)+Math.cos(phi)*Math.cos(decl)*Math.cos((h-12)*Math.PI/12));
 const sunlightHours=(decl:number)=>24*Math.acos(clamp(-Math.tan(phi)*Math.tan(decl),-1,1))/Math.PI;
 const daily=(decl:number)=>Array.from({length:240},(_,i)=>intensity((i+.5)/10,decl)/10).reduce((x,y)=>x+y);
 const latHandle=handle('the collector latitude',0,[-.64,.15],[-.64,.67],(lat+89)/178);
 const hourHandle=handle('the solar-hour cursor',2,[-.83,-.75],[.84,-.75],hour/24);
 const graph=(h:number,d:number):Point=>[-.83+1.67*h/24,-.60+.56*intensity(h,d)/S0];
 const globes=[-.47,.45].flatMap((cx,i)=>{
  const decl=i?-a:a, s=Math.sin(decl),c=Math.cos(decl);
  const site:Point=[cx+.22*Math.cos(phi),.39+.22*Math.sin(phi)];
  const ray:Point=[site[0]+.18*c,site[1]+.18*s];
  return [L(circle(cx,.39,.225,.97),cyan,1.4),L(circle(cx,.39+.17*Math.sin(phi),.225*Math.cos(phi),.31),muted,1),L([[cx,.14],[cx,.64]],violet,1.5),...arrow(ray,site,intensity(12,decl)>0?gold:muted)];
 });
 return {lines:[...globes,track(latHandle),track(hourHandle),L(sample(100,u=>graph(24*u,a)),gold,2),L(sample(100,u=>graph(24*u,-a)),cyan,2),L([[graph(hour,a)[0],-.66],[graph(hour,a)[0],-.04]],white,1)],
 dots:[label(-.74,.77,'June solstice'),label(.17,.77,'December solstice'),D(...graph(hour,a),5,gold),D(...graph(hour,-a),5,cyan),label(-.86,-.08,'Daily irradiance')],
 metrics:[M('June daylight',sunlightHours(a),'h'),M('December daylight',sunlightHours(-a),'h'),M('June daily sunlight',daily(a)/1000,'kWh/m²'),M('December daily sunlight',daily(-a)/1000,'kWh/m²')],
 data:[S('June horizontal irradiance (W/m²)',24,h=>intensity(h,a)),S('December horizontal irradiance (W/m²)',24,h=>intensity(h,-a))],handles:[latHandle,hourHandle]};
});
