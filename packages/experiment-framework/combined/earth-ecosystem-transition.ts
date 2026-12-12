import {earth,ecosystem} from './space-earth-life';
import {ageRatios,criticalRayleigh,floodedDays,glacierFront,glacierYear,historyLength,moraineProfile,rollParcel,rollStrength,rollVelocity,valleyLength,wetlandDay,wetlandFloor,wetlandProfile,wetlandStage} from './earth-history-geometry';
import {cyan,D,gold,L,lab,M,model,P,S,violet,white,type Point} from './tools';

const calm='#4b6281', ice='#71d3ed', till='#dca46b', rust='#ef866a';
const sample=(n:number,f:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>f(i/n));
const rect=(x0:number,y0:number,x1:number,y1:number,fill:string,edge=fill,width=1)=>
 ({...L([[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]],edge,width),fill});
const filled=(points:Point[],color:string,fill:string,width=1)=>({...L([...points,points[0]],color,width),fill});
const mix=(a:number,b:number,f:number)=>a+f*(b-a);
const fraction=(x:number)=>x-Math.floor(x);

lab(earth,'Detrital zircon age distribution',model([
 P('Young source share',0,100,1,33,'%'),P('Grains analysed',12,180,1,76),
 P('Younger source age',240,1180,10,550,'Ma'),P('Age window center',80,2980,10,570,'Ma')
],String.raw`\widehat p_j=n_j/N,\qquad t_{\rm deposition}\leq \min_i(t_i)`,
 'Mix zircon grains from two source rocks and increase the number sampled. The histogram separates their age populations, and the youngest measured grain sets an upper bound on the sediment’s age. The youngest sampled grain can miss a minor source. Ages, grain selection and the source labels are synthetic, and analytical uncertainty and lead loss are excluded.',
 ([share,count,younger,window])=>{
  const width=125,bins=25;
  const populations=[Array.from({length:bins},()=>0),Array.from({length:bins},()=>0)];
  const grains=Array.from({length:count},(_,i)=>{
   const source=Number(fraction(.021+i*.61803398875)>=share/100);
   const jitter=(fraction(.274+i*.754877666)-.5)+(fraction(.493+i*.569840291)-.5);
   return {age:(source?2150:younger)+jitter*(source?360:150),source};
  });
  for(const {age,source} of grains)populations[source][Math.floor(age/width)]++;
  const youngest=Math.min(...grains.map(g=>g.age));
  const nMax=Math.max(1,...populations[0].map((n,i)=>n+populations[1][i]));
  const x=(a:number)=>-.78+1.56*a/(width*bins),base=-.5;
  const y=(n:number)=>base+n*.82/nMax;
  const marks=[0,1000,2000,3000].map(a=>D(x(a),-.62,2,white,a+' Ma'));
  const bars=populations[0].flatMap((n,i)=>{
   const old=populations[1][i], left=x(i*width)+.004,right=x((i+1)*width)-.004;
   return [...(n?[rect(left,base,right,y(n),'#306886',cyan)]:[]),
    ...(old?[rect(left,y(n),right,y(n+old),'#77588f',violet)]:[])];
  });
  const selected=grains.filter(g=>Math.abs(g.age-window)<=125).length;
  return {lines:[...bars,L([[x(0),base],[x(width*bins),base]],calm),
    L([[x(youngest),base],[x(youngest),.36]],gold,2),
    L([[x(Math.max(0,window-125)),-.39],[x(window+125),-.39]],white,2)],
   dots:[...marks,D(-.75,.56,3,cyan,'Young source'),D(.10,.56,3,violet,'Old source'),D(-.75,.42,3,gold,'Youngest grain')],
   handles:[{label:'the age window',parameter:3,at:[x(window),-.39],min:[x(80),-.39],max:[x(2980),-.39]}],
   metrics:[M('Youngest observed grain',youngest,'Ma'),M('Young-source grains',grains.filter(g=>g.source===0).length),
    M('Grains in 250 Ma window',selected)],
   data:populations.map((row,source)=>({label:(source?'Old':'Young')+' source counts by bin center (Ma)',points:row.map((n,i):Point=>[(i+.5)*width,n])}))};
 }));

lab(earth,'Mantle convection patterns',model([
 P('Log₁₀ Rayleigh number',2.7,6,.01,4.25),P('Roll count',1,4,1,2),P('Parcel clock',0,12,.25,2.5,'model s')
],String.raw`Ra=\frac{\rho g\alpha \Delta T H^3}{\eta\kappa},\qquad \psi\propto \sin(\pi \xi)\sin(\pi z)`,
 'Raise the Rayleigh number past the reference threshold and follow parcels in alternating rolls. The rolls carry warmer material up from the base and cooler material down from the lid. This is a prescribed incompressible flow in a heated layer. The ideal layer threshold is illustrative for the mantle, where geometry, variable viscosity, and plates complicate flow.',
 ([logRa,cells,clock],time)=>{
  const strength=rollStrength(logRa),elapsed=clock+time;
  const at=(u:number,v:number):Point=>[-.78+1.56*u,-.54+1.04*v];
  const background=['#3b254d','#4b294c','#4a2b54','#3f3059','#34345e','#2b385e','#223d61','#224767'];
  const strips=background.map((fill,i)=>rect(-.78,at(0,i/8)[1],.78,at(0,(i+1)/8)[1],fill));
  const velocityArrows=Array.from({length:36},(_,i)=>{
   const u=(i%12+.5)/12,v=(Math.floor(i/12)+1)/4,[dx,dy]=rollVelocity(u,v,cells,strength);
   if(Math.hypot(dx,dy)<.05)return [];
   const origin=at(u,v),end=at(u+.043*dx,v+.075*dy);
   const dxDraw=end[0]-origin[0],dyDraw=end[1]-origin[1],length=Math.hypot(dxDraw,dyDraw);
   return [L([origin,end],white,1),L([[end[0]-.4*dxDraw+.14*dyDraw,end[1]-.4*dyDraw-.14*dxDraw],end,
    [end[0]-.4*dxDraw-.14*dyDraw,end[1]-.4*dyDraw+.14*dxDraw]],white,Math.max(1,length*9))];
  }).flat();
  const parcels=Array.from({length:cells*8},(_,i)=>{
   const cell=Math.floor(i/8),u=(cell+.18+.65*fraction(i*.75487766))/cells,v=.18+.64*fraction(i*.61803399);
   const [x,z]=rollParcel(u,v,elapsed,cells,strength);
   return D(...at(x,z),3.5,z<.5?gold:cyan);
  });
  return {lines:[...strips,L([at(0,0),at(1,0)],rust,3),L([at(0,1),at(1,1)],cyan,3),...velocityArrows,
    ...Array.from({length:cells-1},(_,i)=>L([at((i+1)/cells,0),at((i+1)/cells,1)],calm,1))],
   dots:[...parcels,D(-.73,.66,3,cyan,'Cool lid'),D(-.73,-.69,3,rust,'Warm base')],
   metrics:[M('Rayleigh number',10**logRa),M('Relative to ideal onset',10**logRa/criticalRayleigh,'×'),
    ['Modeled regime',strength>0?'Circulating rolls':'Conductive reference']],
   data:[S('Mid-depth vertical speed (layer depths/model s) by horizontal position',1,u=>rollVelocity(u,.5,cells,strength)[1])]};
 }));

lab(earth,'Glacial moraine deposition',model([
 P('Mid-retreat pause',0,26,1,16,'yr'),P('Elapsed retreat history',0,90,1,58,'yr'),
 P('Initial terminus hold',2,18,1,12,'yr'),P('Equivalent debris supply',.12,1.2,.02,.62,'m/yr')
],String.raw`h(x,t)=q\int_0^t \exp[-(x-x_f(s))^2/(2\sigma^2)]\,ds`,
 'Pause a retreating glacier and see debris accumulate where its margin stays in one place. The outer terminal ridge forms at the former maximum extent, and a second ridge records a pause during retreat. The side profile exaggerates relief and deposits a fixed-width synthetic sediment kernel along a prescribed valley path.',
 ([pause,age,initial,supply],time)=>{
  const year=glacierYear(age,time),front=glacierFront(year,initial,pause),profile=moraineProfile(year,initial,pause,supply);
  const x=(d:number)=>-.77+1.54*d/valleyLength,bed=(d:number)=>-.36-.036*d;
  const section=profile.map(([d,h]):Point=>[x(d),bed(d)+.035*h]);
  const terminus:Point=[x(front),bed(front)];
  const glacier=sample(35,f=>{
   const d=f*front;
   return [x(d),bed(d)+.61*(1-f)**.56];
  });
  const ground=sample(35,f=>[x(f*valleyLength),bed(f*valleyLength)]);
  const driftRidge=profile.filter(([d])=>Math.abs(d-2.95)<.17).reduce((h,[,m])=>Math.max(h,m),0);
  return {lines:[filled([...ground,[.77,-.68],[-.77,-.68]],calm,'#373040'),
    filled([...section,...ground.slice().reverse()],till,'#664a43',2),
    filled([...glacier,...sample(35,f=>[x(front*(1-f)),bed(front*(1-f))])],ice,'#2d6581',2),
    L([[-.77,.59],[.77,.59]],calm,1)],
   dots:[D(...terminus,4,cyan,'Active margin'),D(x(4.6),.31,3,gold,'Terminal ridge'),
    D(x(2.95),.39,3,till,'Pause ridge')],
   handles:[{label:'the retreat history',parameter:1,at:[x(valleyLength*age/historyLength),.59],min:[-.77,.59],max:[.77,.59]}],
   metrics:[M('Elapsed history',year,'yr'),M('Active terminus position',front,'km'),
    M('Pause-ridge thickness',driftRidge,'m')],
   data:[{label:'Deposited thickness (m) along valley (km)',points:profile},
    S('Terminus position (km) by year',historyLength,t=>glacierFront(t,initial,pause))]};
 }));

lab(earth,'Uranium–lead concordia concept',model([
 P('Radiogenic lead lost in event',0,100,1,46,'%'),P('Zircon crystallization age',1,4.1,.05,2.8,'Ga'),
 P('Lead-loss event age / formation age',0,95,1,31,'%')
],String.raw`R_i(t)=e^{\lambda_i t}-1,\qquad R_i^\prime=fR_i(T)+(1-f)R_i(L)`,
 'A closed zircon gives the same age in the two uranium–lead clocks and plots on concordia. Drag the synthetic measurement along discordia by changing the fraction of lead lost. The two intersections with concordia mark crystallization and the lead-loss event. This ideal single-event model loses the same radiogenic lead fraction in both isotope systems and excludes common lead.',
 ([loss,age,eventShare])=>{
  const event=age*eventShare/100, high=ageRatios(age+.25), birth=ageRatios(age), after=ageRatios(event);
  const at=([x,y]:Point):Point=>[-.74+1.48*x/high[0],-.54+1.06*y/high[1]];
  const curve={label:'Concordia ratios · x 207Pb/235U, y 206Pb/238U',points:sample(115,u=>ageRatios(u*(age+.25)))};
  const ratios:Point=[mix(birth[0],after[0],loss/100),mix(birth[1],after[1],loss/100)];
  const on=at(birth),off=at(after),current=at(ratios);
  const years=[.5,1,1.5,2,2.5,3,3.5,4].filter(x=>x<age+.22&&Math.abs(x-age)>.19&&Math.abs(x-event)>.15);
  const labels=years.map(t=>D(...at(ageRatios(t)),2,cyan,t.toFixed(1)));
  const a235=Math.log1p(ratios[0])*.7038/Math.LN2,a238=Math.log1p(ratios[1])*4.468/Math.LN2;
  return {lines:[L([[-.74,.54],[-.74,-.54],[.75,-.54]], calm),L(curve.points.map(at),cyan,3),
   L([on,off],gold,2),L([[-.74,current[1]],current,[current[0],-.54]],calm,1)],
   dots:[...labels,D(...on,4,cyan,'Formation'),D(...off,4,gold,'Pb-loss event'),
    D(-.72,.64,3,cyan,'Concordia ages (Ga)'),D(-.71,-.69,3,white,'²⁰⁷Pb / ²³⁵U →'),D(-.71,.45,3,white,'²⁰⁶Pb / ²³⁸U ↑')],
   handles:[{label:'the zircon measurement',parameter:0,at:current,min:on,max:off}],
   metrics:[M('Apparent ²⁰⁷Pb/²³⁵U age',a235,'Ga'),M('Apparent ²⁰⁶Pb/²³⁸U age',a238,'Ga'),
    M('Apparent age difference',Math.abs(a235-a238)*1000,'Ma')],
   data:[curve,{label:'Discordia ratios · x 207Pb/235U, y 206Pb/238U',points:[after,ratios,birth]}]};
 }));

lab(ecosystem,'Wetland hydroperiod',model([
 P('Mean water stage',-.32,.58,.01,.18,'m'),P('Seasonal stage amplitude',.06,.52,.01,.29,'m'),
 P('Shelf surface height',.03,.48,.01,.15,'m'),P('Day of year',1,365,1,104)
],String.raw`z(t)=\bar z+A\cos[2\pi(t-100)/365],\qquad D(z_s)=\int_0^{365}\mathbf1_{z(t)>z_s}\,dt`,
 'Slide the marsh shelf up or down and compare its flooded days with the basin floor. Both receive the same seasonal water level. Shelf elevation changes the duration of inundation and which days are flooded. The water stage is prescribed, so this demonstration isolates hydroperiod from soil storage, storms and tides.',
 ([mean,amplitude,shelf,chosenDay],time)=>{
  const day=wetlandDay(chosenDay,time), stage=(d:number)=>wetlandStage(d,mean,amplitude);
  const floor=wetlandFloor, level=stage(day), top=.34;
  const sy=(z:number)=>top+.50*z;
  const cx=(d:number)=>-.77+1.54*(d-1)/364, cy=(z:number)=>-.42+.23*z;
  const profile=wetlandProfile(shelf);
  const topography:Point[]=profile.map(([x,z])=>[x,sy(z)]);
  const wet:ReturnType<typeof filled>[]=[];
  for(let i=0;i<profile.length-1;i++){
   const [ax,a]=profile[i],[bx,b]=profile[i+1];
   if(a>=level&&b>=level)continue;
   const cut=a===b?ax:mix(ax,bx,(level-a)/(b-a));
   const l=a<level?ax:cut,r=b<level?bx:cut;
   wet.push(filled([[l,sy(Math.min(a,level))],[r,sy(Math.min(b,level))],[r,sy(level)],[l,sy(level)]], '#437b8e','#346d8d',1));
  }
  const series=S('Water stage (m) by day of year',365,stage,1);
  const flooded=sample(364,f=>{
   const d=1+364*f;
   return [cx(d),stage(d)>shelf?1:0];
  });
  return {lines:[filled([...topography,[.75,.20],[-.76,.20]],gold,'#57503f',2),...wet,L(topography,gold,2),
   L(series.points.map(([d,z]):Point=>[cx(d),cy(z)]),cyan,2.7),
   L([[cx(1),cy(shelf)],[cx(365),cy(shelf)]],gold,1),
   L([[cx(1),cy(floor)],[cx(365),cy(floor)]],violet,1),
   ...flooded.flatMap(([x,state],i)=>state&&i>0?[L([[flooded[i-1][0],-.69],[x,-.69]],cyan,2)]:[])],
   dots:[D(.36,sy(floor)-.09,3,violet,'Basin'),D(-.55,sy(shelf)+.06,3,gold,'Shelf'),
    D(cx(day),cy(level),4,cyan),D(-.76,-.77,3,cyan,'Shelf flooded')],
   handles:[{label:'the wetland shelf',parameter:2,at:[-.29,sy(shelf)],min:[-.29,sy(.03)],max:[-.29,sy(.48)]}],
   metrics:[M('Shelf hydroperiod',floodedDays(mean,amplitude,shelf),'days/yr'),
    M('Basin hydroperiod',floodedDays(mean,amplitude,floor),'days/yr'),M('Water level on day '+Math.round(day),level,'m')],
   data:[series,{label:'Shelf inundation (1 = flooded) by day',points:sample(364,u=>[1+u*364,Number(stage(1+u*364)>shelf)])}]};
 }));
