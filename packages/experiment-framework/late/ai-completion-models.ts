import {D,L,M,P,cyan,gold,lab,model,select,violet,white,type Bank,type Point} from '../combined/tools';

export const aiCompletionModels:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(aiCompletionModels,name,model(...args));
const panel='#233451', muted='#607794', mint='#71dec0';
const clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
const avg=(x:number[])=>x.reduce((s,v)=>s+v,0)/Math.max(1,x.length);
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const path=(n:number,f:(s:number)=>Point):Point[]=>seq(n+1).map(i=>f(i/n));
const rectangle=(x:number,y:number,w:number,h:number,fill:string)=>({...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],fill,1),fill});
const label=(x:number,y:number,s:string,c=white)=>D(x,y,1,c,s);
const ramp=(v:number,c=0)=>{
 const t=clamp(v,0,1),end=c===0?[83,216,212]:c===1?[191,143,244]:[255,183,109];
 return `rgb(${end.map((e,i)=>Math.round([22,34,57][i]+t*(e-[22,34,57][i]))).join(',')})`;
};
const rail=(label:string,parameter:number,value:number,lo:number,hi:number,y=-.81)=>({
 label,parameter,at:[-.76+1.52*(value-lo)/(hi-lo),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const trace=(h:ReturnType<typeof rail>)=>L([h.min,h.max],muted,1.3);
const random=(key:number)=>{const h=Math.sin(key*127.109+17.83)*43758.5453;return h-Math.floor(h);};

const cvSamples=seq(20).map(i=>({x:(i+.5)/20,y:.22+.59*(i+.5)/20+.17*Math.sin(i*1.16)}));
export function foldModel(k:number,offset:number){
 const foldIds=seq(20).map(i=>((i*7+offset)%20)%k);
 return seq(k).map(f=>{
  const train=cvSamples.filter((_,i)=>foldIds[i]!==f),test=cvSamples.filter((_,i)=>foldIds[i]===f);
  const x=avg(train.map(p=>p.x)),y=avg(train.map(p=>p.y));
  const slope=train.reduce((s,p)=>s+(p.x-x)*(p.y-y),0)/train.reduce((s,p)=>s+(p.x-x)**2,0);
  const predict=(p:number)=>y+slope*(p-x);
  return {foldIds,predict,train,test,mse:avg(test.map(p=>(p.y-predict(p.x))**2))};
 });
}
add('K-fold cross-validation',[
 P('Number of folds',2,10,1,5),P('Holdout position',0,100,1,32,'%'),P('Assignment rotation',0,19,1,0)
],String.raw`\operatorname{CV}=K^{-1}\sum_k |F_k|^{-1}\sum_{i\in F_k}(y_i-\hat f_{-k}(x_i))^2`,
 'Rotate the held-out fold around an indexed sample ring. The line is fitted anew on the cyan points. Gold points are used only to score that fold. The score rail compares errors across all folds.',
 ([k,position,offset])=>{
  const folds=foldModel(k,offset),i=Math.round(position*(k-1)/100),f=folds[i],project=(x:number,y:number):Point=>[.05+.79*x,-.50+1.15*y];
  const ring=(j:number):Point=>[-.48+.29*Math.cos(j*Math.PI/10),.17+.40*Math.sin(j*Math.PI/10)];
  const h=rail('holdout position',1,position,0,100);
  return {lines:[L(path(60,t=>ring(t*20)),muted),rectangle(.02,-.54,.86,1.24,panel),L([project(0,f.predict(0)),project(1,f.predict(1))],violet,2.4),
    ...folds.map((p,j)=>L([[-.76+j*.073,-.62],[-.76+j*.073,-.62+Math.min(.35,p.mse*9)]],j===i?gold:cyan,4)),trace(h)],
   dots:[...cvSamples.flatMap((p,j)=>[D(...ring(j),4,f.foldIds[j]===i?gold:cyan),D(...project(p.x,p.y),4,f.foldIds[j]===i?gold:cyan)]),
    label(-.82,.83,'Fold rotation'),label(.04,.83,'Refit and holdout'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Held-out fold',i+1),M('Training rows',f.train.length),M('Validation rows',f.test.length),M('Fold error',f.mse),M('Mean fold error',avg(folds.map(p=>p.mse)))],
   data:[{label:'Validation MSE by fold',points:folds.map((p,j)=>[j+1,p.mse])}]};
 });

const supports=[[-.62,0,1],[.62,0,-1],[-.02,.60,.82],[.08,-.53,-.66]];
const rbf=(x:number,y:number,s:number,n:number)=>supports.slice(0,n).map(([u,v,a])=>a*Math.exp(-((x-u)**2+(y-v)**2)/(2*s*s)));
add('Kernel decision functions',[
 P('Influence bandwidth',.12,.82,.01,.35),P('Query column',-.85,.85,.01,.22),P('Query height',-.72,.72,.01,.26),
 select('Support arrangement',['Mirrored pair','Four supports'],1)
],String.raw`f(q)=\sum_i a_i\exp(-\|q-s_i\|^2/(2\sigma^2))`,
 'Resize the radial influence of each support point, then drag the query across the color boundary. The bars show the signed terms whose sum defines the decision score. The mirrored pair makes cancellation visible.',
 ([spread,x,y,mode])=>{
  const n=mode?4:2,parts=rbf(x,y,spread,n),score=(x:number,y:number)=>rbf(x,y,spread,n).reduce((a,b)=>a+b,0),at=(x:number,y:number):Point=>[-.33+.61*x,.10+.84*y];
  const tiles=seq(24*23).map(i=>{
   const u=-.9+(i%24)*.075,v=-.77+Math.floor(i/24)*.067,w=score(u+.0375,v+.0335);
   return rectangle(...at(u,v),.046,.057,ramp(Math.abs(w)*.85,w>=0?0:1));
  });
  const h={label:'query column',parameter:1,at:at(x,y),min:at(-.85,y),max:at(.85,y)};
  return {lines:[...tiles,L([[.53,-.47],[.53,.59]],muted),
    ...parts.map((p,i)=>L([[.53,.50-i*.25],[.53+.32*p,.50-i*.25]],p>=0?mint:violet,6))],
   dots:[...supports.slice(0,n).map(([u,v,a])=>D(...at(u,v),6,a>0?mint:violet)),D(...h.at,5,gold),
    label(-.86,.83,'Signed kernel field'),label(.24,.83,'Each contribution')],
   handles:[h],metrics:[M('Decision score',score(x,y)),...parts.map((p,i)=>M('Support '+(i+1),p))],
   data:[{label:'Signed contribution by support',points:parts.map((p,i)=>[i+1,p])}]};
 });

function decodeShape(latent:number,twist:number){
 return seq(100).map(i=>{
  const x=(i%10+.5)/5-1,y=(Math.floor(i/10)+.5)/5-1,angle=latent*.74+twist*.36;
  const u=x*Math.cos(angle)+y*Math.sin(angle),v=-x*Math.sin(angle)+y*Math.cos(angle);
  const distance=Math.hypot(u*(1+latent*.48),v*(1-latent*.48));
  return Math.exp(-(((distance-(.49+.14*twist))/.16)**2));
 });
}

const parts=seq(2).map(k=>seq(36).map(i=>Math.exp(-((i%6-(k?4:1.1))**2+(Math.floor(i/6)-(k?1.1:4))**2)/3.2)));
const weights=[[.82,.14],[.45,.73],[.11,.87],[.68,.57]];
add('Nonnegative matrix factorization',[
 P('Target tile',1,4,1,2),P('Component A gain',0,1.2,.01,.45),P('Component B gain',0,1.2,.01,.52),
 select('Fourth view',['Signed residual','Target tile'])
],String.raw`X\approx WH,\qquad W,H\ge 0`,
 'Reconstruct a target tile by adjusting two fixed nonnegative components. Their weighted pixels add without cancellation. Choose another target to try a different combination. The model holds the basis fixed so the factor weights can be inspected directly.',
 ([i,a,b,mode])=>{
  const [u,v]=weights[i-1],target=parts[0].map((p,j)=>p*u+parts[1][j]*v),fit=parts[0].map((p,j)=>p*a+parts[1][j]*b),error=target.map((p,j)=>p-fit[j]);
  const tile=(data:number[],x:number,y:number,c:number,signed=false)=>data.map((q,j)=>rectangle(x+j%6*.107,y-Math.floor(j/6)*.083,.10,.076,ramp(signed?Math.abs(q):q,signed&&q<0?1:c)));
  const h=rail('component A gain',1,a,0,1.2);
  return {lines:[...tile(parts[0].map(q=>q*a),-.86,.55,0),...tile(parts[1].map(q=>q*b),.21,.55,1),...tile(fit,-.86,-.12,2),
    ...tile(mode?target:error,.21,-.12,0,!mode),trace(h)],
   dots:[label(-.86,.77,'Weighted A'),label(.21,.77,'Weighted B'),label(-.86,.05,'Reconstruction'),label(.21,.05,mode?'Target':'Signed residual'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Root mean squared reconstruction error',Math.sqrt(avg(error.map(q=>q*q)))),M('Target total intensity',target.reduce((s,v)=>s+v,0)),M('Fit total intensity',fit.reduce((s,v)=>s+v,0))],
   data:[{label:'Signed residual by pixel',points:error.map((q,i)=>[i,q])}]};
 });

const encoding=(p:number,base:number)=>seq(4).flatMap(i=>[Math.sin(p/base**(i/4)),Math.cos(p/base**(i/4))]);
add('Positional encoding waves',[
 P('Token position',0,36,1,13),P('Reference offset',-15,15,1,6),P('Frequency base',20,10000,10,1000)
],String.raw`\mathrm{PE}_{2i}(p)=\sin(p/B^{i/4}),\quad\mathrm{PE}_{2i+1}(p)=\cos(p/B^{i/4})`,
 'Move a shared cursor across four wavelength pairs. The bars encode the selected position. Move both positions together and watch their dot product stay fixed for the same offset.',
 ([p,delta,base])=>{
  const current=encoding(p,base),alternate=encoding(p+delta,base),at=(x:number,i:number,v:number):Point=>[-.79+1.18*x/36,.56-i*.32+.11*v];
  const h=rail('token position',0,p,0,36);
  return {lines:[...seq(4).flatMap(i=>[
    L([at(0,i,0),at(36,i,0)],muted),L(path(150,t=>at(36*t,i,Math.sin(36*t/base**(i/4)))),cyan,1.8),
    L(path(150,t=>at(36*t,i,Math.cos(36*t/base**(i/4)))),violet,1.5)]),
    L([at(p,0,1.28),at(p,3,-1.28)],gold,1.4),...current.map((v,i)=>rectangle(.48,.64-i*.149,.34,.11,ramp((v+1)/2,i%2))),trace(h)],
   dots:[label(-.82,.86,'Four sine and cosine pairs'),label(.46,.86,'Position code'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Position',p),M('Reference position',p+delta),M('Encoding dot product',current.reduce((s,v,i)=>s+v*alternate[i],0)),M('Squared encoding norm',current.reduce((s,v)=>s+v*v,0))],
   data:[{label:'Encoding by channel',points:current.map((v,i)=>[i,v])},{label:'Reference code by channel',points:alternate.map((v,i)=>[i,v])}]};
 });

const groupScores=[[.13,.24,.34,.44,.51,.56,.64,.73,.83,.95],[.08,.20,.31,.43,.53,.63,.72,.83,.88,.93]];
const groupTruth=[[false,false,false,false,false,false,true,true,true,true],[true,false,true,false,true,true,true,true,true,true]];
add('Fairness across groups in toy data',[
 P('Group A cutoff',0,1,.01,.60),P('Group B cutoff',0,1,.01,.68),select('Compare',['Selections and true positives','True and false positives'])
],String.raw`s_g=P(\hat Y=1\mid G=g),\quad \mathrm{TPR}_g=P(\hat Y=1\mid Y=1,G=g)`,
 'Drag the two cutoffs independently on synthetic score rows. Compare fractions selected with fractions of actual positives selected. Equal selection rates can coexist with different true-positive rates.',
 ([a,b,mode])=>{
  const at=(x:number,i:number):Point=>[-.72+1.42*x,.52-i*.54],cut=[a,b],h=cut.map((v,i)=>({label:'group '+(i?'B':'A')+' cutoff',parameter:i,at:at(v,i),min:at(0,i),max:at(1,i)}));
  const result=groupScores.map((values,i)=>{
   const p=groupTruth[i].filter(Boolean).length,s=values.filter(v=>v>=cut[i]).length,t=values.filter((v,j)=>v>=cut[i]&&groupTruth[i][j]).length;
   return {selected:s/values.length,tpr:t/p,fpr:(s-t)/(values.length-p)};
  });
  return {lines:[...h.map(trace),...result.flatMap((r,i)=>{
    const y=.31-i*.54;return [L([[-.67,y],[-.67+1.32*(mode?r.tpr:r.selected),y]],cyan,7),
     L([[-.67,y-.13],[-.67+1.32*(mode?r.fpr:r.tpr),y-.13]],violet,7)];
   })],
   dots:[...groupScores.flatMap((s,i)=>s.map((v,j)=>D(...at(v,i),groupTruth[i][j]?6:3,v>=cut[i]?mint:muted))),
    ...h.map(q=>D(...q.at,5,gold)),label(-.77,.83,'Group A'),label(-.77,.06,'Group B'),
    label(-.69,-.69,mode?'True positive / false positive rate':'Selected fraction / true positive rate')],
   handles:h,metrics:result.flatMap((r,i)=>[M('Group '+(i?'B':'A')+' selected',100*r.selected,'%'),M('Group '+(i?'B':'A')+' true-positive rate',100*r.tpr,'%'),M('Group '+(i?'B':'A')+' false-positive rate',100*r.fpr,'%')]),
   data:[{label:'Selection rate by group',points:result.map((r,i)=>[i+1,r.selected])},{label:'True positive rate by group',points:result.map((r,i)=>[i+1,r.tpr])}]};
 });

add('Reward shaping pitfalls',[
 P('Bonus per loop move',0,2,.02,.85),P('Discount',.20,.99,.01,.78),P('Evaluation horizon',3,30,1,10)
],String.raw`G=\sum_{t=0}^{H-1}\gamma^t(r_t+b_t)`,
 'Compare a route that reaches the goal after three moves with a circuit that receives a bonus every move. Turn up the bonus until the modified objective prefers looping. The original task ledger still gives only the goal route a reward.',
 ([bonus,gamma,n],time)=>{
  const goal=gamma**2,loop=bonus*(1-gamma**n)/(1-gamma),track:Point[]=[[-.72,.33],[-.18,.33],[.29,.33],[.70,.33]];
  const circuit:Point[]=[[-.72,-.18],[-.20,-.18],[-.20,-.53],[-.72,-.53],[-.72,-.18]];
  const h=rail('bonus per loop move',0,bonus,0,2),m=1.27/Math.max(1,goal,loop);
  return {lines:[L(track,cyan,4),L(circuit,violet,4),L([[-.66,.66],[-.66+goal*m,.66]],cyan,7),L([[-.66,.51],[-.66+loop*m,.51]],violet,7),trace(h)],
   dots:[...track.map((p,i)=>D(...p,i===3?7:4,cyan)),...circuit.slice(0,4).map(p=>D(...p,4,violet)),
    D(...circuit[Math.floor(time*2)%4],7,gold),D(...h.at,5,gold),label(.44,.18,'Goal +1',cyan),label(-.77,-.63,'Repeatable bonus',violet),label(-.79,.85,'Modified reward ledger')],
   handles:[h],metrics:[M('Original goal return',goal),M('Original loop return',0),M('Shaped goal return',goal),M('Shaped loop return',loop),['Preferred by modified reward',loop>goal?'Loop':'Goal']],
   data:[{label:'Discounted bonus per loop move',points:seq(n).map(i=>[i+1,bonus*gamma**i])}]};
 });

export function lossSurface(x:number,y:number,tilt:number){
 return .82*(x*x-.54)**2+1.40*(y-.28*x)**2+tilt*x+.25;
}
export function lossDescent(x:number,y:number,tilt:number,rate:number,steps:number):Point[]{
 const track:Point[]=[[x,y]];
 for(let i=0;i<steps;i++){
  const v=y-.28*x,dx=3.28*x*(x*x-.54)-.784*v+tilt,dy=2.8*v;
  x=clamp(x-rate*dx,-1.2,1.2);y=clamp(y-rate*dy,-1.2,1.2);track.push([x,y]);
 }
 return track;
}
add('Loss surfaces',[
 P('Initial x',-1.2,1.2,.01,.76),P('Initial y',-1.2,1.2,.01,.96),P('Landscape tilt',-.30,.30,.01,.12),
 P('Learning rate',.02,.67,.01,.19),P('Gradient steps',0,26,1,13)
],String.raw`L(x,y)=.82(x^2-.54)^2+1.4(y-.28x)^2+tx+.25`,
 'Drag the start point into either basin, then change the learning rate and number of gradient steps. Contour bands show the objective and the trail shows each projected gradient update. The 3D view uses the same surface and steps.',
 ([x,y,tilt,rate,steps])=>{
  const at=(u:number,v:number):Point=>[-.16+u*.54,.08+v*.58],track=lossDescent(x,y,tilt,rate,steps);
  const tiles=seq(38*38).map(i=>{
   const u=-1.2+i%38*2.4/38,v=-1.2+Math.floor(i/38)*2.4/38,f=lossSurface(u,v,tilt);
   return rectangle(...at(u,v),1.30/38,1.40/38,ramp(Math.min(.85,Math.floor(Math.sqrt(f)*7)/14+.08)));
  });
  const h={label:'initial x',parameter:0,at:at(x,y),min:at(-1.2,y),max:at(1.2,y)},end=track.at(-1)!;
  return {lines:[...tiles,L(track.map(p=>at(...p)),gold,2.6)],
   dots:[...track.map((p,i)=>D(...at(...p),i===0||i===steps?5:2,i===0?white:gold)),label(-.81,.88,'Loss bands and gradient path')],
   handles:[h],metrics:[M('Initial loss',lossSurface(x,y,tilt)),M('Current loss',lossSurface(...end,tilt)),M('Final x',end[0]),M('Final y',end[1])],
   data:[{label:'Loss at gradient step',points:track.map((p,i)=>[i,lossSurface(...p,tilt)])}]};
 });

const observations=[.08,.14,.21,.26,.34,.38,.47,.49,.53,.58,.63,.70,.74,.86,1.02,1.27];
add('Quantile regression',[
 P('Quantile',.05,.95,.01,.72),P('Observation probe',1,16,1,13),P('Prediction offset',-.32,.32,.01,.04)
],String.raw`\rho_\tau(u)=u(\tau-\mathbf{1}_{u<0}),\quad u=y-\hat y`,
 'Slide the quantile through ordered observations and then move the prediction away from a minimizing quantile. The loss tent and selected residual show how overprediction and underprediction get different weights.',
 ([q,i,offset])=>{
  const v=observations[Math.ceil(q*observations.length)-1]+offset,actual=observations[i-1];
  const loss=(u:number)=>u*(q-(u<0?1:0)),f=(p:number)=>avg(observations.map(y=>loss(y-p))),x=(p:number)=>-.73+.88*p;
  const h=rail('quantile',0,q,.05,.95);
  return {lines:[L([[-.80,.47],[.80,.47]],muted),L([[x(v),.15],[x(v),.60]],gold,2.0),L([[x(v),.27],[x(actual),.27]],violet,2.6),
    L(path(80,u=>[x(u*1.60-.14),-.63+f(u*1.60-.14)*1.02]),cyan,2.8),trace(h)],
   dots:[...observations.map((p,j)=>D(x(p),.47+(j%2?.09:0),j===i-1?7:4,p>=v?violet:cyan)),D(x(v),-.63+f(v)*1.02,5,gold),D(...h.at,5,gold),
    label(-.79,.83,'Ordered observations'),label(-.79,.06,'Mean pinball loss',cyan)],
   handles:[h],metrics:[M('Selected prediction',v),M('Observation residual',actual-v),M('Observation pinball loss',loss(actual-v)),M('Mean pinball loss',f(v))],
   data:[{label:'Mean loss by proposed prediction',points:path(80,u=>[u*1.60-.14,f(u*1.60-.14)])}]};
 });

add('Anomaly scores',[
 P('Probe x',-1.6,1.6,.01,1.11),P('Probe y',-1.2,1.2,.01,.25),P('Covariance angle',-90,90,1,30,'°'),
 P('Major axis scale',.60,1.5,.01,1.12),P('Minor axis scale',.26,.90,.01,.42)
],String.raw`d_M(q)=\sqrt{q^\top\Sigma^{-1}q}`,
 'Move a probe through the covariance ellipse. Rotate the reference covariance to see why the same raw distance can have a different normalized score. The circular and elliptical guides use one unit of their own distance.',
 ([x,y,angle,a,b])=>{
  const theta=angle*Math.PI/180,c=Math.cos(theta),s=Math.sin(theta),at=(u:number,v:number):Point=>[u*.49,v*.50+.08];
  const major=x*c+y*s,minor=-x*s+y*c,h={label:'probe x',parameter:0,at:at(x,y),min:at(-1.6,y),max:at(1.6,y)};
  const sample=seq(42).map(i=>{const h=Math.sqrt(random(i+440))*1.35,t=i*2.39996;return at(h*(a*c*Math.cos(t)-b*s*Math.sin(t)),h*(a*s*Math.cos(t)+b*c*Math.sin(t)));});
  return {lines:[L(path(84,u=>at(Math.cos(6.283*u),Math.sin(6.283*u))),violet,1.6),
    L(path(84,u=>at(a*c*Math.cos(6.283*u)-b*s*Math.sin(6.283*u),a*s*Math.cos(6.283*u)+b*c*Math.sin(6.283*u))),cyan,2.7),
    L([at(0,0),h.at],gold,1.8)],
   dots:[...sample.map(p=>D(...p,2,muted)),D(...h.at,6,gold),label(-.83,.83,'Covariance score = 1',cyan),label(.31,.83,'Raw score = 1',violet)],
   handles:[h],metrics:[M('Raw distance',Math.hypot(x,y)),M('Mahalanobis distance',Math.hypot(major/a,minor/b))],
   data:[{label:'Distance components in principal directions',points:[[1,major/a],[2,minor/b]]}]};
 });

const corpora=[['abab','aba','bab','abba'],['low','lower','lower','lowest'],['mint','mini','mint','mind']];
function merges(words:string[],steps:number){
 let rows=words.map(w=>Array.from(w));
 const history:{pair:string;count:number}[]=[];
 for(let s=0;s<steps;s++){
  const count=new Map<string,number>();
  for(const row of rows)for(let j=0;j<row.length-1;j++){
   const key=row[j]+' '+row[j+1];count.set(key,(count.get(key)??0)+1);
  }
  const candidate=[...count].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0];if(!candidate)break;
  const [pair,freq]=candidate,[a,b]=pair.split(' ');history.push({pair,count:freq});
  rows=rows.map(row=>{
   const next:string[]=[];
   for(let i=0;i<row.length;i++)if(row[i]===a&&row[i+1]===b){next.push(a+b);i++;}else next.push(row[i]);
   return next;
  });
 }
 return {rows,history};
}
add('Tokenization by byte-pair merges',[
 P('Merge steps',0,9,1,1),select('Corpus',['Alternating letters','Low family','Mint family'])
],String.raw`(a,b)^*=\arg\max_{(a,b)}\sum_w\#_w(a,b)`,
 'Step through the most frequent adjacent-pair merges. Compare the updated token rows with the merge ledger. Frequency ties use lexicographic order. Pairs never cross word boundaries, and each pass replaces nonoverlapping occurrences.',
 ([steps,corpus])=>{
  const {rows,history}=merges(corpora[corpus],steps),last=history.at(-1),h=rail('merge steps',0,steps,0,9);
  const cards=rows.flatMap((r,i)=>r.map((token,j)=>({token,x:-.84+j*.205,y:.50-i*.28})));
  return {lines:[...cards.map(({token,x,y})=>rectangle(x,y,.187,.18,token.length>1?'#53446e':panel)),
    ...history.slice(-3).map(({count},i)=>L([[.40,.36-i*.22],[.40+Math.min(count*.062,.45),.36-i*.22]],violet,6)),trace(h)],
   dots:[...cards.map(({token,x,y})=>label(x+.020,y+.047,token,token.length>1?gold:white)),
    ...history.slice(-3).map(({pair},i)=>label(.40,.43-i*.22,pair)),label(-.84,.87,'Word token rows'),label(.38,.87,'Recent merge counts'),D(...h.at,5,gold)],
   handles:[h],metrics:[['Latest merge',last?.pair??'None'],M('Pair occurrences before merge',last?.count??0),M('Current tokens',rows.flat().length),M('Distinct current tokens',new Set(rows.flat()).size)],
   data:[{label:'Frequency of selected pair by merge step',points:history.length?history.map((q,i)=>[i+1,q.count]):[[0,0]]}]};
 });

add('Counterfactual perturbations',[
 P('Observed x',-.65,.95,.01,.10),P('Observed y',-.65,.95,.01,.08),P('Decision threshold',.1,1.3,.01,.87),
 select('Allowed movement',['Both coordinates','Freeze x','Freeze y'])
],String.raw`\min_\delta \|\delta\|_2\quad\text{subject to }x+y+\delta_x+\delta_y\ge c`,
 'Drag a synthetic point and find the closest coordinate change that reaches the boundary. Freeze one feature to constrain the feasible direction. This geometric counterfactual reports a model change under those constraints.',
 ([x,y,threshold,mode])=>{
  const gap=Math.max(0,threshold-x-y),u=x+(mode===1?0:mode===2?gap:gap/2),v=y+(mode===2?0:mode===1?gap:gap/2);
  const at=(a:number,b:number):Point=>[-.31+.39*a,-.09+.39*b],h={label:'observed x',parameter:0,at:at(x,y),min:at(-.65,y),max:at(.95,y)};
  const distance=Math.hypot(u-x,v-y);
  return {lines:[rectangle(-.79,-.59,1.68,1.24,panel),L([at(-.70,threshold+.70),at(1.95,threshold-1.95)],cyan,2.4),
    ...[.3,.6,.9].map(r=>L(path(65,t=>at(x+r*Math.cos(t*6.283),y+r*Math.sin(t*6.283))),muted)),
    ...(mode===1?[L([at(x,-1.2),at(x,1.9)],violet)]:mode===2?[L([at(-1.2,y),at(1.9,y)],violet)]:[]),L([h.at,at(u,v)],gold,2.7)],
   dots:[D(...h.at,5,white),D(...at(u,v),6,gold),label(-.80,.85,'Cost contours and feasible edit'),label(.26,.60,'Decision line',cyan)],
   handles:[h],metrics:[M('Original decision score',x+y),M('Counterfactual x',u),M('Counterfactual y',v),M('Minimum feasible distance',distance)],
   data:[{label:'Original and counterfactual coordinates',points:[[x,y],[u,v]]}]};
 });
add('Autoencoder latent interpolation',[
 P('Interpolation phase',0,1,.01,.42),P('Anchor A',-1,1,.01,-.83),P('Anchor B',-1,1,.01,.86),P('Decoder bend',-.8,.8,.01,.34)
],String.raw`z_u=(1-u)z_A+uz_B,\quad \hat x_u=D(z_u)`,
 'Move along the latent path and compare decoding that point with a direct pixel blend. The example uses a handcrafted shape decoder to isolate the interpolation effect. At either endpoint both routes produce the same image.',
 ([u,a,b,bend])=>{
  const z=a*(1-u)+b*u,from=decodeShape(a,bend),to=decodeShape(b,bend),decoded=decodeShape(z,bend),blend=from.map((v,i)=>v*(1-u)+to[i]*u);
  const tiles=(v:number[],x:number,y:number,s:number,c:number)=>v.map((p,i)=>rectangle(x+i%10*s,y-Math.floor(i/10)*s,s*.97,s*.98,ramp(p,c)));
  const h=rail('interpolation phase',0,u,0,1),difference=avg(decoded.map((v,i)=>Math.abs(v-blend[i])));
  return {lines:[...tiles(from,-.84,.50,.045,0),...tiles(to,.40,.50,.045,0),...tiles(decoded,-.25,.54,.05,1),
    ...tiles(blend,-.25,-.10,.05,2),L([[-.58,-.60],[.58,-.60]],muted),trace(h)],
   dots:[D(-.58,-.60,4,cyan),D(.58,-.60,4,cyan),D(-.58+1.16*u,-.60,6,gold),D(...h.at,5,gold),
    label(-.84,.75,'Anchor A'),label(.40,.75,'Anchor B'),label(-.25,.75,'Decode'),label(.32,-.25,'Pixel blend')],
   handles:[h],metrics:[M('Interpolated latent coordinate',z),M('Mean image discrepancy',difference)],
   data:[{label:'Decoded pixel',points:decoded.map((p,i)=>[i,p])},{label:'Blended pixel',points:blend.map((p,i)=>[i,p])}]};
 });

const image=(pattern:number)=>seq(64).map(i=>pattern===1?.55:clamp(.13+.75*Math.exp(-((i%8-4)**2+(Math.floor(i/8)-3)**2)/8)+((i%8+Math.floor(i/8))%3)*.08,0,1));
add('Vision transformer patch embedding',[
 P('Selected patch',1,16,1,7),select('Patch side',['2 × 2','4 × 4']),select('Image',['Soft texture','Constant intensity']),P('Position term strength',0,1,.01,.45)
],String.raw`e_p=W\operatorname{vec}(I_p)+\alpha p_p`,
 'Select a patch and trace its pixels into a flattened vector, a fixed linear projection, and the positional term. Switch to a constant image to compare content embeddings across patches.',
 ([index,patch,pattern,alpha])=>{
  const s=patch?4:2,n=8/s,j=Math.min(index-1,n*n-1),u=j%n,v=Math.floor(j/n),sample=image(pattern);
  const flat=seq(s*s).map(i=>sample[(v*s+Math.floor(i/s))*8+u*s+i%s]);
  const content=[avg(flat),avg(flat.map((q,i)=>q*(i%2?1:-1))),avg(flat.map((q,i)=>q*(i<flat.length/2?1:-1)))];
  const position=[Math.sin(j*.8),Math.cos(j*.8),Math.sin(j*.17)],out=content.map((q,i)=>q+alpha*position[i]);
  const orig=-.83,top=.54,step=.093,x=orig+u*s*step,y=top-v*s*step;
  const h=rail('selected patch',0,index,1,16);
  return {lines:[...sample.map((q,i)=>rectangle(orig+(i%8)*step,top-(Math.floor(i/8)+1)*step,step*.95,step*.95,ramp(q))),
    L([[x,y],[x+s*step,y],[x+s*step,y-s*step],[x,y-s*step],[x,y]],gold,2.7),
    ...flat.map((q,i)=>rectangle(.06+i%8*.089,.34-Math.floor(i/8)*.14,.079,.125,ramp(q))),
    ...out.flatMap((q,i)=>[L([[.43,-.07-i*.18],[.43+.33*content[i],-.07-i*.18]],violet,7),L([[.43+.33*content[i],-.07-i*.18],[.43+.33*q,-.07-i*.18]],gold,6)]),trace(h)],
   dots:[label(-.83,.81,'Patch grid'),label(.04,.81,'Flattened then projected'),label(.05,.06,'Content + position'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Patch count',n*n),M('Flattened length',flat.length),M('Selected patch',j+1),...out.map((q,i)=>M('Token channel '+(i+1),q))],
   data:[{label:'Flattened patch values',points:flat.map((q,i)=>[i,q])},{label:'Token channel',points:out.map((q,i)=>[i,q])}]};
 });

const source=seq(36).map(i=>.54*Math.sin(i*2.31)+.24*Math.cos(i*.66));
export function ksDistance(a:number[],b:number[]){
 const cdf=(t:number,x:number[])=>x.filter(v=>v<=t).length/x.length;
 return [...a,...b].sort((x,y)=>x-y).reduce((best,t)=>{
  const p=cdf(t,a),q=cdf(t,b),gap=Math.abs(p-q);return gap>best.gap?{gap,t,p,q}:best;
 },{gap:0,t:0,p:0,q:0});
}
add('Dataset shift metrics',[
 P('Target location shift',-1.6,1.6,.02,.30),P('Target spread scale',.35,1.8,.01,1.15),select('View',['Cumulative curves','Population histogram'])
],String.raw`D_{KS}=\sup_x|\widehat F_S(x)-\widehat F_T(x)|`,
 'Move the target distribution or change its spread. Compare the same fixed source sample with it. The gold marker in the cumulative view shows the location of the largest empirical CDF gap.',
 ([shift,scale,view])=>{
  const target=source.map(q=>q*scale+shift),stat=ksDistance(source,target),at=(x:number,y:number):Point=>[.25*x,-.60+1.20*y];
  const cdf=(v:number[])=>{const sorted=v.slice().sort((a,b)=>a-b);return [at(-3.2,0),...sorted.flatMap((q,i)=>[at(q,i/v.length),at(q,(i+1)/v.length)]),at(3.2,1)];};
  const histogram=(v:number[],channel:number)=>seq(20).map(i=>{const x=-3.2+i*.32,p=v.filter(q=>q>=x&&q<x+.32).length;return rectangle(x*.25+(channel?.038:0),-.60,.037,p*.073,channel?violet:cyan);});
  const h=rail('target location shift',0,shift,-1.6,1.6);
  return {lines:[rectangle(-.84,-.64,1.68,1.28,panel),...(view?[...histogram(source,0),...histogram(target,1)]:[L(cdf(source),cyan,2.5),L(cdf(target),violet,2.5),L([at(stat.t,stat.p),at(stat.t,stat.q)],gold,3.2)]),trace(h)],
   dots:[label(-.79,.82,'Fixed source',cyan),label(.19,.82,'Shifted target',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Kolmogorov–Smirnov gap',stat.gap),M('Largest gap location',stat.t),M('Mean shift',avg(target)-avg(source))],
   data:[{label:'Source CDF',points:source.slice().sort((a,b)=>a-b).map((q,i)=>[q,(i+1)/source.length])},
    {label:'Target CDF',points:target.slice().sort((a,b)=>a-b).map((q,i)=>[q,(i+1)/target.length])}]};
 });

add('Monte Carlo return estimator',[
 P('Complete episodes observed',1,48,1,19),P('Success probability',.05,.95,.01,.50),P('Seed',1,64,1,11),P('Discount',.25,1,.01,.85)
],String.raw`\hat V_N=N^{-1}\sum_{i=1}^N G_i,\quad G_i=\gamma^2 R_i`,
 'Reveal completed three-step episodes from the same start state. The first two rewards are zero and the final reward is two on success. Compare the sample mean with the exact expected return as more complete rolls become available.',
 ([n,p,seed,gamma])=>{
  const data=seq(n).map(i=>random(seed*200+i)<p?2*gamma*gamma:0),running=data.map((_,i)=>avg(data.slice(0,i+1))),exact=2*p*gamma*gamma;
  const at=(i:number,value:number):Point=>[-.81+1.60*i/47,-.42+.55*value];
  const h=rail('complete episodes observed',0,n,1,48);
  return {lines:[L([at(0,exact),at(47,exact)],gold,1.4),L(running.map((v,i)=>at(i,v)),cyan,2.7),
    ...data.map((v,i)=>rectangle(-.82+i%24*.067,-.50-Math.floor(i/24)*.112,.053,.08,v?mint:panel)),trace(h)],
   dots:[D(...at(n-1,running[n-1]),5,cyan),label(-.80,.83,'Running mean',cyan),label(.23,.83,'Exact expectation',gold),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Empirical return',running[n-1]),M('Exact expected return',exact),M('Absolute error',Math.abs(exact-running[n-1]))],
   data:[{label:'Observed return by episode',points:data.map((q,i)=>[i+1,q])},{label:'Running mean',points:running.map((q,i)=>[i+1,q])}]};
 });

function checkpointData(noise:number){
 return seq(34).map(i=>({train:.77*Math.exp(-i*.15)+.025,valid:.68*Math.exp(-i*.14)+.115+noise*(i/33)**2+.026*Math.sin(i*1.3)}));
}
add('Early stopping',[
 P('Checkpoint probe',1,34,1,19),P('Patience',1,12,1,5,'epochs'),P('Late validation penalty',.05,.65,.01,.33)
],String.raw`e^*=\arg\min_{e\le e_{stop}}L_{val}(e)`,
 'Scrub the completed checkpoints and adjust patience. The gold bookmark records the best validation loss before the stopping rule fires. Training error keeps improving in this controlled example while the validation curve eventually turns upward.',
 ([probe,patience,noise])=>{
  const run=checkpointData(noise);let best=0,stop=run.length-1;
  for(let i=1;i<run.length;i++){
   if(run[i].valid<run[best].valid)best=i;
   if(i-best>=patience){stop=i;break;}
  }
  const at=(i:number,q:number):Point=>[-.81+1.62*i/33,-.57+1.50*q],h=rail('checkpoint probe',0,probe,1,34);
  return {lines:[rectangle(...at(stop,0),.81-at(stop,0)[0],1.25,'#2d2d49'),L(run.map((p,i)=>at(i,p.train)),cyan,2.4),L(run.map((p,i)=>at(i,p.valid)),violet,2.4),
    L([at(best,0),at(best,.82)],gold,1.6),L([at(probe-1,0),at(probe-1,.82)],muted),trace(h)],
   dots:[D(...at(best,run[best].valid),6,gold),D(...at(probe-1,run[probe-1].valid),5,violet),label(-.80,.85,'Training',cyan),label(-.27,.85,'Validation',violet),label(.32,.85,'Restored',gold),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Restored epoch',best+1),M('Stopped at epoch',stop+1),M('Probed validation loss',run[probe-1].valid)],
   data:[{label:'Training loss',points:run.map((p,i)=>[i+1,p.train])},{label:'Validation loss',points:run.map((p,i)=>[i+1,p.valid])}]};
 });
