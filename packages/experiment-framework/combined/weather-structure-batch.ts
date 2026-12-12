import {weather} from './water-air';
import {D,L,M,P,S,arrow,cyan,gold,green,lab,model,rad,select,violet,white,type Point,type XYZ} from './tools';

const add=(name:string,...args:Parameters<typeof model>)=>lab(weather,name,model(...args));
const samples=(n:number,at:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>at(i/n));
const polygon=(points:Point[],fill:string,edge=fill,width=1)=>({...L([...points,points[0]],edge,width),fill});
const box=(x0:number,y0:number,x1:number,y1:number,fill:string,edge=fill)=>polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],fill,edge);
const limit=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
const ring=(x:number,y:number,r:number)=>samples(60,u=>[x+r*Math.cos(u*2*Math.PI),y+r*Math.sin(u*2*Math.PI)]);
const shade='#40536a', dark='#203146', hot='#f19669', pale='#bedce5', rain='#7cb8ff';
const earthOmega=7.292115e-5, gravity=9.80665, dryR=287.05;
const freezing=273.15;
const evaporation=(t:number)=>6.112*Math.exp(17.67*t/(t+243.5));
const mixRatio=(p:number,e:number)=>.622*e/(p-e);
const velocityBar=(base:Point,dx:number,dy:number,color:string)=>{
 const end:Point=[base[0]+dx,base[1]+dy], h=Math.hypot(dx,dy);
 return h<.025?[L([base,end],color,2)]:arrow(base,end,color);
};

add('Atmospheric Fronts',[
 select('Front type',['Cold front','Warm front']),P('Hours from surface passage',-8,8,.1,-3,'h'),
 P('Air mass temperature contrast',4,22,1,12,'°C'),P('Translation speed',12,48,1,24,'km/h')
],String.raw`T=T_m+\tfrac{\Delta T}{2}s\tanh[(t-t_0)/\tau]`,
 'Move the front through an observing station. A cold front wedges beneath warm air and gives a relatively quick cooling. A warm front rides over the colder surface air, with a gentler slope and a broader illustrative cloud shield. The geometry and station transition are prescribed, without storm or precipitation prediction.',
 ([mode,clock,contrast,speed],playback)=>{
  const now=limit(clock+playback*.3,-8,8), fx=.68*now/8, base=-.49, fast=mode===0;
  const temp=(hour:number)=>16+contrast*.5*(fast?-1:1)*Math.tanh(hour/(fast?.8:2.4));
  const slope=fast?-.27:.5, upperX=limit(fx+slope,-.89,.89), upperY=base+(.43-base)*(upperX-fx)/slope;
  const border:Point[]=[[fx,base],[upperX,upperY]];
  const cover=Array.from({length:fast?8:18},(_,i)=>{
   const u=(i+.5)/(fast?8:18), c=fast?-.16+.32*u:.04+.54*u;
   return D(fx+c,.04+.30*u+Math.sin(i*4.2)*.032,5+i%3, i%2?pale:white);
  }).filter(d=>Math.abs(d.point[0])<.88);
  const line=L(border,fast?cyan:hot,3);
  const diagram=[box(-.89,base,.89,.49,'#493d42'),fast
    ?polygon([[-.89,base],border[0],border[1],[-.89,.43]],'#24465a')
    :polygon([border[0],[.89,base],[.89,.43],border[1]],'#24465a')];
  const trace=(hour:number):Point=>[.76*hour/8,-.72+.009*(temp(hour)-16)];
  return {lines:[...diagram,line,L([[-.89,base],[.89,base]],white),
   L([[0,base],[0,-.31]],gold,2),L(samples(80,u=>trace(-8+16*u)),hot,2),
   L([[-.76,-.61],[.76,-.61]],shade)],dots:[...cover,D(0,-.31,4,gold,'Station'),
   D(...trace(now),5,white),D(-.8,.61,3,fast?cyan:hot,fast?'Cold air behind front':'Warm air behind front'),
   D(-.8,-.36,3,hot,'Station history below')],
   handles:[{label:'time from the front passage',parameter:1,at:[.76*clock/8,-.82],min:[-.76,-.82],max:[.76,-.82]}],
   metrics:[M('Station temperature',temp(now),'°C'),M('Front displacement from station',now*speed,'km'),
    M('Air mass contrast',contrast,'°C')],data:[S('Station air temperature (°C) by hours after passage',8,temp,-8)]};
 });

add('Sea Breezes',[
 P('Local solar time',6,21,.25,14,'h'),P('Peak land heating above ocean',0,14,.5,9,'°C'),
 P('Boundary layer depth',.35,2,.05,1.1,'km')
],String.raw`\Delta T=\Delta T_{\max}\max[0,\sin(\pi(t-6)/15)],\quad U\propto\sqrt{gH\Delta T/T}`,
 'Follow a daytime coastal circulation with onshore flow near the surface, ascent over warm land and a return current aloft. The afternoon cell weakens as the modeled land–sea temperature contrast fades. A reduced-gravity scaling sizes the flow. It omits background winds, rotation and nighttime land breeze.',
 ([time,peak,depth],playback)=>{
  const hour=limit(time+playback*.24,6,21);
  const delta=(x:number)=>peak*Math.max(0,Math.sin(Math.PI*(x-6)/15));
  const flow=(x:number)=>.35*Math.sqrt(gravity*1000*depth*delta(x)/293);
  const crown=.12+.23*depth, amount=flow(hour), cloud=amount/13, y=-.47;
  const loop=[L([[-.66,-.31],[-.7,.01],[-.62,crown],[.42,crown],[.65,.06],[.68,-.28],[-.66,-.31]],cyan,1)];
  const arrows=amount>.05?[
   ...velocityBar([-.55,-.31],.30+cloud*.28,0,cyan),...velocityBar([.64,-.19],0,.10+cloud*.23,hot),
   ...velocityBar([.42,crown],-.28-cloud*.23,0,white),...velocityBar([-.65,crown-.10],0,-.12-cloud*.20,cyan)]:[];
  return {lines:[box(-.87,y,0,-.25,'#235573'),box(0,y,.87,-.25,'#745d48'),
   L([[0,y],[0,.03]],shade,1),...(amount>.05?loop:[]),...arrows,
   ...[.13,.24,.35,.46,.57].map((x,i)=>L([[x,-.23],[x,-.23+delta(hour)*(.006+i*.002)]],hot,2))],
   dots:[D(-.76,-.52,4,cyan,'Ocean'),D(.12,-.52,4,hot,'Heating land'),D(-.75,.63,3,gold,'Daylight cycle')],
   handles:[{label:'local solar time',parameter:0,at:[-.76+1.52*(time-6)/15,-.72],min:[-.76,-.72],max:[.76,-.72]}],
   metrics:[M('Land minus ocean temperature',delta(hour),'°C'),M('Illustrative onshore speed',amount,'m/s'),
    [ 'Thermal circulation',amount>.05?'Onshore cell':'No daytime forcing' ]],
   data:[S('Surface temperature contrast (°C) by solar hour',21,delta,6),S('Onshore wind (m/s) by solar hour',21,flow,6)]};
 });

add('Orographic Rainfall',[
 P('Ridge height',.5,3,.05,2.1,'km'),P('Incoming relative humidity',25,99,1,77,'%'),
 P('Location along airflow',-30,30,.5,-12,'km')
],String.raw`q_v=\min[q_0,q_s(T,p)],\quad r_{\rm lost}=q_0-q_v`,
 'Push a moist parcel over a mountain and locate the windward condensation zone and the dry lee. A parcel first cools dry adiabatically, then uses an illustrative moist lapse rate above its cloud base. Condensate is removed immediately on ascent. The loss is a water-vapor depletion in grams per kilogram, without cloud dynamics or a surface rainfall rate.',
 ([ridge,humidity,location],playback)=>{
  const initial=19, q0=mixRatio(1013,evaporation(initial)*humidity/100), terrain=(x:number)=>ridge*Math.exp(-.5*(x/10)**2);
  const pressure=(z:number)=>1013*Math.exp(-z/8.3);
  const qsat=(t:number,z:number)=>mixRatio(pressure(z),evaporation(t));
  let lo=0,hi=5;
  for(let i=0;i<32;i++){const z=(lo+hi)/2;if(qsat(initial-9.8*z,z)>q0)lo=z;else hi=z;}
  const base=(lo+hi)/2;
  const ascent=(z:number)=>initial-9.8*Math.min(base,z)-5.8*Math.max(z-base,0);
  const crest=Math.min(q0,qsat(ascent(ridge),ridge));
  const vapor=(x:number)=>x<0?Math.min(q0,qsat(ascent(terrain(x)),terrain(x))):crest;
  const parcel=(x:number)=>x<0?ascent(terrain(x)):ascent(ridge)+9.8*(ridge-terrain(x));
  const x=(d:number)=>d*.026,y=(z:number)=>-.56+z*.27;
  const pos=limit(location+playback*.6,-30,30);
  const surface=samples(80,u=>{const d=60*u-30;return [x(d),y(terrain(d))];});
  const drops=Array.from({length:25},(_,i)=>{
   const d=-29+1.16*i, z=terrain(d), a=q0-vapor(d);
   if(a<.00005)return [];
   return [L([[x(d),y(z)+.18],[x(d)-.016,y(z)+.055]],rain,1.25)];
  }).flat();
  return {lines:[polygon([...surface,[.78,-.65],[-.78,-.65]],'#47634e',green,2),
   L(surface.map(([a,b])=>[a,b+.065]),cyan,2),...drops,...velocityBar([-.78,.32],.24,0,white),
   L([[x(pos),y(terrain(pos))+.065],[x(pos),-.73]],shade)],
   dots:[D(x(pos),y(terrain(pos))+.074,6,gold,'Parcel'),D(-.77,.50,3,cyan,'Moist inflow'),
    D(.29,.27,3,hot,'Dry descending air')],
   handles:[{label:'parcel transect',parameter:2,at:[x(location),-.73],min:[x(-30),-.73],max:[x(30),-.73]}],
   metrics:[M('Cloud base from initial parcel',base,'km'),M('Vapor depleted by crest',1000*(q0-crest),'g/kg'),
    M('Parcel air temperature',parcel(pos),'°C')],
   data:[S('Air temperature (°C) by transect distance (km)',30,parcel,-30),
    S('Condensed vapor loss (g/kg) by transect distance (km)',30,x=>1000*(q0-vapor(x)),-30)]};
 });

add('Coriolis Deflection',[
 P('Latitude',-80,80,1,45,'°'),P('Initial northward speed',5,35,1,20,'m/s'),P('Elapsed time',0,10,.1,5,'h')
],String.raw`f=2\Omega\sin\phi,\quad u=V\sin(ft),\quad v=V\cos(ft)`,
 'Launch an air parcel northward and compare its path with a straight reference. With no other forces, the Coriolis term turns the velocity without changing speed. Northern Hemisphere motion initially turns east, and Southern Hemisphere motion initially turns west. Latitude is held fixed, so the plotted path uses a local f-plane rather than a globe.',
 ([latitude,speed,end],playback)=>{
  const duration=limit(end+playback*.16,0,10), f=2*earthOmega*Math.sin(latitude*rad);
  const xy=(h:number):Point=>{
   const t=h*3600;
   return Math.abs(f)<1e-12?[0,t*speed/1000]:
    [2*speed*Math.sin(f*t/2)**2/f/1000,speed*Math.sin(f*t)/f/1000];
  };
  const scale=.68/(speed*36), at=([a,b]:Point):Point=>[a*scale,b*scale-.16];
  const measured=xy(duration), p=at(measured), t=duration*3600;
  return {lines:[L([[-.78,-.16],[.78,-.16]],shade),L([[0,-.72],[0,.65]],shade),
   L([at([0,0]),at([0,speed*36])],shade,2),L(samples(100,u=>at(xy(u*duration))),cyan,3),
   ...velocityBar(p,.17*Math.sin(f*t),.17*Math.cos(f*t),gold)],
   dots:[D(...p,5,cyan,'Moving parcel'),D(0,-.16,4,white,'Launch'),D(0,.71,3,white,'North'),
    D(-.73,-.26,2,white,'West'),D(.59,-.26,2,white,'East')],
   handles:[{label:'elapsed hours',parameter:2,at:[-.75+.15*end,-.76],min:[-.75,-.76],max:[.75,-.76]}],
   metrics:[M('Coriolis parameter',f,'s⁻¹'),M('Eastward displacement',measured[0],'km'),
    M('Parcel speed',speed,'m/s')],
   data:[S('Eastward distance (km) by elapsed time (h)',10,h=>xy(h)[0]),S('Northward distance (km) by elapsed time (h)',10,h=>xy(h)[1])]};
 });

add('Jet Streams',[
 P('South-to-north temperature drop',8,55,1,32,'K'),P('Jet core latitude',30,63,1,47,'°N'),
 P('Pressure to inspect',180,950,10,290,'hPa')
],String.raw`\Delta u=-\frac{R_d}{f}\frac{\partial T}{\partial y}\ln(p_s/p)`,
 'Increase the poleward temperature contrast and inspect a band of stronger westerlies aloft. The thermal wind relation gives the geostrophic shear. A prescribed taper centers the jet near its tropopause-level core. This Northern Hemisphere latitude–height section uses a fixed-width temperature transition, a fixed reference surface wind, and no day-to-day meanders.',
 ([drop,center,probe])=>{
  const f=2*earthOmega*Math.sin(center*rad), width=780000;
  const u=(lat:number,p:number)=>4+dryR*drop/(2*width*f)*Math.log(1000/p)*Math.exp(-.5*((lat-center)/11)**2)
   *Math.exp(-((Math.log(p/285)/.58)**2)/2);
  const x=(lat:number)=>-.8+1.6*(lat-15)/65,y=(p:number)=>-.62+1.17*Math.log(1000/p)/Math.log(1000/140);
  const colors=['#24354a','#30485d','#365d72','#408191','#63a7a8','#b9cc9b','#ffca81'];
  const plot=Array.from({length:24*13},(_,i)=>{
   const j=i%24,k=Math.floor(i/24),a=15+65*j/24,b=15+65*(j+1)/24;
   const p1=1000*(.14)**(k/13),p2=1000*(.14)**((k+1)/13);
   const color=colors[Math.min(colors.length-1,Math.floor(u((a+b)/2,Math.sqrt(p1*p2))/9))];
   return box(x(a),y(p1),x(b),y(p2),color);
  });
  const slice=u(center,probe);
  return {lines:[...plot,L([[x(center),y(1000)],[x(center),y(140)]],white,1),
   L([[x(15),y(probe)],[x(80),y(probe)]],gold),L([[.89,.48],[.89,-.43]],shade),
   ...velocityBar([x(center)-.20,y(probe)],.24*Math.min(1.5,slice/40),0,white)],
   dots:[D(x(center),y(probe),5,gold),D(-.76,.66,3,cyan,'Latitude × pressure'),D(-.78,-.74,3,hot,'15°N warm'),
    D(.41,-.74,3,cyan,'80°N cold')],
   handles:[{label:'jet pressure level',parameter:2,at:[.89,.48-.91*(probe-180)/770],min:[.89,.48],max:[.89,-.43]}],
   metrics:[M('Westerly speed at probe',slice,'m/s'),M('Coriolis parameter at center',f,'s⁻¹'),
    M('Maximum across section',Math.max(...samples(48,u0=>[u0,u(center,140+860*u0)]).map(p=>p[1])),'m/s')],
   data:[S('Westerly wind (m/s) across latitude (°N)',80,l=>u(l,probe),15),
    S('Centerline wind (m/s) by pressure (hPa)',1000,p=>u(center,p),140)]};
 });

add('Skew-T sounding interpretation',[
 P('Pressure to inspect',320,1000,10,730,'hPa'),P('Surface air temperature',14,36,.5,27,'°C'),
 P('Surface dew-point depression',2,18,.5,7,'°C'),P('Environmental cooling with height',4,9,.1,6.5,'°C/km')
],String.raw`x\propto T+a\ln(p_s/p),\quad y\propto\ln(p_s/p)`,
 'Move up a synthetic sounding to compare the measured temperature, dew point and lifted parcel at one pressure. Read the pressure horizontally and temperature along the slanted isotherms. The parcel changes from dry to fixed moist cooling at an approximate condensation height. This sounding uses an exponential pressure profile and omits virtual-temperature corrections.',
 ([probe,t0,depression,lapse])=>{
  const height=(p:number)=>8.25*Math.log(1000/p), y=(p:number)=>-.59+.91*height(p)/height(270);
  const x=(t:number,p:number)=>-.24+.012*(t+5.5*height(p));
  const lcl=.125*depression,pLcl=1000*Math.exp(-lcl/8.25);
  const env=(p:number)=>t0-lapse*height(p), dew=(p:number)=>env(p)-depression-.58*height(p);
  const parcel=(p:number)=>t0-9.8*Math.min(lcl,height(p))-5.8*Math.max(0,height(p)-lcl);
  const grid=[...[-40,-25,-10,5,20,35].map(t=>L([[limit(x(t,1000),-.93,.93),y(1000)],[limit(x(t,270),-.93,.93),y(270)]],shade)),
   ...[1000,850,700,500,350,270].map(p=>L([[-.83,y(p)],[.79,y(p)]],shade))];
  const projection=(fn:(p:number)=>number)=>samples(70,u=>{const p=1000*Math.pow(.27,u);return [x(fn(p),p),y(p)];}).map(([a,b]):Point=>[limit(a,-.91,.91),b]);
  return {lines:[...grid,L(projection(env),hot,3),L(projection(dew),green,2),L(projection(parcel),gold,2),
   L([[-.82,y(probe)],[.79,y(probe)]],white),L([[.87,.26],[.87,-.59]],shade)],
   dots:[D(x(parcel(pLcl),pLcl),y(pLcl),4,gold,'LCL'),D(limit(x(env(probe),probe),-.91,.91),y(probe),4,hot),
    D(-.8,.64,3,hot,'Air T'),D(-.39,.64,3,green,'Dew point'),D(.14,.64,3,gold,'Parcel'),
    D(-.82,y(500),2,white,'500'),D(-.82,y(850),2,white,'850')],
   handles:[{label:'sounding pressure',parameter:0,at:[.87,.26-.85*(probe-320)/680],min:[.87,.26],max:[.87,-.59]}],
   metrics:[M('Pressure',probe,'hPa'),M('Parcel minus environment',parcel(probe)-env(probe),'K'),
    M('Approximate LCL pressure',pLcl,'hPa')],
   data:[S('Environmental temperature (°C) by pressure (hPa)',1000,env,270),S('Dew point (°C) by pressure (hPa)',1000,dew,270),
    S('Parcel temperature (°C) by pressure (hPa)',1000,parcel,270)]};
 });

add('Supercell shear profile',[
 P('0–6 km bulk shear',0,38,1,24,'m/s'),P('Low-level turning',0,100,1,45,'°'),
 P('Tracer ascent speed',8,32,1,16,'m/s'),P('View azimuth',-65,65,1,26,'°')
],String.raw`\Delta\mathbf V=\mathbf V(6\,\mathrm{km})-\mathbf V(0),\quad d\mathbf r_h/dz=(\mathbf V-\mathbf V_0)/w`,
 'Compare bulk shear and low-level turning in a spatial wind profile. The rising tracer integrates motion relative to the surface wind, so stronger shear separates its upper path from the vertical column. Deep shear and turning can organize rotating storms, but the passive tracer does not simulate a supercell, instability or rotation.',
 ([shear,turn,up,azimuth],playback)=>{
  const wind=(u:number):Point=>[shear*u,-.34*shear*Math.sin(turn*rad)*Math.sin(Math.PI*u)];
  const path=(u:number):Point=>[.5*shear*u*u*6/up,.34*shear*Math.sin(turn*rad)*(Math.cos(Math.PI*u)-1)/Math.PI*6/up];
  const project=([east,north,z]:XYZ):Point=>[-.28+.074*(east*Math.cos(azimuth*rad)+north*Math.sin(azimuth*rad)),
    -.55+.16*z+.028*(north*Math.cos(azimuth*rad)-east*Math.sin(azimuth*rad))];
  const ground=[project([-4,-5,0]),project([12,-5,0]),project([12,5,0]),project([-4,5,0])];
  const get=(u:number)=>project([...path(u),6*u]);
  const arrows=Array.from({length:7},(_,i)=>{const u=i/6,w=wind(u),base=project([0,0,i]),end=project([w[0]*.28,w[1]*.28,i]);
    return velocityBar(base,end[0]-base[0],end[1]-base[1],cyan);}).flat();
  const u=.25+.65*((playback*.10)%1);
  return {lines:[polygon(ground,'#303e4d',shade),L([project([0,0,0]),project([0,0,6])],white),...arrows,
   L(samples(60,get).map(([a,b]):Point=>[limit(a,-.91,.91),limit(b,-.8,.8)]),gold,3)],
   dots:[D(...get(u).map(v=>limit(v,-.86,.86)) as Point,5,gold),D(-.79,.59,3,cyan,'Wind by height'),D(-.79,.49,3,gold,'Parcel path')],
   metrics:[M('0–6 km bulk shear',shear,'m/s'),M('Tracer drift after 6 km ascent',Math.hypot(...path(1)),'km'),
    M('Ascent time',100/up,'min')],
   data:[S('Eastward wind relative to surface (m/s) by altitude (km)',6,z=>wind(z/6)[0]),
    S('Northward wind relative to surface (m/s) by altitude (km)',6,z=>wind(z/6)[1]),
    S('Horizontal tracer displacement (km) by altitude (km)',6,z=>Math.hypot(...path(z/6)))]};
 });

add('Seasonal insolation by latitude',[
 P('Observer latitude',-89,89,1,47,'°'),P('Day of year',1,365,1,172),P('Local solar time',0,24,.25,12,'h')
],String.raw`Q(h)=S_0\max[0,\sin\phi\sin\delta+\cos\phi\cos\delta\cos H]`,
 'Move the observing latitude, scrub the season and compare noon sun angle with the length of the day. The daily curve includes the polar day and polar night cases. Insolation is top-of-atmosphere radiation on a horizontal plane for a circular orbit, excluding air, terrain and clouds.',
 ([latitude,day,clock],playback)=>{
  const shifted=1+((day-1+playback*2)%365),phi=latitude*rad,decl=.4091*Math.sin(2*Math.PI*(shifted-80)/365);
  const A=Math.sin(phi)*Math.sin(decl),B=Math.cos(phi)*Math.cos(decl);
  const h0=Math.acos(limit(-A/B,-1,1)), hours=24*h0/Math.PI, Q=(h:number)=>1361*Math.max(0,A+B*Math.cos(Math.PI*(h-12)/12));
  const avg=1361/Math.PI*(h0*A+B*Math.sin(h0));
  const x=(h:number)=>-.76+1.52*h/24,y=(q:number)=>-.55+.84*q/1361;
  const line=samples(80,u=>[x(u*24),y(Q(u*24))]);
  const sunrise=(24-hours)/2,sunset=24-sunrise;
  return {lines:[box(x(sunrise),y(0),x(sunset),.34,'#3e3c49'),...([0,6,12,18,24].map(h=>L([[x(h),y(0)],[x(h),.34]],shade))),
   L([[-.76,y(0)],[.76,y(0)]],white),polygon([...line,[x(24),y(0)],[x(0),y(0)]],'#71563d',gold,2),
   L([[x(clock),y(0)],[x(clock),.34]],white)],
   dots:[D(x(clock),y(Q(clock)),5,gold,'Sun at selected hour'),D(-.75,.63,3,white,'Daylight and solar flux'),
    D(-.75,-.66,2,white,'00'),D(-.04,-.66,2,white,'12'),D(.66,-.66,2,white,'24')],
   handles:[{label:'solar hour',parameter:2,at:[x(clock),y(0)],min:[x(0),y(0)],max:[x(24),y(0)]}],
   metrics:[M('Daylight length',hours,'h'),M('Instantaneous horizontal insolation',Q(clock),'W/m²'),
    M('24-hour mean insolation',Math.max(0,avg),'W/m²'),M('Solar declination',decl/rad,'°')],
   data:[S('Top-of-atmosphere horizontal irradiance (W/m²) by local solar time (h)',24,Q)]};
 });

add('Gradient wind curvature',[
 select('Northern Hemisphere pressure system',['Low (cyclonic)','High (anticyclonic)']),
 P('Isobar radius',150,1500,10,560,'km'),P('Geostrophic reference speed',5,50,1,22,'m/s'),P('Latitude',25,70,1,48,'°N')
],String.raw`v_g=v+v^2/(fR)\ \text{(low)},\qquad v_g=v-v^2/(fR)\ \text{(high)}`,
 'Tighten the curve around a low or high and compare the balanced wind with the straight-isobar geostrophic reference. Curvature slows the cyclic wind around the low and speeds the ordinary branch around the high. With a strong pressure gradient around a tight high, that steady branch can disappear. Friction and changing curvature are omitted.',
 ([mode,radius,vg,latitude])=>{
  const f=2*earthOmega*Math.sin(latitude*rad), fr=f*radius*1000, d=1+(mode?-1:1)*4*vg/fr;
  const wind=(r:number)=>{const k=f*r*1000,disc=1+(mode?-1:1)*4*vg/k;return disc<0?0:2*vg/(1+Math.sqrt(disc));};
  const speed=wind(radius), z=.17+.36*(radius-150)/1350, center:Point=[-.26,.015], x=center[0]+z;
  const arrows=[...velocityBar([x,.015],0,(mode?-1:1)*.22,cyan),
   ...velocityBar([.48,.14],.24*(mode?1:-1),0,hot),...velocityBar([.48,-.07],.24*(mode?-1:1),0,gold)];
  const lower=mode?Math.max(150,4*vg/f/1000):150;
  return {lines:[...[.93,1,1.12].map((k,i)=>L(ring(...center,z*k),i===1?cyan:shade,i===1?2:1)),
   L([center,[x,.015]],shade),...arrows],
   dots:[D(...center,5,white,mode?'High':'Low'),D(x,.015,4,cyan),D(.38,.27,3,hot,'Pressure force'),
    D(.38,-.26,3,gold,'Coriolis force'),D(-.78,.63,3,cyan,'Curved isobars')],
   handles:[{label:'isobar radius',parameter:1,at:[x,.015],min:[center[0]+.17,.015],max:[center[0]+.53,.015]}],
   metrics:[M('Geostrophic reference',vg,'m/s'),['Gradient wind',d<0?'No steady ordinary branch':M('',speed,'m/s')[1]],
    mode?M('Minimum radius for ordinary high branch',4*vg/f/1000,'km'):M('Required centripetal acceleration',speed*speed/(radius*1000),'m/s²')],
   data:[S('Balanced gradient wind (m/s) by isobar radius (km) within valid branch',Math.max(1500,lower+1),wind,lower)]};
 });

export function iceHabit(temperature:number,supersat:number){
 const column=(temperature< -3&&temperature>=-8)||temperature< -23;
 const dendrite=!column&&temperature< -11&&temperature> -20&&supersat>=11;
 return dendrite?2:column?1:0;
}

add('Ice crystal growth regimes',[
 P('Temperature',-30,-1,1,-15,'°C'),P('Supersaturation over ice',1,22,1,16,'%'),P('View tilt',0,72,1,32,'°')
],String.raw`S_i=100(e/e_{si}-1),\quad \mathrm{habit}\approx h(T,S_i)`,
 'Move the chamber across the temperature and ice-supersaturation map. The rotation reveals the thin plate or elongated column, while abundant vapor near −15 °C favors branching in this coarse habit diagram. The envelopes illustrate common tendencies. Crystal history, liquid water and detailed growth kinetics are omitted.',
 ([temperature,saturation,tilt])=>{
  const habit=iceHabit(temperature,saturation), names=['Plate','Column','Dendrite'], colors=['#527e9a','#77679c','#a789ba'];
  const x=(t:number)=>-.83+.62*(t+30)/29,y=(s:number)=>-.47+.96*(s-1)/21;
  const tiles=Array.from({length:18*12},(_,i)=>{
   const col=i%18,row=Math.floor(i/18), t=-30+29*col/18,s=1+21*row/12;
   const fill=colors[iceHabit(t+29/36,s+21/24)];
   return box(x(t),y(s),x(t+29/18),y(s+21/12),fill);
  });
  const angle=tilt*rad, r=habit===1?.19:.29, h=habit===1?.27:.045;
  const projected=(x:number,y:number,z:number):Point=>[.40+x,.04+y*Math.cos(angle)+z*Math.sin(angle)];
  const hex=(z:number)=>Array.from({length:6},(_,i)=>projected(r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3),z));
  const high=hex(h),low=hex(-h);
  const sides=high.map((v,i)=>L([v,low[i]],cyan));
  const arms=Array.from({length:6},(_,i)=>{
   const a=Math.PI*i/3, point=(length:number,b=0)=>projected(length*Math.cos(a)-b*Math.sin(a),length*Math.sin(a)+b*Math.cos(a),0);
   return [L([point(0),point(.34)],pale,2),...Array.from({length:4},(_,n)=>n+1).flatMap(n=>{
    const d=.06+n*.048;
    return [-1,1].map(sign=>L([point(d),point(d+.055,sign*.064)],cyan));
   })];
  }).flat();
  const crystal=habit===2?arms:[polygon(low,'#365572',cyan),...sides,polygon(high,'#537594',pale,2)];
  return {lines:[...tiles,...crystal,L([[x(temperature),y(1)],[x(temperature),y(22)]],white),L([[x(-30),y(saturation)],[x(-1),y(saturation)]],white)],
   dots:[D(x(temperature),y(saturation),5,gold),D(-.81,.65,3,white,'Habit map'),D(-.8,-.61,3,white,'−30 to −1 °C'),
    D(.15,.65,3,white,'Projected crystal'),D(.16,-.58,3,cyan,names[habit])],
   handles:[{label:'growth temperature',parameter:0,at:[x(temperature),y(1)],min:[x(-30),y(1)],max:[x(-1),y(1)]},
    {label:'ice supersaturation',parameter:1,at:[x(-1),y(saturation)],min:[x(-1),y(1)],max:[x(-1),y(22)]}],
   metrics:[['Preferred illustrative habit',names[habit]],M('Growth temperature',temperature,'°C'),M('Ice supersaturation',saturation,'%')],
   data:[S('Habit index (0 plate, 1 column, 2 dendrite) by temperature (°C)',-1,t=>iceHabit(t,saturation),-30)]};
 });

add('Storm-relative hodograph',[
 P('Storm motion eastward',-2,32,.5,14,'m/s'),P('Storm motion northward',-22,17,.5,-5,'m/s'),
 P('Low-level curvature',-14,14,.5,8,'m/s'),P('Top of integrated layer',.5,3,.1,2.6,'km')
],String.raw`\mathrm{SRH}=\int_0^H[(v-c_v)\,du-(u-c_u)\,dv]`,
 'Move the storm vector beside the same environmental wind profile. The storm-relative winds run from that moving origin to the hodograph. The shaded signed-area construction gives storm-relative helicity for the selected layer. Its magnitude depends on geometry and storm motion. This is a synthetic profile and helicity is not a storm forecast.',
 ([east,north,bend,top])=>{
  const wind=(z:number):Point=>[4+8*z,-4+4.8*z+bend*Math.sin(Math.PI*z/3)];
  const x=(u:number)=>-.76+1.5*(u+3)/37,y=(v:number)=>-.60+1.13*(v+23)/45;
  const project=([u,v]:Point):Point=>[x(u),y(v)], s=project([east,north]);
  const edge=samples(50,t=>wind(t*top)), total=samples(55,t=>project(wind(t*3)));
  let srh=0;
  for(let i=1;i<edge.length;i++){const a=edge[i-1],b=edge[i];srh+=(b[0]-east)*(a[1]-north)-(a[0]-east)*(b[1]-north);}
  const vertices=edge.map(project);
  return {lines:[...[0,8,16,24,32].map(u=>L([[x(u),y(-23)],[x(u),y(22)]],shade)),
   ...[-20,-10,0,10,20].map(v=>L([[x(-3),y(v)],[x(34),y(v)]],shade)),
   polygon([s,...vertices],srh>=0?'#47546e':'#614758',violet),L(total,cyan,2),L(vertices,white,3),
   L([s,project(wind(0))],gold,2),L([s,project(wind(top))],gold,2)],
   dots:[D(...s,5,gold,'Storm origin'),D(...project(wind(0)),4,white,'Surface'),D(...project(wind(top)),4,cyan,'Layer top'),
    D(-.76,.66,3,cyan,'Wind endpoints'),D(-.73,-.73,3,white,'Eastward (m/s) →')],
   handles:[{label:'storm eastward motion',parameter:0,at:[s[0],-.61],min:[x(-2),-.61],max:[x(32),-.61]},
    {label:'storm northward motion',parameter:1,at:[.77,s[1]],min:[.77,y(-22)],max:[.77,y(17)]}],
   metrics:[M('Layer-integrated SRH',srh,'m²/s²'),M('Surface storm-relative speed',Math.hypot(4-east,-4-north),'m/s'),M('Integrated depth',top,'km')],
   data:[S('Eastward storm-relative wind (m/s) by height (km)',3,z=>wind(z)[0]-east),
    S('Northward storm-relative wind (m/s) by height (km)',3,z=>wind(z)[1]-north)]};
 });

add('Energy balance feedback',[
 P('Applied radiative forcing',0,8,.1,3.7,'W/m²'),P('Net radiative restoring strength',.55,3.25,.05,1.15,'W/m²/K'),
 P('Effective heat capacity',4,24,.5,11,'W·yr/m²/K'),P('Years since forcing',0,60,1,24,'yr')
],String.raw`C\,dT/dt=F-\lambda T,\quad T(t)=\frac{F}{\lambda}(1-e^{-\lambda t/C})`,
 'Apply a forcing step and compare energy entering with the extra energy leaving as the surface warms. A smaller net restoring strength yields a warmer equilibrium. Heat capacity delays the approach. The single-reservoir model uses a constant aggregate feedback and has no regional structure or deep-ocean exchange.',
 ([forcing,feedback,capacity,clock],playback)=>{
  const time=limit(clock+playback,0,60), equilibrium=forcing/feedback;
  const T=(t:number)=>-Math.expm1(-feedback*t/capacity)*equilibrium;
  const reference=(t:number)=>-Math.expm1(-2.9*t/capacity)*forcing/2.9;
  const now=T(time), outgoing=feedback*now,max=Math.max(1,equilibrium);
  const x=(t:number)=>-.8+1.6*t/60,y=(v:number)=>-.58+.57*v/max;
  const incoming=L([[-.75,.41],[-.75+.118*forcing,.41]],hot,9);
  const loss=L([[-.75,.22],[-.75+.118*outgoing,.22]],cyan,9);
  return {lines:[incoming,loss,L([[-.8,y(equilibrium)],[.8,y(equilibrium)]],shade),L([[-.8,y(0)],[.8,y(0)]],shade),
   L(samples(65,u=>[x(60*u),y(T(60*u))]),gold,3),L(samples(65,u=>[x(60*u),y(reference(60*u))]),white,1)],
   dots:[D(-.76,.56,3,hot,'Applied forcing'),D(-.76,.33,3,cyan,'Restoring loss'),D(x(time),y(now),5,gold),
    D(-.75,-.72,3,white,'0 yr'),D(.58,-.72,3,white,'60 yr')],
   handles:[{label:'years of adjustment',parameter:3,at:[x(clock),y(0)],min:[x(0),y(0)],max:[x(60),y(0)]}],
   metrics:[M('Surface temperature change',now,'K'),M('Energy imbalance',forcing-outgoing,'W/m²'),M('Equilibrium temperature change',equilibrium,'K')],
   data:[S('Temperature response (K) by year',60,T),S('Reference restoring strength of 2.9 (K) by year',60,reference),
    S('Energy imbalance (W/m²) by year',60,t=>forcing-feedback*T(t))]};
 });

add('Temperature shelter bias',[
 P('Solar irradiance',0,1000,10,730,'W/m²'),P('Wind across instrument',.2,8,.1,1.2,'m/s'),
 select('Test housing',['Bare sensor','Passive shield','Aspirated shield'],1),P('True air temperature',-10,40,.5,24,'°C')
],String.raw`C\,d(T_s-T_a)/dt=\alpha_{\mathrm{eff}}I-h(U)(T_s-T_a)`,
 'Compare a shaded reference with sensors that receive different amounts of solar heating. A radiation shield reduces incident energy, and aspiration adds airflow that removes heat. The simple lumped sensor model uses illustrative heat-transfer coefficients and omits longwave imbalance, wetting and mounting errors.',
 ([irr,wind,mode,air],playback)=>{
  const share=[.67,.13,.05],base=[.55,1,3.1], h=(v:number,m:number)=>8+12*Math.sqrt(v+base[m]);
  const bias=(v:number,m:number,t:number)=>share[m]*irr/h(v,m)*(-Math.expm1(-h(v,m)*t/55));
  const seconds=13+playback*4, values=share.map((_,i)=>bias(wind,i,seconds));
  const columns=[-.60,0,.60], colors=[hot,cyan,green];
  const lines=columns.flatMap((x,i)=>{
   const stem=limit((air+12+values[i])/95,0,1)*.73;
   return [box(x-.052,-.40,x+.052,.39,dark,i===mode?gold:white),box(x-.032,-.39,x+.032,-.39+stem,colors[i]),
    ...Array.from({length:i===0?0:4},(_,k)=>L([[x-.22,.46-k*.071],[x+.22,.46-k*.071]],i===2?cyan:shade,2))];
  });
  return {lines:[...lines,...velocityBar([-.80,.63],.09+.034*wind,0,cyan),
   ...Array.from({length:4},(_,i)=>L([[.54+i*.045,.67],[.38+i*.045,.52]],irr?gold:shade,1))],
   dots:[...columns.map((x,i)=>D(x,-.36,6,colors[i])),D(-.72,-.56,3,hot,'Bare'),D(-.14,-.56,3,cyan,'Passive'),
    D(.42,-.56,3,green,'Aspirated')],
   handles:[{label:'airflow across instruments',parameter:1,at:[-.73+1.46*(wind-.2)/7.8,-.73],min:[-.73,-.73],max:[.73,-.73]}],
   metrics:[M('True reference temperature',air,'°C'),M('Selected sensor reading',air+values[mode],'°C'),
    M('Selected solar bias',values[mode],'K')],
   data:share.map((_,i)=>S(['Bare bias','Passive shield bias','Aspirated shield bias'][i]+' (K) by wind (m/s)',8,v=>bias(v,i,seconds),.2))};
 });

function thetaEquivalent(t:number,td:number,p:number){
 const T=t+freezing,Td=td+freezing,e=evaporation(td),r=mixRatio(p,e);
 const tl=56+1/(1/(Td-56)+Math.log(T/Td)/800);
 const dry=T*(1000/p)**.2854;
 const liquid=T*(1000/(p-e))**.2854*(T/tl)**(.28*r);
 return {dry, equivalent:liquid*Math.exp((3036/tl-1.78)*r*(1+.448*r)), mixing:1000*r,tl};
}

add('Equivalent potential temperature',[
 P('Measured air temperature',3,37,.5,25,'°C'),P('Dew-point depression',.5,25,.5,9,'°C'),
 P('Parcel pressure',650,1040,5,925,'hPa')
],String.raw`T_L=56+[1/(T_d-56)+\ln(T/T_d)/800]^{-1},\quad \theta_e\approx\theta_{DL}\exp[(3036/T_L-1.78)r(1+0.448r)]`,
 'Compare measured parcel temperature, dry potential temperature and the equivalent potential temperature that accounts for latent warming from vapor. Move dew point while holding measured temperature and pressure fixed to separate the moisture effect from compression. The calculation uses Bolton’s empirical liquid-water pseudoadiabatic formulation.',
 ([t,depression,p])=>{
  const current=thetaEquivalent(t,t-depression,p),vals=[t+freezing,current.dry,current.equivalent];
  const low=Math.min(...vals,270)-5, high=Math.max(current.equivalent,325)+12;
  const x=(n:number)=>-.69+1.43*(n-low)/(high-low), top=[.44,.11,-.22], colors=[cyan,white,hot];
  const stems=vals.flatMap((n,i)=>[L([[x(low),top[i]],[x(high),top[i]]],shade,2),L([[x(low),top[i]],[x(n),top[i]]],colors[i],9)]);
  const via=L([[x(vals[0]),top[0]],[x(vals[1]),top[1]],[x(vals[2]),top[2]]],gold,2);
  return {lines:[...stems,via],dots:[...vals.map((n,i)=>D(x(n),top[i],5,colors[i],M('',n,'K')[1])),
   D(-.73,.57,3,cyan,'Measured'),D(-.73,.24,3,white,'Dry reference at 1000 hPa'),
   D(-.73,-.08,3,hot,'Moist reference at 1000 hPa'),D(-.73,-.56,3,gold,'Increase moisture →')],
   handles:[{label:'dew-point depression',parameter:1,at:[.74-1.43*(depression-.5)/24.5,-.68],min:[.74,-.68],max:[-.69,-.68]}],
   metrics:[M('Dry potential temperature',current.dry,'K'),M('Equivalent potential temperature',current.equivalent,'K'),
    M('Water-vapor mixing ratio',current.mixing,'g/kg'),M('LCL temperature',current.tl-freezing,'°C')],
   data:[S('Equivalent potential temperature (K) by dew point (°C)',t-.5,td=>thetaEquivalent(t,td,p).equivalent,t-25)]};
 });
