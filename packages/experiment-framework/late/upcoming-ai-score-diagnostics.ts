import {D,L,M,P,cyan,gold,lab,model,select,violet,white,type Bank,type Point} from '../combined/tools';

export const aiScoreDiagnostics:Bank={};

const muted='#566684',grid='#354868',highlight='#ae90f7';
const coral='#ffa0a4',teal='#68e7c1';
type Specimen={score:number; positive:boolean};
type Outcome=[tp:number,fp:number,tn:number,fn:number];

const names=['Mixed scores','Separated scores','Tied scores'];
const fixture=([positive,negative]:number[][]):Specimen[]=>[
 ...positive.map(score=>({score,positive:true})),
 ...negative.map(score=>({score,positive:false})),
];
const datasets=[
 fixture([[.96,.88,.75,.68,.60,.55,.41,.28],[.87,.76,.72,.59,.50,.47,.33,.21,.19,.16,.12,.08]]),
 fixture([[.96,.91,.87,.83,.79,.74,.66,.63],[.57,.54,.52,.46,.44,.40,.35,.31,.24,.15,.12,.06]]),
 fixture([[.91,.78,.78,.63,.54,.42,.35,.30],[.78,.72,.69,.54,.48,.42,.39,.35,.25,.18,.14,.10]]),
];

export function thresholdOutcomes(rows:Specimen[],cutoff:number):Outcome{
 const counts:Outcome=[0,0,0,0];
 for(const row of rows){
  const accepted=row.score>=cutoff;
  counts[row.positive?(accepted?0:3):(accepted?1:2)]++;
 }
 return counts;
}

function diagnosticRates([tp,fp,tn,fn]:Outcome){
 return {tpr:tp/(tp+fn),fpr:fp/(fp+tn)};
}

export function rocRuns(rows:Specimen[]){
 const thresholds=[1.05,...[...new Set(rows.map(row=>row.score))].sort((a,b)=>b-a)];
 return thresholds.map(threshold=>({threshold,...diagnosticRates(thresholdOutcomes(rows,threshold))}));
}

export function rocArea(runs:ReturnType<typeof rocRuns>){
 return runs.slice(1).reduce((sum,point,i)=>sum+(point.fpr-runs[i].fpr)*(point.tpr+runs[i].tpr)/2,0);
}

export function forecastPrecision(tpr:number,fpr:number,prevalence:number){
 const truePositive=prevalence*tpr;
 const selected=truePositive+(1-prevalence)*fpr;
 return selected>0?truePositive/selected:null;
}

const card=(x:number,y:number,w:number,h:number,stroke:string,fill:string)=>({
 ...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],stroke,1),fill
});
const title=(x:number,y:number,text:string,color=white)=>D(x,y,2.4,color,text);
const rail=(x:number,y:number,w:number)=>L([[x,y],[x+w,y]],grid,1.5);
const meter=(x:number,y:number,w:number,value:number,color:string)=>[
 card(x,y,w,.052,grid,'#152239'),
 ...(value>0?[card(x,y,w*value,.052,color,color)]:[])
];
const cutoffParam=P('Score threshold',-.05,1.05,.01,.65);
const scoreX=(score:number)=>-.82+1.61*(score+.05)/1.10;

lab(aiScoreDiagnostics,'Confusion matrix by threshold',model([
 cutoffParam,select('Score fixture',names),select('Inspect a cell',['True positives','False positives','True negatives','False negatives'],1)
],String.raw`\widehat y=\mathbf{1}[s\geq\tau]`,
 'Move the cutoff across two rows of scored examples. The four cells count the combinations of actual label and predicted label. The connectors follow the specimens in the selected cell. Scores equal to the threshold count as positive.',
 ([threshold,mode,focus])=>{
  const rows=datasets[mode],counts=thresholdOutcomes(rows,threshold),gate=scoreX(threshold);
  const specimenY=(positive:boolean)=>positive?.49:.23;
  const panels=[
   {x:-.74,y:-.33,label:'True positive',color:teal},
   {x:-.02,y:-.33,label:'False positive',color:coral},
   {x:-.02,y:-.70,label:'True negative',color:teal},
   {x:-.74,y:-.70,label:'False negative',color:coral},
  ];
  const cell=panels[focus];
  const links=rows.filter(row=>row.positive?(row.score>=threshold?0:3)===focus:(row.score>=threshold?1:2)===focus);
  return {
   lines:[
    card(-.89,.12,1.78,.56,grid,'#15203a'),
    rail(-.82,.49,1.61),rail(-.82,.23,1.61),
    ...panels.map(({x,y,color},i)=>card(x,y,.64,.26,i===focus?color:grid,i===focus?'#25294b':'#172440')),
    ...links.map(row=>L([[scoreX(row.score),specimenY(row.positive)],[cell.x+.30,cell.y+.26]],cell.color,1.1)),
    L([[gate,.115],[gate,.68]],gold,2.3),
   ],
   dots:[
    title(-.84,.77,'Score rails · positive above negative'),title(-.84,-.015,'Prediction × actual label',violet),
    D(gate,.60,4.5,gold),
    ...rows.map(row=>D(scoreX(row.score),specimenY(row.positive),row.score>=threshold?5:3.3,row.positive?teal:coral)),
    ...panels.map(({x,y,label,color},i)=>title(x+.065,y+.10,label+'  '+counts[i],color)),
   ],
   handles:[{label:'the score gate',at:[gate,.64],parameter:0,min:[scoreX(-.05),.64],max:[scoreX(1.05),.64]}],
   metrics:[M('True positives',counts[0]),M('False positives',counts[1]),M('True negatives',counts[2]),M('False negatives',counts[3]),M('Cutoff',threshold)],
   data:[
    {label:'Positive examples by score',points:rows.filter(row=>row.positive).map((row,i)=>[i+1,row.score])},
    {label:'Negative examples by score',points:rows.filter(row=>!row.positive).map((row,i)=>[i+1,row.score])},
    {label:'Cell counts in TP, FP, TN, FN order',points:counts.map((n,i)=>[i+1,n])},
   ],
  };
 }));

const rankedX=(progress:number)=>-.79+1.58*progress;
const rocPoint=(fpr:number,tpr:number):Point=>[-.79+1.49*fpr,-.54+1.18*tpr];
lab(aiScoreDiagnostics,'ROC curve construction',model([
 P('Sweep from high scores',0,110,1,44,'%'),select('Score fixture',names,2)
],String.raw`\mathrm{TPR}=\frac{TP}{TP+FN},\qquad \mathrm{FPR}=\frac{FP}{FP+TN}`,
 'Slide the gate along the ranked score strip, with high scores on the left. Passing a positive contributes vertical movement, while passing a negative contributes horizontal movement. Tied examples enter together. The diagonal is a reference and trapezoids give half credit to positive-negative ties.',
 ([step,mode])=>{
  const rows=datasets[mode],runs=rocRuns(rows),threshold=(105-step)/100;
  const rates=diagnosticRates(thresholdOutcomes(rows,threshold));
  const known=runs.filter(row=>row.threshold>=threshold);
  const trace=(run:ReturnType<typeof rocRuns>)=>run.map(row=>rocPoint(row.fpr,row.tpr));
  const gateX=rankedX(step/110);
  return {
   lines:[
    card(-.79,-.54,1.49,1.18,grid,'#14213a'),
    ...[.25,.5,.75].flatMap(p=>[L([rocPoint(p,0),rocPoint(p,1)],grid,1),L([rocPoint(0,p),rocPoint(1,p)],grid,1)]),
    L([rocPoint(0,0),rocPoint(1,1)],muted,1.5),
    L(trace(runs),grid,3.6),L(trace(known),cyan,3.8),
    rail(-.79,-.78,1.58),
    L([[gateX,-.86],[gateX,-.66]],gold,2),
   ],
   dots:[
    title(-.79,.77,'ROC · positive capture vs false alerts'),title(-.77,-.63,'False-positive rate →',muted),
    D(...rocPoint(rates.fpr,rates.tpr),7,gold),
    title(-.81,-.90,'High score',muted),title(.36,-.90,'Low score',muted),
    ...rows.map(row=>D(rankedX((1-row.score+.05)/1.10),-.78+(row.positive?.035:-.035),4.4,row.positive?teal:coral)),
   ],
   handles:[{label:'the ranked threshold gate',at:[gateX,-.78],parameter:0,min:[rankedX(0),-.78],max:[rankedX(1),-.78]}],
   metrics:[M('Area under ROC',rocArea(runs)),M('True-positive rate',rates.tpr),M('False-positive rate',rates.fpr),M('Score threshold',threshold)],
   data:[{label:'ROC: false-positive rate, true-positive rate',points:runs.map(({fpr,tpr})=>[fpr,tpr])}],
  };
 }));

lab(aiScoreDiagnostics,'Precision–recall tradeoff',model([
 cutoffParam,P('Positive prevalence',5,90,1,20,'%'),select('Score fixture',names)
],String.raw`\mathrm{Precision}=\frac{\pi\,\mathrm{TPR}}{\pi\,\mathrm{TPR}+(1-\pi)\,\mathrm{FPR}}`,
 'Hold the positive and negative score distributions fixed. Move the prevalence lever to see how the share of relevant items in the selected set changes. The paired bars separate the current precision from recall. Precision is undefined when the cutoff selects nothing.',
 ([cutoff,percent,mode])=>{
  const rows=datasets[mode],prevalence=percent/100,runs=rocRuns(rows);
  const selected=diagnosticRates(thresholdOutcomes(rows,cutoff));
  const precision=forecastPrecision(selected.tpr,selected.fpr,prevalence);
  const project=(r:number,p:number):Point=>[-.81+r*.97,-.55+p*1.15];
  const weighted=(p:number)=>runs.flatMap(({tpr,fpr})=>{
   const score=forecastPrecision(tpr,fpr,p);
   return score===null?[]:[[tpr,score] as Point];
  });
  const activeCurve=weighted(prevalence),reference=weighted(.50);
  const prevalenceHandle=.29+(percent-5)/85*.55;
  const cutoffHandle=.29+(cutoff+.05)/1.10*.55;
  return {
   lines:[
    card(-.81,-.55,.97,1.15,grid,'#14213a'),
    ...[.25,.5,.75].map(p=>L([project(0,p),project(1,p)],grid,1)),
    L([project(0,prevalence),project(1,prevalence)],teal,1.3),
    L(reference.map(([r,p])=>project(r,p)),muted,2),
    L(activeCurve.map(([r,p])=>project(r,p)),highlight,3.2),
    ...meter(.32,.32,.50,precision??0,highlight),
    ...meter(.32,.055,.50,selected.tpr,teal),
    rail(.29,-.28,.55),rail(.29,-.55,.55),
   ],
   dots:[
    title(-.81,.74,'Precision vs recall'),title(-.81,-.70,'Recall →',muted),
    title(.30,.48,'Precision',highlight),title(.30,.20,'Recall',teal),
    title(.30,-.16,'Threshold',gold),title(.30,-.43,'Prevalence',cyan),
    title(-.81,-.83,'Gray · 50% prevalence',muted),
    ...(precision===null?[]:[D(...project(selected.tpr,precision),6,gold)]),
   ],
   handles:[
    {label:'the threshold control',at:[cutoffHandle,-.28],parameter:0,min:[.29,-.28],max:[.84,-.28]},
    {label:'the prevalence control',at:[prevalenceHandle,-.55],parameter:1,min:[.29,-.55],max:[.84,-.55]},
   ],
   metrics:[M('Recall',selected.tpr),precision===null?['Precision','Undefined · no predictions selected']:M('Precision',precision),M('Prevalence',percent,'%')],
   data:[
    {label:'Recall and precision at selected prevalence',points:activeCurve},
    {label:'Recall and precision at 50% prevalence',points:reference},
   ],
  };
 }));


export function expectedConfusion(tpr:number,fpr:number,positiveShare:number,total=1000):Outcome{
 return [total*positiveShare*tpr,total*(1-positiveShare)*fpr,total*(1-positiveShare)*(1-fpr),total*positiveShare*(1-tpr)];
}

lab(aiScoreDiagnostics,'Class imbalance thresholds',model([
 P('Positive prevalence',1,70,1,8,'%'),cutoffParam,select('Score fixture',names)
],String.raw`\mathbb E[TP]=N\pi\,\mathrm{TPR},\qquad\mathbb E[FP]=N(1-\pi)\,\mathrm{FPR}`,
 'Slide the prevalence lever without changing either score distribution. The 1,000-record mosaic resizes each outcome using the same rates at the chosen threshold. Fractional cells represent expected counts. When positives are rare, a modest false-positive rate can still create many false alerts.',
 ([percent,cutoff,mode])=>{
  const {tpr,fpr}=diagnosticRates(thresholdOutcomes(datasets[mode],cutoff));
  const counts=expectedConfusion(tpr,fpr,percent/100),palette=[teal,coral,'#779dd4',gold];
  const width=1.50/40,height=.88/25;
  let cursor=0;
  const strips=counts.flatMap((count,outcome)=>{
   const end=cursor+count,firstRow=Math.floor(cursor/40),lastRow=Math.ceil(end/40)-1;
   const output=[];
   for(let row=firstRow;row<=lastRow;row++){
    const startInRow=Math.max(0,cursor-row*40),endInRow=Math.min(40,end-row*40);
    if(endInRow>startInRow)output.push(card(-.80+width*startInRow,.62-height*(row+1),width*(endInRow-startInRow),height,palette[outcome],palette[outcome]));
   }
   cursor=end;
   return output;
  });
  const pX=-.76+.68*(percent-1)/69,tX=.10+.61*(cutoff+.05)/1.10;
  return {
   lines:[
    card(-.80,-.26,1.50,.88,grid,'#15213a'),...strips,
    ...Array.from({length:41},(_,i)=>L([[-.80+i*width,-.26],[-.80+i*width,.62]],'#10172855',.65)),
    ...Array.from({length:26},(_,i)=>L([[-.80,-.26+i*height],[.70,-.26+i*height]],'#10172855',.65)),
    rail(-.76,-.72,.68),rail(.10,-.72,.61),
   ],
   dots:[
    title(-.80,.76,'Expected outcomes in 1,000 records'),
    ...['TP','FP','TN','FN'].map((label,i)=>title(-.79+i*.39,-.39,label,palette[i])),
    title(-.77,-.61,'Prevalence',cyan),title(.09,-.61,'Threshold',gold),
   ],
   handles:[
    {label:'the prevalence lever',at:[pX,-.72],parameter:0,min:[-.76,-.72],max:[-.08,-.72]},
    {label:'the outcome cutoff',at:[tX,-.72],parameter:1,min:[.10,-.72],max:[.71,-.72]},
   ],
   metrics:[M('Expected true positives',counts[0]),M('Expected false positives',counts[1]),M('False-positive rate',fpr),M('True-positive rate',tpr)],
   data:[{label:'Expected count in TP, FP, TN, FN order',points:counts.map((n,i)=>[i+1,n])}],
  };
 }));

const calibrationRows=[1,3,5,7,9].flatMap((hits,i)=>
 Array.from({length:10},(_,j)=>({p:hits/10,positive:j<hits,group:i})));
function warpProbability(p:number,temperature:number){
 return 1/(1+Math.exp(-Math.log(p/(1-p))/temperature));
}
export function reliabilityBins(rows:{p:number;positive:boolean}[],temperature:number,count:number){
 const bins=Array.from({length:count},()=>({n:0,positive:0,total:0}));
 for(const row of rows){
  const p=warpProbability(row.p,temperature),i=Math.min(count-1,Math.floor(p*count));
  bins[i].n++;
  bins[i].positive+=Number(row.positive);
  bins[i].total+=p;
 }
 return bins.map(bin=>({...bin,x:bin.n?bin.total/bin.n:0,y:bin.n?bin.positive/bin.n:0}));
}
lab(aiScoreDiagnostics,'Calibration diagrams',model([
 P('Prediction temperature',.45,2.8,.05,1.65),P('Reliability bins',3,10,1,5),select('Inspection group',['Original 10%','Original 30%','Original 50%','Original 70%','Original 90%'],3)
],String.raw`\widehat p_T=\sigma(\operatorname{logit}(\widehat p)/T)`,
 'Soften or sharpen a fixed set of probabilities while preserving their rank. The current model markers compare each occupied bin’s average prediction with the observed positive fraction. The inspection card fixes a group’s true labels while its probabilities change.',
 ([temperature,count,focus])=>{
  const reference=reliabilityBins(calibrationRows,1,count);
  const bins=reliabilityBins(calibrationRows,temperature,count);
  const project=(x:number,y:number):Point=>[-.81+x*1.12,-.50+y*1.12];
  const focal=calibrationRows.filter(x=>x.group===focus);
  const temperatureX=.42+.38*(temperature-.45)/2.35;
  const transforms=focal.map(x=>warpProbability(x.p,temperature));
  const avg=transforms.reduce((sum,v)=>sum+v,0)/transforms.length;
  const brier=calibrationRows.reduce((sum,row)=>sum+(warpProbability(row.p,temperature)-Number(row.positive))**2,0)/calibrationRows.length;
  return {
   lines:[
    card(-.81,-.50,1.12,1.12,grid,'#15213b'),
    ...[.25,.5,.75].flatMap(p=>[L([project(p,0),project(p,1)],grid,1),L([project(0,p),project(1,p)],grid,1)]),
    L([project(0,0),project(1,1)],muted,1.5),
    ...bins.flatMap(bin=>bin.n?[L([project(bin.x,bin.x),project(bin.x,bin.y)],gold,2)]:[]),
    card(.40,-.33,.43,.95,grid,'#17243e'),rail(.42,-.59,.38),
    ...meter(.45,-.19,.33,avg,highlight),
   ],
   dots:[
    title(-.80,.75,'Reliability · observed vs predicted'),title(-.80,-.66,'Average prediction →',muted),
    title(.43,.53,'Fixed labels',cyan),title(.45,-.055,'Mean score',highlight),title(.42,-.49,'Temperature',gold),
    ...reference.flatMap(bin=>bin.n?[D(...project(bin.x,bin.y),3.6,muted)]:[]),
    ...bins.flatMap(bin=>bin.n?[D(...project(bin.x,bin.y),3.4+Math.sqrt(bin.n),gold)]:[]),
    ...focal.map((row,i)=>D(.47+(i%2)*.13,.39-Math.floor(i/2)*.083,4,row.positive?teal:coral)),
   ],
   handles:[{label:'the temperature control',at:[temperatureX,-.59],parameter:0,min:[.42,-.59],max:[.80,-.59]}],
   metrics:[M('Observed fraction in selected group',focal.filter(x=>x.positive).length/10),M('Average prediction in selected group',avg),M('Brier score',brier),M('Occupied bins',bins.filter(bin=>bin.n).length)],
   data:[
    {label:'Mean predicted probability, observed positive fraction',points:bins.flatMap(bin=>bin.n?[[bin.x,bin.y] as Point]:[])},
    {label:'Bin index, number of observations',points:bins.map((bin,i)=>[i+1,bin.n])},
   ],
  };
 }));


