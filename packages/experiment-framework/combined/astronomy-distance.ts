import {cosmic} from './space-earth-life';
import {encounterPosition,streamKinematics,streamStars} from './astronomy-geometry';
import {cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Point} from './tools';

const tau=2*Math.PI;
const faint='#455779';
const red='#ff826f';
const add=(name:string,...args:Parameters<typeof model>)=>lab(cosmic,name,model(...args));
const sample=(fn:(u:number)=>Point,count=96)=>Array.from({length:count+1},(_,i)=>fn(i/count));
const ellipse=(x:number,y:number,a:number,b:number)=>sample(u=>[x+a*Math.cos(tau*u),y+b*Math.sin(tau*u)]);

add('Cepheid period–luminosity',[
 P('Pulsation period',2,60,.1,12,'days'),P('Mean apparent V magnitude',12,28,.1,21,'mag'),
 P('Foreground extinction',0,2,.05,.3,'mag'),P('Pulsation phase',0,1,.01,.24)
],'M_V=-2.76\\log_{10}(P/\\mathrm{d})-1.40,\\quad d=10^{(m_V-A_V-M_V+5)/5}\\,\\mathrm{pc}',
 'Classical Cepheids with longer periods are intrinsically brighter. Count the peaks on the fixed 60-day chart, then set apparent V magnitude and extinction to infer distance. Drag the violet marker to see where the star is in its light cycle. The V-band calibration is illustrative and the pulsing disk exaggerates the change in apparent size.',([period,apparent,extinction,phase])=>{
 const absolute=-2.76*Math.log10(period)-1.4;
 const distance=10**((apparent-extinction-absolute+5)/5)/1000;
 const brightness=(u:number)=>.32*Math.sin(tau*u)+.12*Math.sin(2*tau*u+.5);
 const tx=(t:number)=>-.82+.91*t/60,y=(t:number)=>.12+brightness(t/period);
 const mark:Point=[tx(phase*period),y(phase*period)];
 const relScale=(brightness(phase)+.45)/.9;
 return {lines:[L([[-.82,-.36],[.1,-.36]],faint),L(sample(u=>[tx(60*u),y(60*u)],360),cyan,3),
   L([[mark[0],-.36],mark],violet),...Array.from({length:4},(_,i)=>L(ellipse(.55,.08,.095+.044*i+.035*relScale,.095+.044*i+.035*relScale),i%2?faint:'#986842'))],
  dots:[D(...mark,5,white),D(mark[0],-.36,5,violet),D(.55,.08,13+11*relScale,gold),D(-.72,-.54,2,white,'0 to 60 days'),D(.48,-.29,2,gold,'Cepheid')],
  handles:[{label:'the violet phase marker',at:[mark[0],-.36],parameter:3,min:[tx(0),-.36],max:[tx(period),-.36]}],
  metrics:[M('Absolute V magnitude',absolute,'mag'),M('Distance',distance,'kpc'),M('Phase',phase)],
  data:[{label:'Schematic apparent magnitude (mag) vs days',points:sample(u=>[60*u,apparent-brightness(60*u/period)],360)}]};
});

add('Dynamical friction',[
 P('Satellite mass',.1,8,.1,2,'10⁹ M☉'),P('Starting radius',12,38,.5,24,'kpc'),
 P('Host circular speed',130,260,5,190,'km/s'),P('Elapsed model time',0,12,.1,4,'Gyr'),
 select('Gravitational wake', ['Drag active','Drag disabled'])
],'r^2(t)=r_0^2-0.856\\,GM\\ln\\Lambda\\,t/v_c',
 'A massive satellite raises a gravitational wake in a collisionless halo and transfers orbital angular momentum to that wake. Switch drag off to compare the shrinking path with a fixed circular orbit. The wake is schematic, the Coulomb logarithm is fixed at 3, and the approximation ends at 1 kpc.',([mass,start,speed,elapsed,off])=>{
 const loss=off?0:.856*4.30091e-6*mass*1e9*3*1.022712/speed;
 const duration=off?Infinity:(start*start-1)/loss;
 const radius=(t:number)=>Math.sqrt(Math.max(1,start*start-loss*t));
 const position=(t:number):Point=>{
  const r=radius(t), angle=2*speed*1.022712*t/(start+r);
  return [.73*r/start*Math.cos(angle),.54*r/start*Math.sin(angle)];
 };
 const t=Math.min(elapsed,duration),p=position(t);
 const trace=sample(u=>position(u*t),240);
 const tail=sample(u=>position(Math.max(0,t-u*.65)),26);
 return {lines:[L(ellipse(0,0,.73,.54),faint,2),L(ellipse(0,0,.46,.34),faint),L(trace,cyan,2)],
  dots:[D(0,0,13,gold,'Host'),...(off?[]:tail.slice(1).map(([x,y],i)=>D(x,y,Math.max(1,4-i*.12),'#aa6eaf'))),D(...p,8,white,'Satellite')],
  metrics:[M('Current orbital radius',radius(t),'kpc'),off?['Time to inner cutoff','No decay']:M('Time to inner cutoff',duration,'Gyr'),M('Initial circular period',tau*start/(speed*1.022712),'Gyr')],
  data:[S('Orbital radius (kpc)',Math.min(12,duration),radius)]};
});

add('Occultation timing',[
 P('Asteroid radius',15,90,1,55,'km'),P('Shadow speed',5,45,1,23,'km/s'),
 P('Central station offset',-110,110,1,12,'km'),P('Station spacing',10,55,1,32,'km')
],'\\Delta t=2\\sqrt{R^2-b^2}/v\\quad(|b|<R)',
 'When an asteroid hides a star, each observer records a different segment across its shadow. Drag the gold station across the track and watch each missing-light interval turn into a parallel chord. The shadow is circular and moves at constant speed.',([radius,speed,offset,spacing],time)=>{
 const offsets=[offset-spacing,offset,offset+spacing], colors=[cyan,gold,violet];
 const sceneRadius=radius/205, center=-.45, cursor=-.36+.72*(time/6%1);
 const chords=offsets.map(b=>Math.sqrt(Math.max(0,radius**2-b*b))/205);
 const lanes=offsets.map((b):Point=>[center,b/245]);
 const timings=chords.map(half=>2*half*205/speed);
 const lines=lanes.flatMap(([x,y],i)=>[L([[-.89,y],[.01,y]],faint),...(chords[i]>0?[L([[x-chords[i],y],[x+chords[i],y]],colors[i],5)]:[])]);
 const plots=timings.map((duration,i)=>{
  const y=.42-i*.38, half=.36*duration/40, x=.49;
  if (!duration) return L([[.12,y],[.86,y]],colors[i],2);
  return L([[.12,y],[x-half,y],[x-half,y-.13],[x+half,y-.13],[x+half,y],[.86,y]],colors[i],2);
 });
 return {lines:[L(ellipse(center,0,sceneRadius,sceneRadius*205/245),white,3),...lines,...plots,
   L([[.49+cursor,-.51],[.49+cursor,.49]],faint)],
  dots:[...lanes.map(([,y],i)=>D(-.87,y,i===1?6:4,colors[i],String(i+1))),
   D(.16,.64,3,white,'Station light curves'),D(-.84,.77,3,white,'Shadow chords')],
  handles:[{label:'the middle observing station',at:[-.87,offset/245],parameter:2,min:[-.87,-110/245],max:[-.87,110/245]}],
  metrics:timings.map((duration,i)=>M('Station '+(i+1)+' blackout',duration,'s')),
  data:timings.map((duration,i)=>({label:'Station '+(i+1)+' relative light',points:duration>0?[[-20,1],[-duration/2,1],[-duration/2,0],[duration/2,0],[duration/2,1],[20,1]]:[[-20,1],[20,1]]}))};
});

add('Near-Earth encounter geometry',[
 P('Impact parameter',0,24,.1,11,'Earth radii'),P('Inbound relative speed',4,40,.5,16,'km/s'),
 P('Track inclination',-75,75,1,35,'°'),P('Along-track position',-1,1,.01,-.38)
],String.raw`d(t)=\sqrt{b^2+(v_\infty t)^2},\qquad d_{\rm plan}(t)=\sqrt{b^2\cos^2 i+(v_\infty t)^2}`,
 'Rotate an Earth-relative flyby out of the reference plane and compare two separation traces. The plan view foreshortens the cross-track offset, so its closest approach can look smaller than the spatial distance. Drag the position marker along the path before playing the encounter. The straight track and fixed Earth omit gravitational deflection.',([impact,speed,inclination,along],time)=>{
 const a=inclination*rad, u=encounterPosition(along,time);
 const scale=.0185, center:Point=[-.32,.34];
 const view=(x:number,y:number,z:number):Point=>[center[0]+scale*x,center[1]+scale*(.48*y+.68*z)];
 const point=(f:number)=>view(f*30,impact*Math.cos(a),impact*Math.sin(a));
 const flat=(f:number)=>Math.hypot(f*30,impact*Math.cos(a)), spatial=(f:number)=>Math.hypot(f*30,impact);
 const nearest=point(0), body=point(u), ground=view(u*30,impact*Math.cos(a),0);
 const trace=(f:number,d:number):Point=>[f*.78,-.7+.52*d/40];
 const tMax=30*6371/speed/3600;
 return {
  lines:[L(ellipse(...center,.035,.038),cyan,2),
   L([view(-30,impact*Math.cos(a),0),view(30,impact*Math.cos(a),0)],faint,1),
   L([point(-1),point(1)],white,2),L([body,ground],cyan,1),L([center,body],violet),L([center,nearest],gold,2),
   L([[-.78,-.7],[.78,-.7]],faint),L([[0,-.7],[0,-.16]],faint),
   L(sample(q=>trace(2*q-1,spatial(2*q-1))),violet,3),L(sample(q=>trace(2*q-1,flat(2*q-1))),cyan,2)],
  dots:[D(...center,6,cyan,'Earth'),D(...nearest,4,gold,'True closest point'),D(...body,8,red),
   D(...trace(u,spatial(u)),5,violet),D(...trace(u,flat(u)),5,cyan),
   D(-.83,-.095,3,violet,'Spatial distance'),D(.17,-.095,3,cyan,'Plan projection'),D(-.81,-.80,2,white,'Hours from closest approach')],
  handles:[{label:'the starting object',at:point(along),parameter:3,min:point(-1),max:point(1)}],
  metrics:[M('True closest approach',impact,'R⊕'),M('Closest approach in plan',flat(0),'R⊕'),
   M('Instantaneous separation',spatial(u),'R⊕'),M('Time relative to closest approach',u*tMax,'h')],
  data:[S('True separation (Earth radii) versus time (hours)',tMax,h=>spatial(h/tMax),-tMax),
   S('Plan separation (Earth radii) versus time (hours)',tMax,h=>flat(h/tMax),-tMax)]
 };
});

add('Primordial element abundance chart',[
 P('Baryons per 10 billion photons',5,7,.02,6),
 P('Comparison baryon density',5,7,.02,6.5),
 select('Plot',['Deuterium / hydrogen','Helium-3 / hydrogen','Helium-4 mass fraction','Lithium-7 / hydrogen'])
],String.raw`\mathrm{D/H}\propto\eta_{10}^{-1.6},\quad {}^3\mathrm{He/H}\propto\eta_{10}^{-0.6},\quad {}^7\mathrm{Li/H}\propto\eta_{10}^{2}`,
 'Changing the early universe’s baryon density affects the surviving light nuclei differently. Drag the cyan and gold density markers to compare two trials and switch isotopes without moving either trial. The deuterium plot includes an observed band from Cooke and colleagues’ 2014 sample. The curves are approximate standard BBN fits over the displayed range, with rounded normalization values.',([eta,reference,mode])=>{
 const values=(x:number)=>[2.60e-5*(x/6)**-1.6,1.03e-5*(x/6)**-.6,.2469+.0016*(x-6),4.70e-10*(x/6)**2];
 const names=['Deuterium / H','Helium-3 / H','Helium-4 mass fraction','Lithium-7 / H'];
 const v=(x:number)=>values(x)[mode], min=Math.min(v(5),v(7)), max=Math.max(v(5),v(7));
 const y=(a:number)=>-.54+.96*(a-min)/(max-min);
 const x=(a:number)=>-.76+1.52*(a-5)/2;
 const guideMin=y(2.49e-5), guideMax=y(2.57e-5);
 return {
  lines:[L([[-.76,.52],[-.76,-.54],[.76,-.54]],faint),
   ...(mode===0?[{points:[[-.76,guideMin],[.76,guideMin],[.76,guideMax],[-.76,guideMax]] as Point[],
    fill:'#66f0a445',color:'#66f0a460',width:1}]:[]),
   ...[eta,reference].map((value,i)=>L([[x(value),-.54],[x(value),y(v(value))]],i?gold:cyan,1.5)),
   L(sample(u=>[x(5+2*u),y(v(5+2*u))]),violet,3)],
  dots:[D(-.76,.69,2,white,names[mode]),D(-.76,-.81,2,white,'Baryons per 10 billion photons'),
   ...[5,5.5,6,6.5,7].map(n=>D(x(n),-.65,2,white,String(n))),
   ...[eta,reference].map((value,i)=>D(x(value),y(v(value)),6,i?gold:cyan)),
   ...(mode===0?[D(-.7,guideMax,3,green,'Observed deuterium band')]:[])],
  handles:[eta,reference].map((value,i)=>({label:i?'trial B':'trial A',at:[x(value),-.54],parameter:i,min:[x(5),-.54],max:[x(7),-.54]})),
  metrics:[M('Trial A · '+names[mode],v(eta)),M('Trial B · '+names[mode],v(reference)),
   M('Trial A predicted deuterium / H',values(eta)[0]),M('Trial A helium-4 mass fraction',values(eta)[2])],
  data:names.map((name,i)=>S(name+' versus baryon density',7,z=>values(z)[i],5))
 };
});


add('Habitable-zone distance',[
 P('Star luminosity',.05,4,.05,1,'L☉'),P('Planet semi-major axis',.08,4,.02,1.12,'AU'),
 P('Orbital eccentricity',0,.65,.01,.22),P('Orbital true anomaly',0,360,1,60,'°')
],'F/F_\\oplus=(L/L_\\odot)/(r/\\mathrm{AU})^2,\\quad r=a(1-e^2)/(1+e\\cos\\nu)',
 'The same amount of starlight is reached farther out around a brighter star. Move a planet around its eccentric orbit and see it cross a fixed flux band. The illustrative inner and outer boundaries use 1.10 and 0.35 times Earth’s received flux. Climate and stellar spectrum can shift the boundaries.',([luminosity,semimajor,eccentricity,anomaly],time)=>{
 const inner=Math.sqrt(luminosity/1.10),outer=Math.sqrt(luminosity/.35),aphelion=semimajor*(1+eccentricity);
 const scale=.74/Math.max(outer,aphelion),r=(theta:number)=>semimajor*(1-eccentricity**2)/(1+eccentricity*Math.cos(theta));
 const project=(theta:number):Point=>[scale*r(theta)*Math.cos(theta),scale*r(theta)*Math.sin(theta)*.81];
 const angle=anomaly*rad+time*.15,d=r(angle),current=project(angle),flux=luminosity/d**2;
 const ringLines=Array.from({length:24},(_,i)=>{
  const radius=scale*(inner+(outer-inner)*i/23);
  return L(ellipse(0,0,radius,radius*.81),i===0||i===23?green:'#237a65',i===0||i===23?2:1);
 });
 return {lines:[...ringLines,L(sample(u=>project(tau*u)),white,2),L([[0,0],current],violet)],
  dots:[D(0,0,9+3*Math.sqrt(luminosity),gold,'Star'),D(...current,7,d<inner||d>outer?red:cyan,'Planet')],
  metrics:[M('Received flux',flux,'F⊕'),M('Inner edge',inner,'AU'),M('Outer edge',outer,'AU'),
   ['Orbital location',d<inner?'Inside inner edge':d>outer?'Outside outer edge':'Within the flux band']],
  data:[S('Received flux (Earth = 1)',360,theta=>luminosity/r(theta*rad)**2)]};
});

add('Tidal streams',[
 P('Time since stripping began',0,8,.1,4,'Gyr'),P('Debris orbital radius offset',.1,2.8,.05,1.2,'kpc'),
 P('Viewing elevation',15,90,1,56,'°'),P('Host circular speed',110,260,5,185,'km/s')
],'\\Delta\\phi=[\\Omega(R+\\Delta R)-\\Omega(R)]\\,t,\\qquad\\Omega(r)=v_c/r',
 'Tides release stars onto slightly different orbits. In this flat rotation curve, stars released inward drift ahead of the remnant and stars released outward fall behind. Change the stripping time and tilt the orbital plane to see two tails wrap around the host. The particles follow idealized, nearly circular orbits.',([time,offset,elevation,speed])=>{
 const orbitRadius=24, {omega,drift}=streamKinematics(speed,time);
 const vertical=Math.sin(elevation*rad);
 const project=(radius:number,angle:number,z=0):Point=>[
  .62*radius/orbitRadius*Math.cos(angle),.62*radius/orbitRadius*Math.sin(angle)*vertical+z*Math.cos(elevation*rad)
 ];
 const tracks=[-1,1].map(sign=>{
  const shift=drift(sign*offset);
  return sample(u=>project(orbitRadius+sign*offset*Math.min(1,4*u),shift*u),170);
 });
 const stars=streamStars(offset,speed,time).map(({radius,angle,height,arm,index})=>
  D(...project(radius,angle,height),1+index%3*.45,arm?violet:cyan));
 return {lines:[L(ellipse(0,0,.62,.62*vertical),faint,2),...tracks.map((points,i)=>L(points,i?'#6d519b':'#377f90',2))],
  dots:[...stars,D(0,0,11,gold,'Host'),D(...project(orbitRadius,0),6,white,'Remnant')],
  metrics:[M('Leading tail angle',drift(-offset)/rad,'°'),
   M('Trailing tail angle',-drift(offset)/rad,'°'),M('Orbital period',tau/omega,'Gyr')],
  data:[S('Leading angle (degrees)',8,t=>streamKinematics(speed,t).drift(-offset)/rad),S('Trailing angle (degrees)',8,t=>-streamKinematics(speed,t).drift(offset)/rad)]};
});
