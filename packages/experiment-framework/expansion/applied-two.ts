import {D,L,M,P,cyan,gold,model,violet,white,type Point,type Model,type XYZ} from '../combined/tools';
import {surfaceDensity} from '../combined/ocean-next-processes';
import type {ExpansionLab} from './types';

export const expansionAppliedTwo:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,definition:Model,spatial=false)=>{
 expansionAppliedTwo.push({studioId,name,category,objective,model:definition,spatial});
};
const slate='#22364c',dim='#64809d',mint='#74dec3',coral='#f5a08d',tau=Math.PI*2;
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const poly=(p:Point[],fill:string,edge=fill)=>({...L([...p,p[0]],edge,1),fill});
const box=(x:number,y:number,w:number,h:number,fill:string)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const text=(x:number,y:number,s:string,color=white)=>D(x,y,1,color,s);
const knob=(label:string,parameter:number,value:number,min:number,max:number,y=-.80)=>({
 label,parameter,at:[-.77+1.54*(value-min)/(max-min),y] as Point,min:[-.77,y] as Point,max:[.77,y] as Point
});
const rail=(h:ReturnType<typeof knob>)=>L([h.min,h.max],dim,1.4);
const logit=(x:number)=>1/(1+Math.exp(-x));
const hash=(i:number)=>{const x=Math.sin(i*91.112+72.31)*43758.5453;return x-Math.floor(x);};

const anchors:Point[]=[[-1,-1],[1,-1],[1,1],[-1,1]];
export function cableTensions(x:number,y:number,load:number,max:number){
 const minimum=.08,directions=anchors.map(([a,b]):Point=>{
  const d=Math.hypot(a-x,b-y);return [(a-x)/d,(b-y)/d];
 });
 let best:number[]|undefined,score=Infinity;
 for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){
  const [c,d]=[0,1,2,3].filter(i=>i!==a&&i!==b),A=directions[a],B=directions[b];
  const determinant=A[0]*B[1]-B[0]*A[1];
  if(Math.abs(determinant)<1e-9)continue;
  for(const u of [minimum,max])for(const v of [minimum,max]){
   const tx=-u*directions[c][0]-v*directions[d][0],ty=load-u*directions[c][1]-v*directions[d][1];
   const p=(tx*B[1]-ty*B[0])/determinant,q=(A[0]*ty-A[1]*tx)/determinant;
   if(Math.min(p,q)<minimum-1e-9||Math.max(p,q)>max+1e-9)continue;
   const sum=p*p+q*q+u*u+v*v;
   if(sum<score){const forces:number[]=[];forces[a]=p;forces[b]=q;forces[c]=u;forces[d]=v;best=forces;score=sum;}
  }
 }
 return {directions,forces:best,minimum};
}
add(16,'Cable robot positive-tension reach','Robot statics','Drag the payload across its feasible region and identify where the cables can no longer balance the load.',model([
 P('Payload x',-.86,.86,.01,.28),P('Payload y',-.86,.86,.01,-.14),P('Downward load',.25,3.5,.05,1.8,'N'),
 P('Maximum cable tension',.30,3,.05,2,'N')
],String.raw`\sum_i T_i\widehat u_i=(0,F),\quad T_{\min}\le T_i\le T_{\max}`,
 'Move the payload around a four-cable robot. The shaded region contains sampled positions where all cables can stay in tension and balance the load. A cable can pull but cannot push. The displayed solution is a feasible extreme of the tension constraints.',
 ([x,y,load,max])=>{
  const at=(x:number,y:number):Point=>[-.31+.51*x,.09+.57*y],current=at(x,y),{forces}=cableTensions(x,y,load,max);
  const h={label:'payload x',parameter:0,at:current,min:at(-.86,y),max:at(.86,y)};
  const tiles=Array.from({length:21*21},(_,i)=>{
   const x=-.98+1.96*(i%21)/21,y=-.98+1.96*Math.floor(i/21)/21,feasible=cableTensions(x+.045,y+.045,load,max).forces;
   return box(...at(x,y),.047,.054,feasible?'#366c66':'#2b3959');
  });
  return {lines:[...tiles,...anchors.map(([a,b],i)=>L([at(a,b),current],forces?cyan:coral,forces?1.4+forces[i]/max*3:1)),
    ...Array.from({length:4},(_,i)=>L([[.36,.42-i*.25],[.36+(forces?.[i]??0)/max*.46,.42-i*.25]],i%2?violet:mint,5))],
   dots:[...anchors.map(([a,b])=>D(...at(a,b),5,white)),D(...current,6,forces?gold:coral),
    text(-.83,.86,'Positive-tension workspace'),text(.31,.86,'Tension per cable'),text(.31,-.65,forces?'Balance found':'No feasible balance',forces?mint:coral)],
   handles:[h],metrics:[['Load balance',forces?'Feasible':'Infeasible'],M('Applied load',load,'N'),
    ...((forces??[]).map((v,i)=>M('Cable '+(i+1),v,'N')))],
   data:[{label:'Feasibility along payload row (1 = feasible)',points:path(36,u=>{const p=mix(-.86,.86,u);return [p,Number(Boolean(cableTensions(p,y,load,max).forces))];})}]};
 }));

export function opticalApproach(distance:number,speed:number,width:number,focal:number){
 const span=focal*width/distance,expansion=span*speed/distance;
 return {span,expansion,time:distance/speed};
}
add(16,'Optical expansion time to contact','Robot vision','Move an approaching target and compare optical time to contact for two different target widths.',model([
 P('Target distance',1.5,12,.1,5.4,'m'),P('Approach speed',.25,3,.05,1.25,'m/s'),
 P('Target width',.35,2,.05,1.0,'m'),P('Camera focal length',15,55,1,32,'mm')
],String.raw`s=fW/Z,\quad \tau=s/\dot s=Z/v`,
 'Move a fixed-size target toward an ideal pinhole camera. The image expands faster as it gets closer. Divide image width by its expansion rate to recover time to contact for straight, constant-speed approach. Changing the target size or focal length rescales both measurements and leaves that ratio unchanged.',
 ([distance,speed,width,focal])=>{
  const a=opticalApproach(distance,speed,width,focal),h=knob('target distance',0,distance,1.5,12);
  const distanceX=(d:number)=>-.75+d/12*.82,projection=(d:number,w:number):Point=>[distanceX(d),.21+.19*w/d];
  const camera:Point=[-.75,.21],face=(span:number,y:number)=>box(.58-Math.min(.25,span*.006),y-.11,Math.min(.50,span*.012),.22,'#438887');
  const previous=opticalApproach(distance+speed*.45,speed,width,focal);
  return {lines:[box(-.86,-.60,.97,1.35,slate),L([[-.75,.21],[.07,.21]],dim),L([camera,[distanceX(distance),.21+width*.16]],cyan,1.6),
    L([camera,[distanceX(distance),.21-width*.16]],cyan,1.6),L([[distanceX(distance),.21+width*.16],[distanceX(distance),.21-width*.16]],gold,4),
    face(previous.span,.41),face(a.span,-.22),L(path(90,u=>projection(1.5+10.5*u,width)),mint,2),rail(h)],
   dots:[D(...camera,6,cyan),D(...h.at,5,gold),text(-.84,.86,'Pinhole and target'),text(.39,.69,'Earlier image'),text(.39,.04,'Current image')],
   handles:[h],metrics:[M('Image width',a.span,'mm'),M('Expansion rate',a.expansion,'mm/s'),M('Time to contact',a.time,'s')],
   data:[{label:'Image width (mm) by target distance (m)',points:path(90,u=>{const d=1.5+10.5*u;return [d,opticalApproach(d,speed,width,focal).span];})}]};
 }),true);

export function calibrationStudy(temperature:number,scale:number,seed:number){
 const rows=Array.from({length:220},(_,i)=>{
  const evidence=.02+3*hash(i+seed*233),correct=hash(i+seed*233+7471)<logit(evidence);
  return {confidence:logit(evidence*scale/temperature),correct};
 });
 const bins=Array.from({length:8},()=>({count:0,confidence:0,correct:0}));
 for(const row of rows){
  const bin=bins[Math.min(7,Math.floor((row.confidence-.5)*16))];
  bin.count++;bin.confidence+=row.confidence;bin.correct+=Number(row.correct);
 }
 const ece=bins.reduce((s,b)=>s+Math.abs(b.correct-b.confidence),0)/rows.length;
 return {bins,ece,accuracy:rows.filter(r=>r.correct).length/rows.length};
}
add(17,'Temperature scaling reliability','Classifier calibration','Adjust the logit temperature and compare reliability while class decisions stay fixed.',model([
 P('Calibration temperature',.35,4,.05,1.25),P('Synthetic logit inflation',.75,3.2,.05,2.20),
 P('Evaluation sample seed',1,30,1,7)
],String.raw`p_T=\operatorname{softmax}(z/T),\quad \mathrm{ECE}=\sum_b \frac{n_b}{n}|\bar p_b-\mathrm{acc}_b|`,
 'Cool or warm the logits and compare each confidence bin with its measured accuracy. Positive temperature rescales scores and preserves their ranking, so accuracy is unchanged. The colored gaps and counts reveal when a small aggregate calibration error hides sparse bins.',
 ([t,scale,seed])=>{
  const {bins,ece,accuracy}=calibrationStudy(t,scale,seed),h=knob('temperature',0,t,.35,4),
   at=(p:number,v:number):Point=>[-.79+1.16*(p-.50)/.50,-.55+1.18*v];
  return {lines:[box(-.85,-.57,1.23,1.29,slate),L([at(.50,.50),at(1,1)],dim,1.5),
    ...bins.flatMap((b,i)=>b.count?[L([at(b.confidence/b.count,b.correct/b.count),at(b.confidence/b.count,b.confidence/b.count)],gold,2),
     L([[.46,.56-i*.127],[.46+b.count/220*.38,.56-i*.127]],violet,5)]:[]),rail(h)],
   dots:[...bins.flatMap(b=>b.count?[D(...at(b.confidence/b.count,b.correct/b.count),5,cyan)]:[]),
    D(...h.at,5,gold),text(-.84,.87,'Reliability diagram'),text(.46,.87,'Bin counts',violet),text(.44,-.63,'Gold · gap',gold)],
   handles:[h],metrics:[M('Accuracy',accuracy*100,'%'),M('Weighted calibration gap',ece*100,'%'),M('Populated bins',bins.filter(b=>b.count).length)],
   data:[{label:'Observed fraction correct by mean bin confidence',points:bins.filter(b=>b.count).map(b=>[b.confidence/b.count,b.correct/b.count])}]};
 }));

export function featureAttribution(x:number,y:number,base:number,steps:number){
 const score=(x:number,y:number)=>logit(-.8+1.6*x+1.15*y+1.3*x*y),dx=x-base,dy=y-base;
 let ax=0,ay=0;
 for(let i=0;i<steps;i++){
  const u=(i+.5)/steps,X=base+u*dx,Y=base+u*dy,p=score(X,Y),d=p*(1-p);
  ax+=dx*d*(1.6+1.3*Y)/steps;ay+=dy*d*(1.15+1.3*X)/steps;
 }
 return {ax,ay,score,delta:score(x,y)-score(base,base)};
}
add(17,'Integrated gradients attribution completeness','Model interpretation','Move the data point and its baseline and compare feature credits with the total change in score.',model([
 P('Input feature x',-1,1,.02,.78),P('Input feature y',-1,1,.02,-.34),P('Shared baseline',-1,1,.02,-.72),
 P('Integration samples',2,120,1,25)
],String.raw`\mathrm{IG}_i=(x_i-x_i')\int_0^1 \partial_i f(x'+\alpha(x-x'))\,d\alpha`,
 'Drag the input across a two-feature score surface and shift the reference baseline. The method accumulates each feature’s gradient along the straight segment from baseline to input. Compare the sum of the two signed credits with the change in score, and refine the numerical integration.',
 ([x,y,base,steps])=>{
  const g=featureAttribution(x,y,base,steps),at=(x:number,y:number):Point=>[-.26+x*.57,.08+y*.56],p=at(x,y);
  const h={label:'input feature x',parameter:0,at:p,min:at(-1,y),max:at(1,y)};
  const tiles=Array.from({length:22*22},(_,i)=>{
   const u=-1+2*(i%22)/22,v=-1+2*Math.floor(i/22)/22,t=g.score(u+.04,v+.04);
   return box(...at(u,v),.053,.052,'rgb('+[Math.round(30+78*t),Math.round(42+118*t),Math.round(86+70*t)].join(',')+')');
  });
  return {lines:[...tiles,L([at(base,base),p],gold,2.8),L([[.61,-.57],[.61,.61]],dim,1),
    ...[g.ax,g.ay,g.delta].map((n,i)=>L([[.61,.44-i*.34],[.61+.28*n,.44-i*.34]],i===2?gold:i?mint:violet,6))],
   dots:[D(...at(base,base),5,white),D(...p,6,gold),text(-.83,.86,'Baseline to input'),text(.38,.86,'Signed credits'),
    text(.38,.53,'Feature x',violet),text(.38,.16,'Feature y',mint),text(.38,-.21,'Score change',gold)],
   handles:[h],metrics:[M('Feature x credit',g.ax),M('Feature y credit',g.ay),M('Total score change',g.delta),M('Completeness error',g.ax+g.ay-g.delta)],
   data:[{label:'Signed attribution and score change by index',points:[[0,g.ax],[1,g.ay],[2,g.delta]]}]};
 }));

export function cabbelingMix(temperature:number,contrast:number,fraction:number){
 const salt=34.5,other=temperature+contrast,rho=surfaceDensity(temperature,salt);
 let a=24,b=43;
 for(let i=0;i<34;i++){
  const m=(a+b)/2;
  if(surfaceDensity(other,m)<rho)a=m;else b=m;
 }
 const saltB=(a+b)/2,mixture=surfaceDensity(mix(temperature,other,fraction),mix(salt,saltB,fraction));
 return {salt,saltB,other,mixture,rho,gain:mixture-rho};
}
add(18,'Cabbeling in water-mass mixing','Water mass properties','Mix equal-density parcels and inspect their nonlinear density gain.',model([
 P('Cold parcel temperature',3,15,.25,7,'°C'),P('Warm parcel contrast',0,15,.25,12,'°C'),
 P('Warm-parcel mixing fraction',0,1,.01,.50)
],String.raw`\Delta\rho=\rho((1-f)T_1+fT_2,(1-f)S_1+fS_2)-\rho_1`,
 'Mix two parcels matched to the same initial density by changing the warm parcel’s salinity. Because surface-pressure seawater density is nonlinear, the mixture can be denser than either parent. This exercise uses a surface-pressure density polynomial and linear mixing of its temperature and salinity inputs.',
 ([temperature,contrast,f])=>{
  const sample=cabbelingMix(temperature,contrast,f),h=knob('mixing fraction',2,f,0,1);
  const x=(u:number)=>-.77+1.53*u;
  const curve=path(90,u=>[x(u),-.50+cabbelingMix(temperature,contrast,u).gain*1.15]);
  return {lines:[box(-.83,-.52,1.65,1.08,slate),L([[-.77,-.50],[.76,-.50]],dim,1.5),
    L(curve,mint,3),L([[x(f),-.50],[x(f),-.50+sample.gain*1.15]],gold,1.7),
    box(-.80,.64,.45,.11,'#4d87bb'),box(.36,.64,.45,.11,'#bb735f'),rail(h)],
   dots:[D(x(f),-.50+sample.gain*1.15,6,gold),D(...h.at,5,gold),text(-.80,.89,'Cold parent',cyan),text(.36,.89,'Warm parent',coral),
    text(-.76,.54,'Density gain above the parents',mint)],
   handles:[h],metrics:[M('Parent density',sample.rho,'kg/m³'),M('Warm parent salinity',sample.saltB,'PSU'),
    M('Mixture density',sample.mixture,'kg/m³'),M('Density gain',sample.gain,'kg/m³')],
   data:[{label:'Density gain (kg/m³) by warm fraction',points:path(90,u=>[u,cabbelingMix(temperature,contrast,u).gain])}]};
 }));

const saltFlux=(s:number,leak:number)=>s*(leak+Math.abs(1-s));
export function overturning(forcing:number,leak:number,start:number){
 let s=start;
 const history:number[]=[];
 for(let i=0;i<3400;i++){
  s+=.029*(forcing-saltFlux(s,leak));
  if(i%34===0)history.push(s);
 }
 return {s,flow:1-s,history,residual:forcing-saltFlux(s,leak)};
}
add(18,'Stommel circulation hysteresis','Ocean circulation','Run the same freshwater forcing from two starting states and compare the resulting overturning.',model([
 P('Freshwater forcing',.015,.54,.005,.23),P('Background mixing',.01,.35,.01,.08),
 P('Starting salt contrast',0,1.42,.02,.22)
],String.raw`\dot s=F-s(\kappa+|1-s|),\quad q=1-s`,
 'Apply the same freshwater forcing to two box-model starting states. Salt contrast feeds back on overturning, and some forcing levels allow different flow directions to persist. The flow curve shows where supply balances removal. This reduced model illustrates hysteresis without forecasting ocean circulation.',
 ([force,leak,start])=>{
  const a=overturning(force,leak,start),b=overturning(force,leak,1.33),h=knob('freshwater forcing',0,force,.015,.54);
  const max=Math.max(force,saltFlux(1.56,leak));
  const at=(s:number,v:number):Point=>[-.80+s*.78,-.18+v*.81/max];
  const marker=(s:number)=>at(s,saltFlux(s,leak));
  const traces=[a.history,b.history].map((trace,i)=>L(trace.map((s,j):Point=>[-.74+1.49*j/Math.max(1,trace.length-1),-.67+s*.24]),i?violet:mint,2.3));
  return {lines:[box(-.84,-.21,1.30,.90,slate),L(path(100,u=>{const x=1.56*u;return marker(x);}),cyan,2.4),
    L([at(0,force),at(1.56,force)],gold,1.6),...traces,rail(h)],
   dots:[D(...marker(a.s),5,mint),D(...marker(b.s),5,violet),D(...h.at,5,gold),text(-.82,.87,'Freshwater balance'),text(.53,.56,'Gold · input',gold),
    text(-.79,-.26,'Two trajectories')],
   handles:[h],metrics:[M('Final overturning from chosen start',a.flow),M('Final overturning from salty start',b.flow),M('Final balance residual',a.residual)],
   data:[{label:'Chosen-start salt contrast by model time',points:a.history.map((s,i)=>[i*.986,s])},
    {label:'High-salt-start contrast by model time',points:b.history.map((s,i)=>[i*.986,s])}]};
 }));

export function braceCycle(stiffness:number,yieldForce:number,amplitude:number){
 let plastic=0,work=0;
 const samples:Point[]=[],dissipated:number[]=[];
 for(let i=0;i<=640;i++){
  const x=amplitude*Math.sin(tau*i/320);
  const force=clamp(stiffness*(x-plastic),-yieldForce,yieldForce);
  const next=x-force/stiffness;
  work+=yieldForce*Math.abs(next-plastic);
  plastic=next;
  if(i>=320){samples.push([x,force]);dissipated.push(work);}
 }
 return {samples,energy:dissipated.at(-1)!-dissipated[0]};
}
add(19,'Brace hysteresis energy dissipation','Structural energy','Scrub a displacement cycle and see how yielding opens a hysteresis loop.',model([
 P('Initial brace stiffness',.6,4,.05,2.2,'kN/mm'),P('Yield force',5,42,1,20,'kN'),
 P('Displacement amplitude',1,30,.5,16,'mm'),P('Cycle position',0,100,1,38,'%')
],String.raw`F=\operatorname{clip}(k(x-x_p),-F_y,F_y),\quad W_{\rm cycle}=\oint F\,dx`,
 'Sweep a braced frame through a displacement cycle and follow its force–displacement loop. Below yield the path retraces a line. Beyond yield, loop area records energy dissipated by the ideal elastic-perfectly plastic brace. The demonstration uses one axial element and exaggerated movement.',
 ([k,yieldForce,amp,cursor])=>{
  const {samples,energy}=braceCycle(k,yieldForce,amp),j=Math.round(cursor/100*(samples.length-1)),[x,f]=samples[j];
  const at=([u,v]:Point):Point=>[.43+.38*u/amp,.12+.52*v/yieldForce],h=knob('cycle position',3,cursor,0,100);
  const top=x/amp*.16;
  return {lines:[L([[-.78,-.47],[-.78+top,.50],[-.22+top,.50],[-.22,-.47]],cyan,4),
    L([[-.78,-.47],[-.22+top,.50]],Math.abs(f)>=yieldForce-.001?coral:mint,5),
    L([[-.88,-.48],[-.10,-.48]],dim,2),
    L([at([-amp,0]),at([amp,0])],dim),L([at([0,-yieldForce]),at([0,yieldForce])],dim),
    L(samples.map(at),gold,2.65),rail(h)],
   dots:[D(...at([x,f]),6,gold),D(...h.at,5,gold),text(-.83,.85,'Displaced frame'),text(.06,.85,'Force–displacement loop')],
   handles:[h],metrics:[M('Brace force',f,'kN'),M('Axial displacement',x,'mm'),M('Cycle dissipation',energy,'J')],
   data:[{label:'Cycle brace force (kN) by displacement (mm)',points:samples}]};
 }));

export function helicalStair(steps:number,riser:number,radius:number,thickness:number){
 const rise=steps*riser,headroom=rise-thickness,run=tau*radius/steps;
 const edge=(step:number,r:number):XYZ=>[r*Math.cos(tau*step/steps),step*riser,r*Math.sin(tau*step/steps)];
 return {rise,headroom,run,edge};
}
add(19,'Helical stair headroom','Spatial construction','Compare one-turn rise against the tread above and rotate the clearance witness.',model([
 P('Risers per turn',9,19,1,13),P('Riser height',.12,.25,.005,.175,'m'),P('Walking radius',.55,1.55,.025,.95,'m'),
 P('Tread assembly thickness',.06,.32,.01,.16,'m')
],String.raw`h=n r-t,\quad \ell_{\rm walk}=2\pi R/n`,
 'Adjust a helical stair and inspect the vertical distance from a tread to the underside of the matching tread one turn above. Radius changes the going along the walking line while leaving this vertical clearance unchanged. Treads are idealized, equal angular sectors.',
 ([n,riser,radius,thickness])=>{
  const g=helicalStair(n,riser,radius,thickness),h=knob('risers per turn',0,n,9,19);
  const proj=([x,y,z]:XYZ):Point=>[-.22+(x-.33*z)*.35/radius,-.57+y*.49/g.rise+.12*z/radius];
  const rings=Array.from({length:2*n+1},(_,i)=>{
   const a=g.edge(i,radius*.44),b=g.edge(i,radius*1.14),p=g.edge(i+1,radius*1.14);
   p[1]=b[1];return L([proj(a),proj(b),proj(p)],i%n===0?gold:i<n?cyan:violet,1.7);
  });
  const a=proj(g.edge(0,radius)),t=g.edge(n,radius);t[1]-=thickness;
  return {lines:[...rings,L([a,proj(t)],mint,3),rail(h)],
   dots:[D(...a,5,mint),D(...proj(t),5,mint),D(...h.at,5,gold),text(-.83,.87,'Two turns of a helical stair'),
    text(.35,.37,'Mint · headroom',mint)],
   handles:[h],metrics:[M('Rise per complete turn',g.rise,'m'),M('Vertical clearance',g.headroom,'m'),M('Walking-line going',g.run,'m')],
   data:[{label:'Tread elevation (m) by tread index',points:Array.from({length:2*n+1},(_,i)=>[i,i*riser])}]};
 }),true);
