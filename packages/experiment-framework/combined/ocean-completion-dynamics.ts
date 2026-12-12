import {D,L,M,P,arrow,cyan,gold,lab,model,select,violet,white,type Bank,type Point} from './tools';

export const oceanCompletionDynamics:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(oceanCompletionDynamics,name,model(...args));
const tau=2*Math.PI, g=9.81, navy='#15304b', grid='#58758c', sea='#73e1bf', coral='#ff9d88', sand='#9b7664';
const clamp=(a:number,min:number,max:number)=>Math.min(max,Math.max(min,a));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const steps=(n:number)=>Array.from({length:n},(_,i)=>i);
const path=(n:number,f:(u:number)=>Point):Point[]=>steps(n+1).map(i=>f(i/n));
const fill=(p:Point[],c:string,edge=c)=>({...L([...p,p[0]],edge,1),fill:c});
const box=(a:number,b:number,w:number,h:number,c:string,edge=c)=>fill([[a,b],[a+w,b],[a+w,b+h],[a,b+h]],c,edge);
const note=(x:number,y:number,s:string,c=white)=>D(x,y,1,c,s);
const color=(t:number,low=[23,46,76],high=[87,212,203])=>`rgb(${low.map((v,i)=>Math.round(mix(v,high[i],clamp(t,0,1)))).join(',')})`;
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.80)=>({
 label,parameter,at:[mix(-.77,.77,(value-min)/(max-min)),y] as Point,min:[-.77,y] as Point,max:[.77,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],grid,1.4);

function seasonalOxygen(stratification:number,demand:number){
 let bottom=6.8;
 return steps(241).map(i=>{
  const month=i/20,summer=(1+Math.cos(tau*(month-7)/12))/2;
  const ventilation=.93*(1-stratification*summer),surface=8-.9*summer,use=demand*(.47+.53*summer);
  const supply=ventilation*(surface-bottom),result={month,bottom,surface,supply,use};
  bottom=Math.max(0,bottom+.05*(supply-use));
  return result;
 });
}

add('Hypoxia seasonal cycle',[
 P('Month to inspect',0,12,.05,7.5),P('Seasonal stratification',0,.98,.01,.83),P('Biological oxygen demand',0,2.9,.05,1.65,'mg/L/month'),
 P('Low-oxygen benchmark',1,4,.1,2,'mg/L')
],String.raw`\dot O_b=k(t)(O_s-O_b)-D(t)`,
 'Scrub through summer and compare the oxygen supply and consumption arrows between the two reservoirs. Stronger stratification limits ventilation while biological demand continues to remove oxygen. This single synthetic year uses a selected analysis benchmark.',
 ([time,stratification,demand,threshold])=>{
  const rows=seasonalOxygen(stratification,demand),now=rows[Math.round(time*20)],at=(t:number,o:number):Point=>[-.30+t*.091,-.49+o*.143];
  const h=rail('month to inspect',0,time,0,12),low=rows.slice(0,-1).filter(p=>p.bottom<threshold).length/20;
  return {lines:[box(-.88,.20,.44,.41,color(now.surface/8)),box(-.88,-.54,.44,.57,color(now.bottom/8)),
    ...arrow([-.74,.22],[-.74,.13-Math.min(.26,now.supply*.13)],cyan),...arrow([-.58,-.16],[-.58,-.20-Math.min(.27,now.use*.12)],coral),
    L([at(0,threshold),at(12,threshold)],coral,1.3),
    L(rows.map(p=>at(p.month,p.surface)),cyan,1.6),L(rows.map(p=>at(p.month,p.bottom)),gold,2.7),
    L([at(time,0),at(time,8)],grid,1),track(h)],
   dots:[D(...at(time,now.bottom),5,gold),D(...h.at,5,gold),note(-.87,.77,'Surface and bottom'),note(-.30,.77,'Oxygen through the year'),note(-.84,-.64,'Demand · coral',coral)],
   handles:[h],metrics:[M('Bottom oxygen',now.bottom,'mg/L'),M('Ventilation supply',now.supply,'mg/L/month'),
    M('Biological demand',now.use,'mg/L/month'),M('Modeled time below benchmark',low,'months')],
   data:[{label:'Bottom oxygen (mg/L) by month',points:rows.map(p=>[p.month,p.bottom])},{label:'Surface oxygen (mg/L) by month',points:rows.map(p=>[p.month,p.surface])}]};
 });

export function stokesSpeed(amplitude:number,period:number,depth:number){
 const o=tau/period,k=o*o/g;
 return o*k*amplitude*amplitude*Math.exp(-2*k*depth);
}

add('Stokes drift',[
 P('Wave amplitude',.15,2,.05,.75,'m'),P('Wave period',4,12,.25,6,'s'),P('Particle depth',0,32,.5,8,'m'),
 P('Release cycles',.25,3,.05,1,'cycles')
],String.raw`u_S=\omega k a^2e^{-2kd},\qquad k=\omega^2/g`,
 'Follow a water parcel for a few cycles and compare its closed first-order orbit with the orbit plus mean drift. Lower the release depth to weaken the net displacement. This uses a small-amplitude deep-water approximation.',
 ([amplitude,period,depth,cycles],t)=>{
  const o=tau/period,k=o*o/g,orbital=amplitude*Math.exp(-k*depth),u=stokesSpeed(amplitude,period,depth),span=cycles*period;
  const point=(time:number,drift:boolean):Point=>[orbital*Math.sin(o*time)+(drift?u*time:0),orbital*(Math.cos(o*time)-1)];
  const ref=path(200,f=>point(f*span,false)),net=path(200,f=>point(f*span,true));
  const extent=Math.max(.12,...net.map(p=>Math.abs(p[0])),2*orbital),at=([x,y]:Point):Point=>[-.43+.43*x/extent,.26+.40*y/extent];
  const h=rail('particle depth',2,depth,0,32),index=Math.floor((t%6)/6*200);
  const profile=path(80,f=>[32*f,stokesSpeed(amplitude,period,32*f)]);
  const pAt=([d,s]:Point):Point=>[.27+.48*s/Math.max(.001,profile[0][1]),.57-.95*d/32];
  return {lines:[box(-.88,-.48,.90,1.18,navy),L(ref.map(at),grid,2.1),L(net.map(at),cyan,2.7),
    ...arrow(at([0,.15*extent]),at([u*span,.15*extent]),gold),
    L(profile.map(pAt),violet,2.4),L([[.27,.57],[.27,-.38]],grid),track(h)],
   dots:[D(...at(net[index]),5,cyan),D(...pAt([depth,u]),5,gold),D(...h.at,5,gold),
    note(-.86,.84,'Parcel tracks'),note(.20,.84,'Drift by depth'),note(-.81,-.62,'Oscillation · muted',grid),note(.25,-.51,'Deeper ↓')],
   handles:[h],metrics:[M('Mean drift',u,'m/s'),M('Displacement from mean drift',u*span,'m'),M('Orbital radius',orbital,'m')],
   data:[{label:'Stokes drift speed (m/s) by depth (m)',points:profile},{label:'Horizontal displacement (m) by time (s)',points:net.map(([x],i)=>[span*i/200,x])}]};
 });

const bathy=(x:number)=>48+158/(1+Math.exp(-(x-9)/2.2));
function shelfProperties(x:number,d:number,width:number){
 const front=clamp((x-9+.045*(d-60)+width/2)/width,0,1);
 return {temperature:13-3*d/210+4*front,salinity:31.9+.004*d+2.2*front,front};
}
add('Shelf break fronts',[
 P('Probe across shelf',0,20,.1,9,'km'),P('Frontal transition width',1,12,.1,4.5,'km'),P('Tow depth fraction',.12,.90,.01,.55),
 select('Property ribbon',['Temperature','Salinity'])
],String.raw`C=C_{\rm shelf}+\Delta C\,\mathrm{clip}(\tfrac12+(x-x_f(d))/W,0,1)`,
 'Tow a probe across a steepening seabed. Temperature and salt change across a tilted transition between water masses. Spread the same contrast across a wider front to reduce the local gradient. Bathymetry and frontal position are prescribed.',
 ([cross,width,fraction,property])=>{
  const at=(x:number,d:number):Point=>[-.83+x*.083,.65-d*.0051],p=shelfProperties(cross,bathy(cross)*fraction,width);
  const cells=steps(64*26).flatMap(i=>{
   const col=i%64,row=Math.floor(i/64),x=20*(col+.5)/64,d=210*(row+.5)/26;
   if(d>bathy(x))return [];
   const f=shelfProperties(x,d,width),c=property?color(f.front,[35,49,104],[120,194,244]):color(f.front,[27,84,132],[228,145,118]);
   return [box(...at(x-10/64,d+105/26),1.66/64+.002,1.071/26+.002,c)];
  });
  const probe=at(cross,bathy(cross)*fraction);
  const h=rail('tow position',0,cross,0,20);
  return {lines:[box(-.83,-.42,1.66,1.07,'#805d56'),...cells,L(path(100,u=>at(u*20,bathy(u*20))),sand,3),
    L([at(cross,0),probe],gold,1.3),track(h)],
   dots:[D(...probe,6,gold),D(...h.at,5,gold),note(-.82,.83,property?'Shelf salinity section':'Shelf temperature section'),note(-.81,-.59,'Shallow shelf'),note(.43,-.59,'Open ocean')],
   handles:[h],metrics:[M('Depth',bathy(cross)*fraction,'m'),M('Temperature',p.temperature,'°C'),M('Salinity',p.salinity),
    M('Peak horizontal gradient',(property?2.2:4)/width,property?'per km':'°C/km')],
   data:[{label:property?'Salinity along tow':'Temperature along tow (°C)',points:path(120,u=>{const x=u*20,q=shelfProperties(x,bathy(x)*fraction,width);return [x,property?q.salinity:q.temperature];})}]};
 });

export function entrainmentTemperature(surface:number,lapse:number,initial:number,newDepth:number){
 return surface-lapse*(newDepth-initial)**2/(2*newDepth);
}

add('Mixed-layer deepening',[
 P('Mixing depth after pulse',25,180,1,110,'m'),P('Surface temperature',16,27,.25,22,'°C'),
 P('Cooling beneath original mixed layer',.02,.12,.005,.065,'°C/m')
],String.raw`T_m(h)=h^{-1}\int_0^h T(d)\,\mathrm dd`,
 'Drag the mixing boundary downward through originally cooler layers. Compare the original temperature section with the homogenized column and the two heat-content bars. With no air–sea exchange, entrainment rearranges the existing heat.',
 ([depth,surface,lapse])=>{
  const old=(d:number)=>surface-lapse*Math.max(0,d-25),mixed=entrainmentTemperature(surface,lapse,25,depth);
  const after=(d:number)=>d<=depth?mixed:old(d);
  const y=(d:number)=>.60-d*.0062,c=(t:number)=>color((t-2)/25,[34,80,149],[240,147,109]),dep=y(depth);
  const columns=[[-.79,old],[.00,after]] as const;
  const h={label:'mixing depth',parameter:0,at:[.65,dep] as Point,min:[.65,y(25)] as Point,max:[.65,y(180)] as Point};
  const before=depth*surface-lapse*(depth-25)**2/2,renewed=depth*mixed;
  return {lines:[...columns.flatMap(([x,temp])=>steps(60).map(i=>box(x,y((i+1)*3),.44,.019,c(temp(i*3+1.5))))),
    L([[-.82,dep],[.67,dep]],gold,1.7),track(h),
    L([[-.78,-.64],[-.78+before/6800,-.64]],violet,5),L([[.01,-.64],[.01+renewed/6800,-.64]],sea,5)],
   dots:[D(...h.at,5,gold),note(-.80,.82,'Original'),note(.01,.82,'After mixing'),note(-.79,-.80,'Heat before'),note(.01,-.80,'Heat after')],
   handles:[h],metrics:[M('Homogenized temperature',mixed,'°C'),M('Entrainment cooling',surface-mixed,'°C'),M('Column heat proxy change',renewed-before,'°C·m')],
   data:[{label:'Original temperature (°C) by depth (m)',points:path(90,u=>[u*180,old(u*180)])},{label:'Mixed temperature (°C) by depth (m)',points:path(90,u=>[u*180,after(u*180)])}]};
 });

export function minimumZoneOxygen(d:number,respiration:number,ventilation:number,bottom:number){
 const f=d/1200;
 return 7+(bottom-7)*f-110*(respiration/ventilation)*f*f*(1-f)*(1-f);
}
add('Oxygen minimum zones',[
 P('Depth to sample',0,1200,5,575,'m'),P('Relative oxygen demand',0,1,.02,.68),
 P('Relative ventilation',1.2,3.5,.05,1.35),P('Deep-boundary oxygen',5,8,.1,6.5,'mg/L')
],String.raw`O(d)=O_s+(O_b-O_s)z-110(R/V)z^2(1-z)^2`,
 'Lower a probe through a subsurface minimum between two ventilated boundaries. Increase respiration or weaken ventilation to deepen the oxygen deficit. The prescribed budget-shaped profile resolves the interior minimum and keeps the boundary concentrations fixed.',
 ([d,demand,ventilation,bottom])=>{
  const o=(d:number)=>minimumZoneOxygen(d,demand,ventilation,bottom),y=(d:number)=>.64-d*.001;
  const x=(o:number)=>-.20+.125*o,curve=path(120,u=>[x(o(1200*u)),y(1200*u)]),minimum=steps(241).reduce((a,i)=>o(i*5)<o(a)?i*5:a,0);
  const h={label:'sample depth',parameter:0,at:[-.87,y(d)] as Point,min:[-.87,y(0)] as Point,max:[-.87,y(1200)] as Point};
  return {lines:[...steps(50).map(i=>box(-.80,y((i+1)*24),.52,.0242,color(o(i*24+12)/8,[68,38,94],[71,197,210]))),
    L([[x(2),.64],[x(2),-.56]],coral,1.3),L(curve,cyan,2.5),L([[h.at[0],h.at[1]],[x(o(d)),y(d)]],gold,1.2),track(h)],
   dots:[D(...h.at,5,gold),D(x(o(d)),y(d),5,gold),D(x(o(minimum)),y(minimum),4,sea),
    note(-.79,.84,'Oxygen section'),note(-.18,.84,'Concentration'),note(-.15,-.68,'Coral line · 2 mg/L',coral)],
   handles:[h],metrics:[M('Probe oxygen',o(d),'mg/L'),M('Minimum oxygen',o(minimum),'mg/L'),M('Minimum depth',minimum,'m')],
   data:[{label:'Oxygen concentration (mg/L) by depth (m)',points:path(120,u=>[u*1200,o(u*1200)])}]};
 });

const tidalRecord=(d:number)=>.24*Math.sin(tau*d/4.3)+.12*Math.sin(tau*d/9+.6)+.009*d;
add('Tide gauge datum changes',[
 P('Benchmark change day',8,34,1,20),P('Installed benchmark offset',-.65,.65,.025,.40,'m'),
 P('Correction applied',-.65,.65,.025,.10,'m'),P('Inspection day',0,42,1,25)
],String.raw`\eta_{\rm corrected}=\eta+\mathbf1_{t\ge t_c}(b-\hat b)`,
 'Move the benchmark-change date and dial in an offset to align the two gauge segments. Compare the reported and corrected gauge traces with their underlying water-level reference. Subtracting the known step preserves the original oscillations.',
 ([change,offset,correction,day])=>{
  const at=(d:number,y:number):Point=>[-.84+.040*d,-.11+y*.59],raw=(d:number)=>tidalRecord(d)+(d>=change?offset:0);
  const corrected=(d:number)=>raw(d)-(d>=change?correction:0);
  const h=rail('benchmark correction',2,correction,-.65,.65);
  return {lines:[box(-.86,-.62,.04*change+.02,1.27,navy),box(at(change,0)[0],-.62,1.70-.04*change,1.27,'#273653'),
    L(path(230,u=>at(42*u,tidalRecord(42*u))),grid,2),L(path(230,u=>at(42*u,raw(42*u))),violet,2.2),
    L(path(230,u=>at(42*u,corrected(42*u))),cyan,2.5),L([at(day,-.82),at(day,1.18)],gold,1.2),track(h)],
   dots:[D(...at(day,corrected(day)),5,cyan),D(...h.at,5,gold),note(-.84,.84,'Benchmark intervals'),note(-.81,-.68,'Reported · violet',violet),note(.30,-.68,'Corrected · cyan',cyan)],
   handles:[h],metrics:[M('Reported level',raw(day),'m'),M('Corrected level',corrected(day),'m'),M('Residual datum step',offset-correction,'m')],
   data:[{label:'Reported sea level (m) by day',points:path(210,u=>[42*u,raw(42*u)])},
    {label:'Corrected sea level (m) by day',points:path(210,u=>[42*u,corrected(42*u)])}]};
 });

function bloomAfterPulse(pulse:number,residence:number,duration:number){
 let nutrient=.16,biomass=.18;
 return steps(181).map(i=>{
  const day=i*.15,supply=day>=1&&day<=1+duration?pulse:0;
  const row={day,nutrient,biomass,supply},growth=.85*nutrient/(.46+nutrient)*biomass;
  nutrient=Math.max(0,nutrient+.15*(supply-growth-nutrient/(residence*1.8)));
  biomass=Math.max(0,biomass+.15*(growth-biomass/residence-.10*biomass));
  return row;
 });
}
add('Upwelling and productivity',[
 P('Nutrient pulse intensity',0,1.35,.025,.75),P('Pulse length',1,9,.25,4),P('Surface residence time',2,13,.25,7,'days'),
 P('Day to inspect',0,27,.15,9)
],String.raw`\dot N=S(t)-\mu(N)B-N/(1.8R),\qquad \dot B=\mu(N)B-(0.10+1/R)B`,
 'Adjust a nutrient pulse feeding a sunlit coastal layer. Compare when nutrient concentration peaks with when phytoplankton biomass peaks. Short surface residence exports biomass faster and can weaken the response. This is an idealized two-variable ecosystem budget.',
 ([pulse,length,residence,day])=>{
  const rows=bloomAfterPulse(pulse,residence,length),now=rows[Math.round(day/.15)];
  const nPeak=rows.reduce((a,b)=>b.nutrient>a.nutrient?b:a),bPeak=rows.reduce((a,b)=>b.biomass>a.biomass?b:a);
  const nx=(a:number)=>-.21+a/27*1.04,nY=(v:number)=>.09+.49*v/Math.max(.18,nPeak.nutrient),bY=(v:number)=>-.52+.43*v/Math.max(.18,bPeak.biomass);
  const h=rail('day to inspect',3,day,0,27);
  return {lines:[box(-.86,-.54,.49,1.17,navy),box(-.86,.33,.49,.30,color(now.biomass/Math.max(.20,bPeak.biomass))),
    fill([[-.86,-.54],[-.86,.19],[-.75,.19],[-.60,-.24],[-.37,-.53]],sand),
    ...arrow([-.52,-.40],[-.66,.12+now.supply*.22],cyan),
    box(nx(1),-.54,nx(length)-nx(0),1.18,'#244660'),
    L(rows.map(p=>[nx(p.day),nY(p.nutrient)]),cyan,2.4),L(rows.map(p=>[nx(p.day),bY(p.biomass)]),sea,2.5),
    L([[nx(day),-.57],[nx(day),.62]],gold,1.25),track(h)],
   dots:[D(nx(nPeak.day),nY(nPeak.nutrient),4,cyan),D(nx(bPeak.day),bY(bPeak.biomass),4,sea),D(...h.at,5,gold),
    note(-.86,.84,'Coastal section'),note(-.19,.84,'Nutrient · cyan'),note(.32,-.68,'Biomass · mint')],
   handles:[h],metrics:[M('Nutrient',now.nutrient),M('Biomass',now.biomass),M('Nutrient peak day',nPeak.day),M('Biomass peak day',bPeak.day)],
   data:[{label:'Nutrient by day',points:rows.map(p=>[p.day,p.nutrient])},{label:'Biomass by day',points:rows.map(p=>[p.day,p.biomass])}]};
 });

const components=[[-1.8,3.1,-.9],[-.9,4.5,.85],[.15,5.6,-.64],[.85,6.4,.56],[1.65,7.6,-.48],[2.75,9.4,.31]];
function waveParts([spread,amplitude,focus,offset]:number[],x:number,z:number,time:number){
 return components.map(([phase,k,ky])=>amplitude*Math.cos(k*(x-focus)+ky*z-Math.sqrt(g*k/25)*(time+offset)+phase*spread*Math.PI/180));
}
export function rogueWave(values:number[],x:number,z:number,time:number){
 return waveParts(values,x,z,time).reduce((a,b)=>a+b,0);
}
add('Rogue-wave interference',[
 P('Phase spread',0,100,1,15,'°'),P('Amplitude per component',.12,.82,.01,.48,'m'),P('Focal buoy position',-.70,.70,.01,0),
 P('Time from alignment',-4,4,.05,0,'s')
],String.raw`\eta(\mathbf x,t)=\sum_j a\cos(\mathbf k_j\!\cdot\!(\mathbf x-\mathbf x_f)-\omega_jt+\phi_j)`,
 'Align the six component crests and watch the wave packet grow around a focal buoy. Spread their phases at the same amplitude to weaken the momentary focus. This linear directional superposition illustrates constructive interference without simulating breaking.',
 (values,time)=>{
  const [spread,amplitude,focus]=values,at=(x:number,y:number):Point=>[.70*x,.14+y*.46/(6*amplitude)];
  const packets=path(180,u=>{const x=mix(-1.2,1.2,u);return at(x,rogueWave(values,x,0,time));});
  const peak=rogueWave(values,focus,0,time),parts=waveParts(values,focus,0,time),h=rail('phase spread',0,spread,0,100);
  return {lines:[fill([[-.84,-.43],...packets,[.84,-.43]],navy),L(packets,cyan,2.9),
    L([at(focus,-6*amplitude),at(focus,6*amplitude)],grid,1.15),
    ...parts.map((p,i)=>{const x=-.73+i*.17;return L([[x,-.56],[x,-.56+p/amplitude*.13]],p>=0?sea:violet,5);}),track(h)],
   dots:[D(...at(focus,peak),6,gold),D(...h.at,5,gold),note(-.83,.83,'Directional wave packet'),note(.31,-.61,'Six component crests')],
   handles:[h],metrics:[M('Focal displacement',peak,'m'),M('Sum of component amplitudes',6*amplitude,'m'),M('Focal component power proxy',3*amplitude*amplitude,'m²')],
   data:[{label:'Instantaneous transect elevation (m)',points:path(160,u=>{const x=mix(-1.2,1.2,u);return [x,rogueWave(values,x,0,time)];})},
    {label:'Signed focal component displacement (m)',points:parts.map((p,i)=>[i+1,p])}]};
 });

const inletChange=(angle:number,days:number,width:number,bypass:number)=>{
 const transport=Math.sin(angle*Math.PI/90)*(1-bypass),dx=.0105*transport*days,shift=.43*Math.tanh(dx/.43);
 return {center:shift,width,transport};
};
add('Barrier island inlet migration',[
 P('Incident wave angle',-42,42,1,27,'°'),P('Elapsed time',0,120,1,48,'days'),
 P('Initial inlet width',.12,.48,.01,.23,'km'),P('Bypassed fraction',0,1,.02,.25)
],String.raw`\Delta x=X_s\tanh\!\left[K(1-b)\sin(2\theta)\Delta t/X_s\right]`,
 'Reverse the incident wave angle and follow a gap between barrier islands. One bank deposits while the other erodes, shifting the paired shorelines. Increase bypass to send more transport past the inlet and reduce migration. These stylized rules do not forecast a particular shoreline.',
 ([angle,days,width,bypass],time)=>{
  const r=inletChange(angle,days,width,bypass),edges=(c:number)=>[c-width/2,c+width/2];
  const [a,b]=edges(r.center),h=rail('incident wave angle',0,angle,-42,42);
  const coast=(left:boolean)=>{const x=left?a:b;return fill(left?[[-.88,-.23],[-.88,.23],[x-.10,.20],[x,.11],[x,-.10],[x-.08,-.21]]:
   [[x,-.10],[x,.11],[x+.10,.20],[.88,.22],[.88,-.23],[x+.08,-.20]],sand);};
  const wave=steps(7).map(i=>{const x=-.79+i*.255;return L([[x,.56],[x+.13*Math.sin(angle*Math.PI/180),.42]],cyan,1.3);});
  return {lines:[box(-.88,-.62,1.76,1.28,navy),...wave,coast(true),coast(false),
    ...edges(0).map(x=>L([[x,-.30],[x,.29]],white,1)),
    ...(Math.abs(r.center)>.02?arrow([0,-.44],[r.center,-.44],gold):[]),track(h)],
   dots:[D(r.center,.01,5,cyan),D(...h.at,5,gold),D(a,-.15+Math.sin(time)*.015,4,r.transport>0?sea:coral),
    D(b,-.15,4,r.transport>0?coral:sea),note(-.84,.83,'Barrier migration plan'),note(-.83,-.68,'White marks · initial banks')],
   handles:[h],metrics:[M('Centroid shift',r.center,'km'),M('Longshore forcing index',r.transport),M('Gap width',r.width,'km')],
   data:[{label:'Inlet center (km) by elapsed day',points:path(100,u=>[120*u,inletChange(angle,120*u,width,bypass).center])}]};
 });

export function langmuirVelocity([strength,phase]:number[],x:number,depth:number):Point{
 const k=2*Math.PI,theta=k*(x-phase);
 return [-strength*Math.sin(theta)*Math.cos(Math.PI*depth),2*strength*Math.cos(theta)*Math.sin(Math.PI*depth)];
}

export function langmuirTrajectory(values:number[],start:Point,duration:number):Point[]{
 let [x,d]=start;
 return path(100,()=>{
  const p:Point=[x,d],dt=duration/100,[u0,w0]=langmuirVelocity(values,x,d);
  const [u,w]=langmuirVelocity(values,x+dt*u0/2,d+dt*w0/2);
  x=clamp(x+dt*u,-1.4,1.4);d=clamp(d+dt*w,0,1);
  return p;
 });
}
add('Langmuir circulation',[
 P('Roll strength',0,.70,.01,.34),P('Windrow shift',-.25,.25,.01,0),P('Bead release x',-.9,.9,.01,.22),
 P('Elapsed drift',0,3,.05,1.25)
],String.raw`\psi=-U\sin(2\pi(x-x_w))\sin(\pi d)/\pi`,
 'Drop floating beads into a crosswind slice. Neighboring rolls converge at the surface over downwelling lines, which can collect floating material into windrows. The prescribed streamfunction illustrates circulation geometry. It does not predict whether rolls form in a given sea state.',
 (values,time)=>{
  const [strength,,release,duration]=values,elapsed=duration+time*.24,at=(x:number,d:number):Point=>[x*.84,.55-d*1.13];
  const h=rail('bead release x',2,release,-.9,.9);
  const chars=steps(44).flatMap(i=>{
   const x=-.90+(i%11)*.18,d=.09+Math.floor(i/11)*.26,[u,w]=langmuirVelocity(values,x,d);
   return Math.hypot(u,w)<.035?[]:arrow(at(x,d),at(x+.15*u,d+.11*w),d<.35?cyan:violet);
  });
  const surface=steps(13).map(i=>langmuirTrajectory(values,[clamp(release+(i-6)*.041,-.99,.99),0],elapsed).at(-1)!);
  const lines=steps(8).map(i=>langmuirTrajectory(values,[-.85+i*.24,i%2?.22:.60],3.0).map(p=>at(...p)));
  return {lines:[box(-.86,-.59,1.72,1.14,navy),L([[-.86,.55],[.86,.55]],cyan,1.9),...lines.map(p=>L(p,'#526aa7',1.5)),...chars,track(h)],
   dots:[...surface.map(p=>D(...at(...p),3,sea)),D(...h.at,5,gold),note(-.85,.83,'Crosswind velocity section'),note(-.82,-.68,'Mint beads · surface windrows',sea)],
   handles:[h],metrics:[M('Roll strength',strength),M('Bead center',surface[6][0]),M('Downward mid-depth velocity at nearest windrow',2*strength)],
   data:[{label:'Surface bead x after drift by bead index',points:surface.map(([x],i)=>[i+1,x])},
    {label:'Mid-depth downwelling velocity by crosswind x',points:path(100,u=>{const x=2*u-1;return [x,langmuirVelocity(values,x,.5)[1]];})}]};
 });

add('Wave setup versus surge',[
 P('Breaking wave height',0,4.8,.05,2.4,'m'),P('Onshore wind stress',0,1.3,.01,.42,'Pa'),
 P('Atmospheric pressure deficit',0,70,1,26,'hPa'),P('Gauge shoreward position',0,100,1,90,'%')
],String.raw`\eta_{\rm surge}=\frac{\tau L}{\rho gh}+\frac{\Delta p}{\rho g},\qquad \eta_{\rm setup}=0.17H_b\max(0,(x-x_b)/(1-x_b))`,
 'Turn wave forcing and storm forcing up independently, then move the gauge from the shelf into the surf zone. The modeled surge shifts the still-water datum across the section. Breaking waves add a localized mean rise near shore. The two simple estimates are combined linearly.',
 ([wave,stress,pressure,probe])=>{
  const surge=stress*80000/(1025*g*18)+pressure*100/(1025*g);
  const setup=(x:number)=>.17*wave*Math.max(0,(x-.58)/.42),at=(x:number,y:number):Point=>[-.84+1.65*x,.13+.37*y];
  const x=probe/100,total=surge+setup(x),h=rail('gauge shoreward position',3,probe,0,100);
  const bed=path(48,u=>at(u,-1.17+1.34*u**2.1));
  const still=path(48,u=>at(u,surge)),combined=path(72,u=>at(u,surge+setup(u)));
  return {lines:[fill([...combined,...bed.slice().reverse()],navy),fill([...bed,[.81,-.60],[-.84,-.60]],sand),
    L([at(0,0),at(1,0)],grid,1.4),L(still,violet,2),L(combined,cyan,2.7),
    L([at(x,-.87),at(x,total)],gold,1.4),track(h)],
   dots:[D(...at(x,total),5,gold),D(...h.at,5,gold),note(-.84,.87,'Shelf and surf zone'),note(-.85,-.67,'Storm surge · violet',violet),note(.24,-.67,'Total mean level',cyan)],
   handles:[h],metrics:[M('Broad surge',surge,'m'),M('Local wave setup',setup(x),'m'),M('Gauge total',total,'m')],
   data:[{label:'Surge (m) along normalized offshore to shore distance',points:path(60,u=>[u,surge])},
    {label:'Wave setup (m) along normalized offshore to shore distance',points:path(60,u=>[u,setup(u)])}]};
 });

type TracerStatus='active'|'stranded'|'exited';
function tracerRun(duration:number,windage:number,release:number,flow:number){
 return steps(22).map(i=>{
  const fromInlet=i<11,k=i%11,combined=fromInlet?release:1-release;
  let x=-.7+1.17*combined+.019*(k%4),y=-.33+.52*combined+.035*Math.floor(k/4);
  let status:TracerStatus='active';
  const trace=path(60,()=>{
   const p:Point=[x,y];
   if(status!=='active')return p;
   const dt=duration/60,u=.12*flow-.15*y+windage*.12,v=.12*x-.033+windage*.14;
   x+=dt*u;y+=dt*v;
   const shore=-.53+.07*Math.sin(3*x);
   if(y<shore){y=shore;status='stranded';}
   else if(Math.abs(x)>.87||y>.76){x=clamp(x,-.87,.87);y=Math.min(.76,y);status='exited';}
   return p;
  });
  return {trace,fromInlet,status};
 });
}
add('Plastic tracer pathways',[
 P('Simulated drift time',0,13,.1,6.2,'days'),P('Windage contribution',0,1,.02,.35),
 P('Release separation',0,1,.02,.2),P('Alongshore current strength',-.9,1.1,.02,.50)
],String.raw`\dot{\mathbf x}=\mathbf u_{\rm water}+c_w\mathbf u_{\rm wind}\quad\text{(prescribed)}`,
 'Compare two equal marker cohorts released near the coast and offshore. Increase windage to change their trajectories and final destinations. A marker stops when it strands or leaves the modeled region, so the group counts always sum to the number released.',
 ([duration,windage,separation,flow])=>{
  const rows=tracerRun(duration,windage,.5-separation*.5,flow),at=([x,y]:Point):Point=>[x,y*.76];
  const h=rail('windage contribution',1,windage,0,1),count=(s:TracerStatus)=>rows.filter(p=>p.status===s).length;
  return {lines:[box(-.89,-.50,1.78,1.17,navy),fill([[-.89,-.53],...path(64,u=>at([mix(-.89,.89,u),-.53+.07*Math.sin(3*mix(-.89,.89,u))])),[.89,-.53]],sand),
    ...rows.map(p=>L(p.trace.map(at),p.fromInlet?sea:violet,1.4)),track(h)],
   dots:[...rows.map(p=>D(...at(p.trace.at(-1)!),p.status==='active'?3:4,p.fromInlet?sea:violet)),
    D(...h.at,5,gold),note(-.85,.85,'Drift map and coast'),note(-.83,-.65,'Coastal cohort',sea),note(.26,-.65,'Offshore cohort',violet)],
   handles:[h],metrics:[M('Active',count('active')),M('Stranded',count('stranded')),M('Exited',count('exited'))],
   data:[{label:'Final x and y · coastal cohort',points:rows.filter(p=>p.fromInlet).map(p=>p.trace.at(-1)!)},
    {label:'Final x and y · offshore cohort',points:rows.filter(p=>!p.fromInlet).map(p=>p.trace.at(-1)!)}]};
 });

export function seicheElevation(amplitude:number,mode:number,position:number,phase:number){
 return amplitude*Math.cos(mode*Math.PI*position)*Math.cos(tau*phase);
}
add('Standing harbor seiche',[
 P('Harbor length',350,2600,10,1240,'m'),P('Uniform depth',3,42,.5,9,'m'),P('Gauge along basin',0,1,.01,.72),
 P('Mode number',1,3,1,1),P('Phase to inspect',0,1,.01,.18)
],String.raw`\eta=A\cos(n\pi x/L)\cos(\omega t),\qquad T=2L/(n\sqrt{gh})`,
 'Move a gauge from the end wall into the harbor. The standing wave has fixed water-level nodes and antinodes. Compare the two end-wall gauges as the phase advances. This is a closed, uniform-depth basin with linear shallow-water dynamics.',
 ([length,depth,gauge,mode,phase],time)=>{
  const period=2*length/(mode*Math.sqrt(g*depth)),p=phase+time*.15;
  const at=(x:number,y:number):Point=>[-.85+1.70*x,.12+y*.95],surface=path(140,u=>at(u,seicheElevation(.43,mode,u,p)));
  const nodeLines=steps(mode).map(i=>{const x=(i+.5)/mode;return L([at(x,-.57),at(x,.51)],violet,1.15);});
  const h=rail('gauge along basin',2,gauge,0,1),current=seicheElevation(.43,mode,gauge,p);
  return {lines:[fill([at(0,-.57),...surface,at(1,-.57)],navy),L([at(0,.49),at(0,-.57),at(1,-.57),at(1,.49)],sand,4),...nodeLines,
    L(surface,cyan,2.7),L([at(gauge,-.56),at(gauge,current)],gold,1.35),track(h)],
   dots:[D(...at(gauge,current),6,gold),D(...h.at,5,gold),note(-.85,.85,'Closed basin standing wave'),note(-.84,-.69,'Violet marks · elevation nodes',violet)],
   handles:[h],metrics:[M('Mode period',period,'s'),M('Gauge height anomaly',current,'m'),M('Left end anomaly',seicheElevation(.43,mode,0,p),'m'),
    M('Right end anomaly',seicheElevation(.43,mode,1,p),'m')],
   data:[{label:'Instantaneous surface elevation (m) along harbor',points:path(140,u=>[length*u,seicheElevation(.43,mode,u,p)])}]};
 });

export function undertowProfile(depth:number,height:number,peaked:number,d:number){
 const alpha=.2+peaked*.14,norm=alpha*(1-Math.exp(-1/alpha)),scale=.24*height*height/depth;
 return scale*(Math.exp(-d/depth/alpha)/norm-1);
}
add('Surf-zone undertow',[
 P('Breaking wave height',0,2.7,.05,1.6,'m'),P('Water depth',1,7,.1,3,'m'),
 P('Depth probe',0,100,1,58,'%'),P('Surface transport spread',0,1,.02,.36)
],String.raw`u(d)=U\left[\frac{e^{-d/(h\alpha)}}{\alpha(1-e^{-1/\alpha})}-1\right],\quad\int_0^h u\,\mathrm dd=0`,
 'Lower a probe through a shoreward surface transport layer and deeper return flow. The shaded profile shows where the signed flux changes direction. This closed, steady teaching section prescribes an exponential surface contribution and a compensating uniform return.',
 ([wave,depth,probe,spread])=>{
  const sample=(d:number)=>undertowProfile(depth,wave,spread,d),max=Math.max(.08,Math.abs(sample(0)),Math.abs(sample(depth))),y=(d:number)=>.62-d/depth*1.19;
  const at=(d:number,u:number):Point=>[.34+.47*u/max,y(d)],d=depth*probe/100;
  const profile=path(100,f=>[f*depth,sample(f*depth)]),p=at(d,sample(d));
  const strips=steps(24).flatMap(i=>{
   const z=depth*i/23,u=sample(z),c=u>=0?sea:violet;
   return [L([[.34,y(z)],at(z,u)],c,1.9)];
  });
  const h={label:'depth probe',parameter:2,at:[-.88,y(d)] as Point,min:[-.88,y(0)] as Point,max:[-.88,y(depth)] as Point};
  const numeric=profile.slice(1).reduce((s,[,u],i)=>s+(u+profile[i][1])*depth/200,0);
  return {lines:[box(-.81,-.59,.61,1.21,navy),L([[-.81,.62],[-.21,.62]],cyan,2),
    ...steps(7).flatMap(i=>{const z=depth*(i+.5)/7,u=sample(z),a:Point=[-.52,y(z)];
     return Math.abs(u/max)<.02?[]:arrow(a,[-.52+.23*u/max,y(z)],u>=0?sea:violet);}),
    L([[.34,-.57],[.34,.62]],grid),...strips,L(profile.map(([z,u])=>at(z,u)),cyan,2),
    L([[h.at[0],p[1]],p],gold,1.2),track(h)],
   dots:[D(...p,5,gold),D(...h.at,5,gold),note(-.80,.84,'Shoreward is right'),note(-.03,.84,'Signed velocity'),note(-.81,-.71,'Mint · shoreward flow',sea)],
   handles:[h],metrics:[M('Velocity at probe',sample(d),'m/s'),M('Analytic net transport',0,'m²/s'),M('Trapezoid check',numeric,'m²/s')],
   data:[{label:'Signed cross-shore velocity (m/s) by depth (m)',points:profile}]};
 });

export function bottomEkman(interior:number,scale:number,hemisphere:number,height:number):Point{
 const p=height/scale,decay=Math.exp(-p);
 return [interior*(1-decay*Math.cos(p)),(hemisphere?-1:1)*interior*decay*Math.sin(p)];
}
add('Bottom Ekman transport',[
 P('Interior current speed',.08,.75,.01,.38,'m/s'),P('Bottom-layer scale',3,32,.5,13,'m'),
 select('Hemisphere',['Northern','Southern']),P('Meter height over bed',0,112,1,18,'m')
],String.raw`u+iv=U\bigl[1-e^{-(1+i\,s)z/\delta}\bigr],\quad \int_0^\infty v\,\mathrm dz=sU\delta/2`,
 'Raise a profiler from the no-slip seabed toward the interior current. Compare the turning velocity vectors with their hodograph, then flip hemisphere. The idealized constant-viscosity solution reflects across the interior-flow axis under reversal.',
 ([speed,scale,hemi,height])=>{
  const xy=(z:number)=>bottomEkman(speed,scale,hemi,z),p=xy(height),at=([a,b]:Point):Point=>[.05+a/speed*.68,.10+b/speed*1.35];
  const y=(z:number)=>-.54+z/112*1.13,h={label:'meter height over bed',parameter:3,at:[-.87,y(height)] as Point,min:[-.87,y(0)] as Point,max:[-.87,y(112)] as Point};
  return {lines:[box(-.81,-.54,.74,1.14,navy),box(-.81,-.60,.74,.06,sand),
    ...steps(9).flatMap(i=>{const z=i*13,vel=xy(z);return i===0?[]:arrow([-.70,y(z)],[-.70+.52*vel[0]/speed,y(z)+.18*vel[1]/speed],cyan);}),
    ...arrow([.05,.10],at([speed,0]),grid),L(path(180,u=>at(xy(112*u))),violet,2.7),...arrow([.05,.10],at(p),gold),track(h)],
   dots:[D(...at(p),5,gold),D(...h.at,5,gold),note(-.80,.85,'Height above seabed'),note(.10,.85,'Velocity hodograph'),note(.18,-.68,'Gold · selected vector',gold)],
   handles:[h],metrics:[M('Along-interior current',p[0],'m/s'),M('Cross-interior current',p[1],'m/s'),
    M('Cross-current transport',speed*scale*(hemi?-1:1)/2,'m²/s')],
   data:[{label:'Along-interior velocity (m/s) by height over bed (m)',points:path(112,u=>[112*u,xy(112*u)[0]])},
    {label:'Cross-interior velocity (m/s) by height over bed (m)',points:path(112,u=>[112*u,xy(112*u)[1]])}]};
 });
