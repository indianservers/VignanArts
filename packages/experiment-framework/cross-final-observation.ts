import {D,L,M,P,arrow,cyan,gold,model,select,violet,white,type Model,type Point} from './combined/tools';

export const crossFinalObservation:Record<string,Model>={};
const add=(id:number,...args:Parameters<typeof model>)=>crossFinalObservation['cross.'+id]=model(...args);
const dim='#64809a',panel='#233851',mint='#71dfba',coral='#f6a28b',tau=Math.PI*2;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const rect=(x:number,y:number,w:number,h:number,fill:string)=>{
 const p:Point[]=[[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]];return {...L(p,fill,1),fill};
};
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const average=(v:number[])=>v.reduce((s,x)=>s+x,0)/v.length;
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.4);

export function oxygenTransfer(work:number,saturation:number,extraction:number,flow:number){
 const arterial=1.34*14*saturation*.01+.003*91;
 const q=flow*(1+.014*work),venous=arterial*(1-extraction*.01);
 return {arterial,venous,q,delivery:10*q*arterial,uptake:10*q*(arterial-venous)};
}
add(14,[
 P('Synthetic workload',0,100,1,46,'%'),P('Arterial oxygen saturation',75,100,1,97,'%'),
 P('Tissue extraction fraction',0,80,1,35,'%'),P('Baseline flow',2,8,.05,4.8,'L/min')
],String.raw`D_{O_2}=10Q C_a,\qquad \dot V_{O_2}=10Q(C_a-C_v)`,
 'Increase flow or oxygen content and compare the modeled oxygen delivery with tissue uptake. Change extraction and track the oxygen that returns in venous blood. The values are synthetic inputs to a steady-state circulation illustration.',
 ([work,sat,ext,flow])=>{
  const m=oxygenTransfer(work,sat,ext,flow);
  const h=rail('synthetic workload',0,work,0,100);
  const nodes:Point[]=[[-.56,.36],[.51,.36],[.51,-.40],[-.56,-.40]];
  const vessel=(a:Point,b:Point,x:number,c:string)=>L([a,b],c,2+Math.min(7,x/440));
  const uptakeStart:Point=[.51,-.40],uptakeEnd:Point=[.82,-.08];
  return {lines:[rect(-.80,.17,.47,.38,panel),rect(.23,-.63,.58,.40,panel),
    vessel(nodes[0],nodes[1],m.delivery,coral),vessel(nodes[1],nodes[2],m.delivery,coral),
    vessel(nodes[2],nodes[3],m.delivery-m.uptake,cyan),vessel(nodes[3],nodes[0],m.delivery-m.uptake,cyan),
    ...arrow([-.06,.36],[.14,.36],gold),...arrow([-.04,-.40],[-.24,-.40],mint),
    ...(m.uptake>0?[...arrow(uptakeStart,uptakeEnd,gold)]:[]),track(h)],
   dots:[D(...nodes[0],8,coral),D(...nodes[2],8,mint),D(...h.at,5,gold),
    label(-.80,.75,'Oxygen circulation'),label(-.78,.17,'Pump'),label(.24,-.54,'Tissue exchange'),
    label(-.16,.55,'Arterial delivery',coral),label(-.40,-.57,'Venous return',cyan)],
   handles:[h],metrics:[M('Modeled blood flow',m.q,'L/min'),M('Arterial oxygen content',m.arterial,'mL/dL'),
    M('Delivery',m.delivery,'mL/min'),M('Tissue uptake',m.uptake,'mL/min')],
   data:[{label:'Oxygen delivery (mL/min) by synthetic workload (%)',points:path(90,u=>[u*100,oxygenTransfer(u*100,sat,ext,flow).delivery])}]};
 });

const stations:Point[]=[[-.32,.50],[.39,.36],[.59,-.36]];
const launch:Point=[-.73,-.29];
function oceanCurrent(x:number,y:number,rate:number):Point{return [rate*(.49-.52*y),rate*.53*x];}
export function floatSurvey(current:number,budget:number,weight:number,probe:number){
 const duration=6,dt=.12,speed=.23;
 const runs=Array.from({length:32},(_,i)=>{
  const direction=(i%16)*tau/16,courseBudget=budget*(i<16?1:.52);
  let x=launch[0],y=launch[1],used=0;
  const points:Point[]=[[x,y]];
  for(let j=0;j<50;j++){
   const t=j*dt,heading=direction+(t>=3?.28*Math.sin((i%16)*1.31):0);
   const engine=used+dt<=courseBudget?speed:0,[u,v]=oceanCurrent(x,y,current);
   if(engine)used+=dt;
   x+=dt*(engine*Math.cos(heading)+u);
   y+=dt*(engine*Math.sin(heading)+v);
   points.push([x,y]);
  }
  const misses=stations.map(s=>Math.min(...points.map(p=>Math.hypot(p[0]-s[0],p[1]-s[1]))));
  const reward=misses.reduce((s,e)=>s+Math.exp(-e*e/.068),0);
  const finish=points.at(-1)!,out=Math.max(0,Math.abs(finish[0])-.91,Math.abs(finish[1])-.83);
  const score=reward*(1+weight)-.28*(1-weight)*used-.91*out;
  return {points,used,misses,reward,score};
 });
 const best=runs.reduce((a,b)=>a.score>b.score?a:b);
 return {best,runs,selected:runs[probe],duration};
}
add(16,[
 P('Current strength',0,.33,.005,.14,'km/h'),P('Propulsion budget',.65,5.9,.05,3.65,'h'),
 P('Observation objective weight',0,1,.01,.62),P('Comparison course',1,32,1,5)
],String.raw`x_{k+1}=x_k+\Delta t[u(x_k)+v_{\rm steer}],\quad U=\sum_j e^{-d_j^2/\sigma^2}`,
 'Set a propulsion budget and compare a trial float course with the best itinerary in a fixed library. Coverage scores reward approaching the same three stations, while the objective also penalizes energy use and leaving the map. The model is a synthetic route-planning exercise.',
 ([current,budget,weight,course],t)=>{
  const {best,runs,selected,duration}=floatSurvey(current,budget,weight,course-1),at=([x,y]:Point):Point=>[x*.71-.19,y*.70+.08];
  const h=rail('comparison course',3,course,1,32),progress=Math.min(50,Math.floor(t*8.3));
  const scoreMax=Math.max(.1,...runs.map(r=>Math.abs(r.score)));
  return {lines:[rect(-.88,-.60,1.28,1.33,panel),
    ...Array.from({length:28},(_,i)=>{
     const x=-.85+(i%7)*.25,y=-.67+Math.floor(i/7)*.38,[u,v]=oceanCurrent(x,y,current);
     return L([at([x,y]),at([x+u*.94,y+v*.94])],dim,1.1);
    }),L(selected.points.map(at),violet,2.1),L(best.points.map(at),gold,3.0),
    L(runs.map((r,i):Point=>[.49+i*.011,.26+.32*r.score/scoreMax]),cyan,2),track(h)],
   dots:[...stations.map(p=>D(...at(p),5,mint)),D(...at(best.points[progress]),5,gold),D(...at(launch),5,white),
    D(.49+(course-1)*.011,.26+.32*selected.score/scoreMax,4,violet),D(...h.at,5,gold),
    label(-.84,.86,'Survey and current field'),label(.48,.80,'Course scores'),label(.46,-.31,'Gold · best plan',gold)],
   handles:[h],metrics:[M('Best coverage score',best.reward),M('Comparison coverage score',selected.reward),M('Propulsion used',best.used,'h')],
   data:[{label:'Recommended x coordinate (km) by hour',points:best.points.map(([x],i)=>[i*duration/50,x])},
    {label:'Recommended y coordinate (km) by hour',points:best.points.map(([,y],i)=>[i*duration/50,y])}]};
 });

const noiseFrom=(n:number)=>Math.sin(n*12.9898+78.233)*43758.5453-Math.floor(Math.sin(n*12.9898+78.233)*43758.5453)-.5;
const names=['Pulsator','Eclipsing pair','Sinusoid'];
function lightCurve(type:number,key:number,count:number,noise:number){
 const period=[.62,1.16,.98][type]+.78*noiseFrom(key+314);
 const amplitude=.16+.14*(.5+noiseFrom(key+610));
 const points:Point[]=Array.from({length:count},(_,i)=>{
  const phase=i/count,a=tau*phase,secondary=Math.abs(phase-.5);
  const shape=type===0?.73*Math.sin(a)+.31*Math.sin(2*a+.91):type===1?-Math.exp(-(Math.min(phase,1-phase)**2)/.008)-.36*Math.exp(-(secondary**2)/.009):Math.sin(a);
  return [phase,1+amplitude*shape+noise*noiseFrom(i+key*123)];
 });
 const flux=points.map(p=>p[1]),mean=average(flux),sd=Math.sqrt(average(flux.map(v=>(v-mean)**2)));
 const harmonic=(k:number)=>Math.hypot(average(points.map(([x,y])=>(y-mean)*Math.cos(tau*k*x))),average(points.map(([x,y])=>(y-mean)*Math.sin(tau*k*x))));
 const features=[period,.65*harmonic(2)/Math.max(.007,harmonic(1)),.21*average(flux.map(v=>((v-mean)/Math.max(sd,.015))**3))];
 return {type,period,points,features};
}
export function classifyCurves(count:number,noise:number,selection:number,usePeriod:number){
 const train=Array.from({length:60},(_,i)=>lightCurve(i%3,i+5,count,noise));
 const hold=Array.from({length:30},(_,i)=>lightCurve(i%3,i+250,count,noise));
 const centers=names.map((_,j)=>{
  const group=train.filter(r=>r.type===j);
  return [0,1,2].map(k=>average(group.map(row=>row.features[k])));
 });
 const predictions=hold.map(row=>{
  const ds=centers.map(center=>center.reduce((s,v,i)=>s+(i===0&&!usePeriod?0:(row.features[i]-v)**2),0));
  return ds.indexOf(Math.min(...ds));
 });
 const confusion=names.map((_,a)=>names.map((_,b)=>hold.filter((r,i)=>r.type===a&&predictions[i]===b).length));
 return {example:hold[selection],prediction:predictions[selection],confusion,correct:hold.filter((r,i)=>r.type===predictions[i]).length};
}
add(17,[
 P('Photometric noise amplitude',0,.36,.005,.12),P('Phase samples',12,64,1,34),
 P('Holdout light curve',1,30,1,8),select('Classifier features',['Shape features','Shape and known period'],1)
],String.raw`\widehat y=\arg\min_c\|f(x)-\mu_c\|^2`,
 'Add photometric noise or reduce phase samples. Train a nearest-centroid classifier on synthetic curves and inspect its predictions for a separate held-out set. Compare the phase-folded curve with the confusion matrix, then add or remove the known period from the features.',
 ([noise,count,selection,include])=>{
  const {example,prediction,confusion,correct}=classifyCurves(count,noise,selection-1,include),palette=[cyan,coral,violet];
  const at=([x,y]:Point):Point=>[-.83+x*.95,.14+(y-1)*1.54];
  const h=rail('holdout light curve',2,selection,1,30);
  return {lines:[rect(-.87,-.53,1.05,1.18,panel),L(example.points.map(at),palette[example.type],2.2),
    ...confusion.flatMap((r,i)=>r.map((n,j)=>rect(.29+j*.18,.47-i*.23,.165,.20,
     n===0?'#293951':i===j?(n>5?'#378c80':'#326867'):'#895669'))),track(h)],
   dots:[...example.points.map(p=>D(...at(p),2,palette[example.type])),
    ...confusion.flatMap((r,i)=>r.map((n,j)=>label(.31+j*.18,.51-i*.23,String(n)))),D(...h.at,5,gold),
    label(-.83,.86,'Phase-folded holdout'),label(.30,.87,'Confusion matrix'),
    label(.30,-.30,'Rows · actual'),label(.30,-.47,'Columns · predicted')],
   handles:[h],metrics:[['Actual toy class',names[example.type]],['Predicted toy class',names[prediction]],M('Known period',example.period,'days'),
    M('Holdout accuracy',100*correct/30,'%')],
   data:[{label:'Normalized holdout flux by phase',points:example.points},{label:'Confusion counts row-major',points:confusion.flat().map((n,i)=>[i,n])}]};
 });

function leastSquares(points:Point[],basis:((x:number)=>number)[]){
 const n=basis.length,m=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>points.reduce((s,[x,y])=>s+basis[i](x)*(j<n?basis[j](x):y),0)));
 for(let i=0;i<n;i++){
  let pivot=i;
  for(let j=i+1;j<n;j++)if(Math.abs(m[j][i])>Math.abs(m[pivot][i]))pivot=j;
  [m[i],m[pivot]]=[m[pivot],m[i]];
  const d=m[i][i];
  for(let c=i;c<=n;c++)m[i][c]/=d;
  for(let j=0;j<n;j++)if(i!==j){
   const factor=m[j][i];
   for(let c=i;c<=n;c++)m[j][c]-=factor*m[i][c];
  }
 }
 return m.map(r=>r[n]);
}
const rms=(residual:number[])=>Math.sqrt(average(residual.map(e=>e*e)));
export function fitObservations(noise:number,window:number,kind:number){
 const f=(x:number)=>1.1-1.01*Math.exp(-1.35*x);
 const points:Point[]=path(29,u=>[u*3.2,f(u*3.2)+noise*noiseFrom(Math.round(u*29)+15)]);
 const split=Math.round(points.length*window/100),train=points.slice(0,split),hold=points.slice(split);
 const fit=(basis:((x:number)=>number)[])=>{
  const coefficients=leastSquares(train,basis);
  const evalAt=(x:number)=>basis.reduce((s,b,i)=>s+b(x)*coefficients[i],0);
  return {evalAt,score:rms(train.map(([x,y])=>y-evalAt(x))),coefficients};
 };
 let rate=.20,best=fit([()=>1,x=>x]);
 if(kind===1)best=fit([()=>1,x=>x,x=>x*x]);
 if(kind===2){
  let min=Infinity;
  for(let j=0;j<=85;j++){
   const candidateRate=.20+.025*j,trial=fit([()=>1,x=>Math.exp(-candidateRate*x)]);
   if(trial.score<min){best=trial;min=trial.score;rate=candidateRate;}
  }
 }
 const errors=points.map(([x,y]):Point=>[x,y-best.evalAt(x)]);
 return {points,split,evalAt:best.evalAt,trainError:best.score,testError:rms(hold.map(([x,y])=>y-best.evalAt(x))),errors,rate};
}
add(20,[
 P('Observation noise',0,.42,.005,.13),P('Training window',30,85,1,59,'%'),
 select('Candidate model',['Linear','Quadratic','Saturating exponential'],2),
 select('Overlay',['Measured curve and fit','Include generating curve'],1)
],String.raw`e_i=y_i-f(x_i),\qquad \operatorname{RMSE}=\sqrt{\tfrac1n\sum_i e_i^2}`,
 'Shorten the observation window and fit a line, quadratic, or saturating curve to the same synthetic measurements. Purple points are held out. Compare the residual strip and holdout error to see how models that look similar in the observed interval can extrapolate differently.',
 ([noise,window,kind,overlay])=>{
  const {points,split,evalAt,trainError,testError,errors,rate}=fitObservations(noise,window,kind);
  const h=rail('training window',1,window,30,85);
  const xp=(x:number)=>-.82+x*.51,yp=(y:number)=>-.17+.57*y;
  const fit=path(100,u=>{const x=u*3.2;return [xp(x),clamp(yp(evalAt(x)),-.19,.72)];});
  return {lines:[rect(-.86,-.20,1.72,.93,panel),
    rect(xp(points[split][0]),-.20,.84-xp(points[split][0]),.93,'#303450'),
    ...(overlay?[L(path(80,u=>[xp(u*3.2),yp(1.1-1.01*Math.exp(-1.35*u*3.2))]),mint,1.65)]:[]),
    L(fit,gold,2.7),L([[-.82,-.49],[.82,-.49]],dim),
    ...errors.map(([x,y],i)=>L([[xp(x),-.49],[xp(x),-.49+clamp(y,-.65,.65)*.25]],i<split?cyan:violet,1.7)),track(h)],
   dots:[...points.map(([x,y],i)=>D(xp(x),yp(y),3.5,i<split?cyan:violet)),D(...h.at,5,gold),
    label(-.82,.88,'Observations and fitted curve'),label(-.82,-.32,'Signed residuals'),label(.25,-.66,'Purple · held-out points',violet)],
   handles:[h],metrics:[M('Train RMSE',trainError),M('Held-out RMSE',testError),
    ...(kind===2?[M('Fitted exponential rate',rate)]:[])],
   data:[{label:'Observed minus fitted by sample position',points:errors},{label:'Model predictions',points:path(90,u=>[u*3.2,evalAt(u*3.2)])}]};
 });
