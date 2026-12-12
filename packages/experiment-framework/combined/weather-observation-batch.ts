import {weather} from './water-air';
import {arrow,cyan,D,gold,green,L,lab,M,model,P,select,violet,white,type Frame,type Point} from './tools';

const muted='#45587b', red='#ff8b74', blue='#659aff', tau=2*Math.PI;
const clamp=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const pts=(n:number,f:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>f(i/n));
const add=(name:string,...args:Parameters<typeof model>)=>lab(weather,name,model(...args));
const area=(p:Point[],fill:string,edge=fill,width=1)=>({...L([...p,p[0]],edge,width),fill});
const box=(x1:number,y1:number,x2:number,y2:number,fill:string,edge=fill,width=1)=>
 area([[x1,y1],[x2,y1],[x2,y2],[x1,y2]],fill,edge,width);
const ring=(x:number,y:number,r:number,aspect=1)=>pts(44,u=>[x+r*Math.cos(tau*u),y+r*aspect*Math.sin(tau*u)]);
const label=(x:number,y:number,text:string,color=white)=>D(x,y,2.6,color,text);
const series=(label:string,points:Point[])=>({label,points});
const vapor=(t:number)=>.6108*Math.exp(17.27*t/(t+237.3));
const feedback=(label:string,value:string):[string,string]=>[label,value];

add('Flash-flood runoff scenario',[
 P('Impervious cover',0,100,1,34,'%'),P('Rainfall intensity',12,100,1,55,'mm/h'),
 P('Soil infiltration capacity',0,70,1,27,'mm/h'),P('Storm duration',15,120,5,65,'min'),
 P('Elapsed time',0,240,1,82,'min')
],String.raw`r_e=f_i r+(1-f_i)\max(0,r-f_c),\quad \tau\dot Q+Q=A r_e`,
 'Send the same storm over a basin with more or less pavement. Runoff excess feeds a linear reservoir, so the outlet responds with a delay and recedes after the rain stops. The synthetic 4 km² basin uses constant infiltration capacity and a fixed 35-minute routing time. It gives discharge, with no inundation prediction.',
 ([pavement,rain,capacity,duration,time],t)=>{
  const pervious=1-pavement/100, excess=rain-pervious*Math.min(rain,capacity), inflow=4*excess/3.6;
  const when=Math.min(240,time+t*6),peak=inflow*(1-Math.exp(-duration/35));
  const runoff=(x:number)=>x<=duration?inflow*(1-Math.exp(-x/35)):peak*Math.exp(-(x-duration)/35);
  const cx=(x:number)=>-.75+1.5*x/240,py=(q:number)=>-.6+q*.74/120;
  const blocks=Array.from({length:12},(_,i)=>{
   const x=-.72+i*.101,built=(i+.5)*100/12<=pavement;
   return box(x,.35,x+.084,.51,built?'#86738a':'#345d53',built?gold:green);
  });
  return {lines:[...blocks,box(cx(0),.19,cx(duration),.25,'#385c7a',blue),
   L([[cx(0),-.6],[cx(240),-.6]],muted),
   L(pts(96,u=>[cx(240*u),py(runoff(240*u))]),cyan,3),
   L([[cx(when),-.60],[cx(when),.26]],muted)],
   dots:[label(-.72,.64,'Basin cover'),label(-.72,.20,'Rain window',blue),
    label(.30,.43,'4 km² outlet',cyan),D(cx(when),py(runoff(when)),4,cyan)],
   handles:[{label:'event clock',parameter:4,at:[cx(time),-.60],min:[cx(0),-.60],max:[cx(240),-.60]}],
   metrics:[M('Rainfall excess',excess,'mm/h'),M('Outlet discharge',runoff(when),'m³/s'),
    M('Peak discharge',peak,'m³/s'),M('Total direct runoff',excess*duration/60*4000,'m³')],
   data:[series('Outlet discharge (m³/s) versus elapsed minutes',pts(120,u=>[240*u,runoff(240*u)])),
    series('Rainfall intensity (mm/h) versus elapsed minutes',[[0,rain],[duration,rain],[duration,0],[240,0]])]};
 });

add('Hadley cell overhaul concept',[
 P('Rising-branch latitude',-18,18,1,6,'°'),P('Northern descending branch',22,40,1,31,'°'),
 P('Southern descending branch',22,40,1,31,'°S'),P('Circulation depth',9,17,.5,14,'km')
],String.raw`\Delta x=R_\oplus\Delta\phi,\quad z=H\sin(\pi s)\quad(0\le s\le1)`,
 'Move the tropical rising branch and compare the two overturning loops. Air converges low in the tropics, rises, moves toward subtropical latitudes aloft, then descends. This is a geometric circulation analogy with prescribed boundaries and no solved winds, moisture, or heating.',
 ([center,north,south,depth],time)=>{
  const x=(lat:number)=>lat*.017,y=(height:number)=>-.47+height*.063;
  const at=(from:number,to:number,u:number):Point=>[x(mix(from,to,(1-Math.cos(tau*u))/2)),
   y(depth*(.04+.90*(1+Math.sin(tau*u))/2))];
  const cells=[{edge:-south,color:violet},{edge:north,color:cyan}];
  const buoys=cells.flatMap(({edge,color})=>Array.from({length:4},(_,i)=>{
   const point=at(center,edge,(.04+i*.25+time*.10)%1);
   return D(...point,3.5,color);
  }));
  return {lines:[box(-.80,-.56,.80,-.48,'#253d59',blue),L([[0,-.47],[0,.65]],muted,1),
    ...cells.map(({edge,color})=>L(pts(65,u=>at(center,edge,u)),color,2.5)),
    ...arrow([x(center),-.39],[x(center),.59],gold)],
   dots:[...buoys,label(x(center)-.07,.66,'Tropical ascent',gold),
    label(x(-south)-.08,-.62,'Southern descent',violet),label(x(north)-.17,-.75,'Northern descent',cyan)],
   handles:[{label:'rising branch latitude',parameter:0,at:[x(center),-.49],min:[x(-18),-.49],max:[x(18),-.49]}],
   metrics:[M('North cell meridional span',(north-center)*111.2,'km'),
    M('South cell meridional span',(center+south)*111.2,'km'),M('Prescribed circulation depth',depth,'km')],
   data:cells.map(({edge},i)=>series((i?'North':'South')+' loop: latitude (°), height (km)',
    pts(65,u=>{const [a,b]=at(center,edge,u);return [a/.017,(b+.47)/.063];})))};
 });

const wavelengths=[10.3,7.3,6.2];
const planck=(lambda:number,temp:number)=>1/Math.expm1(14387.77/(lambda*temp));
const brightness=(lambda:number,intensity:number)=>14387.77/(lambda*Math.log1p(1/intensity));
add('Satellite band brightness temperature',[
 select('Infrared channel',['10.3 µm clean window','7.3 µm lower water vapor','6.2 µm upper water vapor']),
 P('Surface temperature',275,315,1,302,'K'),P('Cloud-top temperature',208,285,1,247,'K'),
 P('Cloud fraction of pixel',0,100,1,45,'%'),P('Water-vapor scale',.25,2,.05,1)
],String.raw`B_\lambda(T_b)=\sum_i w_i B_\lambda(T_i),\quad \sum_i w_i=1`,
 'Switch infrared channels and compare the contributions of the surface, cloud-covered part of the pixel, and atmospheric layers. Brightness temperature is the blackbody temperature that would produce the combined radiance. These illustrative weights and layers do not reproduce instrument retrievals or identify a unique emitting altitude.',
 ([channel,surface,cloud,cloudPct,vaporScale])=>{
  const frac=cloudPct/100;
  const depths=[[.09,.015],[.90,.38],[.62,2.6]][channel].map(d=>d*vaporScale);
  const upper=Math.exp(-depths[1]),lower=Math.exp(-depths[0]);
  const weights=[upper*lower*(1-frac),upper*lower*frac,upper*(1-lower),1-upper],temps=[surface,cloud,275,233];
  const lambda=wavelengths[channel],powers=weights.map((w,i)=>w*planck(lambda,temps[i]));
  const total=powers.reduce((s,p)=>s+p,0),tb=brightness(lambda,total);
  const names=['Surface','Cloud','Lower air','Upper air'],colors=[red,white,green,blue],fills=['#704747','#647697','#34594d','#344d6b'];
  const xx=-.73,xx0=-.07;
  return {lines:[box(xx,-.58,-.24,-.32,fills[0],colors[0]),box(xx,-.32,-.24,-.02,fills[2],colors[2]),
    box(xx,-.02,-.24,.36,fills[3],colors[3]),box(xx,-.24,xx+.49*frac,-.10,fills[1],colors[1]),
    ...arrow([-.49,.33],[-.49,.62],gold),
    ...powers.map((p,i)=>box(xx0,.27-.23*i,xx0+.72*p/total,.37-.23*i,fills[i],colors[i])),
    L([[xx0,-.45],[.65,-.45]],muted)],
   dots:[label(-.73,.66,'Outgoing radiance',gold),...names.map((n,i)=>label(-.05,.44-.23*i,n,colors[i]))],
   metrics:[M('Pixel brightness temperature',tb,'K'),
    M('Surface share of radiance',100*powers[0]/total,'%'),M('Upper-air share of radiance',100*powers[3]/total,'%')],
   data:[series('Radiance fraction by component (0 surface, 1 cloud, 2 lower air, 3 upper air)',powers.map((p,i)=>[i,p/total])),
    series('Layer transmittance weight by component',weights.map((w,i)=>[i,w]))]};
 });

add('Surface temperature inversion',[
 P('Surface temperature',-10,28,1,7,'°C'),P('Temperature rise within inversion',0,16,.2,8,'K'),
 P('Inversion depth',.15,1.25,.05,.45,'km'),P('Parcel displacement',0,2,.02,.46,'km')
],String.raw`T_p(z)=T_s-\Gamma_d z,\quad B\approx g\,\frac{T_p-T_e}{T_e+273.15}`,
 'Lift a dry parcel from the ground through an inversion and compare it with the air at the same altitude. The parcel cools while the inversion warms with height, leaving the parcel negatively buoyant. The simple profile uses constant lapse rates above the inversion and excludes moisture and turbulence.',
 ([surface,rise,depth,z])=>{
  const env=(h:number)=>h<=depth?surface+rise*h/depth:surface+rise-6.5*(h-depth);
  const parcel=(height:number)=>surface-9.8*height;
  const left=(temp:number)=>-.77+(temp+31)*1.52/78, yy=(h:number)=>-.61+.64*h;
  const marker:Point=[left(parcel(z)),yy(z)];
  const b=9.80665*(parcel(z)-env(z))/(env(z)+273.15);
  return {lines:[box(-.77,yy(0),.75,yy(depth),'#28344e'),
    L(pts(80,u=>[left(env(2*u)),yy(2*u)]),gold,3),
    L([[left(surface),yy(0)],[left(parcel(2)),yy(2)]],cyan,2.5),
    L([marker,[left(env(z)),yy(z)]],white,2),L([[.75,yy(0)],[.75,yy(2)]],muted,1)],
   dots:[D(...marker,4,cyan),D(left(env(z)),yy(z),4,gold),
    label(-.69,.70,'Dry parcel',cyan),label(.21,.70,'Environment',gold),label(-.74,yy(depth)+.06,'Inversion cap',gold)],
   handles:[{label:'parcel height',parameter:3,at:[.75,yy(z)],min:[.75,yy(0)],max:[.75,yy(2)]}],
   metrics:[M('Environment at probe',env(z),'°C'),M('Parcel deficit',env(z)-parcel(z),'K'),M('Dry buoyancy',b,'m/s²')],
   data:[series('Environmental temperature (°C) by altitude (km)',pts(80,u=>[2*u,env(2*u)])),
    series('Parcel temperature (°C) by altitude (km)',pts(80,u=>[2*u,parcel(2*u)]))]};
 });

add('Lee wave formation',[
 P('Cross-ridge wind',8,32,1,16,'m/s'),P('Buoyancy frequency',.006,.025,.001,.014,'s⁻¹'),
 P('Terrain wavelength',7,30,1,16,'km'),P('Terrain amplitude',.07,.35,.01,.19,'km')
],String.raw`m^2=\frac{N^2}{U^2}-k^2,\quad k=2\pi/\lambda_x`,
 'Change wind, stability and ridge spacing to see whether a stationary terrain-forced wave propagates upward or decays with height. The small-amplitude two-dimensional model uses a sinusoidal ridge component, uniform wind and constant dry stratification. It excludes trapping, rotors and clouds.',
 ([wind,n,wavelength,amplitude])=>{
  const k=tau/(1000*wavelength),m2=(n/wind)**2-k*k,m=Math.sqrt(Math.abs(m2));
  const terrain=(x:number)=>amplitude*Math.cos(k*x*1000);
  const displacement=(x:number,z:number)=>m2>=0?amplitude*Math.cos(k*x*1000+m*z*1000):terrain(x)*Math.exp(-m*z*1000);
  const X=(x:number)=>-.79+1.58*x/52,Y=(z:number)=>-.59+.23*z;
  const base=pts(110,u=>[X(52*u),Y(terrain(52*u))]);
  return {lines:[area([...base,[.79,-.74],[-.79,-.74]],'#4d493e',gold),
    ...[.5,1.25,2.25,3.35,4.5].map((h,i)=>L(pts(115,u=>[X(52*u),Y(h+displacement(52*u,h))]),i%2?violet:cyan,2)),
    ...arrow([-.74,.63],[-.43,.63],gold)],
   dots:[label(-.73,.72,'Cross-ridge wind',gold),label(.12,.65,m2>=0?'Tilting phase lines':'Decaying response',cyan)],
   metrics:[M('Horizontal wavelength',wavelength,'km'),M('Vertical wavenumber squared',m2*1e6,'km⁻²'),
    feedback('Vertical behavior',m2>=0?'Propagating':'Evanescent'),
    M(m2>=0?'Vertical wavelength':'Amplitude e-folding height',(m2>=0?tau:1)/(1000*Math.max(m,1e-9)),'km')],
   data:[0,1,3].map(h=>series('Displacement (km) at '+h+' km height versus along-flow distance (km)',pts(110,u=>[52*u,displacement(52*u,h)])))};
 });

add('Radar reflectivity and rainfall',[
 P('Small-drop diameter',.5,2.5,.05,1.55,'mm'),P('Large-drop diameter',2.5,5.5,.1,3.7,'mm'),
 P('Large drops as a count fraction',0,45,1,10,'%'),P('Total drop concentration',80,850,10,400,'m⁻³')
],String.raw`Z=\sum_i n_iD_i^6,\quad R=\frac{3.6\times10^{-3}\pi}{6}\sum_i n_iD_i^3v_i`,
 'Change the fraction of large drops in the radar volume. A few large drops can dominate reflectivity because diameter enters to the sixth power, while rainfall depends on water volume times fall speed. This two-size teaching model uses liquid spheres and an approximate still-air fall speed.',
 ([small,large,share,count])=>{
  const density=[count*(1-share/100),count*share/100],diam=[small,large];
  const speed=(d:number)=>Math.max(.1,9.65-10.3*Math.exp(-.6*d));
  const refs=diam.map((d,i)=>density[i]*d**6),rains=diam.map((d,i)=>.0036*Math.PI/6*d**3*speed(d)*density[i]);
  const Z=refs[0]+refs[1], R=rains[0]+rains[1];
  const largeDots=Math.round(share*.36);
  const droplets=Array.from({length:36},(_,i)=>{
   const a=i<largeDots?1:0;
   return D(-.77+((i*17)%37)*.018,-.40+((i*23)%37)*.025,diam[a]*1.7,a?gold:cyan);
  });
  const q1=refs[1]/Z,q2=rains[1]/R;
  return {lines:[box(-.81,-.47,-.09,.58,'#202f4b',muted),
    box(.02,.25,.75,.37,'#28627c',cyan),box(.75-.73*q1,.25,.75,.37,'#826239',gold),
    box(.02,-.11,.75,.01,'#28627c',cyan),box(.75-.73*q2,-.11,.75,.01,'#826239',gold)],
   dots:[...droplets,label(-.77,.67,'Sample volume'),label(.02,.47,'Reflectivity share'),label(.02,.11,'Rainfall share'),
    label(.02,-.28,'Small drops',cyan),label(.02,-.43,'Large drops',gold)],
   metrics:[M('Reflectivity',10*Math.log10(Z),'dBZ'),M('Rainfall rate',R,'mm/h'),
    M('Reflectivity from large class',100*q1,'%'),M('Rainfall from large class',100*q2,'%')],
   data:[series('Reflectivity (mm⁶/m³) by drop diameter (mm)',diam.map((d,i)=>[d,refs[i]])),
    series('Rainfall rate (mm/h) by drop diameter (mm)',diam.map((d,i)=>[d,rains[i]]))]};
 });

function cyclonePath(ridge:number,trough:number,latitude:number){
 const track:Point[]=[[0,latitude]];
 for(let i=0;i<72;i++){
  const [x,y]=track[i],days=i/12;
  const northward=(.35+trough*.31)/(1+Math.exp(-(x+11)/3));
  const north= .7+ridge*.14+northward*Math.exp(-(((days-2.9)/2.2)**2));
  const mixFlow=clamp((y-17)/19,0,.95);
  const east=-3.4-ridge*.25+mixFlow*(11+trough*.9);
  track.push([x+east/12,y+north/12]);
 }
 return track;
}

add('Cyclone track steering concept',[
 P('Subtropical ridge strength',0,10,.1,6,'relative'),P('Poleward steering influence',0,10,.1,6,'relative'),
 P('Starting latitude',9,22,.5,14,'°N'),P('Track time',0,6,.1,3.4,'day')
],String.raw`\dot{\mathbf x}=\mathbf u_{\rm environmental}(\mathbf x,t)`,
 'Shift the balance of westward tropical flow and eastward midlatitude flow. A synthetic vortex drifts with the prescribed environmental winds, so reaching higher latitudes can bend its track back east. The map has no geography and omits storm dynamics, beta drift and operational guidance.',
 ([ridge,trough,latitude,day],time)=>{
  const path=cyclonePath(ridge,trough,latitude),reference=cyclonePath(ridge,0,latitude),u=Math.min(6,day+time*.21)*12;
  const index=Math.min(71,Math.floor(u)),active:Point=[mix(path[index][0],path[index+1][0],u-index),mix(path[index][1],path[index+1][1],u-index)];
  const longitudes=[...path,...reference].map(([x])=>x);
  const maxAbsLongitude=Math.max(29,...longitudes.map(Math.abs));
  const at=([x,y]:Point):Point=>[x*.75/maxAbsLongitude,(y-21)*.032-.06];
  const ridgeContours=[.20,.28,.35].map(d=>L(ring(.27,.10,d,.55),muted,1));
  return {lines:[...ridgeContours,...[-.41,0,.42].map(y=>L([[-.82,y],[.82,y]],muted,1)),
   L(reference.map(at),violet,1),L(path.map(at),cyan,2.8),
   ...arrow([.61,-.47],[.35,-.47],gold),...arrow([-.57,.54],[-.28,.54],blue)],
   dots:[D(...at(active),7,white),D(...at(path[0]),4,gold),label(.19,.12,'Ridge'),label(-.60,.63,'Westerlies',blue),
    label(.27,-.56,'Trade flow',gold),label(-.65,-.72,'Trough-free reference',violet)],
   metrics:[M('Synthetic latitude',active[1],'°N'),M('Relative longitude',active[0],'°'),
    M('Elapsed track time',u/12,'days')],data:[series('Selected track longitude offset (°) and latitude (°N)',path),
     series('Trough-free track longitude offset (°) and latitude (°N)',reference)]};
 });
add('ENSO oscillator analogy',[
 P('Oscillation period',2.5,6,.1,3.8,'yr'),P('Initial warm anomaly',.3,3,.1,1.8,'°C'),
 P('Damping time',2,14,.5,8,'yr'),P('Elapsed time',0,12,.1,2.6,'yr')
],String.raw`\dot T=\omega H-\gamma T,\quad \dot H=-\omega T-\gamma H,\quad \omega=2\pi/P`,
 'Follow the lag between eastern Pacific sea-surface temperature and a scaled equatorial heat-content anomaly. The phase loop shows the discharge and recharge sequence that can reverse the temperature anomaly. This damped two-variable analogy prescribes the period and leaves out seasonal forcing, weather noise and detailed winds.',
 ([period,amplitude,decay,age],time)=>{
  const state=(t:number):Point=>[amplitude*Math.exp(-t/decay)*Math.cos(tau*t/period),-amplitude*Math.exp(-t/decay)*Math.sin(tau*t/period)];
  const now=Math.min(12,age+time*.46),v=state(now);
  const phase=([t,h]:Point):Point=>[-.39+.118*t,.14+.135*h];
  const xx=(a:number)=>.04+.70*a/12, y=(f:number)=>.14+.135*f;
  return {lines:[L([phase([-3.1,0]),phase([3.1,0])],muted,1),L([phase([0,-3.1]),phase([0,3.1])],muted,1),
   L(pts(160,u=>phase(state(12*u))),violet,2.4),
   L([[xx(0),y(0)],[xx(12),y(0)]],muted,1),
   L(pts(160,u=>[xx(12*u),y(state(12*u)[0])]),red,2.4),
   L(pts(160,u=>[xx(12*u),y(state(12*u)[1])]),cyan,2.2),
   L([[xx(now),-.34],[xx(now),.57]],white,1)],
   dots:[D(...phase(v),6,gold),label(-.74,.66,'Recharge phase loop',violet),label(.06,.65,'Temperature',red),label(.06,.53,'Heat content',cyan)],
   handles:[{label:'oscillator clock',parameter:3,at:[xx(age),-.34],min:[xx(0),-.34],max:[xx(12),-.34]}],
   metrics:[M('Eastern temperature anomaly',v[0],'°C'),M('Scaled heat-content anomaly',v[1],'relative units'),
    feedback('Temperature phase',v[0]>.20?'Warm anomaly':v[0]<-.20?'Cool anomaly':'Near neutral')],
   data:[series('Temperature anomaly (°C) by model year',pts(160,u=>[12*u,state(12*u)[0]])),
    series('Scaled heat content by model year',pts(160,u=>[12*u,state(12*u)[1]]))]};
 });

add('Ceilometer backscatter profile',[
 P('Cloud base',.5,2.9,.05,1.6,'km'),P('Cloud extinction',.35,3.5,.05,1.7,'km⁻¹'),
 P('Near-ground aerosol extinction',0,1.15,.05,.25,'km⁻¹'),P('Probe height',.10,4,.05,1.75,'km')
],String.raw`P(z)z^2\propto\beta(z)\exp\left[-2\int_0^z\alpha(z')\,dz'\right]`,
 'Move the cloud base and increase the aerosol layer below it. Compare the backscatter profile before and after two-way attenuation to see why a strong return can hide higher parts of a cloud. This ideal range-corrected instrument uses piecewise optical properties and no multiple scattering, background noise or overlap correction.',
 ([cloud,cloudExt,aerosol,probe],time)=>{
  const thickness=.66,alpha=(z:number)=>.026+aerosol*Math.exp(-z/.48)+(z>=cloud&&z<=cloud+thickness?cloudExt:0);
  const tau=(z:number)=>.026*z+.48*aerosol*(1-Math.exp(-z/.48))+cloudExt*clamp(z-cloud,0,thickness);
  const unattenuated=(z:number)=>alpha(z)/3.6, signal=(z:number)=>unattenuated(z)*Math.exp(-2*tau(z));
  const y=(z:number)=>-.57+1.19*z/4,x=(power:number)=>.02+.68*power;
  const zTravel=.09+.90*((time*.62)%1)*4;
  const levels=[...new Set([...pts(140,u=>[4*u,0]).map(p=>p[0]),cloud-1e-5,cloud,cloud+thickness-1e-5,cloud+thickness+1e-5])].sort((a,b)=>a-b);
  return {lines:[box(-.77,-.64,-.20,-.57,'#4f5862'),box(-.73,y(cloud),-.19,y(cloud+thickness),'#45536e',white),
    box(-.58,y(0),-.38,y(.50),'#625244',gold),L([[-.48,y(0)],[-.48,y(4)]],red,1),
    L(levels.map(z=>[x(unattenuated(z)),y(z)]),muted,2),L(levels.map(z=>[x(signal(z)),y(z)]),cyan,2.7),
    L([[-.71,y(probe)],[.71,y(probe)]],gold,1)],
   dots:[D(-.48,y(zTravel),4,red),D(x(signal(probe)),y(probe),4,cyan),
    label(-.75,.72,'Laser column',red),label(.04,.72,'Return',cyan),label(.04,.57,'Unattenuated profile',white)],
   handles:[{label:'height probe',parameter:3,at:[-.72,y(probe)],min:[-.72,y(.10)],max:[-.72,y(4)]}],
   metrics:[M('True range-corrected backscatter',unattenuated(probe),'normalized'),
    M('Attenuated return',signal(probe),'normalized'),M('Two-way transmission',100*Math.exp(-2*tau(probe)),'%')],
   data:[series('Unattenuated relative backscatter versus height (km)',levels.map(z=>[z,unattenuated(z)])),
    series('Attenuated relative return versus height (km)',levels.map(z=>[z,signal(z)]))]};
 });

function psychrometer(dry:number,rh:number,pressure:number){
 const e=vapor(dry)*rh/100;
 if(rh===100)return dry;
 let lo=-15,hi=dry;
 for(let i=0;i<43;i++){
  const wet=(lo+hi)/2;
  const lhs=vapor(wet)-.000662*pressure*(dry-wet);
  if(lhs<e)lo=wet;else hi=wet;
 }
 return (lo+hi)/2;
}

add('Wet-bulb temperature',[
 P('Air temperature',8,42,.5,30,'°C'),P('Relative humidity',10,100,1,48,'%'),
 P('Air pressure',70,104,.5,100,'kPa')
],String.raw`e=e_s(T_w)-0.000662\,p(T_d-T_w)`,
 'Compare a dry thermometer with a ventilated moist wick at the same air pressure. Evaporation cools the wet bulb until the vapor deficit and sensible heat supply balance. At saturation both readings match. This simplified liquid-water psychrometer uses a fixed ventilation coefficient.',
 ([dry,rh,p])=>{
  const wet=psychrometer(dry,rh,p),y=(t:number)=>-.51+1.12*(t+1)/44;
  const instruments=[{x:-.44,val:dry,col:red,fill:'#864946'},{x:.24,val:wet,col:cyan,fill:'#315e84'}];
  return {lines:[...instruments.flatMap(({x,val,col,fill})=>[
    box(x-.05,-.48,x+.05,.62,'#293950',col),box(x-.031,-.47,x+.031,y(val),fill,col),
    ...[0,10,20,30,40].map(t=>L([[x+.05,y(t)],[x+.12,y(t)]],muted,1))]),
    L([[-.40,y(dry)],[.20,y(dry)]],muted,1),L([[.30,y(wet)],[.30,y(dry)]],gold,2),
    box(.20,-.53,.28,-.50,'#5e8bba',cyan)],
   dots:[D(-.44,-.55,11,red),D(.24,-.55,11,cyan),label(-.65,.72,'Dry bulb',red),label(.12,.72,'Wetted wick',cyan),
    ...[10,20,30,40].map(t=>label(.41,y(t)-.019,t+'°')),label(.31,(y(dry)+y(wet))/2,'Cooling',gold)],
   metrics:[M('Wet-bulb temperature',wet,'°C'),M('Wet-bulb depression',dry-wet,'K'),M('Actual vapor pressure',vapor(dry)*rh/100,'kPa')],
   data:[series('Wet-bulb temperature (°C) by relative humidity (%)',pts(90,u=>[10+90*u,psychrometer(dry,10+90*u,p)]))]};
 });

add('Pressure-gradient acceleration',[
 P('Left minus right pressure',-10,10,.2,4,'hPa'),P('Isobar span',60,400,5,200,'km'),
 P('Air density',.7,1.35,.01,1.13,'kg/m³'),P('Time after release',0,45,1,20,'min')
],String.raw`a_x=-\frac{1}{\rho}\frac{\Delta p}{\Delta x},\quad u=a_xt`,
 'Reverse the pressure difference and watch the parcel accelerate toward lower pressure. Tighter isobar spacing increases acceleration for the same pressure change. This ideal horizontal slice starts from rest and neglects rotation, friction and changes in density.',
 ([difference,span,density,minutes],time)=>{
  const a=difference/(10*span*density),t=Math.min(45,minutes+time*.6)*60, v=a*t;
  const scaled=(x:number)=>.68*Math.tanh(x/52);
  const cursor:Point=[scaled(a*t*t/2000),-.15];
  const pressure=(u:number)=>1010+difference*(.5-u);
  const half=.22+.51*span/400;
  const isobars=pts(5,u=>[-half+2*half*u,pressure(u)]);
  return {lines:[...isobars.map(([x],i)=>L([[x,-.54],[x,.49]],i===0||i===5?gold:muted,1.3)),
    L([[-.77,-.15],[.77,-.15]],muted,1),
    ...(Math.abs(a)>.00001?arrow(cursor,[cursor[0]+.17*Math.sign(a),cursor[1]],cyan):[]),
    L([[-.72,-.65],[.72,-.65]],muted,1)],
   dots:[D(...cursor,6,white),label(-.75,.67,'Pressure / distance'),label(.08,.67,'Released parcel',cyan),
    label(-half,.44,pressure(0).toFixed(1)+' hPa'),label(half-.20,.38,pressure(1).toFixed(1)+' hPa'),
    label(-.67,-.74,'Time after release',white)],
   handles:[{label:'parcel clock',parameter:3,at:[-.72+1.44*minutes/45,-.65],min:[-.72,-.65],max:[.72,-.65]}],
   metrics:[M('Signed acceleration',a,'m/s²'),M('Signed parcel velocity',v,'m/s'),
    M('Displacement from release',a*t*t/2000,'km')],
   data:[series('Velocity (m/s) by minutes since release',pts(90,u=>[45*u,a*2700*u]))]};
 });

function hailHistory(updraft:number,water:number,seed:number,pocket:number){
 const state:{time:number;z:number;r:number}[]=[{time:0,z:3.2,r:seed/2}];
 const dt=3;
 for(let i=0;i<300;i++){
  const past=state[i],z=past.z;
  if(z<=0)break;
  const up=updraft*Math.exp(-(((z-5.7)/2.65)**2));
  const vFall=5.5*Math.sqrt(past.r);
  const liquid=z>3.25&&z<8.3?water*Math.exp(-(((z-pocket)/1.35)**2)):0;
  const dr=.73*liquid*vFall/(4*900);
  const r=Math.max(.12,past.r+dt*(z<3.2?-.004:dr));
  state.push({time:(i+1)*dt,z:Math.max(0,z+(up-vFall)*dt/1000),r});
 }
 return state;
}

add('Hail growth pathways',[
 P('Peak updraft speed',8,49,1,29,'m/s'),P('Supercooled liquid water',.2,4,.1,1.9,'g/m³'),
 P('Initial ice embryo diameter',2,9,.1,4,'mm'),P('Cloud liquid-water peak height',4.2,7.2,.1,5.8,'km'),
 P('Elapsed growth time',0,15,.25,8,'min')
],String.raw`\dot z=w-v_t,\qquad \dot r=\frac{E\,q_l\,v_t}{4\rho_i}`,
 'Track an ice embryo through an updraft and supercooled water layer. Collection increases the radius, and the larger particle falls faster; below the freezing level the example allows melting. This one-dimensional budget prescribes the wind and collection efficiency, with no storm-size or hail-size prediction.',
 ([up,water,seed,pocket,elapsed],time)=>{
  const track=hailHistory(up,water,seed,pocket);
  const now=Math.min(elapsed*60+15*time,track.at(-1)!.time);
  const active=track[Math.min(track.length-1,Math.floor(now/3))];
  const X=(t:number)=>-.72+t/900*1.23,Y=(z:number)=>-.56+z*.136;
  const count=Math.max(1,Math.min(6,Math.floor(active.r/1.5)+1));
  return {lines:[box(-.75,Y(3.25),.53,Y(8.3),'#243a56'),
    box(-.75,Y(pocket-.55),.53,Y(pocket+.55),'#355d70'),
    L([[-.75,Y(3.25)],[.54,Y(3.25)]],white,1),
    L(track.map(p=>[X(p.time),Y(p.z)]),cyan,2.6),
    ...Array.from({length:count},(_,i)=>L(ring(.66,.28,.022+i*.017),i%2?gold:white,1.3))],
   dots:[D(X(active.time),Y(active.z),5,cyan),label(-.73,.68,'Height versus time',cyan),label(-.73,Y(3.25)-.10,'Freezing level'),
    label(.53,.02,'Growth rings',gold),label(-.73,-.69,'Growth clock')],
   handles:[{label:'growth clock',parameter:4,at:[X(elapsed*60),-.58],min:[X(0),-.58],max:[X(900),-.58]}],
   metrics:[M('Current height',active.z,'km'),M('Current particle diameter',active.r*2,'mm'),
    M('Parcel peak altitude',Math.max(...track.map(p=>p.z)),'km')],
   data:[series('Particle height (km) by elapsed seconds',track.map(p=>[p.time,p.z])),
    series('Diameter (mm) by elapsed seconds',track.map(p=>[p.time,p.r*2]))]};
 });

add('Hurricane surface flux budget',[
 P('Ocean skin temperature',23,33,.2,29.4,'°C'),P('Near-surface air temperature',21,33,.2,26.4,'°C'),
 P('Near-surface relative humidity',55,100,1,80,'%'),P('Surface wind',10,63,1,35,'m/s')
],String.raw`Q_s=\rho C_H U c_p(T_s-T_a),\qquad Q_l=\rho C_E U L_v(q_s-q_a)`,
 'Inspect the separate heat and moisture transfers from ocean to air. Increase wind to amplify both transfers, or change the temperature and humidity differences to reverse an individual flux. This bulk budget uses fixed exchange coefficients, density and pressure and gives exchange per square metre, with no storm intensity prediction.',
 ([sea,air,rh,wind])=>{
  const q=(e:number)=>.622*e/(100-.378*e);
  const sh=1.15*.0012*wind*1004*(sea-air),lh=1.15*.0012*wind*2.5e6*(q(.98*vapor(sea))-q(vapor(air)*rh/100));
  const scaled=(flux:number)=>-.02+Math.tanh(flux/1250)*.55;
  const a=-.41,b=.28;
  const fluxes=[{x:a,col:red,v:sh},{x:b,col:cyan,v:lh}];
  return {lines:[box(-.78,-.58,.75,-.03,'#263e59',blue,1),L([[-.78,-.02],[.75,-.02]],white,2.2),
    ...fluxes.flatMap(({x,col,v})=>{const end=scaled(v);
      return Math.abs(end+.02)<.025?[]:arrow([x,-.02],[x,end],col);}),
    ...[-.48,-.30,-.15].map(y=>L(pts(32,u=>[-.74+1.45*u,y+.015*Math.sin(tau*3*u)]),muted,1))],
   dots:[label(-.63,.64,'Sensible heat',red),label(.17,.64,'Latent heat',cyan),
    label(-.64,-.70,'Ocean skin',blue)],
   metrics:[M('Sensible heat flux',sh,'W/m²'),M('Latent heat flux',lh,'W/m²'),
    M('Net upward enthalpy flux',sh+lh,'W/m²')],
   data:[series('Sensible heat flux (W/m²) by wind speed (m/s)',pts(64,u=>[10+53*u,sh*(10+53*u)/wind])),
    series('Latent heat flux (W/m²) by wind speed (m/s)',pts(64,u=>[10+53*u,lh*(10+53*u)/wind]))]};
 });

add('Monsoon thermal contrast',[
 P('Seasonal day',0,364,1,193,'day'),P('Land temperature swing',3,18,.5,12,'K'),
 P('Ocean temperature swing',.4,3,.1,1.6,'K'),P('Land annual mean relative to ocean',-3,5,.2,1.4,'K')
],String.raw`\Delta T=T_L-T_O,\qquad u_{\rm onshore}\propto\Delta T`,
 'Scrub a seasonal cycle and compare the large land temperature swing with the smaller, delayed ocean swing. The direction of the schematic low-level flow reverses when their temperature contrast changes sign. This is a thermal analogy. Real monsoons also depend on circulation, topography, and moisture.',
 ([day,landAmp,oceanAmp,landBias],time)=>{
  const age=(day+time*10)%365,land=(d:number)=>24+landBias+landAmp*Math.cos(tau*(d-195)/365);
  const sea=(d:number)=>24+oceanAmp*Math.cos(tau*(d-237)/365), contrast=land(age)-sea(age);
  const X=(d:number)=>-.74+1.47*d/365,Y=(t:number)=>-.34+.019*(t-24);
  const direction=contrast>=0?1:-1,magnitude=Math.abs(contrast);
  const flow:Frame['lines']=magnitude<.2?[]:[
   ...arrow([-.45*direction,.27],[.51*direction,.27],gold),
   ...arrow([.44*direction,.49],[-.45*direction,.49],muted)];
  return {lines:[box(-.78,.12,0,.21,'#31517a',blue),box(0,.12,.75,.21,'#6d543a',gold),...flow,
    L(pts(96,u=>[X(365*u),Y(land(365*u))]),red,2.7),L(pts(96,u=>[X(365*u),Y(sea(365*u))]),cyan,2.5),
    L([[X(age),-.67],[X(age),.07]],white,1)],
   dots:[D(X(age),Y(land(age)),4,red),D(X(age),Y(sea(age)),4,cyan),label(-.76,.63,'Ocean',cyan),
    label(.34,.63,'Land',red),label(-.76,-.74,'Seasonal temperature cycle')],
   handles:[{label:'seasonal clock',parameter:0,at:[X(day),-.67],min:[X(0),-.67],max:[X(364),-.67]}],
   metrics:[M('Land temperature',land(age),'°C'),M('Ocean temperature',sea(age),'°C'),
    M('Land minus ocean contrast',contrast,'K'),feedback('Low-level tendency',magnitude<.2?'Weak':direction>0?'Onshore':'Offshore')],
   data:[series('Land temperature (°C) by seasonal day',pts(96,u=>[365*u,land(365*u)])),
    series('Ocean temperature (°C) by seasonal day',pts(96,u=>[365*u,sea(365*u)]))]};
 });
