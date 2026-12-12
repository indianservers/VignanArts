import {D,L,M,P,arrow,cyan,gold,model,rad,violet,white,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionFundamentalsThree:ExpansionLab[]=[];
function add(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>){
 const lab:ExpansionLab={studioId,name,category,objective,model:model(...args)};
 expansionFundamentalsThree.push(lab);
 return lab;
}
const indigo='#273956', dim='#6b829e', coral='#f5a093', mint='#77e1bf', steel='#405873', tau=2*Math.PI;
const clamp=(value:number,lo=0,hi=1)=>Math.min(hi,Math.max(lo,value));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const ring=(x:number,y:number,rx:number,ry=rx)=>path(48,u=>[x+rx*Math.cos(tau*u),y+ry*Math.sin(tau*u)]);
const shape=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const tag=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const handle=(label:string,parameter:number,value:number,lo:number,hi:number,min:Point,max:Point)=>{
 const u=(value-lo)/(hi-lo);
 return {label,parameter,at:[mix(min[0],max[0],u),mix(min[1],max[1],u)] as Point,min,max};
};
const slider=(label:string,parameter:number,value:number,lo:number,hi:number)=>handle(label,parameter,value,lo,hi,[-.78,-.78],[.78,-.78]);
const rail=(h:ReturnType<typeof handle>)=>L([h.min,h.max],dim,1.35);
const display=(h:ReturnType<typeof handle>)=>D(...h.at,5,gold);
const series=(label:string,n:number,lo:number,hi:number,f:(x:number)=>number)=>({label,points:path(n,u=>[mix(lo,hi,u),f(mix(lo,hi,u))])});
const thermalColor=(u:number)=>'rgb('+[mix(19,239,clamp(u)),mix(37,168,clamp(u)),mix(68,105,clamp(u))].map(Math.round).join(',')+')';

export function eddySpeed(field:number,omega:number,elapsed:number){
 return omega*Math.exp(-.12*field**2*elapsed);
}
add(1,'Eddy-current disk braking','Electromagnetic damping','Slide a magnetic brake control and compare the spin-down with the no-field reference.',[
 P('Magnetic field',0,1.5,.01,.83,'scaled T'),P('Initial rotation rate',1,10,.1,6.7,'rad/s'),P('Elapsed time',0,12,.1,5.3,'s')
],'I\\dot\\omega=-cB^2\\omega',
 'A rotating conductor sweeps through a localized magnetic field. Induced currents oppose the motion and dissipate rotational energy as heat. In this low-speed model, drag is proportional to speed and to the square of the field. The no-field guide shows the starting speed.',
 ([field,omega,time],play)=>{
  const elapsed=play>0?(time+play*.5)%12:time, speed=eddySpeed(field,omega,elapsed);
  const k=.12*field**2,angle=k>1e-7?(omega-speed)/k:omega*elapsed;
  const x=-.43,y=.10,r=.41, h=slider('magnetic field',0,field,0,1.5);
  const graph=(t:number,v:number):Point=>[.09+.73*t/12,-.43+.91*v/10];
  return {lines:[shape(ring(x,y,r),'#1d3d52',cyan),L(ring(x,y,.32),dim),L(ring(x,y,.09),mint,2),
   ...Array.from({length:8},(_,i)=>{const a=angle+tau*i/8;return L([[x+.10*Math.cos(a),y+.10*Math.sin(a)],[x+.36*Math.cos(a),y+.36*Math.sin(a)]],i===0?gold:steel,i===0?3:1.2);}),
   rect(x-.21,y-.48,.42,.12,'#4f344f',violet),rect(x-.21,y+.36,.42,.12,'#4f344f',violet),
   ...Array.from({length:3},(_,i)=>L(ring(x+(.07*i-.07),y-.28,.036+.035*field,.068),coral,1.3)),
   L([graph(0,0),graph(12,0)],dim),L([graph(0,omega),graph(12,omega)],violet),L(path(80,u=>graph(12*u,eddySpeed(field,omega,12*u))),mint,2.5),rail(h)],
   dots:[tag(-.83,.81,'Conducting disk'),tag(.12,.81,'Spin-down'),tag(.21,.58,'Violet · zero field',violet),D(...graph(elapsed,speed),5,gold),display(h)],
   handles:[h],metrics:[M('Angular speed',speed,'rad/s'),M('Energy remaining',100*(speed/omega)**2,'%'),M('Damping rate',k,'s⁻¹')],
   data:[series('Angular speed (rad/s) by time (s)',80,0,12,t=>eddySpeed(field,omega,t))]};
 });

export function bridgeVoltages(reference:number,unknown:number,upper:number,volts:number){
 const left=volts*reference/(upper+reference),right=volts*unknown/(upper+unknown);
 return {left,right,detector:left-right};
}
add(1,'Wheatstone bridge null balance','Electrical measurement','Drag the known resistor until the detector needle points to zero.',[
 P('Adjustable reference',100,900,5,375,'Ω'),P('Unknown resistance',150,850,5,565,'Ω'),
 P('Equal upper resistors',100,900,10,450,'Ω'),P('Supply voltage',1,12,.1,8,'V')
],'V_{AB}=V_s\\left(\\frac{R_{ref}}{R_u+R_{ref}}-\\frac{R_x}{R_u+R_x}\\right)',
 'Two voltage dividers share a supply. The ideal detector compares their middle nodes without drawing current. Adjust the reference until the needle is centered. With equal upper arms, the unknown resistance equals the reference at balance.',
 ([resistance,unknown,upper,volts])=>{
  const reading=bridgeVoltages(resistance,unknown,upper,volts),h=handle('adjustable reference',0,resistance,100,900,[-.53,-.42],[-.23,-.42]);
  const top:Point=[0,.55],bottom:Point=[0,-.61],left:Point=[-.56,-.02],right:Point=[.56,-.02];
  const resistor=(a:Point,b:Point,color:string)=>{
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   return L([a,...path(10,u=>{const w=.20+.60*u,j=u===0||u===1?0:.035*Math.cos(u*10*Math.PI);return [a[0]+w*dx-j*dy/len,a[1]+w*dy+j*dx/len];}),b],color,2.2);
  };
  const theta=.94*reading.detector/volts*2,needle:Point=[.19*Math.sin(theta),-.03+.19*Math.cos(theta)];
  return {lines:[resistor(top,left,cyan),resistor(top,right,cyan),resistor(bottom,left,mint),resistor(bottom,right,violet),
   L([left,right],dim),shape(ring(0,-.02,.24),'#1f304b',steel),L(path(40,u=>[.19*Math.sin(mix(-1,1,u)),-.03+.19*Math.cos(mix(-1,1,u))]),dim,2),
   L([[0,-.03],needle],Math.abs(reading.detector)<.015?mint:gold,3), rail(h)],
   dots:[D(...top,5,coral),D(...bottom,5,cyan),D(...left,5,mint),D(...right,5,violet),D(0,-.03,4,white),display(h),
    tag(-.83,.81,'Bridge circuit'),tag(-.77,-.25,'Reference',mint),tag(.50,-.25,'Unknown',violet),tag(-.06,.25,'Null')],
   handles:[h],metrics:[M('Left midpoint',reading.left,'V'),M('Right midpoint',reading.right,'V'),M('Detector voltage',reading.detector,'V')],
   data:[series('Detector voltage (V) by reference resistance (Ω)',80,100,900,value=>bridgeVoltages(value,unknown,upper,volts).detector)]};
 });

export function liftReading(mass:number,acceleration:number){
 return mass*(9.80665+acceleration);
}
add(1,'Effective gravity in an accelerating elevator','Accelerating reference frames','Move the acceleration arrow past zero and compare the normal force with the unchanged weight.',[
 P('Vertical elevator acceleration',-9.80,5,.05,-3.15,'m/s²'),P('Passenger mass',25,120,1,62,'kg')
],'N-mg=ma,\\qquad g_{\\rm eff}=g+a',
 'A scale measures its upward normal force on the passenger. Upward acceleration increases that force and downward acceleration reduces it, regardless of the elevator’s direction of travel. As downward acceleration approaches free fall, the measured force approaches zero.',
 ([a,mass],t)=>{
  const force=liftReading(mass,a),weight=liftReading(mass,0),ratio=force/weight;
  const drift=.08*Math.sin(t*(.45+.09*Math.abs(a))), floor=-.43+drift, head=.30+drift;
  const h=handle('vertical elevator acceleration',0,a,-9.8,5,[-.74,-.49],[-.74,.49]);
  const bar=(x:number,v:number,c:string)=>rect(x,-.50,.14,.64*v,c);
  return {lines:[rect(-.58,floor,.64,.98,indigo,dim),rect(-.52,floor,.52,.08,steel),
   rect(-.42,floor+.08,.31,.07,mint),L([[-.27,head-.10],[-.27,head-.36]],white,5),
   L([[-.44,head-.23],[-.27,head-.14],[-.10,head-.23]],white,3),L([[-.39,floor+.16],[-.27,head-.36],[-.14,floor+.16]],white,3),
   ...arrow([-.13,floor+.27],[-.13,floor+.27+.31*ratio],mint),...arrow([-.40,head-.22],[-.40,head-.55],coral),
   bar(.31,ratio,mint),bar(.61,1,coral),L([[.19,-.50],[.84,-.50]],dim),rail(h)],
   dots:[D(-.27,head,11,cyan),display(h),tag(-.63,.82,'Elevator and scale'),tag(.21,.82,'Force comparison'),
    tag(.25,-.62,'Normal',mint),tag(.60,-.62,'Weight',coral)],
   handles:[h],metrics:[M('Scale force',force,'N'),M('Gravitational weight',weight,'N'),M('Effective gravity',9.80665+a,'m/s²')],
   data:[series('Scale force (N) by acceleration (m/s²)',74,-9.8,5,value=>liftReading(mass,value))]};
 });

const gaussian=(x:number,center:number,sigma:number)=>Math.exp(-.5*((x-center)/sigma)**2);
export function mixtureAbsorption(lambda:number,blue:number,amber:number,length:number){
 const a=length*blue*gaussian(lambda,464,29),b=length*amber*gaussian(lambda,575,35);
 return {a,b,total:a+b,transmission:10**(-a-b)};
}
add(2,'Beer–Lambert spectral mixture','Absorption spectroscopy','Drag the spectrometer cursor through two overlapping absorption bands and adjust the mixture.',[
 P('Detector wavelength',400,680,1,508,'nm'),P('Blue-band absorber',0,1.6,.01,.83,'scaled c'),
 P('Amber-band absorber',0,1.6,.01,.60,'scaled c'),P('Optical path length',.25,2,.05,1,'cm')
],'A(\\lambda)=\\ell\\sum_i\\epsilon_i(\\lambda)c_i,\\qquad T=10^{-A}',
 'Each absorber removes a different band of wavelengths. The two absorbances add wavelength by wavelength, while their transmittances multiply. Scan the spectrum and compare the total curve with the two single-absorber contributions.',
 ([lambda,blue,amber,length])=>{
  const a=mixtureAbsorption(lambda,blue,amber,length),xx=(x:number)=>-.81+(x-400)/280*1.62;
  const y=(v:number)=>-.39+v*.31;
  const curve=(key:'a'|'b'|'total',c:string)=>L(path(96,u=>{const w=400+280*u;return [xx(w),y(mixtureAbsorption(w,blue,amber,length)[key])];}),c,2.1);
  const h=handle('detector wavelength',0,lambda,400,680,[-.81,-.49],[.81,-.49]);
  return {lines:[rect(-.83,-.40,1.66,1.05,indigo),
   ...Array.from({length:42},(_,i)=>rect(xx(400+i*280/42),-.66,.039,.10,'hsl('+mix(274,0,i/41)+',72%,'+mix(22,58,mixtureAbsorption(400+i*280/42,blue,amber,length).transmission)+'%)')),
   curve('a',cyan),curve('b',coral),curve('total',mint),L([[xx(lambda),-.66],[xx(lambda),.65]],gold,1.35),rail(h)],
   dots:[tag(-.79,.82,'Absorbance spectrum'),tag(-.79,.70,'Blue · A',cyan),tag(-.17,.70,'Amber · B',coral),tag(.47,.70,'Total',mint),
    tag(-.80,-.77,'Transmitted spectrum'),D(xx(lambda),y(a.total),5,mint),display(h)],
   handles:[h],metrics:[M('Absorbance A',a.a,''),M('Absorbance B',a.b,''),M('Total absorbance',a.total,''),M('Transmittance',100*a.transmission,'%')],
   data:[series('Total absorbance by wavelength (nm)',100,400,680,w=>mixtureAbsorption(w,blue,amber,length).total),
    series('Transmittance by wavelength (nm)',100,400,680,w=>mixtureAbsorption(w,blue,amber,length).transmission)]};
 });

export function equilibriumSlope(temperature:number,enthalpy:number,reference:number){
 return Math.log(reference)-enthalpy*1e3/8.314462618*(1/temperature-1/320);
}
add(2,"Van 't Hoff equilibrium slope",'Solution thermodynamics','Move along the reciprocal-temperature line and compare the equilibrium mixture at each temperature.',[
 P('Temperature',260,420,1,365,'K'),P('Reaction enthalpy',-38,38,.5,22,'kJ/mol'),P('Equilibrium constant at 320 K',.25,4,.05,1.10)
],'\\ln K=\\ln K_{320}-\\frac{\\Delta H^\\circ}{R}\\left(\\frac1T-\\frac1{320\\,{\\rm K}}\\right)',
 'For a reaction with approximately constant enthalpy, ln K forms a straight line against reciprocal temperature. The slope is minus the reaction enthalpy divided by the gas constant. In the illustrated ideal one-to-one conversion, the product fraction is K/(1+K).',
 ([temp,dH,ref])=>{
  const lnK=equilibriumSlope(temp,dH,ref),K=Math.exp(lnK), fraction=K/(1+K);
  const pos=(t:number,v:number):Point=>[.05+.77*(1/t-1/420)/(1/260-1/420),.08+.125*v];
  const h=handle('temperature',0,temp,260,420,[.82,-.51],[.05,-.51]);
  const baseline=pos(320,equilibriumSlope(320,dH,ref));
  return {lines:[rect(-.76,-.43,.48,1.01,indigo,cyan),rect(-.76,-.43,.48,fraction*1.01,'#357b74'),
   L([[-.76,-.43+fraction*1.01],[-.28,-.43+fraction*1.01]],mint,2),L([pos(420,0),pos(260,0)],dim),L([pos(420,-4.5),pos(420,4.5)],dim),
   L([pos(420,equilibriumSlope(420,dH,ref)),pos(260,equilibriumSlope(260,dH,ref))],cyan,2.4),
   L([[baseline[0],-.49],[baseline[0],.60]],steel),rail(h)],
   dots:[tag(-.79,.81,'Equilibrium mixture'),tag(.06,.81,'ln K versus 1/T'),tag(-.75,-.58,'Mint · product',mint),
    tag(.29,-.68,'Colder →'),D(...baseline,4,violet),D(...pos(temp,lnK),5,gold),display(h)],
   handles:[h],metrics:[M('Equilibrium constant K',K,''),M('Slope −ΔH/R',-dH*1e3/8.314462618,'K'),M('Product fraction',100*fraction,'%')],
   data:[series('ln K by reciprocal temperature (1/K)',90,1/420,1/260,x=>equilibriumSlope(1/x,dH,ref))]};
 });

export function consecutiveMix(t:number,first:number,second:number){
 const a=Math.exp(-first*t),diff=second-first;
 const b=Math.abs(diff)<1e-8?first*t*a:first*a*(-Math.expm1(-diff*t))/diff;
 return {a,b,c:Math.max(0,1-a-b)};
}
add(2,'Consecutive reaction intermediate','Reaction kinetics','Scrub the batch timeline to catch the fleeting intermediate and shift its peak using the rate constants.',[
 P('Batch time',0,12,.1,2.2,'s'),P('Formation rate constant',.15,2,.05,.95,'s⁻¹'),
 P('Consumption rate constant',.15,2,.05,.35,'s⁻¹')
],'A\\xrightarrow{k_1}B\\xrightarrow{k_2}C,\\quad \\frac{d[B]}{dt}=k_1[A]-k_2[B]',
 'The first step makes the intermediate B and the second step consumes it. B grows while formation is faster than consumption, then falls. At its peak those two rates are equal. The three concentrations add to the starting amount in this closed batch.',
 ([t,first,second],play)=>{
  const time=play>0?(t+play*.42)%12:t,d=consecutiveMix(time,first,second);
  const peak=Math.abs(first-second)<1e-8?1/first:Math.log(second/first)/(second-first);
  const h=handle('batch time',0,time,0,12,[-.80,-.66],[.80,-.66]),x=(s:number)=>-.80+s/12*1.60;
  const color=[cyan,gold,violet],values=[d.a,d.b,d.c];
  return {lines:[...values.map((v,i)=>rect(-.78+i*.52,.44,.42*v,.10,color[i])),
   ...values.map((_,i)=>rect(-.78+i*.52,.43,.42,.12,'transparent',steel)),
   ...arrow([-.32,.49],[-.27,.49],dim),...arrow([.20,.49],[.25,.49],dim),
   ...(['a','b','c'] as const).map((key,i)=>L(path(94,u=>[x(12*u),-.52+.80*consecutiveMix(12*u,first,second)[key]]),color[i],2)),
   L([[x(time),-.53],[x(time),.32]],white,1.2),L([[x(peak),-.53],[x(peak),-.52+.80*consecutiveMix(peak,first,second).b]],gold,1.2),rail(h)],
   dots:[tag(-.77,.75,'A · reactant',cyan),tag(-.22,.75,'B · intermediate',gold),tag(.34,.75,'C · product',violet),display(h),
    D(x(peak),-.52+.80*consecutiveMix(peak,first,second).b,5,gold)],
   handles:[h],metrics:[M('Intermediate fraction',100*d.b,'%'),M('Peak time',peak,'s'),M('Formation rate',first*d.a,'s⁻¹'),M('Consumption rate',second*d.b,'s⁻¹')],
   data:(['a','b','c'] as const).map(key=>series('Mole fraction '+key.toUpperCase()+' by time (s)',100,0,12,time=>consecutiveMix(time,first,second)[key]))};
 });

export function capstanRatio(mu:number,degrees:number){
 return Math.exp(mu*degrees*rad);
}
add(3,'Capstan friction and wrap angle','Friction drives','Wind the rope around the drum and compare the sustainable load with the pull at the loose end.',[
 P('Wrap angle',15,350,1,226,'°'),P('Static friction coefficient',0,.60,.01,.29),P('Holding pull',5,80,1,20,'N')
],'T_{\\rm load}/T_{\\rm hold}=e^{\\mu\\theta}\\quad\\text{at impending slip}',
 'Each small arc of contact adds friction in proportion to the local normal force, which rises with rope tension. These increments multiply along the wrap. The reading gives the maximum load at impending slip for a fixed pull on the loose end.',
 ([degrees,mu,pull])=>{
  const center:Point=[-.35,.06],r=.39,angle=degrees*rad,begin=.72;
  const on=(theta:number):Point=>[center[0]+r*Math.cos(theta),center[1]+r*Math.sin(theta)];
  const a=on(begin),b=on(begin-angle),ratio=capstanRatio(mu,degrees),h=slider('wrap angle',0,degrees,15,350);
  const logScale=(u:number)=>.42*Math.log(u)/Math.log(42);
  return {lines:[shape(ring(...center,r),indigo,steel),L(ring(...center,.25),dim),
   ...Array.from({length:13},(_,i)=>L([on(tau*i/13),[center[0]+.34*Math.cos(tau*i/13),center[1]+.34*Math.sin(tau*i/13)]],dim)),
   ...Array.from({length:36},(_,i)=>L([on(begin-angle*i/36),on(begin-angle*(i+1)/36)],thermalColor(.28+.70*(i+1)/36),4)),
   ...arrow(a,[a[0]-.22*Math.sin(begin),a[1]+.22*Math.cos(begin)],cyan),
   ...arrow(b,[b[0]+.22*Math.sin(begin-angle),b[1]-.22*Math.cos(begin-angle)],coral),
   rect(.18,.15,.10,.09,cyan),rect(.18,-.20,.10+logScale(ratio),.09,coral),rail(h)],
   dots:[D(...center,8,steel),tag(-.81,.84,'Wrap and load'),tag(.21,.84,'Tension multiplier'),
    tag(.19,.28,'Holding side',cyan),tag(.19,-.03,'Load side',coral),tag(.18,-.41,'Bar scale · logarithmic'),display(h)],
   handles:[h],metrics:[M('Tension multiplier',ratio,'×'),M('Holding pull',pull,'N'),M('Load at impending slip',pull*ratio,'N')],
   data:[series('Load at impending slip (N) by wrap angle (degrees)',90,0,350,w=>pull*capstanRatio(mu,w))]};
 });

export function veeOffsets(x:number,y:number,yaw:number){
 const transverse=[0,1,2].map(i=>{
  const a=Math.PI/2+i*tau/3;
  return -x*Math.sin(a)+y*Math.cos(a)+24*Math.sin(yaw*rad);
 });
 const lift=Math.max(...transverse.map(Math.abs));
 return {transverse,lift,gaps:transverse.flatMap(d=>[(lift+d)/Math.SQRT2,(lift-d)/Math.SQRT2])};
}
add(3,'Kinematic three-vee coupling','Deterministic machine location','Slide and twist the mating part. Inspect which groove faces touch, then align all six contacts.',[
 P('Horizontal offset',-8,8,.1,4,'mm'),P('Vertical plan offset',-8,8,.1,-2,'mm'),
 P('Relative yaw',-13,13,.1,7,'°')
],'g_{i,\\pm}=\\frac{h\\pm d_i}{\\sqrt2},\\qquad h=\\max_i |d_i|',
 'Three balls on a rigid plate seat in radial V grooves, with two faces per ball. The section shows 45-degree faces and a rigid plate kept level. Misalignment lifts the plate until the first contact; the remaining face gaps show why the parts cannot fully seat. At alignment, six contacts determine the location.',
 ([x,y,yaw])=>{
  const g=veeOffsets(x,y,yaw),h=handle('horizontal offset',0,x,-8,8,[-.62,-.48],[-.22,-.48]);
  const top=[0,1,2].map(i=>Math.PI/2+i*tau/3);
  const p=(a:number,r:number):Point=>[-.42+r*Math.cos(a),.10+r*Math.sin(a)];
  const balls:Point[]=top.map(a=>{const q=p(a+yaw*rad,.32);return [q[0]+x*.011,q[1]+y*.011];});
  return {lines:[shape(ring(-.42,.10,.49),indigo,steel),...top.flatMap(a=>[-.12,.12].map(b=>L([p(a+b,.22),p(a+b,.45)],cyan,2))),
   L([...balls,balls[0]],violet,1.5),...g.transverse.flatMap((offset,i)=>{
    const z=.39-.34*i, v=.48+.014*offset,w=z+.073+.014*g.lift;
    return [L([[.30,z+.18],[.48,z],[.66,z+.18]],steel,3),shape(ring(v,w,.061),indigo,g.gaps[2*i]<.02||g.gaps[2*i+1]<.02?mint:coral)];
   }),rail(h)],
   dots:[...balls.map((b,i)=>D(...b,6,Math.min(g.gaps[2*i],g.gaps[2*i+1])<.02?mint:gold)),
    tag(-.80,.81,'Three radial grooves'),tag(.18,.81,'Across the grooves'),
    ...g.transverse.map((_,i)=>tag(.72,.43-.34*i,String(i+1))),display(h)],
   handles:[h],metrics:[M('Plate lift above seating',g.lift,'mm'),M('Largest face gap',Math.max(...g.gaps),'mm'),
    ['Faces in contact',String(g.gaps.filter(v=>v<1e-8).length)+' / 6']],
   data:g.gaps.map((_,i)=>series('Face '+(i+1)+' gap (mm) by horizontal offset (mm)',64,-8,8,value=>veeOffsets(value,y,yaw).gaps[i]))};
 });

export function coilTravel(free:number,turns:number,wire:number,request:number){
 const solid=turns*wire,travel=Math.max(0,free-solid);
 return {solid,travel,displacement:Math.min(travel,request),remaining:Math.max(0,travel-request)};
}
add(3,'Helical spring coil bind','Spring geometry','Drag a platen to close the coil gaps and compare required compression with available travel.',[
 P('Requested compression',0,40,.2,18,'mm'),P('Free spring length',35,68,1,51,'mm'),
 P('Wire diameter',1.2,3.2,.1,2.5,'mm'),P('Number of turns',4,10,1,8)
],'L_{solid}\\simeq N_td,\\qquad x_{available}=L_{free}-L_{solid}',
 'Compression closes the spaces between turns. Once adjacent turns touch, a spring reaches approximately its solid height. The illustrated spring uses uniform turn spacing and flat ends, and the platen stops at contact. The usual linear spring law applies only before this idealized bind limit.',
 ([request,free,wire,turns])=>{
  const v=coilTravel(free,turns,wire,request), base=-.52, scale=.018;
  const top=base+(free-v.displacement)*scale, nominal=base+(free-request)*scale;
  const width=.34,center=-.27,h=handle('requested compression',0,request,0,40,[.73,.69],[.73,-.03]);
  const coil=path(turns*45,u=>[center+width*Math.sin(tau*turns*u),mix(base+wire*scale/2,top-wire*scale/2,u)]);
  return {lines:[rect(-.73,base-.08,.92,.08,steel),rect(-.73,top,.92,.08,v.remaining<.001?coral:steel),
   L(coil,v.remaining<.001?coral:cyan,1+wire*.95),L([[-.71,base+free*scale],[.18,base+free*scale]],dim),
   L([[-.71,base+v.solid*scale],[.18,base+v.solid*scale]],violet,2),L([[.29,nominal],[.64,nominal]],gold,1.4),
   ...arrow([.46,.26],[.46,nominal],gold),rail(h)],
   dots:[tag(-.80,.88,'Spring and platens'),tag(.31,.83,'Platen target'),tag(.22,-.67,'Violet · solid height',violet),display(h)],
   handles:[h],metrics:[M('Approx. solid height',v.solid,'mm'),M('Actual compression',v.displacement,'mm'),
    M('Travel to bind',v.remaining,'mm'),['Turns',''+turns]],
   data:[series('Actual compression (mm) by requested compression (mm)',80,0,40,x=>coilTravel(free,turns,wire,x).displacement)]};
 });

export function stokesSpeed(mm:number,frequency:number,viscosity:number,phase:number){
 const depth=Math.sqrt(2*viscosity/(tau*frequency)),reduced=mm/depth;
 return {depth,amplitude:Math.exp(-reduced),velocity:Math.exp(-reduced)*Math.cos(phase*rad-reduced)};
}
add(4,'Stokes layer over an oscillating plate','Unsteady viscous flow','Scrub one wall cycle and compare arrow direction and lag at different heights.',[
 P('Wall phase',0,360,1,42,'°'),P('Oscillation frequency',.4,6,.05,1.65,'Hz'),P('Kinematic viscosity',.8,45,.1,13,'mm²/s')
],'u/U=e^{-y/\\delta}\\cos(\\omega t-y/\\delta),\\qquad \\delta=\\sqrt{2\\nu/\\omega}',
 'An oscillating plate drags the fluid next to it. The disturbance penetrates a distance set by viscosity and driving frequency. In this periodic solution, velocity amplitude decays exponentially away from the plate, and fluid farther out responds later in the cycle.',
 ([phase,freq,nu],t)=>{
  const cycle=phase+t*freq*72, h=slider('wall phase',0,phase,0,360),out=stokesSpeed(4,freq,nu,cycle);
  const yy=(d:number)=>-.48+.086*d, xx=(u:number)=>.46+.35*u;
  const wall=Math.cos(cycle*rad), offset=.09*Math.sin(cycle*rad);
  return {lines:[rect(-.81,-.49,.76,.96,indigo),rect(-.70+offset,-.58,.54,.09,steel,cyan),
   ...Array.from({length:12},(_,i)=>L([[-.81,yy(i*1.0)],[-.05,yy(i*1.0)]],steel,.65)),
   ...Array.from({length:11},(_,i)=>{const u=stokesSpeed(i*1.10,freq,nu,cycle).velocity;
    return Math.abs(u)>.015?arrow([-.44,yy(i*1.10)],[-.44+.31*u,yy(i*1.10)],u>0?mint:coral):[];
   }).flat(),...arrow([-.44,-.63],[-.44+.34*wall,-.63],gold),
   L([[.46,-.50],[.46,.58]],dim),L(path(90,u=>[xx(stokesSpeed(12*u,freq,nu,cycle).velocity),yy(12*u)]),cyan,2.6),
   ...[-1,1].map(sign=>L(path(72,u=>[xx(sign*stokesSpeed(12*u,freq,nu,cycle).amplitude),yy(12*u)]),violet,1.1)),rail(h)],
   dots:[tag(-.81,.80,'Fluid layers'),tag(.15,.80,'Velocity with height'),tag(.11,.65,'Violet · amplitude',violet),
    D(xx(out.velocity),yy(4),5,gold),display(h)],
   handles:[h],metrics:[M('Penetration depth δ',out.depth,'mm'),M('Velocity at 4 mm / wall amplitude',out.velocity,''),M('Phase lag at 4 mm',4/out.depth/rad,'°')],
   data:[series('Velocity / wall amplitude by height (mm)',90,0,12,d=>stokesSpeed(d,freq,nu,cycle).velocity)]};
 });

export function expansionLoss(ratio:number,speed:number){
 const downstream=speed/ratio,loss=(speed-downstream)**2/(2*9.80665);
 const staticGain=(speed**2-downstream**2)/(2*9.80665)-loss;
 return {downstream,loss,staticGain};
}
add(4,'Borda–Carnot sudden expansion','Pipe flow energy loss','Enlarge the outlet and compare the pressure recovery with the energy lost at the step.',[
 P('Outlet / inlet area',1,6,.05,3.15),P('Mean inlet velocity',.5,6,.05,4.1,'m/s')
],'V_2=V_1 A_1/A_2,\\quad h_L=\\frac{(V_1-V_2)^2}{2g}',
 'A jet entering a suddenly wider horizontal pipe slows and mixes after separating at the step. Static pressure can rise while total mechanical head falls. Continuity supplies the mean outlet speed, and the Borda–Carnot relation estimates the irreversible loss.',
 ([ratio,speed],t)=>{
  const h=handle('outlet / inlet area',0,ratio,1,6,[.78,.02],[.78,.40]),g=expansionLoss(ratio,speed);
  const width=.15*Math.sqrt(ratio),step=-.08,center=-.24,high=.76;
  const contour:Point[]=[[-.84,center+.15],[step,center+.15],[step,center+width],[.82,center+width],[.82,center-width],[step,center-width],[step,center-.15],[-.84,center-.15]];
  const energy=high-.21*g.loss, pressure=.35, final=pressure+.21*g.staticGain;
  return {lines:[shape(contour,indigo,cyan),
   ...[-1,-.5,0,.5,1].map(i=>L(path(48,u=>{
    const x=-.84+1.66*u, blend=clamp((x-step)/.81);return [x,center+i*.13*mix(1,width/.15,blend**1.9)];
   }),steel,1.45)),
   ...[-1,1].flatMap(sign=>ratio>1.18?[
    L(ring(.15,center+sign*(.15+(width-.15)*.57),.18,(width-.15)*.25),violet,1.25)
   ]:[]),
   L([[-.81,high],[step,high],[.45,energy],[.80,energy]],coral,2.4),
   L([[-.81,pressure],[step,pressure],[.45,final],[.80,final]],mint,2.5),
   ...arrow([-.77,center],[-.47,center],cyan),...arrow([.48,center],[.48+.30/ratio,center],mint),rail(h)],
   dots:[...Array.from({length:6},(_,i)=>{const u=(i/6+t*.29)%1;return D(-.81+1.60*u,center+.059*Math.cos(tau*i/6),2.2,cyan);}),
    tag(-.81,.89,'Coral · total head',coral),tag(.04,.89,'Mint · pressure head',mint),display(h)],
   handles:[h],metrics:[M('Outlet flow speed',g.downstream,'m/s'),M('Irreversible head loss',g.loss,'m'),M('Static pressure head rise',g.staticGain,'m')],
   data:[series('Head loss (m) by area ratio',84,1,6,r=>expansionLoss(r,speed).loss),
    series('Pressure rise (m of fluid) by area ratio',84,1,6,r=>expansionLoss(r,speed).staticGain)]};
 });

export function fingerGrowth(k:number,contrast:number,capillary:number){
 return contrast*k-capillary*k**3;
}
add(4,'Saffman–Taylor viscous fingering onset','Interface instability','Switch the viscosity contrast or select a ripple count, then watch the disturbance grow or flatten.',[
 P('Viscosity contrast',-.75,.85,.01,.64),P('Capillary smoothing',.012,.080,.001,.025),
 P('Disturbance wavenumber',1,8,1,3),P('Evolution time',0,.8,.01,.64,'scaled s')
],'\\sigma(k)=A k-B k^3,\\qquad a(t)=a_0 e^{\\sigma t}',
 'When a thinner fluid pushes a more viscous one in a narrow gap, a small wiggle in the interface can grow. Surface tension damps short wavelengths especially strongly. This is the linear onset model in scaled units, showing the growth of a deliberately seeded ripple before mature fingers form.',
 ([contrast,capillary,k,time],t)=>{
  const elapsed=Math.min(.8,time+t*.025),rate=fingerGrowth(k,contrast,capillary),amp=.045*Math.exp(rate*elapsed);
  const xAt=(v:number)=>-.78+1.56*v, yAt=(z:number)=>-.56+.083*z;
  const outline=path(126,u=>[xAt(u),.32+amp*Math.cos(tau*k*u)]);
  const start=path(126,u=>[xAt(u),.32+.045*Math.cos(tau*k*u)]);
  const h=handle('viscosity contrast',0,contrast,-.75,.85,[-.77,-.75],[.77,-.75]);
  const rx=(w:number)=>xAt(w/8),ratePlot=(w:number):Point=>[rx(w),yAt(Math.max(-2,fingerGrowth(w,contrast,capillary)))];
  return {lines:[rect(-.78,.13,1.56,.52,'#3e355c'),shape([[-.78,.13],...outline,[.78,.13]],'#2e696a'),
   L(start,white,.8),L(outline,mint,2.4),L([[rx(0),yAt(0)],[rx(8),yAt(0)]],dim),
   L(path(100,u=>ratePlot(8*u)),violet,2.1),L([[rx(k),-.72],[rx(k),-.33]],steel),rail(h)],
   dots:[tag(-.79,.83,'Thin-gap interface'),tag(-.78,.68,'White · seed shape'),tag(-.79,-.18,'Growth rate by ripple count',violet),
    tag(.26,-.33,'k = '+k),D(...ratePlot(k),5,gold),display(h)],
   handles:[h],metrics:[M('Selected mode growth rate',rate,'scaled s⁻¹'),M('Amplitude / seed',amp/.045,'×'),['Ripple trend',rate>0?'Growing':rate<0?'Damped':'Neutral']],
   data:[series('Linear growth rate by wavenumber',96,0,8,n=>fingerGrowth(n,contrast,capillary))]};
 });

export function beamRebuild(radius:number,angle:number,z:number){
 const reach=z*Math.tan(angle*rad);
 return {reach,threshold:radius/Math.tan(angle*rad),clearance:reach-radius};
}
const j0=(a:number)=>Array.from({length:44},(_,i)=>Math.cos(a*Math.cos(tau*i/44))).reduce((sum,x)=>sum+x,0)/44;
const besselBeam=add(5,'Bessel beam self-healing','Structured illumination','Move a screen past an opaque disk and locate where conical rays can reach the axis again.',[
 P('Screen distance behind stop',0,32,.2,11,'mm'),P('Opaque stop radius',.20,2.4,.02,1.15,'mm'),
 P('Cone half-angle',3,15,.2,7.6,'°')
],'z_{min}\\simeq a/\\tan\\theta,\\qquad I_{ideal}(r)\\propto J_0^2(k_r r)',
 'A conical bundle can rebuild a narrow central core beyond an obstruction. Trace rays back from the axis: sufficiently far downstream they meet the stop plane outside the blocked disk. The ray model identifies the recovery distance. The ring image is the ideal unobstructed reference; diffraction smooths the transition in real beams.',
 ([z,radius,angle])=>{
  const g=beamRebuild(radius,angle,z),xx=(t:number)=>-.66+.85*t/32,yy=(r:number)=>.12+.113*r;
  const screen=xx(z),scaling=.42,ringCenter=.60,scaleY=.12;
  const h=handle('screen distance behind stop',0,z,0,32,[xx(0),-.53],[xx(32),-.53]);
  const color=g.clearance>=0?mint:coral;
  return {lines:[rect(-.78,-.39,1.04,1.01,indigo),L([[-.78,yy(0)],[.26,yy(0)]],dim),
   ...[-1,1].flatMap(sign=>[.0,.70,1.40].map(extra=>{
    const r=g.reach+extra,decay=Math.tan(angle*rad),endpoint=z+extra/decay;
    return L([[xx(0),yy(sign*r*scaling)],[xx(Math.min(32,endpoint)),yy(sign*(r-Math.min(32,endpoint)*decay)*scaling)]],r>=radius?cyan:steel,extra===0?2.5:1);
   })),
   L([[xx(0),yy(-radius*scaling)],[xx(0),yy(radius*scaling)]],coral,7),
   L([[screen,-.36],[screen,.59]],gold,2),
   ...Array.from({length:10},(_,i)=>{const r=.027*(10-i),strength=j0(r*47)**2;return shape(ring(ringCenter,scaleY,r,r*.93),thermalColor(.16+.84*strength));}),
   rail(h)],
   dots:[tag(-.80,.82,'Ray recovery'),tag(.36,.82,'Open-beam rings'),tag(.36,-.29,g.clearance>=0?'Axis reachable':'Axis blocked',color),
    D(screen,yy(0),5,color),display(h)],
   handles:[h],metrics:[M('Geometric recovery distance',g.threshold,'mm'),M('Screen distance',z,'mm'),
    M('Ray clearance at stop',g.clearance,'mm'),['Conical path',g.clearance>=0?'Can reach axis':'Blocked at axis']],
   data:[series('Backtraced ray clearance (mm) by screen distance (mm)',90,0,32,d=>beamRebuild(radius,angle,d).clearance)]};
 });
besselBeam.spatial=true;

export function opticalRotation(lambda:number,length:number,strength:number){
 const angle=length*strength*(550/lambda)**2;
 return {angle,transmission:Math.cos((angle-45)*rad)**2};
}
add(5,'Optical activity and rotatory dispersion','Polarization and chirality','Scan wavelength and compare how a fixed analyzer responds to the rotated polarization.',[
 P('Probe wavelength',420,690,1,468,'nm'),P('Optically active path length',.1,3,.05,1.40,'scaled dm'),
 P('Signed rotation at 550 nm',-60,60,1,32,'°/scaled dm')
],'\\theta(\\lambda)=\\theta_{550}(550/\\lambda)^2,\\qquad I/I_0=\\cos^2(\\theta-45^\\circ)',
 'An optically active medium rotates the direction of linear polarization. The rotation can reverse with the sign of the rotatory strength. This far-from-resonance model uses an inverse-square wavelength approximation. A fixed analyzer at 45 degrees converts rotation into transmitted brightness.',
 ([lambda,length,strength])=>{
  const g=opticalRotation(lambda,length,strength),x=(w:number)=>-.82+1.64*(w-420)/270;
  const h=handle('probe wavelength',0,lambda,420,690,[x(420),-.68],[x(690),-.68]);
  const axis=(cx:number,angle:number,color:string)=>L([[-.16*Math.cos(angle*rad)+cx,.32-.17*Math.sin(angle*rad)],[.16*Math.cos(angle*rad)+cx,.32+.17*Math.sin(angle*rad)]],color,3);
  const yy=(value:number)=>-.53+.41*value;
  return {lines:[L([[-.82,.32],[.79,.32]],steel,2),shape(ring(-.62,.32,.20,.21),indigo),rect(-.33,.10,.52,.44,'#354663',violet),
   shape(ring(.39,.32,.20,.21),indigo),shape(ring(.75,.32,.13,.13),thermalColor(g.transmission)),
   axis(-.62,0,cyan),axis(.39,g.angle,mint),axis(.39,45,gold),
   L(path(110,u=>{const w=420+270*u;return [x(w),yy(opticalRotation(w,length,strength).transmission)];}),mint,2.5),
   L([[x(lambda),yy(0)],[x(lambda),yy(g.transmission)]],cyan,1.3),rail(h)],
   dots:[tag(-.82,.82,'Input polarization',cyan),tag(-.26,.82,'Active sample',violet),tag(.36,.82,'Analyzer →',gold),
    tag(-.81,-.07,'Transmitted intensity by wavelength'),D(x(lambda),yy(g.transmission),5,gold),display(h)],
   handles:[h],metrics:[M('Polarization rotation',g.angle,'°'),M('Analyzer transmission',100*g.transmission,'%')],
   data:[series('Rotation (degrees) by wavelength (nm)',100,420,690,w=>opticalRotation(w,length,strength).angle),
    series('Analyzer transmission by wavelength (nm)',100,420,690,w=>opticalRotation(w,length,strength).transmission)]};
 });

export function phaseImage(sample:number,plate:number,reference:number){
 const s=sample*rad,p=plate*rad;
 return (Math.cos(s)-1+reference*Math.cos(p))**2+(Math.sin(s)+reference*Math.sin(p))**2;
}
const specimen=(x:number,y:number)=>.79*Math.exp(-((x+.23)**2/.18+(y-.15)**2/.31))+
 .85*Math.exp(-((x-.44)**2/.066+(y+.33)**2/.11))-.40*Math.exp(-((x+.25)**2/.040+(y-.16)**2/.048));
add(5,'Phase-contrast microscopy','Interference microscopy','Turn the phase plate through zero and quarter-wave settings and compare the transparent specimen images.',[
 P('Reference phase shift',-120,120,1,84,'°'),P('Peak specimen phase scale',0,52,.5,28,'°'),P('Reference field amplitude',.35,1,.01,.66)
],'E=e^{i\\phi}-1+\\alpha e^{i\\psi},\\qquad I=|E|^2',
 'A transparent object changes the phase of light. The phase plate shifts and attenuates a reference wave relative to the object contribution. Interference then makes phase differences visible as brightness differences. This thin-phase model shows the contrast mechanism without modeling the objective aperture or halos.',
 ([plate,scale,ref])=>{
  const h=slider('reference phase shift',0,plate,-120,120),probe=specimen(.40,-.31)*scale;
  const cells=(x:number,phase:number,amplitude:number)=>Array.from({length:17*17},(_,i)=>{
   const column=i%17,row=Math.floor(i/17),v=specimen(-1+2*column/16,-1+2*row/16)*scale;
   const u=clamp(.39+(phaseImage(v,phase,amplitude)-amplitude**2)*.59);
   const c='rgb('+[mix(14,186,u),mix(30,220,u),mix(57,235,u)].map(Math.round).join(',')+')';
   return rect(x+.039*column,-.29+.051*row,.0394,.0514,c);
  });
  return {lines:[...cells(-.81,0,1),...cells(.14,plate,ref),
   rect(-.81,-.29,.665,.868,'transparent',steel),rect(.14,-.29,.665,.868,'transparent',steel),
   L([[-.81,-.49],[-.147,-.49]],dim),L([[.14,-.49],[.804,-.49]],dim),
   rect(-.81,-.53,.60*clamp((phaseImage(probe,0,1)-1)*.4+.5),.07,steel),
   rect(.14,-.53,.60*clamp((phaseImage(probe,plate,ref)-ref**2)*.4+.5),.07,mint),rail(h)],
   dots:[tag(-.81,.86,'Transparent specimen'),tag(.15,.86,'With phase plate'),tag(-.80,-.41,'Sample brightness'),tag(.15,-.41,'Sample brightness',mint),display(h)],
   handles:[h],metrics:[M('Reference shift',plate,'°'),M('Background intensity',ref**2,''),M('Probe minus background',phaseImage(probe,plate,ref)-ref**2,'')],
   data:[series('Midline intensity with phase plate by position',92,-1,1,x=>phaseImage(specimen(x,0)*scale,plate,ref))]};
 });
