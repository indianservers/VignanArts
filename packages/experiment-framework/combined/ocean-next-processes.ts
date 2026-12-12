import {D,L,M,P,arrow,cyan,gold,lab,model,select,violet,white,type Bank,type Point} from './tools';

export const oceanNextProcesses:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(oceanNextProcesses,name,model(...args));
const tau=2*Math.PI, dark='#142a42', steel='#52718b', sand='#c99e72', mint='#79dfc4', salmon='#ffa78e';
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.78)=>({
 label,parameter,at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],steel,1.3);
const colorRamp=(t:number,low:number[],high:number[])=>`rgb(${low.map((x,i)=>Math.round(mix(x,high[i],clamp(t,0,1)))).join(',')})`;

export function ripVelocity(x:number,y:number,strength:number,spacing:number):Point{
 const k=Math.PI/spacing, decay=Math.exp(-y/.47), hump=y*decay;
 return [-strength*Math.sin(k*x)*(1-y/.47)*decay/k,strength*Math.cos(k*x)*hump];
}

add('Rip current cells',[
 P('Feeder strength',0,2,.02,1.1),P('Cell half-width',.48,1.12,.02,.67),P('Dye release x',-.76,.76,.01,.23),
 select('Evidence',['Flow and dye','Flow, dye, and cross-shore flux'])
],String.raw`\psi=-U\sin(kx)y e^{-y/L}/k,\quad (u,v)=(\partial_y\psi,-\partial_x\psi)`,
 'Place dye on either side of the gap in the breaker line. Feeder flow converges into a narrow offshore jet, with return flow to either side. The idealized streamfunction is horizontally nondivergent and has zero flow across the beach. It does not resolve waves or real beach bathymetry.',
 ([strength,spacing,release,flux],time)=>{
  const at=(x:number,y:number):Point=>[x*.85,-.45+y*.99];
  const traces=Array.from({length:5},(_,i)=>{
   let x=clamp(release+.045*(i-2),-.90,.90),y=.14+.028*i;
   return path(120,()=>{const p=at(x,y),[u,v]=ripVelocity(x,y,strength,spacing);x+=.065*u;y+=.065*v;return p;});
  });
  const hatch=Array.from({length:20},(_,i)=>L([at(-.90+i*.096,0),at(-.94+i*.096,-.085)],'#e0b68a',1));
  const flow=Array.from({length:55},(_,i)=>{
   const x=-.87+(i%11)*.174,y=.14+Math.floor(i/11)*.245,[u,v]=ripVelocity(x,y,strength,spacing);
   return L([at(x,y),at(x+u*.42,y+v*.42)],i%11===5?mint:steel,1.25);
  });
  const h=rail('dye release x',2,release,-.76,.76);
  const i=Math.min(120,Math.round((time*18+12)%121));
  return {lines:[rect(-.87,-.58,1.74,1.35,dark),rect(-.87,-.64,1.74,.20,'#785f57'),...hatch,
    L([at(-.94,.18),at(-.26,.18)],white,2.2),L([at(.26,.18),at(.94,.18)],white,2.2),...flow,
    ...traces.map((p,j)=>L(p,j===2?gold:mint,j===2?2.4:1.3)),
    ...(flux?[L(path(60,u=>{const x=mix(-1,1,u);return at(x,.76+2*ripVelocity(x,.50,strength,spacing)[1]);}),salmon,2.2)]:[]),
    track(h)],
   dots:[...traces.map((p,j)=>D(...p[i],j===2?5:3,j===2?gold:mint)),D(...h.at,5,gold),
    mark(-.84,.85,'Beach in plan view'),mark(.38,-.58,'Shore',sand)],
   handles:[h],metrics:[M('Peak outlet velocity',ripVelocity(0,.47,strength,spacing)[1],'m/s'),M('Gap-to-return spacing',spacing)],
   data:[{label:'Offshore component (m/s) across the jet',points:path(64,u=>{const x=mix(-1,1,u);return [x,ripVelocity(x,.50,strength,spacing)[1]];})}]};
 });

export function rossbyDispersion(wavelength:number,radius:number,beta:number){
 const k=tau/(1000*wavelength),l=k/2,inv=1/(1000*radius)**2,b=beta*1e-11;
 const phase=-b/(k*k+l*l+inv);
 return {k,l,phase,omega:phase*k,group:-b*(l*l+inv-k*k)/(k*k+l*l+inv)**2};
}
add('Rossby wave propagation',[
 P('Zonal wavelength',350,2600,10,1480,'km'),P('Deformation radius',28,180,1,84,'km'),
 P('Planetary beta',.7,2.6,.05,1.8,'10⁻¹¹ m⁻¹ s⁻¹'),P('Elapsed days',0,190,1,72,'days')
],String.raw`\omega=-\beta k/(k^2+l^2+R_d^{-2}),\quad c_x=\omega/k`,
 'Scrub elapsed time and track a height crest across the basin. In this beta-plane model, the zonal phase drifts west. Changing wavelength or the deformation radius changes that drift. The group speed in the inspector describes the propagation of a narrow packet.',
 ([length,radius,beta,days],t)=>{
  const {k,l,omega,phase,group}=rossbyDispersion(length,radius,beta),elapsed=days+t*6;
  const field=(x:number,y:number)=>Math.cos(k*x*1e3+l*y*1e3-omega*elapsed*86400);
  const heat=Array.from({length:58*20},(_,i)=>{
   const a=i%58,b=Math.floor(i/58),v=field(-1550+a*3100/58,-580+b*1160/20);
   return rect(-.85+a*1.70/58,-.48+b*1.21/20,1.70/58+.002,1.21/20+.002,colorRamp((1+v)/2,[27,38,80],[68,195,207]));
  });
  const to=([x,y]:Point):Point=>[x/1550*.85,.12+y/580*.605];
  const markers=[-2,-1,0,1,2].flatMap(i=>{
   const x=(i*tau+omega*elapsed*86400)/k/1000;
   if(Math.abs(x)>1550)return [];
   const p=to([x,0]);return [D(...p,5,gold)];
  });
  const h=rail('elapsed days',3,days,0,190);
  return {lines:[...heat,L([[-.85,.12],[.85,.12]],white,1),...arrow([-.42,-.60],[-.78,-.60],gold),track(h)],
   dots:[...markers,D(...h.at,5,gold),mark(-.84,.87,'Height anomaly and zonal crests'),mark(-.40,-.61,'West',gold)],
   handles:[h],metrics:[M('Westward phase speed',phase*100,'cm/s'),M('Zonal group speed',group*100,'cm/s'),
    M('Period',tau/Math.abs(omega)/86400,'days')],
   data:[{label:'Relative height across basin at mid-latitude',points:path(150,u=>{const x=mix(-1550,1550,u);return [x,field(x,0)];})}]};
 });

export function mackenzieSoundSpeed(temperature:number,salinity:number,depth:number){
 const t=temperature,s=salinity-35,d=depth;
 return 1448.96+4.591*t-.05304*t*t+.0002374*t**3+1.34*s+.0163*d+1.675e-7*d*d-.01025*t*s-7.139e-13*t*d**3;
}
add('Sound speed profiles',[
 P('Surface temperature',8,29,.25,23,'°C'),P('Thermocline scale depth',70,900,5,275,'m'),
 P('Salinity',33,37,.05,35,'PSU'),P('Probe depth',0,3200,10,900,'m')
],String.raw`c=c(T,S,D)\quad\text{(Mackenzie nine-term approximation)}`,
 'Lower a probe through the profile. Cooling through the thermocline can slow sound, while increasing depth raises sound speed through pressure. Compare the temperature curve with the speed curve and locate the modeled speed minimum. The profiles are synthetic.',
 ([surface,scale,salinity,depth])=>{
  const temperature=(z:number)=>3+(surface-3)*Math.exp(-z/scale);
  const speed=(z:number)=>mackenzieSoundSpeed(temperature(z),salinity,z);
  const values=path(160,u=>[3200*u,speed(3200*u)]);
  const min=values.reduce((a,b)=>a[1]<b[1]?a:b);
  const high=Math.ceil(Math.max(...values.map(p=>p[1]))/10)*10,low=Math.floor(min[1]/10)*10;
  const z=(d:number)=>.66-d/3200*1.24,left=(d:number):Point=>[-.78+.56*(temperature(d)-3)/29,z(d)];
  const right=(d:number):Point=>[.09+.72*(speed(d)-low)/Math.max(10,high-low),z(d)];
  const h={label:'probe depth',parameter:3,at:[-.89,z(depth)] as Point,min:[-.89,z(0)] as Point,max:[-.89,z(3200)] as Point};
  return {lines:[rect(-.83,-.58,.67,1.24,'#19364e'),rect(.04,-.58,.82,1.24,'#263454'),
    ...[0,800,1600,2400,3200].map(d=>L([[-.83,z(d)],[.86,z(d)]],steel,1)),
    L(path(130,u=>left(3200*u)),salmon,2.6),L(path(130,u=>right(3200*u)),cyan,2.8),
    L([[-.89,z(depth)],[.86,z(depth)]],gold,1.2),L([h.min,h.max],steel)],
   dots:[D(...left(depth),5,salmon),D(...right(depth),5,gold),D(...right(min[0]),4,mint),D(...h.at,5,gold),
    mark(-.81,.85,'Temperature',salmon),mark(.04,.85,'Sound speed',cyan),mark(.03,-.73,'Mint · minimum',mint)],
   handles:[h],metrics:[M('Probe sound speed',speed(depth),'m/s'),M('Probe temperature',temperature(depth),'°C'),
    M('Sampled minimum depth',min[0],'m'),M('Sampled minimum speed',min[1],'m/s')],
   data:[{label:'Sound speed (m/s) by depth (m)',points:values},{label:'Temperature (°C) by depth (m)',points:path(160,u=>[3200*u,temperature(3200*u)])}]};
 });

add('Diel vertical migration',[
 P('Local time',0,24,.25,18,'h'),P('Daytime refuge depth',120,650,5,355,'m'),
 P('Night feeding depth',15,100,5,45,'m'),P('Migration lag after peak daylight',0,5,.25,1,'h')
],String.raw`z(h)=z_n+(z_d-z_n)[1+\cos(2\pi(h-12-d)/24)]/2`,
 'Move the clock through dawn and dusk and watch a simulated school change depth. Many diel migrants feed near the surface at night and stay deeper during the day. This idealized trajectory lets you vary refuge depth and the timing of migration.',
 ([hour,day,night,lag],t)=>{
  const hNow=(hour+t*.70)%24,depth=(h:number)=>mix(night,day,(1+Math.cos(tau*(h-12-lag)/24))/2);
  const light=Math.max(0,Math.cos(tau*(hNow-12)/24)),z=(d:number)=>.54-d/650*1.13;
  const school=Array.from({length:23},(_,i):Point=>[-.48+.20*Math.sin(i*11.7+t*.65),z(depth(hNow))+.095*Math.cos(i*5.5+t*.63)]);
  const bands=Array.from({length:36},(_,i)=>rect(-.85,.55-(i+1)/36*1.18,.72,1.18/36+.003,
   colorRamp(light*Math.exp(-i/10),[15,26,54],[51,137,151])));
  const plot=(hr:number,d:number):Point=>[.04+hr/24*.80,z(d)];
  const knob=rail('local time',0,hour,0,24);
  const midnight=([a,b]:number[])=>rect(.04+a/24*.80,-.63,(b-a)/24*.80,1.18,'#232a49');
  return {lines:[...bands,rect(.04,-.63,.80,1.18,dark),midnight([0,6]),midnight([18,24]),
    L(path(96,u=>plot(u*24,depth(u*24))),mint,2.65),
    L([plot(hNow,0),plot(hNow,650)],gold,1.2),
    ...school.map(([x,y])=>polygon([[x-.023,y],[x+.012,y+.012],[x+.026,y],[x+.012,y-.010]],'#6fb0c0',cyan)),
    track(knob)],
   dots:[D(...plot(hNow,depth(hNow)),5,gold),D(...knob.at,5,gold),
    mark(-.82,.85,'School depth'),mark(.05,.85,'Twenty-four-hour track'),mark(.10,-.68,'Midnight'),mark(.60,-.68,'Midnight')],
   handles:[knob],metrics:[M('Local time',hNow,'h'),M('School center depth',depth(hNow),'m'),M('Relative surface light',light)],
   data:[{label:'School depth (m) by local time (h)',points:path(96,u=>[u*24,depth(u*24)])}]};
 });

export function inletExchange(amplitude:number,response:number,phase:number,area=2.2e6){
 const omega=tau/12.42,angle=phase*omega,lag=Math.atan(omega*response);
 const sea=amplitude*Math.cos(angle),basin=amplitude/Math.hypot(1,omega*response)*Math.cos(angle-lag);
 return {sea,basin,flow:area*(sea-basin)/(3600*response),lagHours:lag/omega};
}
add('Tidal inlet exchange',[
 P('Ocean tidal amplitude',.15,2.4,.05,1.25,'m'),P('Inlet response time',.30,6,.05,2.35,'h'),
 P('Tidal time',0,12.4,.05,3.45,'h'),P('Basin area',.5,4,.05,2.20,'km²')
],String.raw`A_b\dot\eta_b=Q,\quad Q=A_b(\eta_o-\eta_b)/\tau`,
 'Change the inlet response time and follow two water levels through the tide cycle. A slower exchange makes the basin tide smaller and later. The flow arrow shows flood when the ocean level is higher and ebb when the basin level is higher.',
 ([amplitude,response,phase,area],t)=>{
  const hNow=(phase+t*.58)%12.42,current=inletExchange(amplitude,response,hNow,area*1e6);
  const y=(eta:number)=>.31+eta*.095, left=y(current.sea),right=y(current.basin);
  const h=rail('tidal time',2,phase,0,12.4);
  const from:Point=current.flow>=0?[-.21,.04]:[.22,.04],to:Point=current.flow>=0?[.22,.04]:[-.21,.04];
  const chart=(h:number,eta:number):Point=>[-.83+h/12.42*1.66,-.44+eta*.078];
  const sample=(h:number)=>inletExchange(amplitude,response,h,area*1e6);
  return {lines:[rect(-.87,.00,.77,left,'#214d67'),rect(.10,.00,.77,right,'#24426d'),
    polygon([[-.1,left],[.1,right],[.1,.0],[-.1,.0]],'#254d65'),
    L([[-.86,left],[-.1,left]],cyan,2.5),L([[.1,right],[.86,right]],violet,2.5),
    L([[-.87,0],[-.2,0],[-.1,-.10],[.10,-.10],[.21,0],[.87,0]],sand,2.3),
    ...(Math.abs(current.flow)>.001?arrow(from,to,mint):[]),
    L(path(100,u=>chart(u*12.42,sample(u*12.42).sea)),cyan,2),
    L(path(100,u=>chart(u*12.42,sample(u*12.42).basin)),violet,2),track(h)],
   dots:[D(...chart(hNow,current.sea),4,cyan),D(...chart(hNow,current.basin),4,violet),D(...h.at,5,gold),
    mark(-.82,.77,'Ocean',cyan),mark(.24,.77,'Lagoon',violet), mark(-.82,-.28,'Water levels over one tide')],
   handles:[h],metrics:[M('Ocean water level',current.sea,'m'),M('Basin water level',current.basin,'m'),
    M('Signed flow into lagoon',current.flow,'m³/s'),M('Level lag',current.lagHours,'h')],
   data:[{label:'Ocean level (m) by tide hour',points:path(120,u=>[12.42*u,sample(12.42*u).sea])},
    {label:'Basin level (m) by tide hour',points:path(120,u=>[12.42*u,sample(12.42*u).basin])},
    {label:'Inlet flow (m³/s) by tide hour',points:path(120,u=>[12.42*u,sample(12.42*u).flow])}]};
 });

export function sverdrupTransport(stress:number,spanKm:number,y:number,beta:number){
 const curl=stress*Math.PI*Math.sin(Math.PI*y)/(spanKm*1000);
 return {curl,transport:curl/(1025*beta*1e-11)};
}
add('Wind-driven Sverdrup transport',[
 P('Zonal wind stress amplitude',-.23,.23,.005,.12,'N/m²'),P('Basin meridional span',650,3800,25,1840,'km'),
 P('Planetary beta',.65,2.8,.05,1.90,'10⁻¹¹ m⁻¹ s⁻¹'),P('Latitude probe',0,1,.01,.62)
],String.raw`V=(\nabla\times\boldsymbol\tau)_z/(\rho_0\beta),\quad \tau_x=\tau_0\cos(\pi y/L)`,
 'Flip the zonal wind bands and compare their changing curl with the modeled north–south interior transport. The signed stress itself crosses zero near mid-basin, where its gradient and transport are largest. The model applies to the interior and omits the boundary current.',
 ([stress,length,beta,latitude])=>{
  const at=(y:number)=>-.55+1.17*y,stressAt=(f:number)=>stress*Math.cos(Math.PI*f),value=(y:number)=>sverdrupTransport(stress,length,y,beta);
  const max=Math.max(.20,Math.abs(value(.5).transport)),h={label:'latitude probe',parameter:3,at:[-.88,at(latitude)] as Point,
   min:[-.88,at(0)] as Point,max:[-.88,at(1)] as Point};
  return {lines:[rect(-.83,-.58,.77,1.24,'#233451'),rect(.05,-.58,.79,1.24,'#1b3a50'),
    ...Array.from({length:11},(_,i)=>{
     const y=i/10,t=stressAt(y)*1.46;
     return Math.abs(t)<.009?[L([[-.48,at(y)],[-.44,at(y)]],steel)]:arrow([-.48,at(y)],[-.48+t,at(y)],salmon);
    }).flat(),
    ...Array.from({length:8},(_,i)=>{
     const u=.12+.76*i/7,v=value(u).transport/max;
     return Math.abs(v)<.08?[]:arrow([.16,at(u)-.04],[.16,at(u)+v*.11],mint);
    }).flat(),
    L(path(72,u=>[.51+.27*value(u).transport/max,at(u)]),cyan,2.65),
    L([[-.88,at(latitude)],[.84,at(latitude)]],gold,1),L([h.min,h.max],steel)],
   dots:[D(...h.at,5,gold),D(.51+.27*value(latitude).transport/max,at(latitude),5,cyan),
    mark(-.82,.84,'Zonal wind stress',salmon),mark(.06,.84,'Transport and curl',cyan)],
   handles:[h],metrics:[M('Local zonal stress',stressAt(latitude),'N/m²'),M('Wind stress curl',value(latitude).curl,'N/m³'),
    M('Northward transport per unit width',value(latitude).transport,'m²/s')],
   data:[{label:'Northward transport (m²/s) by latitude fraction',points:path(100,u=>[u,value(u).transport])}]};
 });

export function surfaceDensity(temp:number,salinity:number){
 const t=temp,s=salinity;
 const fresh=999.842594+6.793952e-2*t-9.09529e-3*t*t+1.001685e-4*t**3-1.120083e-6*t**4+6.536332e-9*t**5;
 const a=.824493-4.0899e-3*t+7.6438e-5*t*t-8.2467e-7*t**3+5.3875e-9*t**4;
 const b=-.00572466+1.0227e-4*t-1.6546e-6*t*t;
 return fresh+a*s+b*s**1.5+4.8314e-4*s*s;
}
add('Density from temperature and salinity',[
 P('Left sample temperature',0,32,.25,14,'°C'),P('Left sample salinity',20,40,.1,34,'PSU'),
 P('Right sample temperature',0,32,.25,21,'°C'),P('Right sample salinity',20,40,.1,36,'PSU')
],String.raw`M=V\rho(T,S),\quad V_A=V_B=1\ \mathrm{L}`,
 'Compare two equal-volume seawater samples on a balance. Change temperature and salinity independently to find pairs with nearly equal density. The lever tilt uses the mass difference between one-liter samples. The density fit is for surface pressure.',
 ([tA,sA,tB,sB])=>{
  const density=[surfaceDensity(tA,sA),surfaceDensity(tB,sB)],diff=density[0]-density[1];
  const tip=(i:number):Point=>[i?.52:-.52,-.20+(i?1:-1)*clamp(diff/43,-.23,.23)];
  const cup=(i:number,t:number,s:number)=>{
   const [x,y]=tip(i),color=colorRamp(t/32,[63,160,235],[249,146,120]);
   return [rect(x-.165,y+.055,.33,.38,'#243957',color),rect(x-.165,y+.055,.33,.26,color),
    ...Array.from({length:Math.round(s/4)},(_,j)=>{const u=x-.13+(j%5)*.064,v=y+.115+Math.floor(j/5)*.10;return rect(u,v,.018,.017,'#d1eff0');}),
    L([[x-.22,y],[x+.22,y]],white,3)];
  };
  const h=rail('left sample salinity',1,sA,20,40);
  return {lines:[polygon([[0,-.21],[-.21,-.60],[.21,-.60]],'#364767',steel),L([tip(0),tip(1)],gold,4),
    ...cup(0,tA,sA),...cup(1,tB,sB),track(h)],
   dots:[D(0,-.20,6,gold),D(...h.at,5,gold),mark(-.71,.73,'Left · one liter'),mark(.32,.73,'Right · one liter'),
    mark(-.80,-.62,'Fill hue · temperature'),mark(.26,-.62,'Salt dots · salinity')],
   handles:[h],metrics:[M('Left sample density',density[0],'kg/m³'),M('Right sample density',density[1],'kg/m³'),
    M('Left minus right sample mass',diff,'g')],
   data:[{label:'Sample density by side index',points:density.map((d,i)=>[i,d])}]};
 });

export function cotidalHeight(x:number,y:number,hour:number,amplitude:number,rotation:number,nodeX:number){
 const p=x-nodeX,r=Math.hypot(p,y),theta=Math.atan2(y,p),phase=(rotation?-1:1)*theta;
 const localAmplitude=amplitude*r*(1+.18*r*r);
 return {height:localAmplitude*Math.cos(tau*hour/12.42-phase),range:2*localAmplitude,phase};
}
add('Amphidromic tidal phase',[
 P('Tidal time',0,12.4,.05,2.65,'h'),P('Amplitude gradient',.25,1.6,.05,1.05,'m per map unit'),
 P('Node east–west shift',-.42,.42,.01,-.19),select('Phase rotation',['Counterclockwise','Clockwise'])
],String.raw`H(r)=Ar(1+0.18r^2),\quad\eta=H(r)\cos(\omega t-s\theta),\quad\Delta\eta=2H(r)`,
 'Advance the tide and watch the height anomaly rotate around a node with zero tidal range. Move the node beneath a fixed buoy and see its range shrink. Cotidal spokes trace equal phase. This idealized harmonic field shows the geometry of an amphidromic system.',
 ([time,amplitude,node,rotation],t)=>{
  const hour=(time+t*.55)%12.42,at=(x:number,y:number):Point=>[x*.79,y*.65+.04],buoy:Point=[.37,0];
  const h=rail('tidal time',0,time,0,12.4);
  const field=Array.from({length:38*30},(_,i)=>{
   const ix=i%38,iy=Math.floor(i/38),x=-1+(ix+.5)*2/38,y=-1+(iy+.5)*2/30;
   const v=cotidalHeight(x,y,hour,amplitude,rotation,node).height;
   return rect(...at(x-1/38,y-1/30),1.58/38+.002,1.3/30+.002,
    v>=0?colorRamp(Math.abs(v)/1.6,[29,43,70],[78,193,203]):colorRamp(Math.abs(v)/1.6,[29,43,70],[152,113,200]));
  });
  const spokes=Array.from({length:12},(_,i)=>{
   const a=tau*i/12,bx=Math.cos(a),by=Math.sin(a),r=Math.min((bx>0?1-node:1+node)/Math.max(1e-8,Math.abs(bx)),1/Math.max(1e-8,Math.abs(by)));
   return L([at(node,0),at(node+r*bx,r*by)],'#76859e',.8);
  });
  const selected=cotidalHeight(...buoy,hour,amplitude,rotation,node);
  return {lines:[...field,...spokes,track(h)],dots:[D(...at(node,0),6,gold),D(...at(...buoy),5,white),
    mark(-.80,.88,'Rotating tidal height'),mark(.35,.13,'Gauge'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Tidal range at node',0,'m'),M('Buoy tidal range',selected.range,'m'),
    M('Buoy height anomaly',selected.height,'m')],
   data:[{label:'Buoy height anomaly over one tide (m)',points:path(120,u=>[u*12.42,cotidalHeight(...buoy,u*12.42,amplitude,rotation,node).height])}]};
 });

export function degreeHeatingWeeks(anomalies:number[],day:number){
 return anomalies.slice(Math.max(0,day-83),day+1).reduce((sum,t)=>sum+(t>=1?t:0),0)/7;
}
add('Coral bleaching degree heating weeks',[
 P('Heatwave height',.30,3.2,.05,1.65,'°C'),P('Heatwave length',7,69,1,36,'days'),
 P('Day to inspect',1,145,1,91,'day'),select('Heat pattern',['One warm spell','Two separated spells'])
],String.raw`\mathrm{DHW}_d=\frac17\sum_{j=d-83}^d H_j\,\mathbf1[H_j\ge1^\circ\mathrm{C}]`,
 'Change how hot and how long a synthetic warm spell lasts. Move the time cursor to see which days enter or leave the rolling 84-day window. Only HotSpots at or above one degree contribute to this heat-stress metric.',
 ([amplitude,length,day,two])=>{
  const anomalies=Array.from({length:145},(_,i)=>{
   const d=two?Math.min(Math.abs(i-36),Math.abs(i-90)):Math.abs(i-62);
   return d<=length*.5?amplitude*(.81+.19*Math.cos(Math.PI*d/length)):0;
  });
  const dhw=anomalies.map((_,i)=>degreeHeatingWeeks(anomalies,i)),maximum=Math.max(8,...dhw),cursor=day-1;
  const x=(d:number)=>-.83+1.66*d/144,y=(v:number)=>.20+.49*v/3.2,z=(v:number)=>-.63+.48*v/maximum;
  const h=rail('day to inspect',2,day,1,145,-.84),start=Math.max(0,cursor-83);
  return {lines:[rect(-.86,.13,1.72,.58,'#283448'),rect(x(start),.13,Math.max(.003,x(cursor)-x(start)),.58,'#3c414e'),
    ...anomalies.map((v,i)=>L([[x(i),y(0)],[x(i),y(v)]],v>=1?salmon:steel,1.8)),
    L([[x(0),y(1)],[x(144),y(1)]],gold,1),
    L(dhw.map((v,i)=>[x(i),z(v)]),mint,2.8),L([[x(cursor),-.64],[x(cursor),.72]],gold,1.2),track(h)],
   dots:[D(x(cursor),z(dhw[cursor]),5,mint),D(...h.at,5,gold),mark(-.84,.85,'HotSpot and rolling window',salmon),
    mark(-.84,.02,'Degree Heating Weeks',mint)],
   handles:[h],metrics:[M('Current HotSpot',anomalies[cursor],'°C'),M('Rolling heat stress',dhw[cursor],'°C-weeks'),
    M('Contributing days',anomalies.slice(start,cursor+1).filter(a=>a>=1).length)],
   data:[{label:'Daily HotSpot (°C)',points:anomalies.map((a,i)=>[i+1,a])},
    {label:'Daily Degree Heating Week (°C-weeks)',points:dhw.map((v,i)=>[i+1,v])}]};
 });
