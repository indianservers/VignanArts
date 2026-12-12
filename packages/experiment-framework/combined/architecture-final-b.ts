import {D,L,M,P,arrow,cyan,gold,lab,lerp,model,rad,select,surface,violet,white,type Bank,type Point,type XYZ} from './tools';

export const architectureFinalB:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureFinalB,name,model(...args));
const sky='#263952', night='#17273d', grey='#657b99', coral='#ff9e85', mint='#76ddbf';
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const curve=(count:number,fn:(u:number)=>Point):Point[]=>Array.from({length:count+1},(_,i)=>fn(i/count));
const panel=(points:Point[],fill:string,edge=fill)=>({...L([...points,points[0]],edge,1.1),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>
 panel([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,edge);
const label=(x:number,y:number,name:string,color=white)=>D(x,y,1,color,name);
const rail=(label:string,parameter:number,value:number,lo:number,hi:number,y=-.81)=>{
 const at=(v:number):Point=>[-.77+1.54*(v-lo)/(hi-lo),y];
 return {label,parameter,at:at(value),min:at(lo),max:at(hi)};
};
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],grey,1.2);
const clock=(h:number)=>{
 const v=Math.round(h*60)%1440;
 return Math.floor(v/60).toString().padStart(2,'0')+':'+(v%60).toString().padStart(2,'0');
};
const colorMix=(a:number[],b:number[],u:number)=>'rgb('+a.map((c,i)=>Math.round(lerp(c,b[i],clamp(u,0,1)))).join(',')+')';
const metres=(a:XYZ,b:XYZ)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const mix3=(a:XYZ,b:XYZ,u:number):XYZ=>[lerp(a[0],b[0],u),lerp(a[1],b[1],u),lerp(a[2],b[2],u)];

type Line3=[XYZ,XYZ];
const atrium={halfWidth:2.35,height:3.4,length:6.4,ledgeHeight:1.58,ledgeEnd:-.7};
const perimeter=(points:XYZ[]):Line3[]=>points.map((p,i)=>[p,points[(i+1)%points.length]]);
export function sectionScene([cut,distance,eyeHeight,mode]:number[]){
 const {halfWidth:w,height,length,ledgeHeight:h,ledgeEnd:e}=atrium;
 const eye:XYZ=[0,eyeHeight,-distance];
 const boundary=(z:number):XYZ[]=>[[-w,0,z],[w,0,z],[w,height,z],[-w,height,z]];
 const section=boundary(cut),rear=boundary(length);
 const shell=[...perimeter(rear),...section.map((p,i):Line3=>[p,rear[i]])];
 const ledge:XYZ[]=[[-w,h,cut],[e,h,cut],[e,h,length],[-w,h,length]];
 const details:Line3[]=[...perimeter(ledge)];
 for(const z of [1,2,3,4,5,6]){
  if(z>cut)details.push([[-w,0,z],[w,0,z]],[[-w,h,z],[e,h,z]],[[-w,0,z],[-w,height,z]]);
 }
 const cutEdges=[...perimeter(section),[ledge[0],ledge[1]] as Line3];
 const nearZ=Math.min(cut+.25,length), gauges:Line3[]=[nearZ,length].map(z=>[[.45,.50,z],[1.45,.50,z]]);
 const project=([x,y,z]:XYZ):Point=>{
  const scale=mode?.27:2.25/(z-eye[2]);
  return [x*scale,(y-eye[1])*scale];
 };
 return {eye,section,rear,ledge,shell,details,cutEdges,gauges,project};
}
add('Perspective section projection',[
 P('Section plane depth',.6,4.9,.05,1.35,'m'),P('Camera distance',3.2,10,.1,6.4,'m'),
 P('Camera height',1.0,2.9,.05,1.6,'m'),select('Projection',['Perspective','Orthographic'])
],String.raw`(u,v)_{\mathrm{persp}}={f\over z+d}(x,y-y_c),\quad(u,v)_{\mathrm{ortho}}=s(x,y-y_c)`,
 'Slide the section blade through an atrium and move the camera independently. Gold lines mark the cut plane. Cyan and green mark two one-metre bars at different depths. Change projection and compare their image lengths. The orthographic view preserves the equal lengths.',
 values=>{
  const [cut,d,eyeHeight]=values,s=sectionScene(values);
  const frame=s.section.map(s.project);
  const scale=Math.min(.74,.68/Math.max(...frame.map(p=>Math.abs(p[0]))),.59/Math.max(...frame.map(p=>Math.abs(p[1]))));
  const project=(p:XYZ):Point=>{const [x,y]=s.project(p);return [-.16+scale*x,.04+scale*y];};
  const contrast=(g:Line3)=>Math.abs(s.project(g[0])[0]-s.project(g[1])[0]);
  const h=rail('section plane depth',0,cut,.6,4.9);
  const cutInPlan=.30+.55*cut/6.4;
  const viewport=box(-.91,-.59,1.51,1.31,night);
  return {lines:[viewport,...s.details.map(e=>L(e.map(project),grey,1)),...s.shell.map(e=>L(e.map(project),'#637fb5',1.35)),
   ...s.cutEdges.map(e=>L(e.map(project),gold,2.6)),...s.gauges.map((e,i)=>L(e.map(project),i?mint:cyan,4)),
   box(.68,-.49,.25,.97,'#304863'),L([[.68,cutInPlan-.51],[.93,cutInPlan-.51]],gold,2.5),
   L([[.81,-.56],[.81,-.18]],grey,1),track(h)],
   dots:[D(...h.at,5,gold),label(-.87,.87,'Atrium section',gold),label(.65,.63,'Depth'),
    D(.81,-.56,4,cyan),label(-.85,-.64,'Near metre',cyan),label(-.34,-.64,'Rear metre',mint)],
   handles:[h],metrics:[M('Blade to rear wall',atrium.length-cut,'m'),M('Camera height',eyeHeight,'m'),M('Camera distance',d,'m'),
    M('Near-to-rear image length ratio',contrast(s.gauges[0])/contrast(s.gauges[1]))],
   data:[{label:'Image length of a one-metre bar by depth (m)',points:curve(52,u=>{const z=lerp(cut,atrium.length,u);return [z,contrast([[0,0,z],[1,0,z]])];})}]};
 });

export function ruledCladding([twist,offset,bays,probe]:number[]){
 const lower=(u:number):XYZ=>[3.7*(u-.5),0,.39*Math.cos(Math.PI*2*u)];
 const upper=(u:number):XYZ=>{
  const [x,,z]=lower(u);
  return [x*Math.cos(twist*rad)-z*Math.sin(twist*rad)+offset,3.1,x*Math.sin(twist*rad)+z*Math.cos(twist*rad)+.36];
 };
 const controlA=Array.from({length:65},(_,i)=>lower(i/64));
 const controlB=Array.from({length:65},(_,i)=>upper(i/64));
 const courses=Array.from({length:bays+1},(_,i)=>[lower(i/bays),upper(i/bays)]);
 const ruling=[lower(probe),upper(probe)];
 return {mesh:surface(42,10,(u,v)=>mix3(lower(u),upper(u),v)),courses,ruling,controlA,controlB};
}
add('Ruled surface cladding',[
 P('Upper guide twist',-55,55,1,31,'°'),P('Upper guide offset',-1.4,1.4,.02,.46,'m'),
 P('Fabrication bays',3,17,1,9),P('Generator position',0,1,.01,.39)
],String.raw`p(u,v)=(1-v)a(u)+v\,b(u)`,
 'Rotate and offset the upper guide, then slide the gold generator across the facade. Each generator stays straight while the surface changes shape. The strip-length chart measures spans between the two guides. It does not unfold or estimate the strain of panels.',
 values=>{
  const [,,bays,probe]=values,g=ruledCladding(values);
  const at=([x,y,z]:XYZ):Point=>[-.24+.236*x+.12*z,-.51+.32*y-.092*z];
  const length=metres(g.ruling[0],g.ruling[1]),h=rail('generator position',3,probe,0,1);
  const lengths=g.courses.map(e=>metres(e[0],e[1]));
  const gauge=(l:number):number=>.20*l;
  return {lines:[panel([...g.controlA.map(at),...g.controlB.slice().reverse().map(at)],'#253e61'),
    ...g.courses.map(e=>L(e.map(at),mint,1.7)),
    L(g.controlA.map(at),cyan,3),L(g.controlB.map(at),violet,3),L(g.ruling.map(at),gold,4),
    box(.34,-.55,.57,1.15,night),...lengths.filter((_,i)=>i%2===0).map((l,i,a)=>L([[.42,.49-i*.86/a.length],[.42+gauge(l)*.52,.49-i*.86/a.length]],cyan,2.4)),
    L([[.42,-.46],[.42+gauge(length)*.52,-.46]],gold,3.4),track(h)],
   dots:[D(...at(mix3(g.ruling[0],g.ruling[1],.5)),4,white),D(...h.at,5,gold),
    label(-.84,.85,'Twisted guides and straight generators'),label(.35,.72,'Strip lengths',cyan)],
   handles:[h],metrics:[M('Selected generator length',length,'m'),M('Shortest bay-line length',Math.min(...lengths),'m'),
    M('Longest bay-line length',Math.max(...lengths),'m'),M('Bays',bays)],
   data:[{label:'Generator length (m) by guide position',points:curve(70,u=>{const {ruling}=ruledCladding([values[0],values[1],3,u]);return [u,metres(ruling[0],ruling[1])];})}]};
 });

export function twistedFloors([count,twist,taper,story]:number[]):XYZ[][]{
 const vertices:Point[]=[[-1.58,-1.15],[1.58,-1.15],[1.58,1.15],[-1.58,1.15]];
 return Array.from({length:count},(_,i)=>{
  const u=i/(count-1),a=u*twist*rad,s=lerp(1,taper,u);
  return vertices.map(([x,z]):XYZ=>[s*(x*Math.cos(a)-z*Math.sin(a)),i*story,s*(x*Math.sin(a)+z*Math.cos(a))]);
 });
}
add('Twisted tower massing',[
 P('Floor count',5,24,1,13),P('Total twist',-140,140,1,79,'°'),P('Top-to-base plate width',.52,1.18,.01,.77),
 P('Story height',2.4,4.8,.1,3.2,'m'),P('Selected floor',0,1,.01,.62)
],String.raw`p_i=s_iR(i\Delta\theta)p_0,\quad \Delta\theta=\Theta/(n-1)`,
 'Twist a stack of rectangular floor plates and scrub from base to roof. Follow one corner ribbon up the tower, then compare the selected plate and the base in plan. Floor-plan width and depth taper together. The ribbon is a polyline through matching corners, without an enclosure or structural model.',
 values=>{
  const [count,twist,taper,story,selected]=values,floors=twistedFloors(values),
   i=Math.round(selected*(count-1)),height=story*(count-1),s=lerp(1,taper,i/(count-1));
  const at=([x,y,z]:XYZ):Point=>[-.42+.15*x+.086*z,-.52+1.14*y/height-.045*z];
  const plan=([x,,z]:XYZ):Point=>[.49+.171*x,.25+.184*z];
  const port=(p:Point[]):Point[]=>[...p,p[0]];
  const h=rail('selected floor',4,selected,0,1);
  const side=Array.from({length:4},(_,j)=>floors.map(e=>e[j]));
  const ribbon=side[0].slice(1).reduce((acc,p,j)=>acc+metres(p,side[0][j]),0);
  return {lines:[...side.map((p,j)=>L(p.map(at),j===0?mint:grey,j===0?2.6:1.3)),
    ...floors.map((p,j)=>L(port(p.map(at)),j===i?gold:'#526d9d',j===i?3.2:1.1)),
    box(.15,-.21,.71,.86,night),
    L(port(floors[0].map(plan)),cyan,2.2),L(port(floors[i].map(plan)),gold,2.7),
    L([plan(floors[0][0]),plan(floors[i][0])],mint,1.85),track(h)],
   dots:[D(...at(floors[i][0]),4,gold),D(...plan(floors[i][0]),4,gold),D(...h.at,5,gold),
    label(-.84,.85,'Floor stack and corner ribbon'),label(.15,.77,'Base and selected floor'),label(.17,-.35,'Base',cyan),label(.49,-.35,'Selected',gold)],
   handles:[h],metrics:[M('Selected floor',i+1),M('Twist per story',twist/(count-1),'°'),
    M('Selected plate area',3.16*2.30*s*s,'m²'),M('Corner ribbon excess length',ribbon-height,'m')],
   data:[{label:'Corner plan distance from its base (m) by height (m)',points:side[0].map(([x,y,z])=>[y,Math.hypot(x-side[0][0][0],z-side[0][0][2])])}]};
 });

export function prestressSection(force:number,eccentricity:number,moment:number,depth:number){
 const area=.40*depth,j=.40*depth**3/12;
 const axial=-force/(1000*area),coefficient=(force*eccentricity-moment)/(1000*j);
 return {axial,coefficient,stress:(y:number)=>axial+coefficient*y};
}
add('Prestressed member stress distribution',[
 P('Prestress force',0,1050,10,480,'kN'),P('Tendon eccentricity below centroid',-.17,.17,.005,.115,'m'),
 P('Applied sagging moment',0,185,1,106,'kN·m'),P('Rectangular member depth',.42,.91,.01,.60,'m')
],String.raw`\sigma(y)=-P/A+(Pe-M)y/I \qquad \sigma>0:\,\mathrm{tension}`,
 'Move the tendon above or below the centroid and compare uniform compression with the final stress diagram. A low tendon counteracts bottom tension under sagging moment. The model uses an uncracked elastic section and omits prestress losses, reinforcement and strength limits.',
 ([force,ecc,moment,depth])=>{
  const q=prestressSection(force,ecc,moment,depth),top=q.stress(depth/2),bottom=q.stress(-depth/2);
  const y=(z:number)=>.07+1.24*z,base=.38;
  const scale=.43/Math.max(.1,Math.abs(top),Math.abs(bottom),Math.abs(q.axial));
  const tendon:Point=[-.58,y(-ecc)];
  const h={label:'tendon eccentricity',parameter:1,at:tendon,min:[-.58,y(.17)] as Point,max:[-.58,y(-.17)] as Point};
  const σ=(z:number):Point=>[base+scale*q.stress(z),y(z)];
  const low=y(-depth/2),high=y(depth/2);
  const stress=[ [base,low] as Point, σ(-depth/2),σ(depth/2),[base,high] as Point ];
  const zero=q.coefficient?-q.axial/q.coefficient:Infinity;
  const split=zero> -depth/2&&zero<depth/2;
  const area=split?[
    panel([[base,low],σ(-depth/2),[base,y(zero)]],bottom>0?'#7d4855':'#226272'),
    panel([[base,y(zero)],σ(depth/2),[base,high]],top>0?'#7d4855':'#226272')
   ]:[panel(stress,top+bottom>0?'#7d4855':'#226272')];
  return {lines:[box(-.81,low,.46,high-low,sky,white),L([[-.84,.07],[-.33,.07]],grey,1.4),
    L([[-.84,y(-ecc)],[-.35,y(-ecc)]],gold,2),L([h.min,h.max],grey),...area,
    L([[base,low],[base,high]],white,1.1),L([[base+q.axial*scale,low],[base+q.axial*scale,high]],violet,2),
    L([σ(-depth/2),σ(depth/2)],gold,2.9)],
   dots:[D(...tendon,6,gold),label(-.84,.79,'Section and tendon'),label(.10,.79,'Stress through depth'),
    label(-.09,-.69,'Axial only',violet),label(.49,-.69,'Combined',gold)],
   handles:[h],metrics:[M('Top stress',top,'MPa'),M('Bottom stress',bottom,'MPa'),M('Axial stress',q.axial,'MPa'),M('Prestress bending moment',force*ecc,'kN·m')],
   data:[{label:'Combined stress (MPa) by height from centroid (m)',points:curve(54,u=>{const z=(u-.5)*depth;return [z,q.stress(z)];})},
    {label:'Axial stress (MPa) by height from centroid (m)',points:[[-depth/2,q.axial],[depth/2,q.axial]]}]};
 });

const dayOmega=2*Math.PI/24;
export function thermalSwing(resistance:number,capacitance:number,amplitude:number){
 const tau=resistance*capacitance,phase=Math.atan(dayOmega*tau);
 return {amplitude:amplitude/Math.hypot(1,dayOmega*tau),lag:phase/dayOmega,
  temperature:(t:number)=>23+amplitude/Math.hypot(1,dayOmega*tau)*Math.cos(dayOmega*(t-15)-phase)};
}
add('Thermal mass temperature swing',[
 P('Effective heat capacity',.7,13,.1,7.2,'Wh/(m²·K)'),P('Thermal resistance',.25,2.4,.05,1.5,'m²·K/W'),
 P('Outdoor daily swing amplitude',2,13,.25,8,'°C'),P('Readout hour',0,24,.25,18,'h')
],String.raw`C\dot T=(T_o-T)/R,\quad A_i/A_o=[1+(\omega RC)^2]^{-1/2},\quad \phi=\tan^{-1}(\omega RC)`,
 'Change the heat capacity of one room and compare it with a lightweight room using the same resistance. Scrub the clock to see the indoor peaks arrive after the outdoor peak. This is the periodic steady response of a single thermal node, with no ventilation or internal gains.',
 ([capacity,resistance,amplitude,probe],t)=>{
  const hour=(probe+t)%24;
  const heavy=thermalSwing(resistance,capacity,amplitude),light=thermalSwing(resistance,.70,amplitude);
  const outside=(t:number)=>23+amplitude*Math.cos(dayOmega*(t-15));
  const at=(t:number,v:number):Point=>[-.85+1.67*t/24,.04+.57*(v-23)/amplitude];
  const h=rail('readout hour',3,probe,0,24);
  const peak=15+heavy.lag;
  return {lines:[box(-.89,-.56,1.77,1.20,night),...Array.from({length:7},(_,i)=>L([at(i*4,23-amplitude),at(i*4,23+amplitude)],sky,1)),
    L([at(0,23),at(24,23)],grey,1),L(curve(100,u=>at(u*24,outside(u*24))),grey,1.6),
    L(curve(100,u=>at(u*24,light.temperature(u*24))),cyan,2.35),L(curve(100,u=>at(u*24,heavy.temperature(u*24))),gold,2.9),
    L([at(hour,23-amplitude),at(hour,23+amplitude)],mint,1.5),L([at(15,23+amplitude),at(peak,23+amplitude)],gold,2.2),track(h)],
   dots:[D(...at(hour,light.temperature(hour)),5,cyan),D(...at(hour,heavy.temperature(hour)),5,gold),
    D(...at(peak,23+amplitude),4,gold),D(...h.at,5,gold),label(-.84,.86,'Daily swing'),label(-.80,-.62,'Lightweight room',cyan),label(.11,-.62,'Selected mass',gold)],
   handles:[h],metrics:[['Readout clock',clock(hour)],M('Selected room temperature',heavy.temperature(hour),'°C'),M('Lightweight room temperature',light.temperature(hour),'°C'),
    M('Selected room peak delay',heavy.lag,'h'),M('Selected indoor peak-to-peak swing',2*heavy.amplitude,'°C')],
   data:[{label:'Outdoor temperature (°C) by hour',points:curve(96,u=>[24*u,outside(24*u)])},
    {label:'Lightweight room temperature (°C) by hour',points:curve(96,u=>[24*u,light.temperature(24*u)])},
    {label:'Selected room temperature (°C) by hour',points:curve(96,u=>[24*u,heavy.temperature(24*u)])}]};
 });

export function rainScreenResponse(gust:number,vent:number,leak:number,volume:number){
 const exterior=(t:number)=>gust*Math.exp(-(((t-3)/1.05)**2))+.17*gust*Math.exp(-(((t-6.7)/1.40)**2));
 const timescale=volume/(vent+leak);
 const dt=.04,decay=Math.exp(-dt/timescale);
 let p=0;
 return Array.from({length:251},(_,i)=>{
  if(i)p=p*decay+exterior((i-.5)*dt)*vent/(vent+leak)*(1-decay);
  const t=i*dt,pe=exterior(t);
  return {t,pe,pc:p,diff:pe-p};
 });
}
add('Rain screen pressure equalization',[
 P('Gust pressure',100,800,10,430,'Pa'),P('Exterior vent conductance',.15,6,.05,2.2),
 P('Air-barrier leakage conductance',.05,3,.05,.37),P('Relative cavity compliance',.4,4,.05,1.55),P('Gust readout time',0,10,.04,3.36,'s')
],String.raw`C\dot P_c=G_v(P_e-P_c)+G_b(P_i-P_c),\quad \Delta P=P_e-P_c`,
 'Advance a gust across a two-layer wall. Increase the exterior vent or make the interior air barrier leakier and follow cavity pressure. The difference between the outside and cavity pressures is the load across the cladding. The linear air model does not predict water entry, drainage or wind resistance.',
 ([gust,vent,leak,volume,probe],t)=>{
  const time=(probe+t)%10;
  const history=rainScreenResponse(gust,vent,leak,volume),p=history[Math.round(time/.04)];
  const map=(t:number,v:number):Point=>[-.29+1.17*t/10,-.41+.94*v/gust];
  const h=rail('gust readout time',4,probe,0,10);
  const ventOpening=.052+.24*vent/6;
  return {lines:[box(-.89,-.51,.55,1.10,night),box(-.71,-.46,.08,.53,'#ae8773'),box(-.71,.07+ventOpening,.08,.46-ventOpening,'#ae8773'),
    box(-.45,-.46,.07,.99,'#7e86b2'),...arrow([-.85,.08+ventOpening/2],[-.50,.08+ventOpening/2],cyan),
    L([map(0,0),map(10,0)],grey),L(history.map(q=>map(q.t,q.pe)),gold,2.6),L(history.map(q=>map(q.t,q.pc)),cyan,2.5),
    L(history.map(q=>map(q.t,q.diff)),violet,1.45),L([map(p.t,-.12*gust),map(p.t,gust)],grey),track(h)],
   dots:[D(...map(p.t,p.pe),5,gold),D(...map(p.t,p.pc),5,cyan),D(...h.at,5,gold),
    label(-.88,.81,'Vented cavity'),label(-.30,.81,'Gust and cavity response'),label(-.28,-.62,'Exterior',gold),label(.10,-.62,'Cavity',cyan),label(.47,-.62,'Difference',violet)],
   handles:[h],metrics:[M('Exterior pressure',p.pe,'Pa'),M('Cavity pressure',p.pc,'Pa'),M('Load across cladding',p.diff,'Pa'),
    M('Cavity response time',volume/(vent+leak),'s')],
   data:[{label:'Exterior pressure (Pa) by time (s)',points:history.map(q=>[q.t,q.pe])},
    {label:'Cavity pressure (Pa) by time (s)',points:history.map(q=>[q.t,q.pc])},
    {label:'Pressure across cladding (Pa) by time (s)',points:history.map(q=>[q.t,q.diff])}]};
 });

const modeShape=(u:number)=>u*u*(3-u)/2;
export function cantileverEstimate(length:number,rigidity:number,massPerLength:number,tip:number){
 return Math.sqrt((3*rigidity*1000/length**3)/(tip+33/140*massPerLength*length))/(Math.PI*2);
}
add('Cantilever vibration',[
 P('Cantilever length',1.1,4.5,.05,2.7,'m'),P('Bending rigidity',.7,14,.1,5.2,'kN·m²'),
 P('Beam mass per metre',1.5,16,.1,6.0,'kg/m'),P('Added tip mass',0,30,.25,8,'kg'),P('Time after release',0,4,.02,.49,'s')
],String.raw`f_1\simeq {1\over2\pi}\sqrt{3EI/L^3\over m_t+(33/140)\mu L}`,
 'Attach a tip mass and compare the release with the same beam without it. Both drawings use the static tip-load shape as a first-mode approximation. The ideal, undamped frequency estimate uses the effective beam mass and a point mass at the tip. Deflections are magnified.',
 ([length,rigidity,mass,tip,time],t)=>{
  const f=cantileverEstimate(length,rigidity,mass,tip),baseline=cantileverEstimate(length,rigidity,mass,0);
  const age=(time+t)%4;
  const at=(u:number,v:number,y:number):Point=>[-.77+1.57*u,y+.21*v];
  const beam=(f0:number,y:number)=>curve(84,u=>at(u,modeShape(u)*Math.cos(2*Math.PI*f0*age),y));
  const h=rail('time after release',4,time,0,4);
  const activeEnd=at(1,Math.cos(2*Math.PI*f*age),-.27);
  const refEnd=at(1,Math.cos(2*Math.PI*baseline*age),.35);
  return {lines:[box(-.87,-.58,.10,1.30,sky),L([at(0,0,.35),at(1,0,.35)],grey),L([at(0,0,-.27),at(1,0,-.27)],grey),
    L(beam(baseline,.35),cyan,3.1),L(beam(f,-.27),gold,3.5),track(h)],
   dots:[D(...refEnd,4,cyan),D(...activeEnd,5+tip*.20,gold),D(...h.at,5,gold),
    label(-.75,.76,'No added mass',cyan),label(-.75,.06,'With tip mass',gold)],
   handles:[h],metrics:[M('With-mass frequency',f,'Hz'),M('Reference frequency',baseline,'Hz'),M('With-mass period',1/f,'s'),M('Time after release',age,'s')],
   data:[{label:'With-mass normalized tip motion by time (s)',points:curve(180,u=>[u*4,Math.cos(2*Math.PI*f*u*4)])},
    {label:'Reference normalized tip motion by time (s)',points:curve(180,u=>[u*4,Math.cos(2*Math.PI*baseline*u*4)])}]};
 });

const sunAt=(hour:number)=>Math.max(0,Math.sin((hour-6)*Math.PI/12));
export function streetHeat(albedo:number,shade:number,vegetation:number,inertia:number){
 const reference={albedo:.25,shade:0,vegetation:.75,inertia:230};
 const urban={albedo,shade,vegetation,inertia};
 const dt=.125;
 const surfaceDay=(p:typeof reference)=>{
  let temperature=22;
  const out:{t:number;temperature:number;solar:number;evap:number;exchange:number}[]=[];
  for(let i=-192*13;i<=192;i++){
   const t=((i*dt)%24+24)%24,sun=sunAt(t),air=23+4*Math.cos(dayOmega*(t-15));
   const solar=650*sun*(1-p.albedo)*(1-p.shade),evap=.58*p.vegetation*solar,exchange=15*(temperature-air);
   if(i>=0)out.push({t:i*dt,temperature,solar,evap,exchange});
   temperature+=(solar-evap-exchange)*dt/p.inertia;
  }
  return out;
 };
 return {urban:surfaceDay(urban),reference:surfaceDay(reference)};
}
add('Urban heat island section',[
 P('Street surface albedo',.07,.65,.01,.13),P('Street solar shade',0,.85,.01,.20),
 P('Street vegetation fraction',0,.9,.01,.10),P('Street effective heat capacity',65,350,1,304,'Wh/(m²·K)'),
 P('Sensor hour',0,24,.125,21.25,'h')
],String.raw`C\dot T_s=(1-\alpha)(1-s)Q_\odot-Q_{\rm evap}-h(T_s-T_a)`,
 'Shade the street, increase its reflectance or add vegetation and compare its surface temperature with a fixed vegetated reference. The bars break down heat input, evaporation, and signed exchange with the air at the selected hour. Both patches see the same daily air cycle. This surface model does not predict city air temperature.',
 ([albedo,shade,veg,inertia,probe],t)=>{
  const hour=(probe+t)%24;
  const {urban,reference}=streetHeat(albedo,shade,veg,inertia);
  const i=Math.round(hour/.125),s=urban[i],r=reference[i];
  const h=rail('sensor hour',4,probe,0,24);
  const temperatures=[...urban,...reference].map(q=>q.temperature);
  const lo=Math.min(...temperatures)-1.5,hi=Math.max(...temperatures)+1.5;
  const y=(t:number)=>-.53+.74*(t-lo)/(hi-lo),at=(t:number,v:number):Point=>[-.85+1.70*t/24,y(v)];
  const baseline=.49,power=(w:number)=>.29*w/650;
  const blockHeat=(r:number)=>colorMix([53,108,165],[241,140,101],(r-20)/22);
  const canopy=(x:number,g:number)=>[
   L([[x,.33],[x,.55]],'#b18d77',2),
   ...Array.from({length:3},(_,j)=>box(x-.04+j*.036,.51+(j%2)*.036,.061,.059,colorMix([46,79,78],[99,186,129],g)))
  ];
  return {lines:[box(-.85,.25,.40,.067,blockHeat(s.temperature)),box(-.43,.25,.34,.067,blockHeat(r.temperature)),
    box(-.82,.32,.10,.33,sky),box(-.69,.32,.10,.23,sky),
    ...(veg>.07?canopy(-.49,veg):[]),...canopy(-.22,.75),
    ...[s.solar,s.evap,s.exchange].map((v,j)=>L([[baseline,.57-j*.125],[baseline+power(v),.57-j*.125]],j===0?gold:j===1?mint:violet,5)),
    L([[baseline,.28],[baseline,.65]],grey,1.1),
    box(-.88,-.56,1.76,.78,night),L([at(0,23),at(24,23)],grey,1.1),
    L(urban.map(q=>at(q.t,q.temperature)),gold,2.65),L(reference.map(q=>at(q.t,q.temperature)),mint,2.45),
    L([[at(hour,15)[0],-.53],[at(hour,15)[0],.22]],grey,1.25),track(h)],
   dots:[D(...at(hour,s.temperature),5,gold),D(...at(hour,r.temperature),4,mint),D(...h.at,5,gold),
    label(-.84,.85,'Street section'),label(.11,.85,'Surface fluxes'),label(.14,.64,'Solar',gold),label(.14,.51,'Evaporation',mint),label(.14,.38,'Air exchange',violet),
    label(-.82,-.63,'Street',gold),label(-.24,-.63,'Vegetated reference',mint)],
   handles:[h],metrics:[['Sensor clock',clock(hour)],M('Street surface temperature',s.temperature,'°C'),M('Reference surface temperature',r.temperature,'°C'),
    M('Street minus reference',s.temperature-r.temperature,'°C'),M('Street storage flux',s.solar-s.evap-s.exchange,'W/m²')],
   data:[{label:'Street surface temperature (°C) by hour',points:urban.map(p=>[p.t,p.temperature])},
    {label:'Reference surface temperature (°C) by hour',points:reference.map(p=>[p.t,p.temperature])}]};
 });

type PlanRect={x:number;y:number;w:number;h:number};
const area=(r:PlanRect)=>r.w*r.h;
const inter=(a:PlanRect,b:PlanRect):PlanRect=>{
 const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y);
 return {x,y,w:Math.max(0,Math.min(a.x+a.w,b.x+b.w)-x),h:Math.max(0,Math.min(a.y+a.h,b.y+b.h)-y)};
};
function sharedWall(a:PlanRect,b:PlanRect){
 const t=1e-8;
 if(Math.abs(a.x+a.w-b.x)<t||Math.abs(b.x+b.w-a.x)<t){
  const x=Math.abs(a.x+a.w-b.x)<t?b.x:a.x;
  const lo=Math.max(a.y,b.y),hi=Math.min(a.y+a.h,b.y+b.h);
  if(hi>lo+t)return {p:[x,(lo+hi)/2] as Point,length:hi-lo,axis:0};
 }
 if(Math.abs(a.y+a.h-b.y)<t||Math.abs(b.y+b.h-a.y)<t){
  const y=Math.abs(a.y+a.h-b.y)<t?b.y:a.y;
  const lo=Math.max(a.x,b.x),hi=Math.min(a.x+a.w,b.x+b.w);
  if(hi>lo+t)return {p:[(lo+hi)/2,y] as Point,length:hi-lo,axis:1};
 }
 return null;
}
const brief=[
 {a:0,b:1,door:true,label:'Hall to studio'},
 {a:0,b:2,door:true,label:'Hall to store'},
 {a:1,b:2,door:true,label:'Studio to store'},
 {a:1,b:3,door:false,label:'Studio beside gallery'},
 {a:2,b:4,door:false,label:'Store beside lab'}
];
export function adjacencyStudy(storeX:number,storeY:number,doorMode:number,briefMode:number){
 const rooms:PlanRect[]=[{x:0,y:0,w:2.4,h:6.3},{x:2.4,y:3,w:3.4,h:3.3},
  {x:storeX,y:storeY,w:3.1,h:1.5},{x:5.8,y:3,w:2.1,h:3.3},{x:5.8,y:0,w:2.1,h:2.25}];
 const links=brief.map((edge,i)=>{
  const join=sharedWall(rooms[edge.a],rooms[edge.b]);
  const door=Boolean(join&&join.length>=.75&&(i<2||i===2&&doorMode));
  const needsDoor=edge.door||(briefMode===1&&i===3);
  return {...edge,join,door,needsDoor,meets:Boolean(join&&(!needsDoor||door))};
 });
 return {rooms,links};
}
add('Room adjacency graph',[
 P('Store x position',2.4,2.7,.01,2.4,'m'),P('Store y position',0,1.5,.01,1.5,'m'),
 select('Studio–store door',['Closed wall','Install door']),select('Brief',['Gallery shares a wall','Gallery also needs a door'])
],String.raw`\mathrm{met}_{ij}=\mathbf1[L_{ij}>0]\,(1-d_{ij}+d_{ij}D_{ij})`,
 'Move the store in plan and compare the brief graph beside it. Gold door marks appear only where a door is enabled and fits along a shared wall. Install the studio–store door and watch the graph distinguish a useful connection from geometric contact. The brief does not evaluate building codes or egress.',
 ([storeX,storeY,door,mode])=>{
  const {rooms,links}=adjacencyStudy(storeX,storeY,door,mode);
  const at=([x,y]:Point):Point=>[-.89+.129*x,-.57+.189*y];
  const nodes:Point[]=[[.36,.48],[.72,.47],[.48,-.05],[.87,-.04],[.68,-.48]];
  const names=['Hall','Studio','Store','Gallery','Lab'];
  const colors=['#313f68','#285669','#745580','#5e6768','#5c536c'];
  const q=(r:PlanRect):Point=>at([r.x+r.w*.50,r.y+r.h*.5]);
  const moving=rooms[2],h={label:'store y position',parameter:1,at:q(moving),min:q({...moving,y:0}),max:q({...moving,y:1.5})};
  return {lines:[...rooms.map((r,i)=>box(...at([r.x,r.y]),.129*r.w,.189*r.h,colors[i],white)),
    ...links.flatMap(e=>{
     if(!e.door||!e.join)return [];
     const [x,y]=at(e.join.p);
     return [L(e.join.axis?[[x-.035,y],[x+.035,y]]:[[x,y-.043],[x,y+.043]],gold,3.8)];
    }),
    ...links.map(e=>L([nodes[e.a],nodes[e.b]],e.meets?mint:coral,2.65))],
   dots:[...rooms.map((r,i)=>label(...q(r),names[i])),...nodes.map((p,i)=>D(...p,7,colors[i],names[i])),
    label(-.86,.86,'Place the store'),label(.31,.86,'Adjacency brief'),label(.26,-.68,'Met',mint),label(.58,-.68,'Unmet',coral)],
   handles:[h],metrics:[M('Required edges met',links.filter(e=>e.meets).length),M('Studio–store shared wall',links[2].join?.length??0,'m'),
    ['Studio–store door',links[2].door?'Connected':links[2].join?'Shared wall only':'Separated']],
   data:[{label:'Brief edge by index (0 unmet, 1 met)',points:links.map((e,i)=>[i+1,Number(e.meets)])},
    {label:'Shared-wall length (m) by brief index',points:links.map((e,i)=>[i+1,e.join?.length??0])}]};
 });

const facade={x:0,y:0,w:8,h:5},tileSizes=[.8,1,1.25,1.6,2];
type PanelPiece=PlanRect&{whole:boolean};
type Sheet={bins:PlanRect[];used:PlanRect[];pieces:number};
const epsilon=1e-8;
const minimumDimension=(r:PlanRect)=>Math.min(r.w,r.h);
export function claddingTakeoff(tile:number,offset:number,opening:number,reuse:number){
 const pitch=tileSizes[tile],voidRect={x:3.02,y:1.05,w:opening,h:2.65};
 const cells:PanelPiece[]=[];
 for(let x=offset*pitch-pitch;x<facade.w-epsilon;x+=pitch)for(let y=0;y<facade.h-epsilon;y+=pitch){
  const frame=inter({x,y,w:pitch,h:pitch},facade);
  if(minimumDimension(frame)<=epsilon)continue;
  const hole=inter(frame,voidRect);
  if(minimumDimension(hole)<=epsilon){
   cells.push({...frame,whole:Math.abs(area(frame)-pitch*pitch)<epsilon});
  }else{
   const top=frame.y+frame.h,end=frame.x+frame.w;
   const scraps=[
    {x:frame.x,y:frame.y,w:frame.w,h:hole.y-frame.y},
    {x:frame.x,y:hole.y+hole.h,w:frame.w,h:top-hole.y-hole.h},
    {x:frame.x,y:hole.y,w:hole.x-frame.x,h:hole.h},
    {x:hole.x+hole.w,y:hole.y,w:end-hole.x-hole.w,h:hole.h}
   ];
   scraps.filter(s=>minimumDimension(s)>epsilon).forEach(s=>cells.push({...s,whole:false}));
  }
 }
 const cuts=cells.filter(c=>!c.whole).sort((a,b)=>area(b)-area(a));
 const sheets:Sheet[]=[];
 for(const cut of cuts){
  let owner=reuse?sheets.find(s=>s.bins.some(b=>b.w>=cut.w-epsilon&&b.h>=cut.h-epsilon)):undefined;
  if(!owner){owner={bins:[{x:0,y:0,w:pitch,h:pitch}],used:[],pieces:0};sheets.push(owner);}
  const probe=owner.bins.findIndex(b=>b.w>=cut.w-epsilon&&b.h>=cut.h-epsilon);
  const [base]=owner.bins.splice(probe,1);
  owner.used.push({x:base.x,y:base.y,w:cut.w,h:cut.h});owner.pieces++;
  owner.bins.push(...[
   {x:base.x+cut.w,y:base.y,w:base.w-cut.w,h:cut.h},
   {x:base.x,y:base.y+cut.h,w:base.w,h:base.h-cut.h}
  ].filter(b=>minimumDimension(b)>epsilon));
 }
 const whole=cells.filter(c=>c.whole).length,installed=cells.reduce((sum,c)=>sum+area(c),0);
 return {pitch,cells,sheets,whole,installed,voidRect,waste:Math.max(0,(whole+sheets.length)*pitch*pitch-installed)};
}
add('Modular cladding quantity takeoff',[
 select('Square stock size',['0.8 m','1.0 m','1.25 m','1.6 m','2.0 m'],1),P('Grid offset by panel width',0,1,.01,.28),
 P('Opening width',0,3.25,.05,1.85,'m'),select('Cutting plan',['New sheet per cut','Reuse fitting offcuts'],1)
],String.raw`A_{\rm waste}=N_{\rm stock}p^2-\sum_{j\in\mathrm{installed}}A_j`,
 'Slide the grid across the opening and compare whole modules and cut pieces. The stock inset shows reusable rectangular offcuts packed onto unrotated square sheets. Cuts use a simple first-fit guillotine rule with no kerf, connections or minimum piece size.',
 ([tile,offset,opening,reuse])=>{
  const g=claddingTakeoff(tile,offset,opening,reuse),h=rail('grid offset',1,offset,0,1);
  const at=([x,y]:Point):Point=>[-.87+.139*x,-.50+.218*y];
  const cutSheet=g.sheets.reduce<Sheet|undefined>((a,s)=>!a||a.pieces<s.pieces?s:a,undefined);
  const mapSample=(r:PlanRect,color:string)=>box(.34+.52*r.x/g.pitch,-.16+.59*r.y/g.pitch,.52*r.w/g.pitch,.59*r.h/g.pitch,color,night);
  return {lines:[box(...at([0,0]),8*.139,5*.218,night),...g.cells.map(c=>box(...at([c.x,c.y]),c.w*.139,c.h*.218,c.whole?'#387275':'#8c6c54',night)),
    box(.34,-.16,.52,.59,sky,grey),...(cutSheet?.used.map(r=>mapSample(r,gold))??[]),track(h)],
   dots:[D(...h.at,5,gold),label(-.84,.84,'Facade module map'),label(.32,.69,'Cut sheet') ,
    label(-.85,-.63,'Whole',mint),label(-.47,-.63,'Cut',gold),label(.32,-.29,cutSheet?cutSheet.pieces+' pieces':'No cuts',gold)],
   handles:[h],metrics:[M('Whole modules',g.whole),M('Cut pieces',g.cells.length-g.whole),M('Stock sheets purchased',g.whole+g.sheets.length),
    M('Installed facade area',g.installed,'m²'),M('Unused stock area',g.waste,'m²')],
   data:[{label:'Purchased sheet area (m²) used by stock sheet index',points:[
    ...Array.from({length:g.whole},(_,i):Point=>[i+1,g.pitch**2]),
    ...g.sheets.map((s,i):Point=>[g.whole+i+1,s.used.reduce((a,r)=>a+area(r),0)])
   ]}]};
 });
