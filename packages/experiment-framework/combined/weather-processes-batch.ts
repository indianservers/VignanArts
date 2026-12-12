import {weather} from './water-air';
import {rankineVelocity,tornadoDuration,tornadoParticle} from './weather-vortex-geometry';
import {cyan,D,gold,L,lab,M,model,P,rad,S,select,violet,white,type Frame,type Point} from './tools';

const add=(name:string,...args:Parameters<typeof model>)=>lab(weather,name,model(...args));
const tau=2*Math.PI,g=9.80665;
const guide='#526687',deep='#233951',warm='#f79673',cool='#7fafff',mint='#79d9b1';
const sample=(f:(u:number)=>Point,n=80)=>Array.from({length:n+1},(_,i)=>f(i/n));
const clip=(x:number,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const lerp=(a:number,b:number,f:number)=>a+(b-a)*f;
const frac=(x:number)=>x-Math.floor(x);
const filled=(points:Point[],fill:string,color=fill,width=1)=>({...L([...points,points[0]],color,width),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>filled([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,edge);
const circle=(x:number,y:number,r:number)=>sample(f=>[x+r*Math.cos(tau*f),y+r*Math.sin(tau*f)],45);
function pointer(a:Point,b:Point,color:string,head=.044,width=2){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
 if(Math.hypot(b[0]-a[0],b[1]-a[1])<.007)return [];
 const h=Math.min(head,Math.hypot(b[0]-a[0],b[1]-a[1])*.36);
 return [L([a,b],color,width),L([[b[0]-h*Math.cos(angle-.55),b[1]-h*Math.sin(angle-.55)],b,
  [b[0]-h*Math.cos(angle+.55),b[1]-h*Math.sin(angle+.55)]],color,width)];
}
const rows=(...series:NonNullable<Frame['data']>)=>series;
function rule(label:string,parameter:number,at:Point,min:Point,max:Point){
 return {label,parameter,at,min,max};
}

add('Ekman wind turning',[
 P('Probe height',5,1800,5,315,'m'),P('Latitude magnitude',15,75,1,45,'°'),
 P('Eddy viscosity',2,65,1,13,'m²/s'),select('Hemisphere',['Northern','Southern']),
 P('Geostrophic wind',5,32,1,16,'m/s')
],String.raw`u/U_g=1-e^{-z/\delta}\cos(z/\delta),\quad v/U_g=\mathrm{sgn}(f)e^{-z/\delta}\sin(z/\delta),\quad \delta=\sqrt{2K_m/|f|}`,
 'Move upward through a frictional atmospheric boundary layer. Near the surface the wind crosses the isobars, then turns toward the geostrophic direction as friction weakens with height. Flip hemisphere to mirror the turning. This steady Ekman solution assumes constant eddy viscosity and a flat, no-slip boundary.',
 ([height,lat,viscosity,hemisphere,geo])=>{
  const side=hemisphere?-1:1,coriolis=2*7.292115e-5*Math.sin(lat*rad),depth=Math.sqrt(2*viscosity/coriolis);
  const velocity=(z:number):Point=>{
   const angle=z/depth,decay=Math.exp(-angle);
   return [geo*(1-decay*Math.cos(angle)),side*geo*decay*Math.sin(angle)];
  };
  const left=(u:number,v:number):Point=>[-.76+.74*u/geo,.06+1.45*v/geo];
  const points=sample(f=>left(...velocity(1800*f)));
  const [u,v]=velocity(height),selected=left(u,v);
  const z=(value:number)=>-.62+1.18*value/1800;
  const winds=[90,370,680,1010,1430,1760].map(h=>({h,v:velocity(h)}));
  return {lines:[L([left(0,0),left(geo*1.15,0)],guide),L(points,cyan,2.5),L([[.24,-.65],[.24,.62]],guide),
   ...winds.flatMap(w=>pointer([.24,z(w.h)],[.24+.45*w.v[0]/geo,z(w.h)+.28*w.v[1]/geo],w.h<680?gold:cyan)),
   ...pointer([.24,z(height)],[.24+.45*u/geo,z(height)+.28*v/geo],white,.052)],
   dots:[D(-.72,.69,3,cyan,'Wind-tip path'),D(.24,.70,3,white,'Height stack'),D(...left(geo,0),3,gold,'Geostrophic'),
    D(...selected,5,white),D(.73,z(height),4,gold)],
   handles:[rule('the height probe',0,[.73,z(height)],[.73,z(5)],[.73,z(1800)])],
   metrics:[M('Wind speed',Math.hypot(u,v),'m/s'),M('Cross-isobar angle',Math.atan2(v,u)/rad,'°'),M('Ekman e-folding depth',depth,'m')],
   data:rows(S('Eastward wind (m/s) by height (m)',1800,h=>velocity(h)[0]),S('Northward wind (m/s) by height (m)',1800,h=>velocity(h)[1]))};
 });

add('Sea-level weather maps',[
 P('Low-center pressure pull',8,42,1,26,'hPa'),P('High-center pressure push',4,20,1,14,'hPa'),
 P('Probe easting',-600,600,10,-110,'km'),P('Probe northing',-600,600,10,170,'km')
],String.raw`p=1014+A_H e^{-R_H^2/s_H^2}-A_L e^{-R_L^2/s_L^2},\quad \mathbf{v}_g=\frac{\hat{\mathbf{k}}\times\nabla p}{\rho f}`,
 'Move the station across pressure contours. Closely spaced contours correspond to a larger pressure gradient, while the geostrophic wind arrow runs along the isobars. Low and high centers are synthetic. The wind omits curvature and surface friction, with constant density and Coriolis parameter.',
 ([low,high,ex,ny])=>{
  const hx=.38,hy=-.31,lx=-.37,ly=.24,hscale=.32,lscale=.24;
  const strength=(x:number,y:number,px:number,py:number,k:number)=>Math.exp(-((x-px)**2+(y-py)**2)/k);
  const pressure=(x:number,y:number)=>1014+high*strength(x,y,hx,hy,hscale)-low*strength(x,y,lx,ly,lscale);
  const derivatives=(x:number,y:number):Point=>{
   const hi=high*strength(x,y,hx,hy,hscale),lo=low*strength(x,y,lx,ly,lscale);
   return [-2*(x-hx)*hi/hscale+2*(x-lx)*lo/lscale,-2*(y-hy)*hi/hscale+2*(y-ly)*lo/lscale];
  };
  const frame=(x:number,y:number):Point=>[x*.76,y*.62];
  const station=frame(ex/600,ny/600);
  const contour=(level:number)=>{
   const n=22,lines=[];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x0=-1+i*2/n,y0=-1+j*2/n,x1=x0+2/n,y1=y0+2/n;
    const cell:Point[]=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
    const z=cell.map(([x,y])=>pressure(x,y)-level);
    const cuts:Point[]=[];
    for(let e=0;e<4;e++){
     const b=(e+1)%4;
     if((z[e]<0)===(z[b]<0))continue;
     const f=z[e]/(z[e]-z[b]);
     cuts.push(frame(lerp(cell[e][0],cell[b][0],f),lerp(cell[e][1],cell[b][1],f)));
    }
    for(let c=1;c<cuts.length;c+=2)lines.push(L([cuts[c-1],cuts[c]],level<1014?cool:mint,level%8===0?1.65:.96));
   }
   return lines;
  };
  const [dx,dy]=derivatives(ex/600,ny/600);
  const speedFactor=100/(600000*1.2*1.03e-4),speed=Math.hypot(dx,dy)*speedFactor;
  const arrowEnd:Point=[station[0]-dy*speedFactor*.004,station[1]+dx*speedFactor*.004];
  return {lines:[box(-.76,-.62,1.52,1.24,'#22324a',guide),
   ...Array.from({length:17},(_,i)=>964+4*i).flatMap(contour),L([[-.76,station[1]],[.76,station[1]]],guide,1),
   ...pointer(station,arrowEnd,gold,.05)],
   dots:[D(...frame(lx,ly),6,cool,'L'),D(...frame(hx,hy),6,mint,'H'),D(...station,4,white),
    D(-.74,.70,3,cool,'Lower pressure'),D(.05,.70,3,mint,'Higher pressure'),D(-.72,-.71,3,gold,'Geostrophic wind')],
   handles:[rule('the weather station easting',2,station,frame(-1,ny/600),frame(1,ny/600))],
   metrics:[M('Sea-level pressure at probe',pressure(ex/600,ny/600),'hPa'),M('Local pressure gradient',Math.hypot(dx,dy)/6,'hPa/100 km'),
    M('Ideal geostrophic wind speed',speed,'m/s')],
   data:rows(S('Sea-level pressure (hPa) across the selected northing (easting km)',600,e=>pressure(e/600,ny/600),-600))};
 });

add('Convective inhibition',[
 P('Cap strength',1,9,.25,4.5,'K'),P('Cap depth',.5,3,.1,1.6,'km'),
 P('Supplied mechanical lift work',0,420,5,95,'J/kg')
],String.raw`\mathrm{CIN}=-\int_{0}^{\mathrm{LFC}}\min(B,0)\,dz,\qquad B=g(T_{vp}-T_{ve})/T_{ve}`,
 'Lift a parcel against a warm cap. The negative buoyancy below free convection removes energy from the lifted parcel. Increase the lift work until the parcel clears the energy barrier. This parcel has a prescribed virtual-temperature difference and the work comparison ignores entrainment, drag, and the details of the lifting mechanism.',
 ([strength,depth,work])=>{
  const env=(z:number)=>300-6.2*z;
  const offset=(z:number)=>z<depth?-strength*Math.sin(Math.PI*z/depth)**.85:2.5*Math.sin(Math.PI*(z-depth)/(5-depth));
  const b=(z:number)=>g*offset(z)/env(z);
  const need=(z:number)=>-1000*integral(b,0,clip(z,0,depth));
  const cin=need(depth),ratio=work/cin;
  let lo=0,hi=depth;
  if(ratio<1){for(let i=0;i<19;i++){const mid=(lo+hi)*.5;if(need(mid)<=work)lo=mid;else hi=mid;}}
  else lo=Math.min(5,depth+.7+(ratio-1)*.32);
  const x=(d:number)=>-.29+.052*d,y=(z:number)=>-.62+1.14*z/5;
  const loss=sample(f=>{const z=f*depth;return [x(offset(z)),y(z)];});
  const plot=sample(f=>{const z=f*5;return [x(offset(z)),y(z)];});
  const scale=Math.max(450,cin),bar=(energy:number)=>.46*energy/scale;
  const tip=(energy:number,yy:number):Point=>[.23+bar(energy),yy];
  return {lines:[L([[x(0),y(0)],[x(0),y(5)]],cyan,1),
   filled([[x(0),y(0)],...loss,[x(0),y(depth)]],'#5a3b5c',violet,2),L(plot,white,2.35),
   L([[x(offset(lo)),y(lo)],[x(0)+.14,y(lo)]],gold,1),L([[.23,-.09],[.69,-.09]],guide),
   L([[.23,.29],tip(cin,.29)],violet,6),L([[.23,-.09],tip(work,-.09)],gold,6)],
   dots:[D(-.76,.68,3,white,'Capped parcel'),D(-.76,y(depth),3,violet,'Cap top'),D(x(offset(lo)),y(lo),5,gold),
    D(.22,.49,3,violet,'Barrier work'),D(.22,.07,3,gold,'Supplied work')],
   handles:[rule('the supplied lift work',2,tip(work,-.09),tip(0,-.09),tip(420,-.09))],
   metrics:[M('Magnitude of convective inhibition',cin,'J/kg'),M('Parcel reaches height',lo,'km'),
    ['Parcel result',ratio<1?'Stops below cap top':'Clears cap top']],
   data:rows(S('Parcel buoyancy (m/s²) by height (km)',5,b),S('Cumulative negative buoyancy work (J/kg) by height (km)',5,need))};
 });

add('Mountain valley breeze',[
 P('Local solar hour',0,24,.25,15.5,'h'),P('Daytime slope warming',1,9,.25,5,'K'),
 P('Nighttime slope cooling',1,8,.25,3.5,'K'),P('East-wall sunlight fraction',.35,1,.05,.65)
],String.raw`a_\parallel\approx g(\Delta T_v/T_v)\sin\alpha`,
 'Compare daytime upslope flow on sunlit slopes with nighttime downslope drainage. Move through the day to watch the two wall arrows reverse, and reduce sunlight on one wall to weaken its daytime flow. Temperatures follow prescribed daily curves and the model shows the along-slope buoyancy component, not the full valley circulation.',
 ([hour,dayHeat,nightCool,eastSun],time)=>{
  const slopes=(t:number):Point=>{
   const day=Math.sin(tau*(t-6)/24);
   return day>=0?[day*dayHeat,day*dayHeat*eastSun]:[day*nightCool,day*nightCool];
  };
  const [west,east]=slopes(hour),acceleration=(d:number)=>1000*g*d/288*.52;
  const valley:Point[]=[[-.83,.43],[-.52,.28],[-.19,-.28],[.17,-.28],[.48,.28],[.83,.47]];
  const wall=(which:number,f:number):Point=>which===0?[lerp(-.16,-.67,f),lerp(-.24,.40,f)]:[lerp(.15,.66,f),lerp(-.24,.42,f)];
  const wind=(d:number,i:number,color:string)=>[.17,.46,.75].flatMap(q=>pointer(wall(i,q),wall(i,clip(q+d*.026)),color,.055));
  const particles=[west,east].flatMap((d,i)=>Array.from({length:5},(_,n)=>D(...wall(i,frac(n*.2+Math.sign(d)*time*.09)),2.8,d<0?cyan:gold)));
  const x=(h:number)=>-.79+1.58*h/24,y=(d:number)=>-.56+.15*d/Math.max(dayHeat,nightCool);
  const contrast=sample(p=>[x(24*p),y(slopes(24*p)[0])]);
  return {lines:[filled([...valley,[.83,-.41],[-.83,-.41]],'#494550',guide,2),
   ...wind(west,0,west<0?cyan:gold),...wind(east,1,east<0?cyan:gold),
   L([[x(0),y(0)],[x(24),y(0)]],guide),L(contrast,white,2)],
   dots:[...particles,D(-.73,.66,3,warm,'West slope'),D(.30,.66,3,cyan,'East slope'),
    D(x(hour),y(west),4,gold),D(-.75,-.77,2,white,'Midnight'),D(.40,-.77,2,white,'Midnight')],
   handles:[rule('the solar clock',0,[x(hour),y(0)],[x(0),y(0)],[x(24),y(0)])],
   metrics:[M('West slope along-wall acceleration',acceleration(west),'mm/s²'),M('East slope along-wall acceleration',acceleration(east),'mm/s²'),
    ['Near-slope flow',Math.abs(west)<.01?'Near neutral':west>0?'Upslope':'Downslope']],
   data:rows(S('West slope parcel temperature excess (K) by local hour',24,h=>slopes(h)[0]),
    S('East slope parcel temperature excess (K) by local hour',24,h=>slopes(h)[1]))};
 });

add('Freezing rain profiles',[
 P('Warm-nose peak temperature',.5,8,.25,3.75,'°C'),P('Cold surface layer depth',150,1500,25,475,'m'),
 P('Surface temperature',-11,4,.25,-2.25,'°C'),
 P('Warm layer depth',300,1400,25,800,'m')
],String.raw`D_m=\int \max(T,0)\,dz,\quad D_f=\int_{\mathrm{below\ nose}}\max(-T,0)\,dz`,
 'Watch snow descend through a warm layer and a cooler layer below it. A sufficient warm layer melts snow. A shallow subfreezing layer can leave supercooled liquid that freezes on contact, while deeper cold can turn it into ice pellets before impact. Thermal dose thresholds are illustrative and omit fall speed, humidity, particle sizes and detailed phase physics.',
 ([warmPeak,coldDepth,surface,warmDepth],time)=>{
  const top=coldDepth+warmDepth,domain=3200;
  const temp=(z:number)=>{
   if(z<coldDepth)return lerp(surface,0,z/coldDepth);
   if(z<top)return warmPeak*Math.sin(Math.PI*(z-coldDepth)/warmDepth);
   return -12*(z-top)/(domain-top);
  };
  const noseDose=2*warmPeak*warmDepth/Math.PI,surfaceMelt=Math.max(surface,0)*coldDepth/2;
  const meltDose=noseDose+surfaceMelt,coldDose=Math.max(0,-surface)*coldDepth/2;
  const melt=clip(meltDose/1800),refrozen=melt*clip(coldDose/2600);
  const snow=1-melt,liquid=melt-refrozen;
  const phase=snow>.63?'Mostly snow':refrozen>.55?'Mostly ice pellets':liquid>.6?(surface<0?'Mostly freezing rain':'Mostly rain'):'Mixed precipitation';
  const x=(v:number)=>-.41+.032*v,y=(z:number)=>-.60+1.19*z/domain,freeze=x(0);
  const profile=sample(f=>{const z=f*domain;return [x(temp(z)),y(z)];},180);
  const sprites=Array.from({length:28},(_,i)=>{
   const z=domain*(1-frac(i*.153612+time*.18)),xx=.10+.61*frac(i*.61803);
   const runningMelt=z>=top?0:z>coldDepth?noseDose*(1+Math.cos(Math.PI*(z-coldDepth)/warmDepth))/2:
    noseDose+surfaceMelt*(1-z/coldDepth)**2;
   const runningFreeze=z>=coldDepth?0:coldDose*(1-z/coldDepth)**2;
   const meltAt=clip(runningMelt/1800),freezeAt=meltAt*clip(runningFreeze/2600);
   const n=frac(i*.7343),yy=y(z);
   if(n<1-meltAt)return [L([[xx-.015,yy],[xx+.015,yy]],white,1.4),L([[xx,yy-.02],[xx,yy+.02]],white,1.4)];
   if(n<1-meltAt+freezeAt)return [L(circle(xx,yy,.009),violet,1.35)];
   return [L([[xx+.008,yy+.021],[xx-.007,yy-.019]],cyan,1.8)];
  }).flat();
  return {lines:[box(-.80,y(top),1.58,y(domain)-y(top),'#2b3d57'),box(-.80,y(coldDepth),1.58,y(top)-y(coldDepth),'#58404f'),
   box(-.80,y(0),1.58,y(coldDepth)-y(0),surface<0?'#303b61':'#544456'),
   L([[freeze,y(0)],[freeze,y(domain)]],white,1),L(profile,gold,2.6),...sprites,L([[-.8,y(0)],[.78,y(0)]],guide,2)],
   dots:[D(-.75,.68,3,gold,'Temperature profile'),D(.14,.69,3,white,'Falling particles'),D(freeze,-.71,2,white,'0 °C'),
    D(x(surface),y(0),4,gold),D(.08,-.72,3,surface<0&&liquid>.6?cyan:white,phase)],
   metrics:[['Modeled surface type',phase],M('Fraction arriving as liquid',100*liquid,'%'),
    M('Melting thermal dose',meltDose,'°C m'),M('Subfreezing dose below warm layer',coldDose,'°C m')],
   data:rows(S('Temperature (°C) by height (m)',domain,temp),
    {label:'Surface fractions: 1 snow, 2 refrozen, 3 liquid',points:[[1,snow],[2,refrozen],[3,liquid]]})};
 });

function integral(fn:(x:number)=>number,from:number,to:number,parts=120){
 const width=(to-from)/parts;
 return width*Array.from({length:parts},(_,i)=>fn(from+(i+.5)*width)).reduce((a,b)=>a+b,0);
}

add('Convective available potential energy',[
 P('Peak virtual temperature excess',1,9,.25,4,'K'),
 P('Depth of buoyant layer',2,8,.25,5.5,'km'),P('Level of free convection',.5,2.5,.1,1.2,'km'),
 P('Height of parcel probe',0,11,.1,3.6,'km')
],String.raw`\mathrm{CAPE}=\int_{\mathrm{LFC}}^{\mathrm{EL}}g(T_{vp}-T_{ve})/T_{ve}\,dz`,
 'Drag the parcel up through a prescribed sounding. The positive buoyancy area measures energy per kilogram available after the parcel reaches its level of free convection. Compare the same temperature excess in a deeper layer. The virtual-temperature profiles are synthetic and omit mixing, precipitation loading, and entrainment.',
 ([excess,depth,lfc,probe])=>{
  const el=lfc+depth,env=(z:number)=>300-6*z;
  const delta=(z:number)=>z<lfc?-.9*(1-z/lfc):z<=el?excess*Math.sin(Math.PI*(z-lfc)/depth):-.75*(z-el);
  const b=(z:number)=>g*delta(z)/env(z),energyTo=(z:number)=>1000*integral(b,lfc,clip(z,lfc,el));
  const y=(z:number)=>-.61+1.24*z/11,x=(d:number)=>-.29+.085*d;
  const profile=S('Parcel buoyancy (m/s²) by height (km)',11,b);
  const path=sample(p=>{const z=p*11;return [x(delta(z)),y(z)];},144);
  const area=sample(p=>{const z=lfc+p*depth;return [x(delta(z)),y(z)];},50);
  const heightOf=(z:number):Point=>[.76,y(z)];
  return {lines:[...Array.from({length:6},(_,i)=>L([[-.74,y(i*2)],[.76,y(i*2)]],guide,1)),
   filled([[x(0),y(lfc)],...area,[x(0),y(el)]],'#4f5947',gold,1),
   L([[x(0),y(0)],[x(0),y(11)]],cyan,2),L(path,white,2),
   L([[x(delta(probe)),y(probe)],heightOf(probe)],gold,1),
   L([[.76,y(0)],[.76,y(11)]],guide)],
   dots:[D(-.74,.69,3,white,'Parcel vs environment'),D(-.74,y(lfc),2,cyan,'LFC'),D(-.74,y(el),2,gold,'EL'),
    D(x(delta(probe)),y(probe),5,gold),D(.14,-.71,2,gold,'Warm excess →')],
   handles:[rule('the parcel height',3,heightOf(probe),heightOf(0),heightOf(11))],
   metrics:[M('Available energy',energyTo(el),'J/kg'),M('Positive energy through probe',energyTo(probe),'J/kg'),
    M('Local parcel buoyancy',b(probe),'m/s²'),M('Level of equilibrium',el,'km')],
   data:[profile,S('Accumulated positive energy (J/kg) by height (km)',11,energyTo)]};
 });

add('Land breeze reversal',[
 P('Hours after sunset',0,12,.1,5.3,'h'),P('Land cooling timescale',1.5,8,.1,3.4,'h'),
 P('Land warmth at sunset',1,9,.25,3.5,'K'),P('Nighttime land cooling limit',2,10,.25,5.5,'K')
],String.raw`T_L(t)-T_S=(\Delta T_0+\Delta T_n)e^{-t/\tau}-\Delta T_n`,
 'Advance the night and watch land cool faster than the adjoining sea. Once the land becomes cooler than the sea, the modeled near-surface branch reverses to blow offshore. The upper branch returns in the opposite direction. The temperature model holds sea temperature fixed and the circulation is illustrative rather than a wind-speed forecast.',
 ([hours,timescale,start,limit],time)=>{
  const contrast=(t:number)=>(start+limit)*Math.exp(-t/timescale)-limit;
  const cross=timescale*Math.log((start+limit)/limit),current=contrast(hours),sign=current<0?1:-1;
  const r=(p:number):Point=>[.66*Math.cos(p),.21+.25*Math.sin(p)];
  const amplitude=Math.min(1,Math.abs(current)/5);
  const pass=(phase:number)=>D(...r(phase+sign*time*.75*amplitude),3,current<0?cyan:gold);
  const vectors=[.25*Math.PI,.75*Math.PI,1.25*Math.PI,1.75*Math.PI].flatMap(a=>pointer(r(a),r(a+sign*.50*amplitude),current<0?cyan:gold,.05));
  const x=(t:number)=>-.76+1.52*t/12;
  const y=(t:number)=>-.46+.19*contrast(t)/Math.max(start,limit);
  const data=S('Land minus sea temperature (K) by hours after sunset',12,contrast);
  return {lines:[box(-.83,-.19,.83,.18,current<0?'#334c67':'#72534a',warm),box(0,-.19,.83,.18,'#285679',cyan),
   L(sample(f=>r(tau*f)),guide,1),...vectors,
   L([[x(0),-.46],[x(12),-.46]],guide),
   L(data.points.map(([h])=>[x(h),y(h)]),gold,2),
   L([[x(hours),-.70],[x(hours),-.25]],white,1),
   ...(cross<=12?[L([[x(cross),-.53],[x(cross),-.36]],cyan,1)]:[])],
   dots:[D(-.76,.59,3,white,'Coastal cross-section'),D(-.72,-.13,3,warm,'Land'),D(.28,-.13,3,cyan,'Sea'),
    D(-.73,-.27,3,gold,'Land − sea temperature'),D(x(hours),y(hours),4,white),
    ...Array.from({length:8},(_,i)=>pass(i*tau/8))],
   handles:[rule('the night clock',0,[x(hours),-.69],[x(0),-.69],[x(12),-.69])],
   metrics:[M('Land minus sea temperature',current,'K'),M('Modeled reversal after sunset',cross,'h'),
    ['Near-surface branch',Math.abs(current)<.02?'Near neutral':current<0?'Offshore land breeze':'Residual onshore sea breeze']],
   data:[data]};
 });

const fallSpeed=(radiusMicron:number)=>Math.max(0,9.65-10.3*Math.exp(-.0012*radiusMicron));
add('Collision–coalescence',[
 P('Initial collector radius',80,400,5,160,'µm'),P('Liquid water content',.1,3,.05,1.25,'g/m³'),
 P('Collection efficiency',.15,1,.05,.75),P('Time in cloud',0,20,.25,9,'min')
],String.raw`\dot R=\frac{E\,LWC\,\Delta v}{4\rho_w}(1+r/R)^2`,
 'Change the liquid water content or collection efficiency and follow a falling collector drop. It overtakes smaller cloud droplets, and captured liquid adds volume. The swept corridor marks the collection cross-section. The model uses a fixed 12 µm background drop size and ignores cloud depletion and turbulence. The calculation stops at a 2 mm collector radius, before modeling breakup.',
 ([start,lwc,efficiency,elapsed],time)=>{
  const small=12,smallSpeed=2*1000*g*(small*1e-6)**2/(9*1.81e-5);
  const rate=(r:number)=>efficiency*lwc*Math.max(0,fallSpeed(r)-smallSpeed)*.25*(1+small/r)**2;
  let radius=start;
  const growth:Point[]=[[0,radius]],step=12,upperRadius=2000;
  for(let i=1;i<=100;i++){
   radius=Math.min(upperRadius,radius+step*rate(radius+step*.5*rate(radius)));
   growth.push([i*step/60,radius]);
  }
  const now=Math.min(20,elapsed+time*.35),index=Math.floor(now*5),f=now*5-index;
  radius=lerp(growth[index][1],growth[Math.min(100,index+1)][1],f);
  const max=Math.ceil(growth.at(-1)![1]/100)*100;
  const size=12+23*Math.sqrt(radius/Math.max(radius,max)),edge=.045+.14*(radius/max),center:Point=[-.43,.19];
  const spray=Array.from({length:37},(_,i)=>{
   const x=-.78+.69*frac((i+.11)*.618033989),y=-.56+1.01*frac(i*.75236+time*.19);
   return D(x,y,2.3,Math.abs(x-center[0])<edge?gold:cyan);
  });
  const plot=(t:number,r:number):Point=>[.15+.63*t/20,-.49+.87*r/max];
  return {lines:[box(-.81,-.56,.74,1.05,'#273c54',guide),
    box(center[0]-edge,-.56,edge*2,.76,'#434951',guide),
    ...pointer([center[0],-.435],[center[0],-.64],white,.058),
    L([[.15,.40],[.15,-.49],[.78,-.49]],guide,1),
    L(growth.map(([t,r])=>plot(t,r)),cyan,2.9),
    L([plot(now,0),plot(now,radius)],white,1)],
   dots:[...spray,D(...center,size,cyan,'Collector'),D(...plot(now,radius),4,gold),
    D(-.76,.64,3,cyan,'Swept corridor'),D(.15,.63,3,white,'Collector radius'),D(.15,-.65,2,white,'0 min'),D(.64,-.65,2,white,'20 min')],
   handles:[rule('the collection time',3,plot(elapsed,0),plot(0,0),plot(20,0))],
   metrics:[M('Collector radius',radius,'µm'),M('Fall speed relative to cloud drops',Math.max(0,fallSpeed(radius)-smallSpeed),'m/s'),
    M('Collector mass / initial',Math.pow(radius/start,3),'×'),
    ['Model range',radius>=upperRadius?'Upper drop size reached':'Collection in progress']],
   data:[{label:'Collector radius (µm) by minutes in cloud',points:growth}]};
 });

add('Thunderstorm lifecycle',[
 P('Storm age',0,100,1,37,'min'),P('Single-cell lifetime',35,100,1,62,'min'),
 P('Moisture supply',.55,1.4,.05,.95,'relative')
],String.raw`u(t)\propto s\,\sin[\pi t/(0.90T)],\quad d(t)\propto P(t-\Delta t)`,
 'Scrub the life of a synthetic single-cell storm. Rising moist air builds the cloud, delayed precipitation produces a downdraft, and the downdraft persists as the lifting fades. The profiles are shaped teaching curves for an isolated cell. The model does not resolve microphysics, shear, or storm motion.',
 ([age,lifetime,moisture],time)=>{
  const u=(t:number)=>t<lifetime*.90?moisture*Math.sin(Math.PI*t/(lifetime*.90)):0;
  const d=(t:number)=>{
   const phase=(t/lifetime-.32)/.68;
   return phase>0&&phase<1?moisture*.86*Math.sin(Math.PI*phase)**1.25:0;
  };
  const now=clip(age+time*1.5,0,100),phase=now/lifetime,up=u(now),down=d(now);
  const top=-.32+.86*clip(up*.72+down*.55);
  const plume=sample(p=>{
   const angle=p*tau,rx=.34*(1+.11*Math.sin(angle*5));
   return [rx*Math.cos(angle),top-.14+(top+.36)*.37*Math.sin(angle)];
  },70);
  const x=(t:number)=>-.76+1.52*t/100;
  const hy=(v:number)=>-.68+.20*v;
  const rain=down>0?Array.from({length:14},(_,i)=>{
   const x0=.055+.26*frac(i*.5823),y0=top-.42-(top+.14)*frac(i*.752+time*.6);
   return L([[x0,y0],[x0+.012,y0-.07]],cyan,1.25);
  }):[];
  const stage=phase<.32?'Growing cumulus':phase<.77?'Mature':phase<1?'Dissipating':'Cell ended';
  const storm=[...(phase>0&&phase<1?[filled(plume,'#304662',guide,2)]:[]),...rain,
   ...pointer([-.39,-.36],[-.27,-.36+.67*clip(up)],warm,.065,2.5),
   ...pointer([.34,-.36+.67*clip(down)],[.51,-.36],cyan,.065,2.5)];
  return {lines:[L([[-.82,-.39],[.82,-.39]],guide,2),...storm,L([[x(0),hy(0)],[x(100),hy(0)]],guide),
   L(sample(f=>[x(f*100),hy(u(f*100))]),warm,2.5),L(sample(f=>[x(f*100),hy(d(f*100))]),cyan,2.5),
   L([[x(now),hy(0)],[x(now),-.40]],white,1)],
   dots:[D(-.74,.69,3,white,stage),D(-.75,.27,3,warm,'Updraft'),D(.44,.27,3,cyan,'Downdraft'),
    D(x(now),hy(up),4,warm),D(x(now),hy(down),4,cyan)],
   handles:[rule('the storm clock',0,[x(age),hy(0)],[x(0),hy(0)],[x(100),hy(0)])],
   metrics:[['Cell stage',stage],M('Relative updraft',up),M('Relative downdraft',down),M('Current model age',now,'min')],
   data:rows(S('Relative updraft by model minutes',100,u),S('Relative downdraft by model minutes',100,d))};
 });

add('Palmer-type drought water budget',[
 P('Dry spell rainfall fraction',.15,1,.05,.45),P('Soil water capacity',40,240,5,125,'mm'),
 P('Month to inspect',1,24,1,18),P('Potential ET scale',.65,1.6,.05,1.1)
],String.raw`S_{t+1}=\min(S_{\max},S_t+P_t-ET_t),\quad D_t=0.84D_{t-1}+(PET_t-ET_t)`,
 'Track a soil bucket through two synthetic years. Low rain first reduces the store, then causes unmet evaporative demand once available moisture is exhausted. Drag the month to inspect the water account. A decaying memory summarizes past deficits. This teaching budget omits Palmer calibration, multiple soil layers and regional thresholds.',
 ([reduction,capacity,selected,etScale])=>{
  let soil=capacity*.82,memory=0;
  const records=Array.from({length:24},(_,i)=>{
   const p=(68+24*Math.cos(tau*(i-2)/12))*(i>=14&&i<=20?reduction:1);
   const pet=etScale*(58-38*Math.cos(tau*(i-1)/12)),aet=Math.min(p+soil,pet);
   const runoff=Math.max(0,soil+p-aet-capacity);
   soil=soil+p-aet-runoff;
   memory=.84*memory+(pet-aet);
   return {p,pet,aet,runoff,soil,memory};
  });
  const x=(i:number)=>-.80+1.09*(i+.5)/24;
  const y=(q:number)=>-.62+.66*q/capacity,flux=(q:number)=>.15+.43*q/160;
  const current=records[selected-1],probe=x(selected-1);
  const rainfall=records.map((r,i)=>box(x(i)-.016,.15,.032,flux(r.p)-.15,'#357b98',cyan));
  const layers=records.map((r,i)=>box(x(i)-.021,-.62,.042,y(r.soil)+.62,'#396856',mint));
  const memoryMax=Math.max(...records.map(r=>r.memory),1);
  const mem=records.map((r,i):Point=>[x(i),-.63+.65*r.memory/memoryMax]);
  const data=(label:string,pick:(r:typeof current)=>number)=>({label,points:records.map((r,i):Point=>[i+1,pick(r)])});
  return {lines:[...rainfall,...layers,L(records.map((r,i)=>[x(i),flux(r.pet)]),warm,2),L(mem,gold,2),
   L([[probe,-.64],[probe,.60]],white,1),box(.48,-.60,.30,1.14,deep,guide),box(.48,-.60,.30,1.14*current.soil/capacity,'#396856',mint)],
   dots:[D(-.77,.67,3,cyan,'Rain bars'),D(-.28,.67,3,warm,'Potential ET'),D(-.75,-.13,3,mint,'Soil store'),
    D(-.37,-.13,3,gold,'Deficit memory'),D(.49,.68,3,mint,'Soil bucket')],
   handles:[rule('the budget month',2,[probe,-.64],[x(0),-.64],[x(23),-.64])],
   metrics:[M('Soil water store',current.soil,'mm'),M('Actual evapotranspiration',current.aet,'mm'),
    M('Evaporation shortfall',current.pet-current.aet,'mm'),M('Deficit memory',current.memory,'mm')],
   data:rows(data('Rainfall (mm) by month',r=>r.p),data('Actual evapotranspiration (mm) by month',r=>r.aet),
    data('Soil water (mm) by month',r=>r.soil),data('Runoff (mm) by month',r=>r.runoff),data('Weighted deficit (mm) by month',r=>r.memory))};
 });

add('Bergeron–Findeisen competition',[
 P('Relative humidity over liquid',75,108,1,93,'%'),P('Mixed-cloud temperature',-34,-2,1,-17,'°C'),
 P('Exposure',0,90,1,42,'model s')
],String.raw`e_{si}<e_{sw},\quad S_l=e/e_{sw}-1,\quad S_i=e/e_{si}-1`,
 'Move the vapor level between ice and liquid saturation. Ice crystals can grow while nearby supercooled drops evaporate because their saturation vapor pressures differ. Below both thresholds both lose mass, and above both both can grow. The particle sizes illustrate changes in a fixed vapor reservoir with no ventilation or latent-heat feedback.',
 ([rh,temp,seconds],time)=>{
  const water=6.112*Math.exp(17.67*temp/(temp+243.5)),ice=6.112*Math.exp(22.46*temp/(temp+272.62));
  const vapor=water*rh/100,liquidExcess=rh/100-1,iceExcess=vapor/ice-1,t=clip(seconds+time*2,0,90);
  const size=(excess:number,when:number)=>Math.sqrt(Math.max(.05,1+excess*when*.145));
  const particles=Array.from({length:7},(_,i)=>{
   const x=-.64+.15*(i%3)+.018*Math.sin(i*5.8),y=.42-.17*Math.floor(i/3);
   return D(x,y,(i%3+4)*size(liquidExcess,t),cyan);
  });
  const iceDraw=Array.from({length:5},(_,i)=>{
   const x=.23+.22*(i%3),y=.42-.23*Math.floor(i/3),r=(.038+i*.005)*size(iceExcess,t);
   return L(sample(f=>[x+r*Math.cos(f*tau),y+r*Math.sin(f*tau)],6),white,1.65);
  });
  const x=(r:number)=>-.79+1.58*(r-.68)/.43;
  return {lines:[box(-.8,-.06,.62,.59,'#1f3a56',guide),box(.10,-.06,.69,.59,'#303855',guide),...iceDraw,
   L([[-.79,-.46],[.79,-.46]],guide,2),
   L([[x(ice/water),-.57],[x(ice/water),-.34]],white,2),L([[x(1),-.57],[x(1),-.34]],cyan,2),
   L([[x(rh/100),-.50],[x(rh/100),-.26]],gold,2)],
   dots:[...particles,D(-.75,.66,3,cyan,'Supercooled drops'),D(.12,.66,3,white,'Ice crystals'),
   D(x(ice/water),-.70,2,white,'Ice sat.'),D(x(1),-.70,2,cyan,'Liquid sat.')],
   handles:[rule('vapor pressure',0,[x(rh/100),-.46],[x(.75),-.46],[x(1.08),-.46])],
   metrics:[M('Relative humidity over ice',100*(1+iceExcess),'%'),M('Relative humidity over liquid',rh,'%'),
    ['Liquid response',liquidExcess>0?'Growth':liquidExcess<0?'Evaporation':'In balance'],
    ['Ice response',iceExcess>0?'Growth':iceExcess<0?'Sublimation':'In balance']],
   data:rows(S('Liquid marker radius relative to start by exposure (model s)',90,q=>size(liquidExcess,q)),
    S('Ice marker radius relative to start by exposure (model s)',90,q=>size(iceExcess,q)))};
 });

add('Tornado vortex idealization',[
 P('Radius of peak wind',40,240,5,125,'m'),P('Peak tangential wind',15,75,1,46,'m/s'),
 P('Probe distance from center',0,600,5,190,'m'),select('Direction from above',['Counterclockwise','Clockwise'])
],String.raw`v_\theta(r)=V_{\max}\begin{cases}r/R,&r\le R\\R/r,&r>R\end{cases}`,
 'Move a radial probe across the idealized vortex. Wind grows linearly through the rotating core and falls as one over radius beyond the peak. Tracers orbit at fixed radius to show angular speed. This height-independent Rankine vortex excludes inflow, updrafts, turbulence, and storm motion.',
 ([core,peak,probe,spin],time)=>{
  const direction=spin?-1:1,origin:Point=[-.37,.035],scale=.47;
  const radii=Array.from(new Set([core*.55,core,Math.min(600,core*1.68),395,565]));
  const rings=radii.map(r=>L(circle(...origin,scale*r/600),r===core?gold:guide,r===core?2:1));
  const parcels=radii.flatMap((r,ring)=>Array.from({length:6},(_,i)=>{
   const [x,,z]=tornadoParticle(r,core,peak,time*tornadoDuration,(i/6+ring*.07)*tau,direction);
   return D(origin[0]+scale*x,origin[1]-scale*z,ring===1?4:2.6,ring===1?gold:cyan);
  }));
  const x=(r:number)=>.22+.57*r/600,y=(v:number)=>-.49+.98*v/75;
  const data=S('Tangential speed (m/s) by radius (m)',600,r=>rankineVelocity(r,core,peak));
  const v=rankineVelocity(probe,core,peak),selected:Point=[x(probe),y(v)],radial:Point=[origin[0]+scale*probe/600,origin[1]];
  return {lines:[...rings,L([origin,[origin[0]+scale,origin[1]]],white,1),
   L([[x(0),y(75)],[x(0),y(0)],[x(600),y(0)]],guide),L(data.points.map(([r,q])=>[x(r),y(q)]),cyan,2.8),
   L([[x(core),y(0)],[x(core),y(peak)]],gold,1),L([[x(probe),y(0)],selected],white,1)],
   dots:[...parcels,D(...origin,3,white),D(...radial,4,gold),D(...selected,4,gold),
    D(-.73,.67,3,cyan,'Top-down flow'),D(.22,.66,3,white,'Wind vs radius'),D(.23,-.64,3,white,'0 m'),D(.66,-.64,3,white,'600 m')],
   handles:[rule('the radial probe',2,[x(probe),y(0)],[x(0),y(0)],[x(600),y(0)])],
   metrics:[M('Wind at probe',v,'m/s'),M('Peak-wind radius',core,'m'),['Probe region',probe<=core?'Solid-body core':'Outer inverse-radius flow']],
   data:[data]};
 });

const stefan=5.670374419e-8;
add('Atmospheric greenhouse layers',[
 P('Infrared absorptivity',0,1,.01,.77),P('Absorbed sunlight',140,330,2,240,'W/m²')
],String.raw`F_s=\frac{Q}{1-\epsilon/2},\quad F_{a\uparrow}=F_{a\downarrow}=\epsilon F_s/2,\quad T_s=(F_s/\sigma)^{1/4}`,
 'Strengthen the infrared absorption of one atmospheric layer and follow energy through the surface, layer and space. At equilibrium, the outgoing infrared equals absorbed sunlight even though the surface emits more because the layer also radiates downward. The layer is isothermal and sunlight-transparent. The model excludes clouds, convection, and spectral windows.',
 ([epsilon,sun])=>{
  const surface=sun/(1-epsilon/2),air=epsilon*surface/2,direct=(1-epsilon)*surface;
  const width=(f:number)=>1+5*f/700;
  const stream=(from:Point,to:Point,color:string,flux:number)=>flux>.001?pointer(from,to,color,.07,width(flux)):[];
  return {lines:[box(-.78,-.63,1.56,.12,'#67423e',warm),box(-.78,-.06,1.56,.18,'#263e5c',cyan),
   L([[-.79,.61],[.79,.61]],guide),...stream([-.70,.51],[-.70,-.50],gold,sun),
   ...stream([-.38,-.50],[-.38,-.07],warm,surface),
   ...stream([-.10,.13],[-.10,.55],cyan,direct),...stream([.22,.13],[.22,.55],violet,air),
   ...stream([.53,-.07],[.53,-.50],violet,air)],
   dots:[D(-.76,.72,3,white,'Top of atmosphere'),D(-.68,.31,3,gold,'Sunlight'),D(-.41,-.29,3,warm,'Surface IR'),
    D(-.12,.39,3,cyan,'Direct IR'),D(.24,.30,3,violet,'Layer IR'),D(.52,-.28,3,violet,'Return IR'),
    D(-.75,-.14,3,white,'Atmospheric layer'),D(-.75,-.72,3,warm,'Surface')],
   metrics:[M('Surface temperature',(surface/stefan)**.25,'K'),M('Downward layer infrared',air,'W/m²'),
    M('Outgoing infrared',air+direct,'W/m²'),M('Top-of-atmosphere imbalance',Math.abs(sun-air-direct)<1e-8?0:sun-air-direct,'W/m²')],
   data:rows(S('Surface equilibrium temperature (K) by absorptivity',1,e=>(sun/((1-e/2)*stefan))**.25),
    S('Layer return infrared (W/m²) by absorptivity',1,e=>e*sun/(2-e)))};
 });

const windNames=['N','NE','E','SE','S','SW','W','NW'];
add('Wind rose aggregation',[
 select('Synthetic observing site',['Channelled valley','Coastal station','Exposed plateau'],1),
 P('Hours included',24,216,12,144),P('Calm threshold',0,4,.25,1.25,'m/s')
],String.raw`p_{ij}=n(\mathrm{sector}_i,\mathrm{speed\ bin}_j)/N`,
 'Aggregate hourly wind reports by the compass direction the wind comes from and by speed group. Calm reports count in the denominator but have no direction. Compare a channelled valley with a coastal or exposed site. Observations are deterministic synthetic examples, with no real station or seasonal inference.',
 ([site,hours,calm])=>{
  const bins=Array.from({length:8},()=>[0,0,0,0]);
  let calmCount=0;
  const directionFor=(i:number)=>{
   if(site===0)return (i%11<8?45:225)+34*Math.sin(i*1.87);
   if(site===1)return (i%24<12?270:90)+44*Math.sin(i*1.77);
   return 30+360*frac((i+.4)*.61803398875)+18*Math.sin(i*.731);
  };
  for(let i=0;i<hours;i++){
   const direction=directionFor(i),speed=(site===2?1.2:.65)+13*(.5+.5*Math.sin(i*1.387+site))**1.55;
   if(speed<calm){calmCount++;continue;}
   const sector=Math.floor((((direction+22.5)%360)+360)%360/45);
   bins[sector][speed<4?0:speed<8?1:speed<12?2:3]++;
  }
  const x0=-.145,scale=.59,weights=bins.map(b=>b.reduce((a,c)=>a+c,0)/hours);
  const max=Math.max(.25,.05*Math.ceil(Math.max(...weights)/.05));
  const compass=(r:number,a:number):Point=>[x0+r*Math.sin(a),r*Math.cos(a)];
  const colors=[cool,cyan,mint,gold],fills=['#3d5d84','#2c6a7e','#3f786b','#997344'];
  const wedges=bins.flatMap((groups,k)=>{
   let base=0;
   return groups.flatMap((n,j)=>{
    const top=base+n/hours/max*scale,bottom=base;
    base=top;
    if(!n)return [];
    const left=k*tau/8-tau/19.5,right=k*tau/8+tau/19.5;
    return [filled([...sample(f=>compass(top,lerp(left,right,f)),12),...sample(f=>compass(bottom,lerp(right,left,f)),12)],fills[j],colors[j])];
   });
  });
  const dominant=weights.indexOf(Math.max(...weights));
  return {lines:[...Array.from({length:5},(_,i)=>L(circle(x0,0,scale*(i+1)/5),guide,1)),
   ...Array.from({length:8},(_,i)=>L([[x0,0],compass(scale,tau*i/8)],guide,1)),...wedges],
   dots:[...windNames.map((name,i)=>D(...compass(.67,i*tau/8),2,white,name)),
    ...['<4','4–8','8–12','≥12'].map((s,i)=>D(.60,.38-.18*i,4,colors[i],s+' m/s'))],
   metrics:[['Dominant sector',windNames[dominant]],M('Dominant share of all hours',weights[dominant]*100,'%'),
    M('Calm hours',calmCount),M('Rose outer ring',max*100,'%')],
   data:colors.map((_,j)=>({label:['<4 m/s','4–8 m/s','8–12 m/s','≥12 m/s'][j]+' frequency (%) by source bearing (°)',points:bins.map((b,i)=>[i*45,100*b[j]/hours])}))};
 });
