import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,surface,violet,white,type Bank,type Model,type Point,type XYZ} from './tools';

export const architectureFinalC:Bank={};
export const crossFinalBuilt:Record<string,Model>={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureFinalC,name,model(...args));
const cross=(id:string,...args:Parameters<typeof model>)=>{crossFinalBuilt[id]=model(...args);};
const dim='#647e9c', slate='#203651', navy='#182846', mint='#73deb7', coral='#ff977c', tau=2*Math.PI;
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const lerp=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const poly=(p:Point[],fill:string,edge=fill)=>({...L([...p,p[0]],edge,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,edge);
const text=(x:number,y:number,name:string,color=white)=>D(x,y,1,color,name);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.80)=>({
 label,parameter,at:[-.75+1.5*(value-min)/(max-min),y] as Point,min:[-.75,y] as Point,max:[.75,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.3);
const palette=(lo:number[],hi:number[],amount:number)=>'rgb('+lo.map((x,i)=>Math.round(lerp(x,hi[i],clamp(amount,0,1)))).join(',')+')';

export function panelLoss(mass:number,frequency:number){
 const ratio=Math.PI*frequency*mass/(1.204*343);
 return {power:1/(1+ratio*ratio),loss:10*Math.log10(1+ratio*ratio)};
}
add('Sound transmission mass law',[
 P('Test frequency',100,3200,10,800,'Hz'),P('Panel A surface mass',2,24,.25,8,'kg/m²'),
 P('Panel B surface mass',2,48,.25,16,'kg/m²')
],String.raw`T=[1+(\pi f m^\prime/\rho c)^2]^{-1},\quad TL=-10\log_{10}T`,
 'Sweep a test tone and compare two limp partitions. The top tracks show incident and transmitted wave envelopes. The lower curves show ideal transmission loss as frequency increases. The model assumes normal incidence and omits resonance, coincidence and flanking.',
 ([f,m1,m2],t)=>{
  const x=(hz:number)=>-.79+1.57*Math.log(hz/100)/Math.log(32);
  const y=(db:number)=>-.56+.68*db/64;
  const wave=(left:number,w:number,amp:number,base:number)=>path(78,u=>[left+w*u,base+amp*Math.cos(tau*(1.7+2.6*f/3200)*u-t*2.8)]);
  const a=panelLoss(m1,f),b=panelLoss(m2,f),bands=[a,b].flatMap((v,i)=>[
   L(wave(-.79,.65,.061,.39-i*.205),cyan,2),
   L(wave(.01,.76,Math.min(.087,.38*Math.sqrt(Math.sqrt(v.power))),.39-i*.205),i?violet:gold,2.3)
  ]);
  const h=rail('test frequency',0,f,100,3200),hz=(i:number)=>100*32**i;
  return {lines:[rect(-.86,.11,1.72,.40,slate),rect(-.105,.13,.076,.37,'#6887a6'),...bands,
    rect(-.86,-.60,1.72,.70,navy),L(path(63,u=>[x(hz(u)),y(panelLoss(m1,hz(u)).loss)]),gold,2.3),
    L(path(63,u=>[x(hz(u)),y(panelLoss(m2,hz(u)).loss)]),violet,2.3),L([[x(f),-.56],[x(f),.09]],white,.7),track(h)],
   dots:[D(x(f),y(a.loss),5,gold),D(x(f),y(b.loss),5,violet),D(...h.at,5,gold),
    text(-.79,.67,'Incident'),text(.22,.67,'Transmitted'),text(-.78,-.67,'A · gold      B · violet')],
   handles:[h],metrics:[M('Panel A loss',a.loss,'dB'),M('Panel B loss',b.loss,'dB'),M('B minus A',b.loss-a.loss,'dB'),M('Panel B transmitted power',100*b.power,'%')],
   data:[{label:'Panel A loss (dB) by frequency',points:path(100,u=>[hz(u),panelLoss(m1,hz(u)).loss])},
    {label:'Panel B loss (dB) by frequency',points:path(100,u=>[hz(u),panelLoss(m2,hz(u)).loss])}]};
 });

const courtFloor:Point[]=[[-1,-.72],[1,-.72],[1,.72],[-1,.72]];
function clipBox(points:Point[]){
 let output=points;
 for(const [axis,sign,edge] of [[0,1,-1],[0,-1,1],[1,1,-.72],[1,-1,.72]]){
  const clipped:Point[]=[];
  for(let i=0;i<output.length;i++){
   const a=output[i],b=output[(i+1)%output.length],ai=(a[axis]-edge)*sign>=0,bi=(b[axis]-edge)*sign>=0;
   if(ai)clipped.push(a);
   if(ai!==bi){const t=(edge-a[axis])/(b[axis]-a[axis]);clipped.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);}
  }
  output=clipped;
 }
 return output;
}
export function courtyardScene([width,height,altitude,bearing]:number[]){
 const h=2*height/width,ang=bearing*rad,q=h/Math.tan(altitude*rad),shift:Point=[-q*Math.sin(ang),-q*Math.cos(ang)];
 const vertex=(p:Point,y:number):XYZ=>[p[0],y,p[1]];
 const walls=courtFloor.map((a,i)=>{const b=courtFloor[(i+1)%4];return [vertex(a,0),vertex(b,0),vertex(b,h),vertex(a,h)];});
 const shadow=courtFloor.flatMap((a,i)=>{
  const b=courtFloor[(i+1)%4],inside:Point=[-(b[1]-a[1]),b[0]-a[0]];
  if(inside[0]*shift[0]+inside[1]*shift[1]<=0)return [];
  const shade=clipBox([a,b,[b[0]+shift[0],b[1]+shift[1]],[a[0]+shift[0],a[1]+shift[1]]]);
  return shade.length>=3?[shade.map(p=>vertex(p,.006))]:[];
 });
 const floor=courtFloor.map(p=>vertex(p,0));
 return {walls,floor,shadow};
}
function courtyardHorizon(width:number,height:number,angle:number){
 const a=angle*rad,reach=Math.min(1/Math.max(1e-8,Math.abs(Math.sin(a))),.72/Math.max(1e-8,Math.abs(Math.cos(a))));
 return Math.atan2(2*height/width,reach)/rad;
}
add('Courtyard aspect ratio',[
 P('Court width',5,22,.25,12,'m'),P('Wall height',0,15,.25,6,'m'),P('Sun altitude',7,83,1,38,'°'),
 P('Sun bearing',0,360,1,37,'°')
],String.raw`\alpha_{\mathrm{obstructed}}(\phi)=\tan^{-1}[H/d(\phi)],\quad \ell=H/\tan\alpha_{\mathrm{sun}}`,
 'Raise the walls and turn the sun around the court. The plan shows projected wall shadows. The skyline curve shows the elevation above which a center observer can see open sky in each direction. The geometry has a rectangular floor and opaque walls.',
 ([width,height,altitude,bearing])=>{
  const g=courtyardScene([width,height,altitude,bearing]),at=([x,,z]:XYZ):Point=>[-.39+x*.42,.12+z*.73];
  const horizons=path(180,u=>[360*u,courtyardHorizon(width,height,360*u)]);
  const obstruction=courtyardHorizon(width,height,bearing),sky=horizons.slice(0,-1).reduce((sum,[,alt])=>sum+1-Math.sin(alt*rad),0)/180;
  const graph=([angle,alt]:Point):Point=>[.11+.71*angle/360,-.48+alt*.012];
  const h=rail('sun altitude',2,altitude,7,83);
  return {lines:[poly(g.floor.map(at),'#a78458',gold),...g.shadow.map(s=>poly(s.map(at),'#2e445f')),
    rect(.09,-.48,.74,1.08,slate),L(horizons.map(graph),mint,2.25),L([graph([0,altitude]),graph([360,altitude])],gold,1.35),
    L([graph([bearing,0]),graph([bearing,altitude])],white,.8),track(h)],
   dots:[D(...at([0,0,0]),5,altitude>=obstruction?gold:cyan),D(...graph([bearing,obstruction]),5,mint),D(...h.at,5,gold),
    text(-.82,.82,'Courtyard shadow'),text(.10,.82,'Skyline from center'),text(.12,-.63,'Gold · sun altitude')],
   handles:[h],metrics:[M('Height-to-width ratio',height/width),M('Visible sky solid angle',100*sky,'% of hemisphere'),
    M('Center skyline at bearing',obstruction,'°'),['Center beam',altitude>=obstruction?'Reaches floor':'Blocked by wall']],
   data:[{label:'Center skyline elevation (degrees) by bearing',points:horizons}]};
 });

const stormRate=(t:number,depth:number,duration:number)=>t<0||t>duration?0:4*depth/duration*Math.min(t/duration,1-t/duration);
export function siteHydrograph(rain:number,paved:number,capacity:number,outlet:number){
 let storage=0,input=0,infiltration=0,out=0;
 return Array.from({length:241},(_,i)=>{
  const t=i*.5,r=stormRate(t-.25,rain,38),inflow=r*.5;
  const infiltrated=Math.min(r, .33)*.5*(1-paved);
  const pool=storage+inflow-infiltrated;
  const drain=Math.min(pool,outlet*.5*Math.sqrt(Math.max(0,pool)/(capacity+1)));
  const overflow=Math.max(0,pool-drain-capacity);
  storage=pool-drain-overflow;input+=inflow;infiltration+=infiltrated;out+=drain+overflow;
  return {t,r,q:(drain+overflow)*2,storage,input,infiltration,out};
 });
}
add('Site stormwater runoff',[
 P('Storm depth',8,64,1,32,'mm'),P('Impervious cover',0,100,1,62,'%'),
 P('Detention capacity',1,48,1,13,'mm'),P('Outlet rating',.06,1.3,.01,.33,'mm/min'),
 P('Time cursor',0,120,.5,45,'min')
],String.raw`S_{i+1}=S_i+\Delta R_i-\Delta I_i-\Delta Q_{i,\mathrm{out}}`,
 'Paint more of the site impervious, then add detention or restrict the outlet. The parcel map feeds a single level-pool basin. Compare the rainfall and discharge curves while reading the stored, infiltrated and discharged depths. All depths are normalized by site area.',
 ([rain,paved,capacity,outlet,minute])=>{
  const samples=siteHydrograph(rain,paved/100,capacity,outlet),record=samples[Math.round(minute*2)];
  const colored=Array.from({length:30},(_,i)=>rect(-.83+i%6*.144,.21+Math.floor(i/6)*.104,.132,.090,(i*13)%30<paved*.30?'#9b8587':'#428b78'));
  const y=(q:number)=>-.54+.70*q/Math.max(.1,...samples.map(s=>Math.max(s.q,s.r)));
  const h=rail('time cursor',4,minute,0,120);
  return {lines:[...colored,rect(.15,.21,.66,.51,slate),rect(.16,.22,.04+.57*record.storage/capacity,.48,'#3d9ba7'),
    L(samples.map(s=>[-.80+s.t/75,y(s.r)]),cyan,2),L(samples.map(s=>[-.80+s.t/75,y(s.q)]),gold,2.4),L([[-.80+minute/75,-.56],[-.80+minute/75,.18]],white,.8),track(h)],
   dots:[D(...h.at,5,gold),text(-.81,.82,'Site parcels'),text(.19,.82,'Detention store'),text(-.79,-.65,'Cyan · rain    Gold · outlet')],
   handles:[h],metrics:[M('Rainfall input',record.input,'mm'),M('Infiltrated',record.infiltration,'mm'),M('Basin storage',record.storage,'mm'),
    M('Discharged',record.out,'mm'),M('Balance residual',Math.abs(record.input-record.infiltration-record.storage-record.out),'mm')],
   data:[{label:'Rainfall rate (mm/min)',points:samples.map(s=>[s.t,s.r])},{label:'Outlet rate (mm/min)',points:samples.map(s=>[s.t,s.q])},
    {label:'Storage (mm)',points:samples.map(s=>[s.t,s.storage])}]};
 });

export function warpedPanelScene([twist,rise]:number[]){
 const z=(x:number,y:number)=>rise*(x*x+y*y-2)+twist*x*y;
 const corners:Point[]=[[-1,-1],[1,-1],[1,1],[-1,1]];
 const actual=corners.map(([x,y]):XYZ=>[x,z(x,y),y]);
 const flat=(x:number,y:number)=>twist*(1-x+y);
 const panel=corners.map(([x,y]):XYZ=>[x,flat(x,y),y]);
 const gap=(actual[3][1]-panel[3][1])/Math.sqrt(1+2*twist*twist);
 return {mesh:surface(18,18,(u,v)=>{const x=2*u-1,y=2*v-1;return [x,z(x,y),y];}),actual,panel,gap};
}
add('Double curvature and panel distortion',[
 P('Corner twist coefficient',-.42,.42,.01,.20,'m'),P('Curvature from center to edge',0,.48,.01,.22,'m'),
 select('Overlay',['Curved support plus flat panel','Three-anchor plane only'])
],String.raw`d_4=\mathbf n\cdot(\mathbf p_4-\mathbf p_1),\quad \mathbf n=\frac{(\mathbf p_3-\mathbf p_1)\times(\mathbf p_2-\mathbf p_1)}{\|(\mathbf p_3-\mathbf p_1)\times(\mathbf p_2-\mathbf p_1)\|}`,
 'Twist a facade patch and compare its four anchors with the plane defined by the first three. The amber link shows the vertical corner offset. The inspector gives the signed perpendicular gap. The curved support may bow between anchors even when the corner gap is zero.',
 ([twist,rise,overlay])=>{
  const {mesh,actual,panel,gap}=warpedPanelScene([twist,rise]),at=([x,y,z]:XYZ):Point=>[-.05+.48*x+.26*z,.08+.37*y+.26*z];
  const fit=panel.map(at),anchors=actual.map(at),h=rail('corner twist',0,twist,-.42,.42);
  const grids=Array.from({length:7},(_,j)=>Array.from({length:19},(_,i)=>at(mesh.vertices[j*57+i])));
  const vertical=Array.from({length:7},(_,j)=>Array.from({length:19},(_,i)=>at(mesh.vertices[19*i+3*j])));
  return {lines:[poly(fit,'#30516d',cyan),...(overlay?[]:[...grids,...vertical].map(g=>L(g,mint,1.2))),
   L([fit[3],anchors[3]],gold,3.2),track(h)],
   dots:[...anchors.map(([x,y],i)=>D(x,y,5,i===3?coral:cyan,String(i+1))),D(...fit[3],4,white),D(...h.at,5,gold),
    text(-.81,.79,'Three anchors define a plane'),text(-.80,-.62,'Fourth corner · amber gap')],
   handles:[h],metrics:[M('Signed normal gap',gap,'m'),M('Vertical corner mismatch',actual[3][1]-panel[3][1],'m')],
   data:[{label:'Support height (m) by corner',points:actual.map((p,i)=>[i+1,p[1]])},
    {label:'Plane height (m) by corner',points:panel.map((p,i)=>[i+1,p[1]])}]};
 });

const archSpan=8,archRise=2.15,archRing=.50,archWeight=11;
export function thrustTrial(horizontal:number,surcharge:number,position:number){
 const x=position*archSpan,a=archWeight*archSpan/2+surcharge*(archSpan-x)/archSpan;
 return (s:number)=>(a*s-archWeight*s*s/2-surcharge*Math.max(0,s-x))/horizontal;
}
add('Masonry arch thrust line',[
 P('Trial horizontal reaction',27,94,1,44,'kN'),P('Point surcharge',0,58,1,14,'kN'),
 P('Surcharge position',0,100,1,35,'% of span')
],String.raw`y_T(x)=M_{\mathrm{simply\ supported}}(x)/H`,
 'Move a surcharge and adjust the trial horizontal reaction. Watch the equilibrium thrust path rise or fall relative to the masonry ring. The simplified model uses pinned springings, vertical loading and a vertical ring envelope. The envelope check describes the trial path.',
 ([horizontal,load,position])=>{
  const y=(u:number)=>4*archRise*u*(1-u),curve=thrustTrial(horizontal,load,position/100);
  const scale=.95/Math.max(archRise+.32,...path(100,u=>[u,curve(u*archSpan)]).map(p=>p[1]));
  const draw=(u:number,z:number):Point=>[-.81+1.62*u,-.43+scale*z];
  const band=[...path(96,u=>draw(u,y(u)+archRing/2)),...path(96,v=>draw(1-v,y(1-v)-archRing/2))];
  const residual=path(140,u=>[u,archRing/2-Math.abs(curve(archSpan*u)-y(u))]),margin=Math.min(...residual.map(p=>p[1]));
  const h=rail('surcharge position',2,position,0,100);
  const p=position/100,tip=draw(p,y(p)+archRing/2);
  return {lines:[poly(band,'#8d7160','#b79d85'),...Array.from({length:21},(_,i)=>{
   const u=i/20;return L([draw(u,y(u)-archRing/2),draw(u,y(u)+archRing/2)],'#c4ac92',1);
  }),L(path(140,u=>draw(u,curve(archSpan*u))),margin>=0?mint:coral,3),...arrow([tip[0],tip[1]+.23],tip,gold),track(h)],
   dots:[D(...h.at,5,gold),text(-.81,.82,'Trial thrust path'),text(-.79,-.64,'Ring clearance · signed')],
   handles:[h],metrics:[M('Minimum vertical ring clearance',margin,'m'),M('Trial thrust at midspan',curve(4),'m'),
    ['Trial line',margin>=0?'Within modeled ring':'Outside modeled ring']],
   data:[{label:'Thrust elevation (m) by span position',points:path(140,u=>[u*archSpan,curve(u*archSpan)])},
    {label:'Clearance (m) by span fraction',points:residual}]};
 });

export function roofStorage(rain:number,capacity:number,saturation:number,drainage:number){
 let water=capacity*saturation,input=0,discharge=0;
 return Array.from({length:181},(_,t)=>{
  const r=stormRate(t-.5,rain,42),release=Math.min(water,drainage*water/Math.max(1,capacity));
  const pool=water+r-release,spill=Math.max(0,pool-capacity);
  water=pool-spill;input+=r;discharge+=release+spill;
  return {t,water,rain:r,flow:release+spill,spill,input,discharge};
 });
}
add('Green roof rainwater retention',[
 P('Storm depth',5,80,1,37,'mm'),P('Available pore volume',6,65,1,32,'mm'),
 P('Initial saturation',0,100,1,32,'%'),P('Full-store drainage rate',0,.9,.01,.17,'mm/min'),
 P('Time cursor',0,180,1,42,'min')
],String.raw`S_{i+1}=\min(C,S_i+R_i-Q_{\rm drain}),\quad Q_{\rm roof}=Q_{\rm drain}+Q_{\rm overflow}`,
 'Apply the same storm to a green roof and an immediate-drain bare roof. Start wet or dry, then inspect the pore storage and outlet curves. The bucket has gravity drainage, overflow and fixed capacity. Evapotranspiration and travel along the roof surface are omitted.',
 ([rain,capacity,pore,drain,minute])=>{
  const series=roofStorage(rain,capacity,pore/100,drain),state=series[minute],h=rail('time cursor',4,minute,0,180);
  const scale=Math.max(.1,...series.map(s=>Math.max(s.rain,s.flow))),place=(t:number,q:number):Point=>[-.82+t*1.64/180,-.56+.70*q/scale];
  const soil=rect(-.82,.32,.74,.36,'#6f6258'),water=rect(-.82,.32,.74,.36*state.water/capacity,'#318b91');
  const stems=Array.from({length:9},(_,i)=>{const x=-.78+i*.087;return L([[x-.020,.74],[x,.68],[x+.030,.75]],mint,1.4);});
  return {lines:[soil,water,...stems,rect(.08,.30,.74,.10,'#7a889d'),L(series.map(s=>place(s.t,s.rain)),violet,2),
    L(series.map(s=>place(s.t,s.flow)),mint,2.8),L([place(minute,0),place(minute,scale)],gold,1),track(h)],
   dots:[D(...place(minute,state.flow),5,gold),D(...h.at,5,gold),text(-.81,.84,'Pore storage'),text(.09,.59,'Bare reference'),text(-.80,-.65,'Mint · planted roof    Violet · bare')],
   handles:[h],metrics:[M('Pore storage',state.water,'mm'),M('Green roof discharge',state.discharge,'mm'),M('Bare roof discharge',state.input,'mm'),
    M('Stored change',state.water-capacity*pore/100,'mm'),M('Balance residual',Math.abs(state.input+capacity*pore/100-state.discharge-state.water),'mm')],
   data:[{label:'Bare discharge rate (mm/min)',points:series.map(s=>[s.t,s.rain])},
    {label:'Green discharge rate (mm/min)',points:series.map(s=>[s.t,s.flow])},{label:'Stored water (mm)',points:series.map(s=>[s.t,s.water])}]};
 });

export function buildingOscillator(period:number,damping:number,acceleration:number,forcing:number){
 const dt=.0125,w=tau/period;
 let x=0,v=0;
 return Array.from({length:1441},(_,i)=>{
  const time=i*dt,envelope=i===0?0:Math.sin(Math.PI*time/18)**2;
  const ground=acceleration*envelope*(.77*Math.sin(tau*forcing*time)+.23*Math.sin(tau*(.67*forcing)*time+.90));
  const roof=-2*damping*w*v-w*w*x,relative=x;
  v+=dt*(roof-ground);x+=dt*v;
  return {time,ground,roof,relative};
 });
}
cross('cross.7',[
 P('Ground acceleration scale',0,4,.05,1.2,'m/s²'),P('Main shaking frequency',.38,2.8,.01,1.17,'Hz'),
 P('Building A period',.42,2.9,.01,.88,'s'),P('Damping ratio',.025,.24,.005,.065),
 P('Time cursor',0,18,.05,9.10,'s')
],String.raw`\ddot x+2\zeta\omega_n\dot x+\omega_n^2x=-\ddot u_g`,
 'Shake two idealized first-mode building oscillators with the same synthetic ground motion. Tune building A through a range of periods while B stays at 1.60 s. The frame silhouettes show relative deformation and the two lower strips compare absolute roof acceleration.',
 ([a,f,period,damp,cursor],t)=>{
  const s=buildingOscillator(period,damp,a,f),r=buildingOscillator(1.6,damp,a,f);
  const now=(cursor+t)%18,k=Math.round(now/.0125),current=s[k],ref=r[k];
  const peak=(data:typeof s,key:'roof'|'relative')=>Math.max(...data.map(v=>Math.abs(v[key])));
  const displacement=Math.max(.06,peak(s,'relative'),peak(r,'relative'));
  const building=(x:number,d:number,color:string)=>Array.from({length:8},(_,i)=>{
   const h=i/7,w=.20-h*.06,shift=.23*d/displacement*h*h;
   return rect(x-w/2+shift,.20+h*.48,w,.065,i%2?slate:navy,color);
  });
  const xy=(time:number,q:number,base:number):Point=>[-.83+1.66*time/18,base+q];
  const data=[s,r].flatMap((trace,j)=>{
   const base=-.24-j*.31,max=Math.max(1e-8,peak(s,'roof'),peak(r,'roof'));
   return [L([xy(0,0,base),xy(18,0,base)],dim,1),L(path(240,u=>xy(18*u,.13*trace[Math.round(1440*u)].roof/max,base)),j?violet:cyan,1.7)];
  });
  const h=rail('time cursor',4,cursor,0,18);
  return {lines:[...building(-.43,current.relative,cyan),...building(.40,ref.relative,violet),L([[-.82,.17],[.82,.17]],gold,2),
    ...data,L([xy(now,0,-.69),xy(now,0,-.10)],gold,1),track(h)],
   dots:[D(...h.at,5,gold),text(-.78,.84,'Building A'),text(.17,.84,'Building B'),text(-.80,-.04,'Absolute roof acceleration')],
   handles:[h],metrics:[M('A peak roof acceleration',peak(s,'roof'),'m/s²'),M('B peak roof acceleration',peak(r,'roof'),'m/s²'),
    M('A peak relative roof motion',peak(s,'relative'),'m'),M('B peak relative roof motion',peak(r,'relative'),'m')],
   data:[{label:'Absolute acceleration A (m/s²)',points:s.map(d=>[d.time,d.roof])},{label:'Absolute acceleration B (m/s²)',points:r.map(d=>[d.time,d.roof])},
    {label:'Ground acceleration (m/s²)',points:s.map(d=>[d.time,d.ground])}]};
 });

export function floodplainRoute(storm:number,opening:number,storageLimit:number){
 let storage=0,input=0,downstream=0;
 return Array.from({length:171},(_,t)=>{
  const river=stormRate(t-.5,storm,49),fraction=clamp(opening/100*(river-.25)/Math.max(.15,river),0,.91);
  const diverted=Math.min(Math.max(0,storageLimit-storage),river*fraction);
  const released=Math.min(storage,storage*.023);
  const outlet=river-diverted+released;
  storage+=diverted-released;input+=river;downstream+=outlet;
  return {t,river,outlet,storage,input,downstream};
 });
}
cross('cross.8',[
 P('Storm inflow volume',24,220,1,124,'ML'),P('Berm opening',0,100,1,61,'%'),
 P('Floodplain storage capacity',5,130,1,62,'ML'),P('Time cursor',0,170,1,39,'min')
],String.raw`Q_{\rm down}=Q_{\rm in}-Q_{\rm div}+Q_{\rm rel},\quad \Delta S=Q_{\rm div}-Q_{\rm rel}`,
 'Open a berm and watch the same flood pulse with and without lateral storage. The floodplain fills from the opening, then drains slowly back to the river. The two habitat markers illustrate whether a geometric connection is open. They do not estimate use by wildlife.',
 ([storm,opening,capacity,minute])=>{
  const active=floodplainRoute(storm,opening,capacity),baseline=floodplainRoute(storm,0,capacity),row=active[minute];
  const peak=(series:typeof active)=>Math.max(...series.map(r=>r.outlet));
  const y=(q:number)=>-.59+.55*q/Math.max(.1,peak(active),peak(baseline));
  const h=rail('berm opening',1,opening,0,100);
  const river=path(80,u=>[-.85+1.70*u,.42+.115*Math.sin(tau*u)]);
  const pool=path(70,u=>[.23+.48*Math.cos(tau*u),.37+.24*Math.sin(tau*u)]);
  const bermWidth=.45*opening/100;
  return {lines:[rect(-.86,.13,1.72,.62,'#2d5055'),L(river,'#356d98',13),poly(pool,'#3d716f',mint),
    ...(row.storage>0?[poly(path(69,u=>[.23+.48*Math.sqrt(row.storage/capacity)*Math.cos(tau*u),.37+.24*Math.sqrt(row.storage/capacity)*Math.sin(tau*u)]),'#469fbc')]:[]),
    L([[-.17,.65],[-.17,.44+bermWidth/2]],gold,3),L([[-.17,.44-bermWidth/2],[-.17,.19]],gold,3),
    L([[-.61,.53],[.23,.39]],opening?mint:dim,1.15),
    L(baseline.map(d=>[-.83+1.66*d.t/170,y(d.outlet)]),violet,1.9),L(active.map(d=>[-.83+1.66*d.t/170,y(d.outlet)]),cyan,2.4),track(h)],
   dots:[D(-.61,.53,4,mint),D(.23,.39,4,mint),D(-.83+1.66*minute/170,y(row.outlet),5,gold),D(...h.at,5,gold),
    text(-.83,.83,'River and lateral floodplain'),text(-.82,-.69,'Cyan · restored    Violet · closed')],
   handles:[h],metrics:[M('Downstream peak',peak(active),'ML/min'),M('Closed-berm peak',peak(baseline),'ML/min'),
    M('Storage at time cursor',row.storage,'ML'),M('Balance residual',Math.abs(row.input-row.downstream-row.storage),'ML')],
   data:[{label:'Downstream without restoration (ML/min)',points:baseline.map(s=>[s.t,s.outlet])},
    {label:'Restored downstream flow (ML/min)',points:active.map(s=>[s.t,s.outlet])},{label:'Storage (ML)',points:active.map(s=>[s.t,s.storage])}]};
 });

export function urbanWindField([speed,bearing,width,depth,height]:number[]){
 const a=bearing*rad,wind:Point=[Math.cos(a),Math.sin(a)],q=.5*1.225*speed*speed;
 const normals:Point[]=[[1,0],[0,1],[-1,0],[0,-1]];
 const distances=[width/2,depth/2,width/2,depth/2];
 const faces=normals.map(([x,z],i)=>{
  const d=x*wind[0]+z*wind[1],cp=d<0?.86*d*d:-(.42+.10*d*d);
  const area=(i%2?width:depth)*height;
  return {cp,pressure:q*cp,normal:normals[i],faceCenter:[x*distances[i],height/2,z*distances[i]] as XYZ,area};
 });
 const force:Point=faces.reduce(([x,z],face)=>[x-face.pressure*face.area*face.normal[0],z-face.pressure*face.area*face.normal[1]] as Point,[0,0] as Point);
 return {wind,q,faces,force};
}
cross('cross.9',[
 P('Wind speed',0,27,.25,13,'m/s'),P('Wind bearing',0,360,1,37,'°'),
 P('Block width',7,35,.5,23,'m'),P('Block depth',7,35,.5,15,'m'),P('Block height',4,26,.5,16,'m'),
 select('Surface pressure tap',['East','North','West','South'])
],String.raw`q=\tfrac12\rho U^2,\qquad p_i=C_{p,i}q,\qquad \mathbf F=-\sum_i p_i A_i\mathbf n_i`,
 'Rotate the wind around a rectangular block and sample its four exposed faces. The plan marks signed pressure while the balance plot shows each pressure coefficient. Prescribed coefficients illustrate windward pressure and leeward suction without modeling real-building aerodynamics.',
 (values)=>{
  const [speed,angle,width,depth,,tap]=values,{wind,q,faces,force}=urbanWindField(values),h=rail('wind bearing',1,angle,0,360);
  const w=.39*width/35+.08,d=.43*depth/35+.08,at=(x:number,z:number):Point=>[-.37+x,.18+z];
  const corners=[at(w,d),at(-w,d),at(-w,-d),at(w,-d)];
  const ed=[L([corners[3],corners[0]],faces[0].cp>0?coral:cyan,5),L([corners[0],corners[1]],faces[1].cp>0?coral:cyan,5),
   L([corners[1],corners[2]],faces[2].cp>0?coral:cyan,5),L([corners[2],corners[3]],faces[3].cp>0?coral:cyan,5)];
  const bars=faces.map((f,i)=>L([[.47,.49-i*.255],[.47+f.cp*.35,.49-i*.255]],i===tap?gold:f.cp>0?coral:cyan,7));
  const forceScale=Math.max(1,Math.hypot(...force)),[nx,nz]=faces[tap].normal;
  return {lines:[poly(corners,slate),...ed,rect(.10,-.41,.77,.99,navy),L([[.47,-.39],[.47,.57]],dim),
    ...bars,...(speed?arrow(at(-.13*wind[0],-.13*wind[1]),at(.32*force[0]/forceScale,.32*force[1]/forceScale),mint):[]),track(h)],
   dots:[D(...at(nx*w,nz*d),6,gold),D(...h.at,5,gold),text(-.83,.82,'Pressure map'),text(.12,.82,'Face coefficients'),
    text(.10,-.61,'East · north · west · south')],
   handles:[h],metrics:[M('Selected pressure',faces[tap].pressure,'Pa'),M('Dynamic pressure',q,'Pa'),M('Resultant magnitude',Math.hypot(...force)/1000,'kN'),
    M('Crosswind force',(-wind[1]*force[0]+wind[0]*force[1])/1000,'kN')],
   data:[{label:'Face pressure (Pa) East/North/West/South',points:faces.map((f,i)=>[i+1,f.pressure])},
    {label:'Face pressure coefficient',points:faces.map((f,i)=>[i+1,f.cp])}]};
 });

export function mitigationWave(x:number,shoreward:number,position:number,span:number,angle:number,mode:number,transmission:number){
 if(!mode||shoreward<.33)return 1;
 const center=position+(shoreward-.33)*Math.tan(angle*rad)*.95;
 const diffraction=.035+.20*Math.sqrt(Math.max(0,shoreward-.33)),dist=Math.abs(x-center)-span/2;
 const shelter=1/(1+Math.exp(dist/diffraction));
 const t=mode===1?transmission:Math.max(.49,transmission);
 return 1-(1-t)*shelter;
}
cross('cross.18',[
 select('Layout',['No barrier','Solid breakwater','Porous barrier'],1),P('Barrier center',-.70,.70,.01,.11),
 P('Barrier span',.15,1.45,.01,.75),P('Incident direction',-40,40,1,12,'°'),P('Transmission floor',0,1,.01,.18),
 P('Shore gauge',-.96,.96,.01,.14)
],String.raw`H/H_0=1-(1-T_H)\,w_{\rm shadow},\qquad E/E_0=(H/H_0)^2`,
 'Slide a barrier along a synthetic shore and turn the incident wave direction. The basin shows relative wave height and the gauges compare shoreline energy with the no-barrier baseline. A prescribed smooth shadow with spreading is used in place of a device-scale wave solver.',
 ([mode,center,span,angle,transmission,gauge])=>{
  const m=(x:number,y:number)=>mitigationWave(x,y,center,span,angle,mode,transmission),plot=(x:number,y:number):Point=>[x*.84,-.11+y*.76];
  const tiles=Array.from({length:30*15},(_,i)=>{
   const x=-1+i%30*2/30,y=Math.floor(i/30)/15,k=m(x+1/30,y+1/30);
   return rect(...plot(x,y),.0561,.051,palette([35,62,111],[76,181,188],k));
  });
  const shoreline=path(100,u=>{const x=2*u-1;return [x,m(x,1)**2];});
  const e=(x:number,y:number):Point=>[x*.84,-.64+y*.35],h=rail('shore gauge',5,gauge,-.96,.96);
  const maxGauge=m(gauge,1)**2,exposure=shoreline.filter(p=>p[1]>=.70).length/shoreline.length;
  return {lines:[...tiles,L([plot(-1,1),plot(1,1)],'#d1ac77',4),
    ...(mode?[L([plot(clamp(center-span/2,-1,1),.33),plot(clamp(center+span/2,-1,1),.33)],gold,5)]:[]),
    L([e(-1,1),e(1,1)],violet,1.5),L(shoreline.map(([x,v])=>e(x,v)),cyan,2.5),track(h)],
   dots:[D(...plot(gauge,1),5,gold),D(...e(gauge,maxGauge),5,gold),D(...h.at,5,gold),
    text(-.81,.82,'Wave height across basin'),text(-.81,-.18,'Shoreline energy'),text(.32,-.65,'Violet · baseline')],
   handles:[h],metrics:[M('Selected wave energy ratio',maxGauge),M('Mean shoreline energy ratio',shoreline.reduce((a,p)=>a+p[1],0)/shoreline.length),
    M('Shore length above 70% baseline energy',100*exposure,'%')],
   data:[{label:'Baseline shoreline relative energy',points:shoreline.map(([x])=>[x,1])},{label:'Selected layout relative shoreline energy',points:shoreline}]};
 });
