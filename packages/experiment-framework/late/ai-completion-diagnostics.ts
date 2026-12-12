import {D,L,M,P,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point} from '../combined/tools';

export const aiCompletionDiagnostics:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(aiCompletionDiagnostics,name,model(...args));
const panel='#1d2d45',dark='#152137',muted='#617690',teal='#6dddba',coral='#f49c87';
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const mean=(xs:number[])=>xs.reduce((sum,x)=>sum+x,0)/xs.length;
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1];
const curve=(n:number,f:(t:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(p:Point[],fill:string,color=fill)=>({...L([...p,p[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const label=(x:number,y:number,s:string,c=white)=>D(x,y,1,c,s);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.78)=>({
 label,parameter,at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],muted,1.5);
const stream=(seed:number)=>{let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};};
const series=(label:string,points:Point[])=>({label,points});
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;

add('Exploration schedules',[
 P('Initial exploration probability',0,1,.01,.76),P('Decay strength',0,6,.1,2.6),P('Draw seed',1,80,1,29),
 select('Schedule',['Linear decay','Exponential decay','Constant'],1)
],String.raw`\text{explore}_t=\boldsymbol{1}[u_t<\epsilon_t],\quad u_t\sim U[0,1)`,
 'Move the exploration ceiling without changing the random draws. A draw below it triggers exploration. Compare the same draws against a fixed schedule to see which decisions change and how much exploration remains late in training.',
 ([epsilon,decay,seed,schedule])=>{
  const random=stream(seed),draws=Array.from({length:28},()=>random());
  const prob=(u:number)=>epsilon*(schedule===0?Math.max(0,1-u*decay/2):schedule===1?Math.exp(-decay*u):1);
  const xy=(t:number,p:number):Point=>[-.81+1.62*t,-.29+.91*p];
  const explore=draws.map((u,i)=>u<prob(i/27));
  const fixed=draws.map(u=>u<epsilon);
  const h=rail('initial exploration probability',0,epsilon,0,1);
  return {lines:[rect(-.87,-.36,1.74,1.04,dark),L([xy(0,epsilon),xy(1,epsilon)],violet,1.5),
    L(curve(60,u=>xy(u,prob(u))),gold,3),...explore.map((yes,i)=>rect(-.83+i*.0595,-.55,.043,.077,yes?teal:'#34435f')),track(h)],
   dots:[label(-.84,.86,'Same random draws, two thresholds'),label(-.82,-.72,'Green · explores',teal),
    ...draws.map((u,i)=>D(...xy(i/27,u),3.5,explore[i]?teal:fixed[i]?violet:muted)),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Scheduled exploration draws',explore.filter(Boolean).length),M('Fixed exploration draws',fixed.filter(Boolean).length),M('Final exploration probability',prob(1))],
   data:[series('Random draw by decision',draws.map((x,i)=>[i+1,x])),series('Exploration probability by decision',draws.map((_,i)=>[i+1,prob(i/27)]))]};
 });

const ground=(x:number)=>.48*Math.sin(2.8*x)+.16*x;
const regressionX=[-.82,-.63,-.45,-.19,.12,.36,.61,.79];
const regressionNoise=[.39,-.56,.13,.74,-.42,.50,-.68,.27];
export function polynomialFit(xs:number[],ys:number[],degree:number){
 const q:number[][]=[],r=Array.from({length:degree+1},()=>Array(degree+1).fill(0) as number[]);
 for(let j=0;j<=degree;j++){
  let column=xs.map(x=>x**j);
  for(let i=0;i<j;i++){
   r[i][j]=q[i].reduce((sum,x,k)=>sum+x*column[k],0);
   column=column.map((x,k)=>x-r[i][j]*q[i][k]);
  }
  const norm=Math.hypot(...column);r[j][j]=norm;q.push(column.map(x=>x/norm));
 }
 const b=q.map(column=>column.reduce((sum,x,k)=>sum+x*ys[k],0));
 const coefficients=Array(degree+1).fill(0) as number[];
 for(let i=degree;i>=0;i--)coefficients[i]=(b[i]-coefficients.reduce((sum,x,j)=>sum+(j>i?r[i][j]*x:0),0))/r[i][i];
 return (x:number)=>coefficients.reduceRight((y,c)=>y*x+c,0);
}
add('Polynomial regression overfit',[
 P('Polynomial degree',1,7,1,6),P('Training noise scale',0,.6,.01,.32),P('Test coordinate',-.98,.98,.01,.9),
 select('Comparison',['Show true curve','Prediction only'])
],String.raw`\widehat y(x)=\sum_{j=0}^d\widehat\beta_jx^j,\quad \widehat\beta=\arg\min_\beta\|X_d\beta-y\|_2^2`,
 'Add polynomial terms over the same small set of noisy labels. Training error can fall while the test curve bends away from the underlying signal. Move the test probe toward the edge to compare the fitted and unchanged true values.',
 ([degree,noise,probe,mode])=>{
  const y=regressionX.map((x,i)=>ground(x)+noise*regressionNoise[i]),fit=polynomialFit(regressionX,y,degree);
  const held=curve(50,u=>[2*u-1,ground(2*u-1)]),score=(rows:Point[])=>Math.sqrt(mean(rows.map(([x,y])=>(fit(x)-y)**2)));
  const xy=(x:number,y:number):Point=>[.82*x,.12+.48*clamp(y,-1.36,1.34)],h=rail('test coordinate',2,probe,-.98,.98);
  return {lines:[rect(-.87,-.57,1.74,1.37,panel),L([xy(-1,0),xy(1,0)],muted),
    ...(mode?[]:[L(held.map(([x,y])=>xy(x,y)),teal,2)]),L(curve(115,u=>xy(2*u-1,fit(2*u-1))),gold,2.8),
    L([xy(probe,ground(probe)),xy(probe,fit(probe))],coral,2),track(h)],
   dots:[label(-.85,.9,'Noisy training points and fitted curve'),...regressionX.map((x,i)=>D(...xy(x,y[i]),5,cyan)),
    D(...xy(probe,ground(probe)),5,teal),D(...xy(probe,fit(probe)),5,gold),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Training RMSE',score(regressionX.map((x,i)=>[x,y[i]]))),M('Clean test RMSE',score(held)),M('Signed probe error',fit(probe)-ground(probe))],
   data:[series('Prediction by feature',held.map(([x])=>[x,fit(x)])),series('Ground truth by feature',held)]};
 });

const source1=(t:number)=>1-4*Math.abs(t%1-.5);
const source2=(t:number)=>t%1<.26?.86:-.30;
const signal=Array.from({length:168},(_,i):Point=>[source1(i/28),source2(i*Math.SQRT2/32)]);
function whiten(points:Point[]){
 const center:Point=[mean(points.map(p=>p[0])),mean(points.map(p=>p[1]))],p=points.map(([x,y]):Point=>[x-center[0],y-center[1]]);
 const a=mean(p.map(([x])=>x*x)),b=mean(p.map(([x,y])=>x*y)),c=mean(p.map(([,y])=>y*y));
 const phi=.5*Math.atan2(2*b,a-c),e:Point=[Math.cos(phi),Math.sin(phi)],f:Point=[-e[1],e[0]];
 const s1=Math.sqrt(mean(p.map(x=>dot(x,e)**2))),s2=Math.sqrt(mean(p.map(x=>dot(x,f)**2)));
 return p.map(x=>[dot(x,e)/s1,dot(x,f)/s2] as Point);
}
function independentProjection(points:Point[],angle:number){
 const e:Point=[Math.cos(angle),Math.sin(angle)],f:Point=[-e[1],e[0]];
 return points.map(x=>[dot(x,e),dot(x,f)] as Point);
}
const kurtosisContrast=(points:Point[])=>[0,1].map(j=>Math.abs(mean(points.map(p=>p[j]**4))-3)).reduce((a,b)=>a+b,0);
const correlation=(a:number[],b:number[])=>{
 const aa=mean(a),bb=mean(b),dx=a.map(x=>x-aa),dy=b.map(y=>y-bb);
 return dx.reduce((sum,x,i)=>sum+x*dy[i],0)/(Math.hypot(...dx)*Math.hypot(...dy));
};
add('Independent component analysis',[
 P('Mixing strength',0,.75,.01,.44),P('Unmixing angle',-90,90,1,27,'°'),P('Trace zoom',35,100,1,76,'%'),
 select('Separation',['Manual angle','Maximize non-Gaussianity'])
],String.raw`\widehat s=R_\theta\,\operatorname{whiten}(As),\quad \theta^*=\arg\max_\theta\sum_j|\mathbb E[\widehat s_j^4]-3|`,
 'Mix a triangle wave and a pulse train, whiten the pair, and rotate the unmixing axes. Compare your recovered traces with the angle that maximizes the absolute kurtosis contrast. ICA cannot determine source sign or order, so the match readout tests both permutations.',
 ([mix,manual,zoom,auto])=>{
  const w=whiten(signal.map(([x,y])=>[x+mix*y,.66*mix*x+y]));
  let angle=manual,best=-Infinity;
  if(auto)for(let i=-90;i<=90;i++){
   const score=kurtosisContrast(independentProjection(w,i*rad));if(score>best){angle=i;best=score;}
  }
  const out=independentProjection(w,angle*rad),length=Math.round(zoom/100*out.length),h=rail('unmixing angle',1,manual,-90,90);
  const proj=([x,y]:Point):Point=>[-.49+.155*x,.10+.255*y],colors=[cyan,violet];
  const axes=[angle*rad,(angle+90)*rad].map((a,j)=>L([-2.1,2.1].map(t=>proj([t*Math.cos(a),t*Math.sin(a)])),colors[j],2));
  const sourceMatch=(j:number,k:number)=>Math.abs(correlation(out.map(p=>p[j]),signal.map(p=>p[k])));
  return {lines:[rect(-.87,-.51,.76,1.22,panel),...axes,
   ...[0,1].map(j=>L(out.slice(0,length).map((p,i)=>[.08+.78*i/(length-1),.46-.60*j+.090*p[j]]),colors[j],2)),track(h)],
   dots:[...w.map(p=>D(...proj(p),1.7,teal)),label(-.85,.87,'Whitened joint scatter'),label(.10,.74,'Recovered A',cyan),label(.10,.07,'Recovered B',violet),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Active unmixing angle',angle,'°'),M('Kurtosis contrast',kurtosisContrast(out)),M('Best mean absolute source correlation',Math.max(sourceMatch(0,0)+sourceMatch(1,1),sourceMatch(0,1)+sourceMatch(1,0))*.5)],
   data:[series('Recovered component A',out.map((p,i)=>[i,p[0]])),series('Recovered component B',out.map((p,i)=>[i,p[1]]))]};
 });

const vocabulary:{name:string;point:Point}[]=[
 {name:'Harbor',point:[.53,.20]},{name:'Sail',point:[.27,.19]},{name:'Reef',point:[.79,.22]},
 {name:'Trail',point:[.12,.67]},{name:'Peak',point:[-.23,.76]},{name:'Moon',point:[-.55,.28]}
];
add('Embedding similarity',[
 P('Query direction',-25,165,1,25,'°'),P('Query length',.13,.90,.01,.60),select('Ranking metric',['Cosine similarity','Euclidean distance'])
],String.raw`\cos(q,v)=\frac{q^\top v}{\|q\|\|v\|},\qquad d(q,v)=\|q-v\|_2`,
 'Stretch the query vector along its current bearing. Cosine scores stay fixed because direction is unchanged. Euclidean distances can reorder the same neighbors. This small hand-authored embedding illustrates the metrics with synthetic vocabulary coordinates.',
 ([angle,length,metric])=>{
  const bearing:Point=[Math.cos(angle*rad),Math.sin(angle*rad)],q:Point=[length*bearing[0],length*bearing[1]];
  const ranked=vocabulary.map(v=>({...v,cos:dot(bearing,v.point)/Math.hypot(...v.point),distance:distance(q,v.point)}))
   .sort((a,b)=>metric?a.distance-b.distance:b.cos-a.cos);
  const xy=([x,y]:Point):Point=>[-.46+.53*x,-.20+.79*y],zero=xy([0,0]),tip=xy(q),h=rail('query length',1,length,.13,.90);
  const bars=ranked.map((v,i)=>{const y=.52-i*.182,value=metric?1-v.distance/2:(v.cos+1)/2;return rect(.25,y-.063,.57*value,.107,i===0?gold:panel);});
  return {lines:[L([xy([-.75,0]),xy([.91,0])],muted),L([xy([0,-.40]),xy([0,.92])],muted),
   ...vocabulary.map(v=>L([zero,xy(v.point)],panel,1.5)),L([zero,tip],gold,3),...bars,track(h)],
   dots:[...vocabulary.map(v=>D(...xy(v.point),4,v.name===ranked[0].name?gold:cyan)),D(...tip,6,gold),
    ...ranked.map((v,i)=>label(.27,.52-i*.182,v.name,i===0?white:cyan)),label(-.85,.87,'Query and word vectors'),label(.22,.78,'Ranked neighbors'),D(...h.at,5,gold)],handles:[h],
   metrics:[['Top neighbor',ranked[0].name],M('Top cosine similarity',ranked[0].cos),M('Top Euclidean distance',ranked[0].distance)],
   data:[series('Cosine by rank',ranked.map((v,i)=>[i+1,v.cos])),series('Euclidean distance by rank',ranked.map((v,i)=>[i+1,v.distance]))]};
 });

function auditRows(strength:number,seed:number){
 const rnd=stream(seed),rows:{group:number;proxy:number}[]=[];
 const matches=Math.round(12+strength*12);
 for(const group of [0,1])for(let i=0;i<24;i++)rows.push({group,proxy:i<matches?group:1-group});
 return rows.map((p,i)=>({p,key:rnd(),i})).sort((a,b)=>a.key-b.key||a.i-b.i).map(({p})=>p);
}
add('Protected attribute leakage',[
 P('Synthetic proxy agreement',0,1,.01,.68),P('Held-out order seed',1,80,1,42),
 select('Auditor inputs',['Proxy remains','Drop proxy too']),select('Attribute display',['Hidden from probe','Reveal for scoring'])
],String.raw`\mathrm{BA}=\tfrac12(\Pr[\widehat G=A\mid G=A]+\Pr[\widehat G=B\mid G=B])`,
 'Hide the explicit A/B label while leaving a generated proxy. Fit a two-bin auditing probe using disjoint training rows and score its ability to recover the hidden group on held-out rows. Drop the proxy to compare against the balanced chance baseline. All groups and records are synthetic.',
 ([strength,seed,drop,reveal])=>{
  const train=auditRows(strength,719),test=auditRows(strength,seed);
  const trained=[0,1].map(proxy=>{
   const hits=train.filter(r=>r.proxy===proxy);return Number(hits.filter(p=>p.group===1).length>hits.length/2);
  });
  const success=({group,proxy}:typeof test[number])=>Number((drop?0:trained[proxy])===group);
  const correct=test.map(success);
  const grouped=[0,1].map(g=>mean(correct.filter((_,i)=>test[i].group===g))),acc=mean(grouped),h=rail('synthetic proxy agreement',0,strength,0,1);
  const chips=test.map((row,i)=>rect(-.82+(i%12)*.075,.51-Math.floor(i/12)*.20,.06,.115,reveal?(row.group?violet:cyan):correct[i]?teal:'#53445a'));
  return {lines:[rect(-.88,-.27,.99,.90,panel),...chips,rect(.26,-.13,.57,.16,dark),rect(.26,-.13,.57*acc,.16,teal),
    L([[.545,-.19],[.545,.07]],gold,1.8),track(h)],
   dots:[label(-.85,.84,'Held-out synthetic records'),label(.25,.54,'Audit accuracy'),label(.25,-.33,'Gold · chance',gold),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Training fit rate',mean(train.map(success))),M('Held-out balanced accuracy',acc),M('Chance comparison',.5)],
   data:[series('Held-out probe correctness by row',correct.map((yes,i)=>[i+1,yes])),series('Held-out group recall',grouped.map((value,i)=>[i,value]))]};
 });

add('Minimax search',[
 P('First move · reply A',-8,8,1,3),P('First move · reply B',-8,8,1,8),
 P('Second move · reply A',-8,8,1,4),P('Second move · reply B',-8,8,1,5),
 select('Tree view',['Show backed-up values','Show result only'])
],String.raw`V_0=\max\{\min(u_1,u_2),\min(u_3,u_4)\}`,
 'Edit the terminal outcomes of a two-ply game. The opponent selects the lowest reply in each branch. The root selects the branch with the best guaranteed payoff. Compare a tempting leaf with the reply the opponent can force.',
 ([a,b,c,d,hide])=>{
  const leaves=[a,b,c,d],mins=[Math.min(a,b),Math.min(c,d)],best=mins[0]>=mins[1]?0:1;
  const root:Point=[0,.62],branches:Point[]=[[-.46,.23],[.46,.23]],positions:Point[]=[[-.70,-.33],[-.24,-.33],[.24,-.33],[.70,-.33]];
  const h=rail('first move reply A',0,a,-8,8);
  return {lines:[...branches.map((p,i)=>L([root,p],i===best?gold:muted,i===best?3:1.4)),
   ...positions.map((p,i)=>L([branches[Math.floor(i/2)],p],leaves[i]===mins[Math.floor(i/2)]?coral:muted,2)),
   ...positions.map(([x,y])=>rect(x-.10,y-.13,.20,.20,panel)),track(h)],
   dots:[D(...root,8,gold),label(-.20,.87,`MAX · ${mins[best]}`,gold),
    ...branches.map((p,i)=>D(...p,7,coral,hide?'MIN':`MIN · ${mins[i]}`)),...positions.map(([x,y],i)=>label(x-.045,y-.075,String(leaves[i]))),D(...h.at,5,gold)],handles:[h],
   metrics:[M('First move guarantee',mins[0]),M('Second move guarantee',mins[1]),M('Root value',mins[best]),M('Recommended move',best+1)],
   data:[series('Terminal payoff by leaf',leaves.map((v,i)=>[i+1,v])),series('Backed-up minimum by move',mins.map((v,i)=>[i+1,v]))]};
 });

export function shrinkWeights(target:Point,lambda:number){
 return {ridge:target.map(x=>x/(1+lambda)) as Point,lasso:target.map(x=>Math.sign(x)*Math.max(0,Math.abs(x)-lambda)) as Point};
}
add('Ridge versus lasso sparsity',[
 P('Penalty strength',0,2.4,.02,.52),P('Second target coefficient',-.76,.76,.02,.40),
 select('Geometry overlay',['Constraint contours','Just coefficient paths'])
],String.raw`w_i^{(2)}=z_i/(1+\lambda),\qquad w_i^{(1)}=\operatorname{sign}(z_i)(|z_i|-\lambda)_+`,
 'Increase the penalty on two orthogonal coefficients. Ridge shrinks both continuously. Lasso can set a coefficient exactly to zero. The diamond and disk are the constraint contours through the fitted coefficients, drawn in the same weight plane as the unregularized target.',
 ([lambda,second,hide])=>{
  const original:Point=[2,second],{ridge,lasso}=shrinkWeights(original,lambda);
  const xy=([x,y]:Point):Point=>[.32*x,.08+.32*y],h=rail('penalty strength',0,lambda,0,2.4);
  const radius=Math.hypot(...ridge),limit=Math.abs(lasso[0])+Math.abs(lasso[1]);
  const disk=curve(60,u=>xy([Math.cos(u*Math.PI*2)*radius,Math.sin(u*Math.PI*2)*radius]));
  const diamond:Point[]=[[limit,0],[0,limit],[-limit,0],[0,-limit],[limit,0]];
  return {lines:[rect(-.88,-.83,1.76,1.76,dark),L([[-.86,.08],[.87,.08]],muted),L([[0,-.65],[0,.80]],muted),
    ...(!hide?[L(disk,cyan),L(diamond.map(xy),violet)]:[]),
    L(curve(60,u=>xy(shrinkWeights(original,u*lambda).ridge)),cyan,2.7),L(curve(60,u=>xy(shrinkWeights(original,u*lambda).lasso)),violet,2.7),track(h)],
   dots:[D(...xy(original),5,gold),D(...xy(ridge),6,cyan),D(...xy(lasso),6,violet),
    label(-.85,.87,'Weight plane'),label(.55,.87,'Ridge',cyan),label(.55,.72,'Lasso',violet),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Ridge first coefficient',ridge[0]),M('Ridge second coefficient',ridge[1]),M('Lasso first coefficient',lasso[0]),M('Lasso second coefficient',lasso[1]),M('Exact zero lasso weights',lasso.filter(x=>x===0).length)],
   data:[series('Ridge weights',ridge.map((v,i)=>[i+1,v])),series('Lasso weights',lasso.map((v,i)=>[i+1,v]))]};
 });

const gridPositions:Point[]=Array.from({length:9},(_,i)=>[i%3,Math.floor(i/3)]);
const somSamples:Point[]=Array.from({length:80},(_,i)=>{
 const a=i*2.39996,r=.08+.20*((i%7)/6),side=i%3?1:-1;
 return [side*.40+r*Math.cos(a),side*.32+r*Math.sin(a)];
});
export function somStep(nodes:Point[],sample:Point,rate:number,radius:number){
 const errors=nodes.map(x=>distance(sample,x)),winner=errors.indexOf(Math.min(...errors));
 const weights=gridPositions.map(p=>{const d=distance(p,gridPositions[winner]);return radius?Math.exp(-d*d/(2*radius*radius)):Number(d===0);});
 return {winner,weights,updated:nodes.map((p,i):Point=>[lerp(p[0],sample[0],rate*weights[i]),lerp(p[1],sample[1],rate*weights[i])])};
}
add('Self-organizing maps',[
 P('Presented samples',1,80,1,27),P('Learning rate',.05,.80,.01,.32),P('Neighborhood radius',0,2.3,.05,.60),
 select('Mesh view',['Before and after update','Current mesh'])
],String.raw`w_i\leftarrow w_i+\eta\,h_{i,\mathrm{BMU}}(x-w_i)`,
 'Present a sequence of points to a nine-node prototype mesh. The winning node is the nearest prototype. Its neighbors move by a weight based on their fixed lattice distance from the winner. Reduce radius to zero to update the winner alone.',
 ([count,rate,radius,hide])=>{
  let nodes=gridPositions.map(([x,y]):Point=>[(x-1)*.50,(y-1)*.41]);
  for(const sample of somSamples.slice(0,count-1))nodes=somStep(nodes,sample,rate,radius).updated;
  const input=somSamples[count-1],{winner,weights,updated}=somStep(nodes,input,rate,radius),h=rail('presented samples',0,count,1,80);
  const xy=([x,y]:Point):Point=>[-.45+x*.58,.13+y*.76],lattice=([x,y]:Point):Point=>[.34+x*.205,-.30+y*.285];
  const edges=gridPositions.flatMap((p,i)=>gridPositions.flatMap((q,j)=>j>i&&distance(p,q)===1?[[i,j]]:[]));
  const mesh=(nodes:Point[],project:(p:Point)=>Point,color:string)=>edges.map(([i,j])=>L([project(nodes[i]),project(nodes[j])],color,1.8));
  return {lines:[rect(-.89,-.48,.87,1.16,panel),...(!hide?mesh(nodes,xy,muted):[]),...mesh(updated,xy,cyan),...mesh(gridPositions,lattice,violet),track(h)],
   dots:[...somSamples.map(p=>D(...xy(p),1.6,muted)),...updated.map((p,i)=>D(...xy(p),i===winner?6:4,i===winner?gold:cyan)),
    ...gridPositions.map((p,i)=>D(...lattice(p),3+5*weights[i],i===winner?gold:violet)),D(...xy(input),5,coral),
    label(-.86,.87,'Prototypes in input space'),label(.25,.66,'Fixed lattice'),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Winning prototype',winner+1),M('Winner displacement',distance(nodes[winner],updated[winner])),M('Mean nearest-prototype error',mean(somSamples.map(p=>Math.min(...updated.map(x=>distance(p,x))))))],
   data:[series('Updated prototype coordinates',updated),series('Neighborhood weight by node',weights.map((v,i)=>[i+1,v]))]};
 });

add('Mixture of experts routing',[
 P('Expert A score bias',-1.4,1.4,.05,.36),P('Capacity per expert',1,6,1,3),
 select('Overflow policy',['Drop when full','Try next expert']),P('Active tokens',3,12,1,10)
],String.raw`e_i=\operatorname{argmax}_e s_{ie},\qquad n_e\le C`,
 'Send token cards through a synthetic top-one router. Adding bias to one expert can overload its queue. Compare dropping a token at capacity with trying the next ranked expert, which changes where the same inputs are processed.',
 ([bias,capacity,reroute,count])=>{
  const queue=[0,0,0],rejected: number[]=[];
  const routed=Array.from({length:count},(_,i)=>{
   const ranked=[0,1,2].map(e=>({e,s:Math.sin(i*2.72+e*2.35)+Number(e===0)*bias})).sort((a,b)=>b.s-a.s);
   const first=ranked[0].e,possible=(reroute?ranked:ranked.slice(0,1)).find(x=>queue[x.e]<capacity);
   if(!possible){rejected.push(i);return {first,dest:3,position:rejected.length-1};}
   return {first,dest:possible.e,position:queue[possible.e]++};
  });
  const colors=[cyan,violet,teal,coral],input=(i:number):Point=>[-.79,.63-i*.101],output=(d:number,j:number):Point=>[.34+j*.048,.57-d*.306];
  const h=rail('expert A score bias',0,bias,-1.4,1.4);
  return {lines:[...colors.map((color,d)=>rect(.30,.48-d*.306,.55,.18,panel,color)),
   ...routed.map(({dest,position},i)=>{const p=input(i),q=output(dest,position);return L([p,[p[0]+.33,p[1]],[-.04,q[1]],q],colors[dest],1.5);}),track(h)],
   dots:[...routed.flatMap(({dest,position},i)=>[D(...input(i),3,colors[dest]),D(...output(dest,position),4,colors[dest])]),
    ...colors.map((color,d)=>label(.32,.66-d*.306,d===3?'Overflow':`Expert ${'ABC'[d]}`,color)),label(-.86,.86,'Token flow and queues'),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Accepted tokens',count-rejected.length),M('Dropped tokens',rejected.length),M('Received beyond first choice',routed.filter(r=>r.dest<3&&r.dest!==r.first).length)],
   data:[series('Assigned expert by token position (0 A, 1 B, 2 C, 3 drop)',routed.map((r,i)=>[i+1,r.dest])),
    series('Accepted tokens by expert',queue.map((v,i)=>[i+1,v]))]};
 });

const noiseRows=Array.from({length:66},(_,i)=>{
 const group=i%2,s=group?1:-1,a=i*2.14;
 return {group,p:[s*.32+.44*Math.sin(a),s*.22+.42*Math.cos(a*.81)] as Point};
});
const trainNoise=noiseRows.filter((_,i)=>i%3!==2),testNoise=noiseRows.filter((_,i)=>i%3===2);
function centroids(rows:typeof noiseRows){
 return [0,1].map(g=>{const p=rows.filter(r=>r.group===g).map(r=>r.p);return p.length?[mean(p.map(x=>x[0])),mean(p.map(x=>x[1]))] as Point:[0,0] as Point;});
}
const classify=(p:Point,[a,b]:Point[])=>Number(distance(p,b)<distance(p,a));
add('Label noise effects',[
 P('Training labels to flip',0,35,1,13),P('Shuffle seed',1,90,1,15),
 select('Point display',['Training labels','Clean test labels'])
],String.raw`\widehat y(x)=\operatorname{argmin}_g\|x-\widehat\mu_g\|_2`,
 'Flip a fixed set of training labels and fit the two class centroids again. Compare the new boundary with the clean baseline. Switch to the reserved clean test tray to see how the changed training labels affect predictions on held-out points.',
 ([flips,seed,showTest])=>{
  const rnd=stream(seed),selected=new Set(trainNoise.map((_,i)=>({i,key:rnd()})).sort((a,b)=>a.key-b.key).slice(0,flips).map(x=>x.i));
  const noisy=trainNoise.map(({p,group},i)=>({p,group:selected.has(i)?1-group:group}));
  const clean=centroids(trainNoise),altered=centroids(noisy),h=rail('training labels to flip',0,flips,0,35);
  const xy=([x,y]:Point):Point=>[.91*x,.12+.80*y];
  const boundary=([a,b]:Point[],color:string)=>{
   const midpoint:Point=[(a[0]+b[0])/2,(a[1]+b[1])/2],delta:Point=[b[1]-a[1],a[0]-b[0]];
   const bounds:Point[]=[[-.94,.94],[-.80,.72]];
   let start=-Infinity,end=Infinity;
   for(let k=0;k<2;k++){
    if(Math.abs(delta[k])<1e-12)continue;
    const [u,v]=bounds[k].map(x=>(x-midpoint[k])/delta[k]);
    start=Math.max(start,Math.min(u,v));end=Math.min(end,Math.max(u,v));
   }
   return L(Number.isFinite(start+end)?[start,end].map(t=>xy([midpoint[0]+t*delta[0],midpoint[1]+t*delta[1]])):[],color,2.6);
  };
  const accuracy=(c:Point[])=>mean(testNoise.map(r=>Number(classify(r.p,c)===r.group)));
  return {lines:[rect(-.88,-.53,1.76,1.24,panel),boundary(clean,teal),boundary(altered,gold),track(h)],
   dots:[...(showTest?testNoise:noisy).map(({p,group},i)=>D(...xy(p),!showTest&&selected.has(i)?6:3.7,group?coral:cyan)),
    label(-.86,.87,showTest?'Reserved test labels':'Training labels · flipped dots enlarged'),label(-.86,-.65,'Clean · green',teal),label(.26,-.65,'Refitted · gold',gold),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Training labels changed',flips),M('Clean baseline test accuracy',accuracy(clean)),M('Refitted test accuracy',accuracy(altered))],
   data:[series('Baseline test prediction by row',testNoise.map((r,i)=>[i+1,classify(r.p,clean)])),
    series('Refitted test prediction by row',testNoise.map((r,i)=>[i+1,classify(r.p,altered)]))]};
 });

export function searchRollouts(count:number,c:number,seed:number){
 const payoff=[[.19,.82],[.54,.50],[.40,.66]],random=stream(seed),visits=[0,0,0],totals=[0,0,0];
 const lower=payoff.map(()=>[0,0]),lowerTotals=payoff.map(()=>[0,0]);
 const score=(n:number,sum:number,parent:number)=>n?sum/n+c*Math.sqrt(Math.log(Math.max(1,parent))/n):Infinity;
 const first=(xs:number[])=>xs.indexOf(Math.max(...xs));
 for(let i=0;i<count;i++){
  const branch=first(visits.map((n,j)=>score(n,totals[j],i)));
  const reply=first(lower[branch].map((n,j)=>score(n,lowerTotals[branch][j],visits[branch])));
  const reward=Number(random()<payoff[branch][reply]);
  visits[branch]++;totals[branch]+=reward;lower[branch][reply]++;lowerTotals[branch][reply]+=1-reward;
 }
 return {visits,totals,lower};
}
add('Monte Carlo tree search',[
 P('Rollout budget',3,280,1,83),P('Exploration bonus weight',0,2.4,.05,.90),P('Rollout seed',1,80,1,55),
 select('Branch to inspect',['Branch A','Branch B','Branch C'])
],String.raw`\operatorname{UCT}_i=\overline X_i+c\sqrt{\ln(N)/N_i}`,
 'Run seeded rollouts through a small two-ply game. The root favors high reward; reply nodes favor low root reward. The exploration bonus gives less-visited options more chances. Follow branch widths to see where the search spent its budget.',
 ([count,c,seed,probe])=>{
  const {visits,totals,lower}=searchRollouts(count,c,seed),root:Point=[0,.64],upper:Point[]=[[-.61,.22],[0,.22],[.61,.22]];
  const h=rail('rollout budget',0,count,3,280),colors=[cyan,teal,violet];
  const score=totals[probe]/Math.max(1,visits[probe]),bonus=c*Math.sqrt(Math.log(count)/Math.max(1,visits[probe]));
  return {lines:[...upper.flatMap((p,i)=>[
    L([root,p],colors[i],1+8*visits[i]/count),
    ...lower[i].map((n,j)=>L([p,[p[0]+(j?1:-1)*.13,-.38]],muted,1+6*n/count))
   ]),track(h)],
   dots:[D(...root,8,gold,`Root · ${count}`),...upper.flatMap((p,i)=>[D(...p,i===probe?8:5,colors[i],`${'ABC'[i]} · ${visits[i]}`),
    ...lower[i].map((n,j)=>D(p[0]+(j?1:-1)*.13,-.38,4,colors[i],String(n)))]),
    label(-.87,.85,'Width shows completed visits'),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Total completed rollouts',visits.reduce((a,b)=>a+b,0)),M('Inspected branch visits',visits[probe]),M('Mean observed reward',score),M('Exploration bonus',bonus)],
   data:[series('Visits by root branch',visits.map((v,i)=>[i+1,v])),series('Win rate by root branch',totals.map((v,i)=>[i+1,v/Math.max(1,visits[i])]))]};
 });

export function descentTrace(steps:number,rate:number,shape:number,decay:number){
 const rotation=.48,ca=Math.cos(rotation),sa=Math.sin(rotation),position:Point=[-.77,.59];
 const path:Point[]=[[...position]],rates:number[]=[];
 for(let i=0;i<steps;i++){
  const u=position[0]*ca+position[1]*sa,v=-position[0]*sa+position[1]*ca;
  const eta=shape===0?rate:shape===1?rate/(1+decay*i/6):rate*(.14+.86*(1+Math.cos(Math.PI*i/Math.max(1,steps)))/2);
  rates.push(eta);
  position[0]-=eta*(u*ca-5*v*sa);position[1]-=eta*(u*sa+5*v*ca);
  path.push([...position]);
 }
 return {path,rates};
}
const lossValue=([x,y]:Point)=>.5*((x*Math.cos(.48)+y*Math.sin(.48))**2+5*(-x*Math.sin(.48)+y*Math.cos(.48))**2);
add('Learning rate schedule',[
 P('Initial learning rate',.04,.39,.01,.36),P('Optimizer steps',2,55,1,24),
 select('Comparison schedule',['Inverse decay','Cosine decay']),P('Inverse decay strength',.2,3,.1,1.2)
],String.raw`w_{t+1}=w_t-\eta_t\nabla L(w_t),\quad L(u,v)=\tfrac12(u^2+5v^2)`,
 'Follow two optimizers onto the same tilted quadratic bowl. They start at the same point with the same first step. Compare how later rates change the path. The rate strip and loss readouts show how the schedule changes later updates.',
 ([rate,steps,shape,decay])=>{
  const base=descentTrace(steps,rate,0,decay),alt=descentTrace(steps,rate,shape+1,decay),h=rail('optimizer steps',1,steps,2,55);
  const xy=([x,y]:Point):Point=>[x*.84,.24+y*.58],eta=(i:number,y:number):Point=>[-.79+1.58*i/(steps-1),-.56+y*.65];
  const contours=[.12,.27,.49,.77,1.01].map(r=>L(curve(65,t=>{
   const u=r*Math.cos(t*Math.PI*2),v=r/Math.sqrt(5)*Math.sin(t*Math.PI*2);
   return xy([u*Math.cos(.48)-v*Math.sin(.48),u*Math.sin(.48)+v*Math.cos(.48)]);
  }),muted,1));
  return {lines:[...contours,L(base.path.map(xy),violet,2.3),L(alt.path.map(xy),gold,2.5),
    L(base.rates.map((v,i)=>eta(i,v)),violet,1.7),L(alt.rates.map((v,i)=>eta(i,v)),gold,2),track(h)],
   dots:[D(...xy(base.path[0]),5,white),D(...xy(base.path.at(-1)!),6,violet),D(...xy(alt.path.at(-1)!),6,gold),
    label(-.86,.86,'Optimizer steps on loss contours'),label(-.84,-.64,'Constant · violet    Scheduled · gold'),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Constant final loss',lossValue(base.path.at(-1)!)),M('Scheduled final loss',lossValue(alt.path.at(-1)!)),M('Scheduled last rate',alt.rates.at(-1)!)],
   data:[series('Constant loss by step',base.path.map((p,i)=>[i,lossValue(p)])),series('Scheduled loss by step',alt.path.map((p,i)=>[i,lossValue(p)])),series('Scheduled rate by step',alt.rates.map((v,i)=>[i,v]))]};
 });

const residualXs=Array.from({length:66},(_,i)=>-1+2*i/65);
const residualNoise=residualXs.map((_,i)=>Math.sin(i*81.09)*.72+Math.cos(i*19.51)*.28);
export function residualFit(mode:number,spread:number){
 const xs=residualXs,ys=xs.map((x,i)=>.12+.48*x+spread*residualNoise[i]*(mode===1?.16+1.45*(x+1)/2:1)+(mode===2?.21*x*x:0));
 const mx=mean(xs),my=mean(ys),slope=xs.reduce((sum,x,i)=>sum+(x-mx)*(ys[i]-my),0)/xs.reduce((sum,x)=>sum+(x-mx)**2,0);
 const fit=xs.map(x=>my+slope*(x-mx)),residual=ys.map((y,i)=>y-fit[i]);
 return {xs,ys,fit,residual,slope};
}
add('Residual analysis',[
 select('Residual pattern',['Even spread','Increasing spread','Missed curvature'],1),P('Noise scale',.02,.55,.01,.28),
 P('Horizontal inspection point',-1,1,.02,.42),select('Horizontal axis',['Fitted value','Input coordinate'])
],String.raw`r_i=y_i-\widehat y_i,\quad \sum_i r_i=0\ \text{for least squares with an intercept}`,
 'Fit a straight line to a generated dataset and brush a slice through its residual plot. A fan reveals changing spread. A curved pattern reveals a missing nonlinear trend. Both patterns can remain even though the fitted residual mean is zero.',
 ([pattern,spread,center,axis])=>{
  const {xs,fit,residual}=residualFit(pattern,spread),coord=axis?xs:fit,min=Math.min(...coord),max=Math.max(...coord);
  const u=coord.map(x=>2*(x-min)/(max-min)-1),xy=(x:number,y:number):Point=>[.82*x,.10+.60*y];
  const selected=residual.filter((_,i)=>Math.abs(u[i]-center)<.22),h=rail('inspection point',2,center,-1,1);
  const local=selected.length?Math.sqrt(mean(selected.map(x=>x*x))):0;
  return {lines:[rect(-.88,-.52,1.76,1.22,panel),rect(.82*clamp(center-.22,-1,1),-.52,.82*(clamp(center+.22,-1,1)-clamp(center-.22,-1,1)),1.22,'#30425a'),
    L([xy(-1,0),xy(1,0)],gold,1.5),track(h)],
   dots:[...residual.map((e,i)=>D(...xy(u[i],e),Math.abs(u[i]-center)<.22?5:3.4,e<0?violet:cyan)),label(-.85,.86,axis?'Residual vs input':'Residual vs fitted value'),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Residual mean',Math.abs(mean(residual))<1e-12?0:mean(residual)),M('Global RMSE',Math.sqrt(mean(residual.map(x=>x*x)))),M('Selected slice RMSE',local),M('Points in slice',selected.length)],
   data:[series(axis?'Residual by input':'Residual by fitted value',residual.map((e,i)=>[coord[i],e]))]};
 });

const wordNames=['Tide','Reef','Wind','Leaf','Stem','Seed'];
const topicA=[.32,.28,.22,.06,.07,.05],topicB=[.07,.06,.08,.31,.26,.22];
const documents=[[15,12,10,7,7,9],[4,5,5,16,17,13],[10,9,8,12,11,10]];
export const topicRecipe=(weight:number)=>topicA.map((p,i)=>weight*p+(1-weight)*topicB[i]);
add('Topic proportions in toy documents',[
 P('Ocean topic share',0,1,.01,.62),select('Document chips',['Harbor notes','Field notes','Mixed notebook']),
 select('Recipe display',['Fitted and observed','Recipe only'])
],String.raw`p(w\mid d)=\theta\,p(w\mid A)+(1-\theta)p(w\mid B)`,
 'Slide the recipe between an ocean topic and a garden topic. The modeled word frequencies change as a mixture of the two fixed distributions. Compare the recipe bars with the selected document’s observed counts and try to match them.',
 ([weight,book,hide])=>{
  const p=topicRecipe(weight),counts=documents[book],n=counts.reduce((a,b)=>a+b,0),obs=counts.map(x=>x/n);
  const h=rail('ocean topic share',0,weight,0,1),at=(i:number)=>.48-i*.164;
  return {lines:[L([[-.74,.72],[.74,.72]],muted,3),
   ...wordNames.flatMap((_,i)=>{
    const y=at(i);
    return [rect(-.45,y-.064,1.12,.114,dark),rect(-.45,y-.052,2.9*p[i],.081,i<3?cyan:teal),
     ...(hide?[]:[L([[-.45+2.9*obs[i],y-.063],[-.45+2.9*obs[i],y+.05]],gold,2.8)])];
   }),track(h)],
   dots:[label(-.77,.86,'Garden',teal),label(.46,.86,'Ocean',cyan),D(-.74+1.48*weight,.72,6,gold),
    ...wordNames.map((name,i)=>label(-.83,at(i)-.054,name)),label(.03,-.60,'Gold · observed',gold),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Ocean topic weight',weight),M('Garden topic weight',1-weight),M('Document tokens',n),
    M('Mean absolute proportion error',mean(p.map((x,i)=>Math.abs(x-obs[i]))))],
   data:[series('Modeled word share by vocabulary index',p.map((x,i)=>[i+1,x])),series('Observed word share by vocabulary index',obs.map((x,i)=>[i+1,x]))]};
 });

const subjectResults=[[1,1,0],[1,1,1],[0,0,1],[1,0,1],[1,1,1],[0,0,0],[1,1,0],[1,1,1]];
function bootstrapAccuracy(count:number,seed:number,mode:number,perfect:number){
 const subject=subjectResults.map(x=>perfect?x.map(()=>1):x),records=subject.flat(),random=stream(seed);
 const values=Array.from({length:count},()=>{
  if(mode)return mean(Array.from({length:subject.length},()=>subject[Math.floor(random()*subject.length)]).flat());
  return mean(Array.from({length:records.length},()=>records[Math.floor(random()*records.length)]));
 });
 return {records,values};
}
const percentile=(sorted:number[],p:number)=>{
 const i=(sorted.length-1)*p,a=Math.floor(i);
 return lerp(sorted[a],sorted[Math.min(a+1,sorted.length-1)],i-a);
};
add('Bootstrap performance intervals',[
 P('With-replacement resamples',20,320,1,160),P('Resampling seed',1,80,1,29),
 select('Resampling unit',['Individual records','Whole subjects']),select('Evaluation fixture',['Mixed outcomes','All predictions correct']),
 select('Percentile interval',['80%','90%','95%'],2)
],String.raw`[Q_{\alpha/2}(\widehat a^*),\ Q_{1-\alpha/2}(\widehat a^*)]`,
 'Resample fixed evaluation outcomes with replacement. Compare drawing individual records with drawing whole subjects and retaining all their observations. The histogram shows sampling variability under the selected scheme, conditional on the same fitted predictor.',
 ([count,seed,group,perfect,level])=>{
  const {records,values}=bootstrapAccuracy(count,seed,group,perfect),sorted=values.slice().sort((a,b)=>a-b),tail=[.10,.05,.025][level];
  const low=percentile(sorted,tail),high=percentile(sorted,1-tail),avg=mean(records),bins=Array(16).fill(0) as number[];
  for(const v of values)bins[Math.min(15,Math.floor(16*v))]++;
  const max=Math.max(...bins),x=(u:number)=>-.82+1.64*u,h=rail('resample count',0,count,20,320);
  return {lines:[rect(-.87,-.54,1.74,1.04,panel),rect(x(low),-.53,x(high)-x(low),.98,'#283d57'),
   ...bins.map((n,i)=>rect(x(i/16),-.49,.095,.87*n/max,teal)),L([[x(low),-.53],[x(low),.47]],gold,2),L([[x(high),-.53],[x(high),.47]],gold,2),
   ...records.map((yes,i)=>rect(-.82+i*.069,.60,.047,.09,yes?cyan:coral)),track(h)],
   dots:[label(-.85,.87,'Original evaluation cards'),label(-.84,-.65,'Accuracy across resamples'),D(x(avg),-.48,4,violet),D(...h.at,5,gold)],handles:[h],
   metrics:[M('Original accuracy',avg),M('Lower percentile',low),M('Upper percentile',high),M('Interval width',high-low)],
   data:[series('Accuracy by bootstrap replicate',values.map((v,i)=>[i+1,v]))]};
 });
