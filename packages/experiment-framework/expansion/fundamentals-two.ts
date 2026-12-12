import {D,L,M,P,arrow,cyan,gold,model,rad,select,violet,white,type Point,type XYZ} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionFundamentalsTwo:ExpansionLab[]=[];
function add(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>){
 expansionFundamentalsTwo.push({studioId,name,category,objective,model:model(...args)});
}
const navy='#1b344f', slate='#354b64', dim='#6b869e', coral='#f89d88', mint='#76e0b9', tau=2*Math.PI;
const clamp=(x:number,min=0,max=1)=>Math.min(max,Math.max(min,x));
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const ring=(x:number,y:number,r:number)=>path(64,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const polygon=(p:Point[],fill:string,color=fill)=>({...L([...p,p[0]],color,1),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const mark=(x:number,y:number,s:string,color=white)=>D(x,y,1,color,s);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.77+1.54*(value-min)/(max-min),y] as Point,min:[-.77,y] as Point,max:[.77,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.2);
const colorMix=(a:number[],b:number[],u:number)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(u))).join(',')+')';

export function parametricTrace(ratio:number,depth:number,damping:number){
 const dt=.0125,n=1920;
 let a=.035,v=0;
 const force=(t:number,x:number,y:number)=>-(1+depth*Math.cos(ratio*t))*Math.sin(x)-2*damping*y;
 return Array.from({length:n+1},(_,i)=>{
  const t=i*dt,out={t,a,v};
  const f1=force(t,a,v),f2=force(t+dt/2,a+v*dt/2,v+f1*dt/2);
  const f3=force(t+dt/2,a+(v+f1*dt/2)*dt/2,v+f2*dt/2);
  const f4=force(t+dt,a+(v+f2*dt/2)*dt,v+f3*dt);
  a+=dt*(v+(v+f1*dt/2)*2+(v+f2*dt/2)*2+v+f3*dt)/6;
  v+=dt*(f1+2*f2+2*f3+f4)/6;
  return out;
 });
}
add(1,'Parametric pendulum instability','Oscillations and stability','Sweep the modulation rate and compare the oscillation with a vertically shaken pivot.',[
 P('Modulation / natural frequency',1.25,2.75,.01,1.97),P('Effective gravity modulation',0,.60,.01,.44),
 P('Dimensionless damping',0,.16,.005,.023),P('Observation time',0,24,.25,17.25)
],String.raw`\theta''+2\zeta\theta'+[1+h\cos(\nu t)]\sin\theta=0`,
 'Shake the pivot vertically to modulate the effective restoring force. Near twice the natural frequency, a small swing can grow if the modulation adds more energy than damping removes. Compare the actual trace with the undriven starting amplitude.',
 ([ratio,depth,damping,time],play)=>{
  const samples=parametricTrace(ratio,depth,damping),now=samples[Math.min(samples.length-1,Math.round((time+play*.62)/.0125))];
  const point:Point=[-.48,.49+.09*depth*Math.cos(ratio*now.t)],bob:Point=[point[0]+.25*Math.sin(now.a),point[1]-.51*Math.cos(now.a)];
  const max=Math.max(.07,...samples.map(p=>Math.abs(p.a))),xy=(t:number,a:number):Point=>[.02+t/24*.81,.08+.49*a/max];
  const h=rail('frequency ratio',0,ratio,1.25,2.75);
  return {lines:[box(-.84,-.50,.73,1.18,navy),L([[point[0],-.39],[point[0],.63]],dim),
    L([[point[0]-.16,point[1]],[point[0]+.16,point[1]]],white,3),L([point,bob],cyan,3.2),
    L([xy(0,0),xy(24,0)],dim),L([xy(0,.035),xy(24,.035)],violet,1.1),
    L(samples.filter((_,i)=>i%9===0).map(p=>xy(p.t,p.a)),mint,2.2),track(h)],
   dots:[D(...point,5,gold),D(...bob,8,cyan),D(...xy(now.t,now.a),5,gold),D(...h.at,5,gold),
    mark(-.83,.86,'Vertically driven pivot'),mark(.03,.86,'Angular response',mint)],
   handles:[h],metrics:[M('Current angular displacement',now.a/rad,'°'),M('Peak / initial amplitude',max/.035,'×')],
   data:[{label:'Pendulum angle (degrees) by scaled time',points:samples.filter((_,i)=>i%8===0).map(p=>[p.t,p.a/rad])}]};
 });

export function kibbleReading(bl:number,speed:number,current:number){
 const v=speed/1000,i=current/1000;
 return {emf:bl*v,force:bl*i,mass:bl*i/9.80665,power:bl*v*i};
}
add(1,'Kibble balance reciprocity','Electromechanical measurement','Use a velocity run to measure the coil factor, then use the same coil to weigh a load.',[
 P('Coil factor',2,17,.1,8.2,'T·m'),P('Velocity-mode speed',1.5,18,.1,7.4,'mm/s'),
 P('Force-mode current',0,650,5,340,'mA')
],String.raw`U=BLv,\quad mg=BLI,\quad U I=mgv`,
 'Move a coil through a magnetic field to measure voltage per unit speed. Use that coil factor to infer the mass balanced by a current in the other mode. The two measurements need not take place at the same time.',
 ([bl,speed,current],t)=>{
  const reading=kibbleReading(bl,speed,current),h=rail('velocity-mode speed',1,speed,1.5,18);
  const coil=(x:number,y:number)=>Array.from({length:8},(_,i)=>L(path(34,u=>[x+.15*Math.cos(tau*u),y+(i-3.5)*.019+.027*Math.sin(tau*u)]),gold,1.35));
  const y=.05+.14*Math.sin(t*speed*.36);
  return {lines:[box(-.82,-.43,.70,.99,navy),box(.13,-.43,.70,.99,navy),
    ...[-.80,-.27,.15,.68].map(x=>box(x,-.32,.13,.73,slate)),
    ...coil(-.47,y),...coil(.48,.20),...arrow([-.47,.10],[-.47,.45],cyan),
    ...(current?[...arrow([.48,.11],[.48,.11+current*.00038],mint),...arrow([.48,-.06],[.48,-.06-current*.00034],coral)]:[]),
    L([[.48,.12],[.48,-.11]],white,1.7),box(.39,-.20,.18,.10,coral),track(h)],
   dots:[D(...h.at,5,gold),mark(-.81,.82,'Velocity mode',cyan),mark(.17,.82,'Force mode',mint),
    mark(-.80,-.57,'Motion → voltage'),mark(.14,-.57,'Current → force')],
   handles:[h],metrics:[M('Induced voltage',reading.emf*1000,'mV'),M('Inferred coil factor',reading.emf/(speed/1000),'N/A'),
    M('Balanced mass',reading.mass,'kg'),M('Reciprocal power product',reading.power,'W')],
   data:[{label:'Force (N) by force-mode current (mA)',points:path(60,u=>[650*u,kibbleReading(bl,speed,650*u).force])}]};
 });

export function prismStability(beam:number,draft:number,gravityHeight:number){
 const cb=draft/2,bm=beam**2/(12*draft);
 return {cb,bm,gm:cb+bm-gravityHeight};
}
add(1,'Buoyant stability of a floating prism','Hydrostatics','Slide ballast up a tilted floating prism and compare its small-angle restoring moment.',[
 P('Hull width',.70,2.60,.05,1.65,'m'),P('Upright draft',.35,1.10,.01,.63,'m'),
 P('Center of mass above keel',.25,1.50,.01,.76,'m'),P('Heel angle',-16,16,1,11,'°')
],String.raw`GM=\frac{d}{2}+\frac{B^2}{12d}-KG,\quad \tau_s\simeq-mg\,GM\sin\theta`,
 'Raise the center of mass and compare it with the metacenter of an ideal rectangular hull. Their signed height difference predicts whether a small heel is restored or amplified. The drawing uses the upright draft and an approximate tilted section. The stability result applies near upright.',
 ([width,draft,center,heel])=>{
  const g=prismStability(width,draft,center),a=heel*rad,anglePoint=([x,y]:Point):Point=>[-.27+.40*(x*Math.cos(a)-(y-draft)*Math.sin(a)),.40*(x*Math.sin(a)+(y-draft)*Math.cos(a))];
  const hull:Point[]=[[-width/2,0],[width/2,0],[width/2,1.55],[-width/2,1.55]];
  const m=anglePoint([0,center]),b=anglePoint([0,g.cb]),meta=anglePoint([0,g.cb+g.bm]),h=rail('center of mass above keel',2,center,.25,1.50);
  return {lines:[box(-.90,-.57,1.78,.57,'#22516c'),polygon(hull.map(anglePoint),'#456779',white),
    L([[-.89,0],[.88,0]],cyan,2),L([anglePoint([0,0]),meta],dim,1),L([m,meta],g.gm>0?mint:coral,3),
    ...arrow(m,[m[0],m[1]-.16],coral),...arrow(b,[b[0],b[1]+.18],cyan),track(h)],
   dots:[D(...m,5,coral),D(...b,5,cyan),D(...meta,5,gold),D(...h.at,5,gold),
    mark(-.84,.87,'Heeled section'),mark(.41,.65,'Gold · metacenter',gold),mark(.41,.50,'Coral · mass',coral),mark(.41,.35,'Cyan · buoyancy',cyan)],
   handles:[h],metrics:[M('Metacentric height',g.gm,'m'),M('Moment per unit weight',-g.gm*Math.sin(a),'m'),
    ['Near-upright behavior',Math.abs(g.gm)<1e-7?'Neutral':g.gm>0?'Restoring':'Destabilizing']],
   data:[{label:'Moment per weight (m) by heel angle (degrees)',points:path(64,u=>[32*u-16,-g.gm*Math.sin((32*u-16)*rad)])}]};
 });

export function extractionStages(k:number,volume:number,stages:number){
 const retain=1/(1+k*volume/stages);
 return Array.from({length:stages+1},(_,i)=>retain**i);
}
add(2,'Liquid–liquid extraction stages','Partition equilibria','Divide the same solvent volume into fresh washes and compare how much solute remains.',[
 P('Organic / aqueous concentration ratio',.15,7,.05,2.65),P('Total solvent / aqueous volume',.15,4,.05,1.35),
 P('Fresh solvent washes',1,7,1,3),P('Inspect wash',0,7,1,3)
],String.raw`m_{j+1}=m_j/[1+K V_o/(n V_a)]`,
 'Divide a fixed solvent volume into fresh washes and watch the aqueous solute fraction fall. Each wash partitions solute between two immiscible phases. The one-wash reference uses the same total volume, and each modeled wash reaches equilibrium.',
 ([k,v,stages,probe])=>{
  const list=extractionStages(k,v,stages),one=extractionStages(k,v,1)[1],j=Math.min(probe,stages),remaining=list[j],
   extracted=j?list[j-1]-remaining:0,h=rail('fresh solvent washes',2,stages,1,7);
  const flask:Point[]=[[-.76,.50],[-.29,.50],[-.32,.02],[-.46,-.17],[-.48,-.44],[-.57,-.44],[-.59,-.17],[-.73,.02]];
  const plot=(i:number,m:number):Point=>[.10+.70*i/stages,-.42+.96*m];
  return {lines:[polygon(flask,'#2b6279',white),polygon([[-.76,.50],[-.29,.50],[-.31,.19],[-.74,.19]],'#856188',violet),
    L([[-.74,.19],[-.31,.19]],white,1.5),L([plot(0,one),plot(stages,one)],coral,1.5),
    L(list.map((m,i)=>plot(i,m)),cyan,2.65),track(h)],
   dots:[...Array.from({length:22},(_,i)=>D(-.69+(i%7)*.05,i<Math.round(22*extracted/Math.max(.001,remaining+extracted))?.25+Math.floor(i/7)*.054:-.005+Math.floor(i/7)*.050,2.6,
    i<Math.round(22*extracted/Math.max(.001,remaining+extracted))?violet:mint)),D(...plot(j,remaining),5,gold),D(...h.at,5,gold),
    mark(-.84,.84,'Partition vessel'),mark(.10,.84,'Aqueous solute by wash'),mark(.12,-.57,'Coral · one-wash reference',coral)],
   handles:[h],metrics:[M('Fraction remaining after final wash',list.at(-1)!*100,'%'),
    M('Fraction remaining in one-wash reference',one*100,'%'),M('Solute removed in inspected wash',100*extracted,'% of start')],
   data:[{label:'Aqueous solute fraction by completed wash',points:list.map((m,i)=>[i,m])}]};
 });

export function clockColor(feed:number,reserve:number,t:number){
 return Math.max(0,feed*t-reserve);
}
add(2,'Induction time in a reaction clock','Reaction kinetics','Add scavenger capacity and compare an invisible supply signal with the delayed color response.',[
 P('Indicator precursor feed',.14,.85,.01,.46,'units/s'),P('Scavenger capacity',.35,4,.05,2.3,'units'),P('Time to inspect',0,16,.25,5.50,'s')
],String.raw`I(t)=\max[0,rt-Q],\quad t_{\rm onset}=Q/r`,
 'Increase the capacity of a fast scavenger while a precursor arrives steadily. The scavenger consumes the incoming precursor until its capacity is exhausted. The colored signal then rises. This mass-balance clock isolates the threshold mechanism from a specific reaction recipe.',
 ([feed,reserve,t],play)=>{
  const at=Math.min(16,t+play*.52),signal=clockColor(feed,reserve,at),onset=reserve/feed,remaining=Math.max(0,reserve-feed*at);
  const h=rail('scavenger capacity',1,reserve,.35,4),p=(t:number,v:number):Point=>[-.06+t*.054,-.47+.083*v];
  const shade=colorMix([47,105,123],[165,97,231],signal/.72),x=-.47;
  return {lines:[box(-.80,-.44,.62,.97,navy,white),box(-.79,-.432,.60,.55,shade),
    ...arrow([x,.69],[x,.40],cyan),L([[-.79,-.38],[-.79+.60*remaining/reserve,-.38]],gold,4),
    L([p(0,0),p(16,0)],dim),L([p(0,0),p(16,feed*16)],cyan,1.7),
    L(path(90,u=>p(u*16,clockColor(feed,reserve,u*16))),violet,2.65),
    L([p(at,0),p(at,11.5)],dim),track(h)],
   dots:[D(...p(at,signal),5,gold),D(...h.at,5,gold),mark(-.82,.86,'Threshold vessel'),
    mark(-.07,.86,'Supply and visible product'),mark(-.79,-.58,'Gold · reserve remaining',gold)],
   handles:[h],metrics:[M('Onset time',onset,'s'),M('Scavenger remaining',remaining),M('Color-producing surplus',signal)],
   data:[{label:'Visible product by elapsed second',points:path(100,u=>[u*16,clockColor(feed,reserve,u*16)])}]};
 });

const absorption=(l:number,center:number)=>.12+.82*Math.exp(-(((l-center)/57)**2));
export function twoStateAbsorbance(wavelength:number,fraction:number,total:number,third:number){
 const a=absorption(wavelength,495),b=absorption(wavelength,615),impurity=.16+.85*Math.exp(-(((wavelength-555)/28)**2));
 return total*((1-third)*((1-fraction)*a+fraction*b)+third*impurity);
}
add(2,'Isosbestic point in a two-state spectrum','Spectroscopy','Sweep composition and find the wavelength where absorption stays fixed.',[
 P('Fraction in form B',0,1,.01,.57),P('Total absorber scale',.30,1.35,.01,.93),
 P('Wavelength probe',420,700,1,555,'nm'),P('Fraction in an added third absorber',0,.35,.01,0)
],String.raw`A(\lambda)=c_{\rm total}[(1-f)\varepsilon_A(\lambda)+f\varepsilon_B(\lambda)]`,
 'Change the balance between two absorbing forms while their total amount stays fixed. At their shared extinction coefficient, all the two-state spectra cross. Add a separate absorber and compare it with the clean two-state reference.',
 ([fraction,total,probe,third])=>{
  const px=(w:number)=>-.79+(w-420)/280*1.59,py=(a:number)=>-.52+a*.88;
  const sample=(f:number,g:number)=>path(92,u=>{const l=420+280*u;return [px(l),py(twoStateAbsorbance(l,f,total,g))];});
  const h=rail('fraction in form B',0,fraction,0,1);
  return {lines:[box(-.84,-.57,1.69,1.30,navy),
    L([[px(555),-.53],[px(555),.72]],dim),L(sample(0,0),cyan,1.4),L(sample(1,0),violet,1.4),
    ...[.25,.50,.75].map(f=>L(sample(f,0),'#48778d',1)),L(sample(fraction,third),gold,2.9),track(h)],
   dots:[D(px(probe),py(twoStateAbsorbance(probe,fraction,total,third)),5,gold),D(...h.at,5,gold),
    mark(-.81,.86,'Spectral crossing at 555 nm'),mark(-.75,-.64,'Gold · current mixture',gold)],
   handles:[h],metrics:[M('Current probe absorbance',twoStateAbsorbance(probe,fraction,total,third)),
    M('Clean two-state crossing absorbance',twoStateAbsorbance(555,0,total,0))],
   data:[{label:'Mixture absorbance by wavelength (nm)',points:path(100,u=>[420+280*u,twoStateAbsorbance(420+280*u,fraction,total,third)])}]};
 });

export function scissorGeometry(angle:number,arm:number,weight:number){
 const theta=angle*rad,z=2*arm*Math.sin(theta),x=2*arm*Math.cos(theta);
 return {z,x,force:weight/Math.tan(theta)};
}
add(3,'Scissor lift force near closure','Machine geometry','Raise the crossed links and compare lift height with the actuator force predicted by virtual work.',[
 P('Link angle above floor',5,78,1,23,'°'),P('Link half-length',.40,1.55,.05,.95,'m'),P('Supported load',.5,15,.25,4.5,'kN')
],String.raw`h=2L\sin\theta,\quad x=2L\cos\theta,\quad F=P\cot\theta`,
 'Collapse the crossed links toward the floor. The lift changes height rapidly for a tiny change in foot separation, so a horizontal actuator needs more force. The ideal model uses a massless single-stage linkage and omits friction and compliance.',
 ([angle,arm,load])=>{
  const g=scissorGeometry(angle,arm,load),cx=-.41,y=-.48,h=rail('link angle above floor',0,angle,5,78);
  const left=cx-.26*g.x/(2*arm),right=cx+.26*g.x/(2*arm),top=y+1.05*g.z/(2*arm);
  const forceScale=load/Math.tan(5*rad),plot=(a:number,f:number):Point=>[.02+.79*(a-5)/73,-.46+1.10*f/forceScale];
  return {lines:[L([[cx-.37,y],[cx+.37,y]],dim,3),L([[left,y],[right,top]],cyan,5.3),L([[right,y],[left,top]],violet,5.3),
    box(left-.12,top,right-left+.24,.07,slate,white),...arrow([cx,top+.22],[cx,top+.09],coral),
    ...arrow([cx-.04,y+.10],[left,y+.10],gold),...arrow([cx+.04,y+.10],[right,y+.10],gold),
    L(path(112,u=>{const a=5+73*u;return plot(a,scissorGeometry(a,arm,load).force);}),mint,2.8),track(h)],
   dots:[D(cx,(top+y)/2,5,gold),D(...plot(angle,g.force),5,gold),D(...h.at,5,gold),mark(-.83,.86,'Crossed-link lift'),mark(.07,.86,'Horizontal actuator force',mint)],
   handles:[h],metrics:[M('Deck height',g.z,'m'),M('Foot separation',g.x,'m'),M('Ideal actuator force',g.force,'kN')],
   data:[{label:'Required force (kN) by link angle (deg)',points:path(96,u=>{const a=5+73*u;return [a,scissorGeometry(a,arm,load).force];})}]};
 });

add(3,'Differential micrometer screw','Precision mechanisms','Turn a coaxial screw and compare coarse travel with the smaller relative travel between two pitches.',[
 P('Reference thread pitch',.50,2.10,.01,1.25,'mm/rev'),P('Output thread pitch',.45,2.15,.01,1.10,'mm/rev'),
 P('Shaft turns',-4,4,.05,2.35),select('Thread handedness',['Both same hand','Opposite hands'])
],String.raw`\Delta x=n(p_1-s p_2)`,
 'Turn the coupled screw and compare two threaded advances against a fixed reference. With equal-handed threads the keyed output moves by the difference in pitch. Opposite-handed threads add their advances. The display magnifies the output cursor.',
 ([p1,p2,turns,opposite])=>{
  const sense=opposite?-1:1,coarse=turns*p1,motion=turns*(p1-sense*p2);
  const h=rail('shaft turns',2,turns,-4,4),ax=(v:number)=>.64*v/17;
  const thread=(y:number,p:number,reverse:number)=>path(220,u=>{
   const x=-.72+u*1.44,phase=((u*9/p+turns*reverse)%1+1)%1;
   return [x,y+.077*(1-4*Math.abs(phase-.5))];
  });
  return {lines:[box(-.83,.09,1.67,.56,navy),L(thread(.51,p1,1),cyan,1.9),L(thread(.24,p2,sense),violet,1.9),
    L([[-.71,-.26],[.71,-.26]],dim,1.3),L([[-.71,-.45],[.71,-.45]],dim,1.3),
    ...Array.from({length:17},(_,i)=>L([[-.70+i*.0875,-.49],[-.70+i*.0875,-.41]],dim,.8)),
    L([[0,-.51],[0,-.19]],white,1.2),track(h)],
   dots:[D(ax(coarse),-.26,5,cyan),D(ax(motion),-.45,5,gold),D(...h.at,5,gold),mark(-.81,.85,'Coaxial thread engagement'),
    mark(-.80,-.21,'Reference travel',cyan),mark(-.80,-.58,'Resulting output',gold)],
   handles:[h],metrics:[M('Reference travel',coarse,'mm'),M('Net advance per turn',p1-sense*p2,'mm/rev'),M('Output travel',motion,'mm')],
   data:[{label:'Relative output travel (mm) by shaft turns',points:path(90,u=>[8*u-4,(8*u-4)*(p1-sense*p2)])}]};
 });

export function woundTape(core:number,thickness:number,length:number){
 const outer=Math.sqrt(core*core+thickness*length*1000/Math.PI);
 return {outer,wraps:(outer-core)/thickness};
}
add(3,'Tape winding on a drum','Industrial kinematics','Wind a strip onto a drum and see how linear tape advance per revolution changes with radius.',[
 P('Bare core radius',15,66,1,30,'mm'),P('Tape thickness',.08,1.05,.01,.46,'mm'),P('Tape length wound',0,24,.25,13.25,'m')
],String.raw`\pi(R^2-r_0^2)=tL,\qquad dL/dN\simeq 2\pi R`,
 'Feed tape onto a drum and follow the radius as layers accumulate. Each new turn takes more length. Compare the same turn rate at the bare core and at the larger current radius. The winding is idealized as a tight annulus of constant thickness.',
 ([core,thickness,length],t)=>{
  const {outer,wraps}=woundTape(core,thickness,length),s=.0044,cx=-.44,cy=.11,h=rail('tape length wound',2,length,0,24);
  const R=outer*s,r=core*s,max=woundTape(core,thickness,24).outer;
  const chart=(l:number,y:number):Point=>[.13+.64*l/24,-.48+1.02*y/max];
  return {lines:[polygon(ring(cx,cy,R),'#426b78',mint),polygon(ring(cx,cy,r),'#263953',white),
    ...Array.from({length:17},(_,i)=>L(ring(cx,cy,r+(R-r)*(i+1)/18),i%3?'#527d86':'#7ca49f',.75)),
    L([[cx,cy+R],[.03,cy+R]],gold,3),L([chart(0,0),chart(24,0)],dim),L(path(100,u=>chart(u*24,woundTape(core,thickness,u*24).outer)),cyan,2.85),track(h)],
   dots:[D(cx+R*Math.cos(t*.9),cy+R*Math.sin(t*.9),4,gold),D(...chart(length,outer),5,gold),D(...h.at,5,gold),
    mark(-.81,.86,'Winding cross section'),mark(.10,.86,'Outer radius by length',cyan)],
   handles:[h],metrics:[M('Current outer radius',outer,'mm'),M('Approximate complete turns',wraps),M('Advance per turn at outer layer',tau*outer,'mm')],
   data:[{label:'Outer radius (mm) by tape length (m)',points:path(90,u=>[u*24,woundTape(core,thickness,u*24).outer])}]};
 });

export function siphonFlow(crest:number,drop:number,air:number,primed:number){
 const g=9.80665,p=air-998*g*(crest+drop)/1000;
 return {p,speed:primed&&p>2.34?Math.sqrt(2*g*drop):0,continuous:!!primed&&p>2.34};
}
add(4,'Siphon priming and head','Flow networks','Prime an arched tube and compare outlet speed with the pressure at its crest.',[
 P('Crest above reservoir',.20,8.50,.05,3.0,'m'),P('Outlet below reservoir',.10,4.00,.05,1.15,'m'),
 P('Atmospheric pressure',64,103,1,101,'kPa'),select('Tube condition',['Air-filled break','Liquid primed'],1)
],String.raw`v=\sqrt{2g\Delta z},\quad p_c=p_a-\rho g(z_c+\Delta z)`,
 'Lower the outlet while keeping the tube primed. The drop supplies speed, while the crest and speed both reduce local pressure. The diagram interrupts the liquid column when the ideal crest pressure reaches the modeled water vapor pressure. Friction, transients and re-priming are omitted.',
 ([crest,drop,air,primed],t)=>{
  const r=siphonFlow(crest,drop,air,primed),top=.28+.32*crest/8.5,out=-.20-.38*drop/4;
  const h=rail('outlet elevation drop',1,drop,.10,4),p:Point[]=[[-.58,-.24],[-.58,top-.10],[-.50,top],[-.09,top],[0,top-.10],[0,out],[.19,out]];
  const gauge=(v:number)=>-.46+clamp(v/103)*1.07;
  const dye=r.continuous?Array.from({length:14},(_,i)=>{
   const q=((i/14+t*r.speed*.048)%1)*6,a=Math.min(5,Math.floor(q)),f=q-a;
   return D(p[a][0]+f*(p[a+1][0]-p[a][0]),p[a][1]+f*(p[a+1][1]-p[a][1]),2.7,mint);
  }):[];
  return {lines:[box(-.84,-.48,.45,.57,'#284f6d',dim),L([[-.84,.09],[-.39,.09]],cyan,1.7),
    L(p,dim,10),...(r.continuous?[L(p,cyan,5.5)]:[L(p.slice(0,3),cyan,5.5),L(p.slice(4),cyan,5.5)]),
    L([[.58,-.46],[.58,.63]],dim,4),L([[.58,-.46],[.58,gauge(r.p)]],r.p>2.34?mint:coral,4),
    L([[.51,gauge(2.34)],[.65,gauge(2.34)]],gold,2),track(h)],
   dots:[...dye,D(.58,gauge(r.p),5,gold),D(...h.at,5,gold),mark(-.82,.84,'Reservoir and siphon'),mark(.34,.83,'Ideal crest pressure'),
    mark(.33,-.57,'Gold · vapor limit',gold)],
   handles:[h],metrics:[M('Ideal crest pressure',r.p,'kPa'),M('Outlet speed',r.speed,'m/s'),
    ['Column state',r.continuous?'Continuous':primed?'Vapor limit crossed':'Unprimed break']],
   data:[{label:'Ideal outlet speed (m/s) by outlet drop (m)',points:path(80,u=>{const d=.10+3.9*u;return [d,siphonFlow(crest,d,air,primed).speed];})}]};
 });

export function taylorAris(radius:number,velocity:number,diffusivity:number,timeFactor:number){
 const time=timeFactor*radius*radius/diffusivity;
 const effective=diffusivity+velocity*velocity*radius*radius/(48*diffusivity);
 return {time,effective,mean:velocity*time,shear:Math.sqrt(2*effective*time),diffusion:Math.sqrt(2*diffusivity*time)};
}
add(4,'Taylor dispersion in a round tube','Transport and mixing','Compare spreading in plug flow with late-time spreading in a laminar shear flow.',[
 P('Tube radius',.30,2.6,.05,1.45,'mm'),P('Mean speed',0,11,.1,4.4,'mm/s'),P('Molecular diffusivity',.40,2.1,.05,.65,'mm²/s'),
 P('Elapsed transverse diffusion times',6,24,.25,10)
],String.raw`D_{\rm eff}=D+\frac{u^2R^2}{48D},\quad \sigma^2=2D_{\rm eff}t`,
 'Compare two initially narrow tracer pulses with the same mean travel. In laminar tube flow, shear and transverse diffusion broaden the pulse more than diffusion alone. The model shows the late-time Taylor–Aris limit and keeps the view centered on the moving mean.',
 ([radius,velocity,diff,timeFactor])=>{
  const g=taylorAris(radius,velocity,diff,timeFactor),h=rail('mean speed',1,velocity,0,11),scale=Math.max(1.1,g.shear*3);
  const band=(y:number,sigma:number,boost:number[])=>{
   const strips=Array.from({length:100},(_,i)=>{
    const world=(i/99*2-1)*scale,density=Math.exp(-.5*(world/sigma)**2)*g.diffusion/sigma;
    return box(-.78+i*.0156,y,.016,.22,colorMix([26,47,71],boost,density));
   });
   return [box(-.85,y-.04,1.70,.30,slate),...strips,L([[0,y-.04],[0,y+.26]],white,1.25)];
  };
  return {lines:[...band(.33,g.diffusion,[105,168,242]),...band(-.23,g.shear,[109,229,193]),
    ...[.33,-.23].flatMap((y,i)=>[-1,1].map(sign=>{
      const sigma=i?g.shear:g.diffusion,x=sign*sigma/scale*.78;return L([[x,y-.05],[x,y+.23]],gold,1.4);
    })),track(h)],
   dots:[D(...h.at,5,gold),mark(-.83,.86,'Profiles centered on tracer mean'),
    mark(-.81,.62,'Plug flow · molecular diffusion'),mark(-.81,.05,'Laminar shear · effective dispersion',mint),
    mark(-.79,-.46,'Gold · one standard deviation',gold)],
   handles:[h],metrics:[M('Effective diffusivity',g.effective,'mm²/s'),M('Molecular-only width',g.diffusion,'mm'),
    M('Shear-dispersed width',g.shear,'mm'),M('Common mean travel',g.mean,'mm')],
   data:[{label:'Normalized shear-profile concentration versus distance from mean (mm)',points:path(100,u=>{
    const x=(2*u-1)*scale;return [x,Math.exp(-.5*(x/g.shear)**2)*g.diffusion/g.shear];
   })}]};
 });

export function hinderedVelocity(fraction:number,isolated:number,exponent:number){
 return isolated*(1-fraction)**exponent;
}
add(4,'Hindered settling in a suspension','Particle transport','Increase solids loading and measure how far a settling interface descends relative to isolated particles.',[
 P('Particle volume fraction',0,.53,.01,.31),P('Isolated settling speed',.4,3,.05,1.65,'cm/s'),
 P('Hindrance exponent',2.4,5.5,.05,4.65),P('Time to inspect',0,16,.1,8,'s')
],String.raw`u_h=u_0(1-\phi)^n`,
 'Start two equally tall columns. Increasing solids concentration hind­ers the speed of the settling suspension relative to an isolated particle. The empirical power law prescribes a uniform interface descent before either front reaches the floor.',
 ([fraction,speed,exponent,time],play)=>{
  const v=hinderedVelocity(fraction,speed,exponent),t=Math.min(16,time+play*.45),depth=(v:number)=>.54-.91*Math.min(1,v*t/48);
  const fluid=(x:number)=>box(x,-.40,.68,.97,'#234a67',dim);
  const cloud=(x:number,y:number,count:number,color:string)=>Array.from({length:count},(_,i)=>D(x+.058+(i%8)*.077,
    -.37+(y+.37)*(.05+.89*((i*37)%100)/99),2,color));
  const a=depth(speed),b=depth(v),h=rail('particle volume fraction',0,fraction,0,.53);
  return {lines:[fluid(-.84),fluid(.15),box(.15,-.39,.67,b+.39,'#385d70'),
    L([[-.83,a],[-.17,a]],gold,2.3),L([[.16,b],[.82,b]],mint,2.3),
    L([[-.84,.55],[.83,.55]],dim),track(h)],
   dots:[...cloud(-.84,a,9,gold),...cloud(.15,b,Math.round(36+fraction*125),mint),D(...h.at,5,gold),
    mark(-.81,.85,'Isolated reference',gold),mark(.16,.85,'Crowded suspension',mint),mark(-.81,-.57,'Compare front heights')],
   handles:[h],metrics:[M('Suspension settling speed',v,'cm/s'),M('Suspension / isolated speed',v/speed,'×'),
    M('Difference in interface depth',Math.min(48,speed*t)-Math.min(48,v*t),'cm')],
   data:[{label:'Interface descent (cm) by time (s)',points:path(96,u=>[16*u,Math.min(48,16*u*v)])}]};
 });

export function astigmaticGeometry([fx,fy,z,radius]:number[]){
 const at=(x:number,y:number,d:number):XYZ=>[x*(1-d/fx),y*(1-d/fy),d];
 return {fx,fy,z,radius,rx:radius*Math.abs(1-z/fx),ry:radius*Math.abs(1-z/fy),at};
}
add(5,'Astigmatic line foci','Geometrical optics','Move a screen through two focal positions and see which axis of the spot collapses first.',[
 P('Horizontal focus',.34,1.15,.01,.58,'m'),P('Vertical focus',.44,1.33,.01,.99,'m'),
 P('Screen distance',.20,1.55,.01,.72,'m'),P('Pupil radius',.075,.28,.005,.165,'m')
],String.raw`x(z)=x_0(1-z/f_x),\quad y(z)=y_0(1-z/f_y)`,
 'Slide the screen along the optical axis. The two crossed optical powers focus different directions at different distances. The spot collapses into a line at either focus, and becomes a point when the two focal distances agree. The model uses rays and omits diffraction.',
 (values)=>{
  const g=astigmaticGeometry(values),side=(z:number,r:number):Point=>[-.85+z/1.55*.95,.10+r*.95],h=rail('screen distance',2,g.z,.20,1.55);
  const spot=(rx:number,ry:number)=>path(66,u=>[.53+rx*.47*Math.cos(tau*u),.05+ry*.47*Math.sin(tau*u)]);
  const rays=[g.fx,g.fy].flatMap((f,i)=>[-1,1].map(s=>L([side(0,s*g.radius),side(1.55,s*g.radius*(1-1.55/f))],i?violet:cyan,2)));
  return {lines:[box(-.87,-.54,1.01,1.20,navy),...rays,L([side(0,0),side(1.55,0)],dim),
    L([side(g.z,-.63),side(g.z,.60)],gold,2),box(.22,-.53,.62,1.20,'#283957'),
    L([[.24,.05],[.82,.05]],dim),L([[.53,-.49],[.53,.62]],dim),
    L(spot(g.rx,g.ry),mint,3),track(h)],
   dots:[D(...side(g.fx,0),4,cyan),D(...side(g.fy,0),4,violet),D(.53,.05,2,mint),D(...h.at,5,gold),
    mark(-.83,.84,'Two ray fans'),mark(.23,.84,'Screen spot',mint),mark(.24,-.60,'Gold · screen plane',gold)],
   handles:[h],metrics:[M('Spot width',2*g.rx,'m'),M('Spot height',2*g.ry,'m'),M('Axial focus separation',Math.abs(g.fx-g.fy),'m')],
   data:[{label:'Spot width (m) by screen distance (m)',points:path(90,u=>{const z=.20+1.35*u;return [z,2*g.radius*Math.abs(1-z/g.fx)];})}]};
 });
expansionFundamentalsTwo[expansionFundamentalsTwo.length-1].spatial=true;

export function frustratedTir(angle:number,wavelength:number,gap:number){
 const n=1.50,a=n*Math.cos(angle*rad),b=Math.sqrt(Math.max(1e-9,(n*Math.sin(angle*rad))**2-1));
 const k=tau/wavelength,d=k*b*gap,T=1/(1+((a*a+b*b)/(2*a*b))**2*Math.sinh(d)**2);
 const field=(z:number)=>Math.sqrt(T)*Math.hypot(Math.cosh(k*b*(gap-z)),a/b*Math.sinh(k*b*(gap-z)));
 return {transmission:T,decay:1/(k*b),field};
}
add(5,'Frustrated total internal reflection','Wave optics','Close the air gap between prisms to recover transmission from an evanescent field.',[
 P('Air gap',0,860,5,155,'nm'),P('Incidence inside prism',43,69,1,51,'°'),P('Vacuum wavelength',440,710,5,575,'nm')
],String.raw`T^{-1}=1+\frac{(a^2+b^2)^2}{4a^2b^2}\sinh^2(k_0bd)`,
 'Bring a second identical prism near the interface. The field in a thin air gap couples to a propagating wave in the second prism. Widen the gap to suppress transmission. This lossless calculation uses transverse-electric polarization above the critical angle.',
 ([gap,angle,wave])=>{
  const r=frustratedTir(angle,wave,gap),h=rail('air gap',0,gap,0,860);
  const x0=-.37,x1=x0+.48*gap/860,level=.28,ray=angle*rad,xs=-.82;
  const at=(q:number,v:number):Point=>[.34+.47*q,-.45+.90*v];
  return {lines:[box(-.87,-.48,.50,1.12,'#284862',dim),box(x1,-.48,.27,1.12,'#335776',dim),
    ...arrow([xs,level-(x0-xs)*Math.tan(ray)*.25],[x0,level],cyan),
    L([[x0,level],[xs,level+(x0-xs)*Math.tan(ray)*.25]],violet,1.4+2*(1-r.transmission)),
    L([[x0,level],[x1,level]],mint,1.8),...(r.transmission>.012?[L([[x1,level],[x1+.24,level+.16]],gold,1+3*r.transmission)]:[]),
    L([at(0,0),at(1,0)],dim),L(path(84,u=>at(u,frustratedTir(angle,wave,860*u).transmission)),mint,2.6),track(h)],
   dots:[D(...at(gap/860,r.transmission),5,gold),D(...h.at,5,gold),mark(-.86,.86,'Two prism faces'),mark(.33,.84,'Transmitted fraction',mint),
    mark(-.84,-.61,'Air gap shown enlarged')],
   handles:[h],metrics:[M('Transmission',r.transmission*100,'%'),M('Reflection',(1-r.transmission)*100,'%'),
    M('Evanescent decay length',r.decay,'nm'),M('Normalized exit-field amplitude',r.field(gap))],
   data:[{label:'Transmission fraction by gap (nm)',points:path(100,u=>[860*u,frustratedTir(angle,wave,860*u).transmission])}]};
 });

export function talbotIntensity(position:number,ratio:number,harmonics:number){
 let re=.5,im=0;
 for(let j=0;j<harmonics;j++){
  const m=2*j+1,term=2*Math.sin(m*Math.PI/2)/(m*Math.PI)*Math.cos(tau*m*position),phase=tau*m*m*ratio;
  re+=term*Math.cos(phase);
  im-=term*Math.sin(phase);
 }
 return re*re+im*im;
}
add(5,'Talbot self-imaging','Periodic near-field diffraction','Move a detector through the carpet and compare exact and half-period-shifted replicas.',[
 P('Detector distance',0,96,.25,22.5,'mm'),P('Grating period',55,118,1,81,'μm'),
 P('Wavelength',420,700,5,560,'nm'),P('Odd harmonics retained',1,7,1,5)
],String.raw`E(x,z)=\sum_m c_m e^{i2\pi mx/d-i2\pi m^2 z/z_T},\quad z_T=2d^2/\lambda`,
 'Scan through the near field of a coherent periodic grating. At one Talbot distance the retained Fourier orders regain their original relative phases and rebuild the pattern. Halfway there, the image is shifted by half a period. The carpet uses the paraxial Fourier approximation.',
 ([distance,period,wave,n])=>{
  const zT=2*period*period/wave,ix=(x:number)=>-.82+(x+2)*.29,iy=(z:number)=>-.53+z/96*1.18;
  const rows=34,cols=68,h=rail('detector distance',0,distance,0,96),at=(x:number,v:number):Point=>[.42+(x+2)*.107,-.47+.95*v/1.55];
  const tiles=Array.from({length:rows*cols},(_,i)=>{
   const x=(i%cols)/cols*4-2,z=Math.floor(i/cols)/rows*96,I=talbotIntensity(x,z/zT,n);
   return box(ix(x),iy(z),1.16/cols+.001,1.18/rows+.001,colorMix([20,40,65],[163,234,219],I/1.23));
  });
  const samples=path(120,u=>[u*4-2,talbotIntensity(u*4-2,distance/zT,n)]);
  return {lines:[...tiles,L([[ix(-2),iy(distance)],[ix(2),iy(distance)]],gold,1.6),box(.38,-.52,.48,1.17,navy),
    L(path(120,u=>at(u*4-2,talbotIntensity(u*4-2,0,n))),dim,1.45),
    L(samples.map(([x,v])=>at(x,v)),mint,2.35),track(h)],
   dots:[D(...h.at,5,gold),mark(-.83,.86,'Talbot carpet'),mark(.39,.84,'Detector slice',mint),mark(.39,-.63,'Gray · grating')],
   handles:[h],metrics:[M('Talbot repeat distance',zT,'mm'),M('Detector / repeat distance',distance/zT,'×'),M('On-axis intensity',talbotIntensity(0,distance/zT,n))],
   data:[{label:'Detector intensity by position in grating periods',points:samples}]};
 });
