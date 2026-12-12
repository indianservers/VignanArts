import {D,L,M,P,S,lab,model,response,select,cyan,gold,violet,white,type Bank} from '../combined/tools';
import {dataset,rng,sigmoid} from './network';

export const ai:Bank={};
const levels=[-.8,-.4,.1,.36,.7,.9];
const observations=levels.map((x,i)=>.7*x+.18+.12*Math.sin(i*2.31));
lab(ai,'Linear Regression',model([P('Candidate slope',-1.5,2,.05,.5),P('Candidate intercept',-.8,.8,.02,.1)],String.raw`\beta_1=\operatorname{Cov}(x,y)/\operatorname{Var}(x)`,'Estimate the slope and intercept by least squares. Compare the fitted line and your candidate.',([slope,intercept])=>{
 const mean=(v:number[])=>v.reduce((a,b)=>a+b,0)/v.length,xm=mean(levels),ym=mean(observations);
 const fitted=levels.reduce((sum,x,i)=>sum+(x-xm)*(observations[i]-ym),0)/levels.reduce((sum,x)=>sum+(x-xm)**2,0),offset=ym-fitted*xm;
 const rmse=Math.sqrt(mean(levels.map((x,i)=>(observations[i]-slope*x-intercept)**2)));
 const project=(x:number,y:number):[number,number]=>[.85*x,.28*y];
 return {lines:[L([project(-1,-slope+intercept),project(1,slope+intercept)],gold),L([project(-1,-fitted+offset),project(1,fitted+offset)],cyan,3)],dots:levels.map((x,i)=>D(...project(x,observations[i]),6,white)),metrics:[M('Least-squares slope',fitted),M('Least-squares intercept',offset),M('Candidate RMSE',rmse)],data:[{label:'Training observations',points:levels.map((x,i)=>[x,observations[i]])},S('Least-squares prediction',1,x=>fitted*x+offset,-1)]};
}));
lab(ai,'Logistic regression probability',response([P('Feature',-5,5,.05,.5),P('Weight',-4,4,.05,1.3),P('Bias',-3,3,.05,-.2)],String.raw`p=\sigma(wx+b)`,'This binary classifier maps a scalar feature to a probability. Weights are set directly.','feature','Class 1 probability','',([,w,b],x)=>sigmoid(w*x+b)));
lab(ai,'Gradient Descent',model([P('Learning rate',.01,1.2,.01,.25),P('Initial point',-5,5,.1,-2),P('Steps',1,25,1,12)],String.raw`x_{t+1}=x_t-2\eta(x_t-1)`,'The gradient of the quadratic loss is computed at each iterate. Compare convergence and divergence around the stability threshold.',([rate,initial,n],time)=>{
 const values=[initial];for(let i=0;i<n;i++){const x=values[i];values.push(x-2*rate*(x-1));}
 const data={label:'Loss by iteration',points:values.map((x,i):[number,number]=>[i,(x-1)**2])},max=Math.max(1,...data.points.map(([,loss])=>loss)),at=Math.min(n,Math.floor(time*4));
 const project=([x,y]:[number,number]):[number,number]=>[-.8+1.6*x/n,-.7+1.4*y/max];
 return {lines:[L(data.points.map(project),cyan,3)],dots:[D(...project(data.points[at]),6,gold)],metrics:[M('Iteration',at),M('Current loss',data.points[at][1]),M('Final loss',data.points[n][1])],data:[data]};
}));
lab(ai,'K-Means Clustering',model([P('Clusters',2,5,1,3),P('Iterations',1,20,1,8),P('Seed',1,99,1,19)],String.raw`c_k\leftarrow \frac{1}{|C_k|}\sum_{x\in C_k}x`,'Lloyd iterations alternate nearest-centre assignment and arithmetic means. The generated points contain three noisy groups.',([k,it,seed])=>{
 const rand=rng(seed),colors=[cyan,gold,violet,'#ed69bf','#76e8a0'];
 const points=Array.from({length:72},(_,i)=>{const a=(i%3)*Math.PI*2/3;return [.55*Math.cos(a)+(rand()-.5)*.46,.55*Math.sin(a)+(rand()-.5)*.46] as const;});
 let centers=points.slice(0,k).map(([x,y])=>[x,y]),labels=points.map(()=>0);
 const distances=(x:number,y:number)=>centers.map(([a,b])=>(x-a)**2+(y-b)**2);
 const assign=()=>points.map(([x,y])=>{const d=distances(x,y);return d.indexOf(Math.min(...d));});
 const series:[number,number][]=[];
 for(let i=0;i<=it;i++){
  labels=assign();
  series.push([i,points.reduce((s,[x,y],j)=>s+distances(x,y)[labels[j]],0)]);
  if(i===it)break;
  centers=centers.map((prior,j)=>{const group=points.filter((_,i)=>labels[i]===j);return group.length?[group.reduce((s,p)=>s+p[0],0)/group.length,group.reduce((s,p)=>s+p[1],0)/group.length]:prior;});
 }
 return {lines:[],dots:points.map(([x,y],i)=>D(x,y,3,colors[labels[i]])).concat(centers.map(([x,y],i)=>D(x,y,9,colors[i],'Centroid '+(i+1)))),metrics:[M('Inertia',series.at(-1)![1]),M('Iterations',it)],data:[{label:'Cluster inertia',points:series}]};
}));
export function softmax(values:number[],temperature=1){
 const max=Math.max(...values),weights=values.map(v=>Math.exp((v-max)/temperature)),sum=weights.reduce((a,b)=>a+b,0);return weights.map(v=>v/sum);
}
const tokenVectors=[[.7,.15],[.05,.8],[-.4,.5],[.7,-.7],[-.6,-.2],[-.25,.25]];
export function attention(size:number,causal:boolean,temperature:number){
 return tokenVectors.slice(0,size).map(([qx,qy],i)=>softmax(tokenVectors.slice(0,size).map(([kx,ky],j)=>causal&&j>i?-Infinity:(qx*kx+qy*ky)/Math.SQRT2),temperature));
}
export const transformer=model([P('Tokens',2,6,1,5),P('Query row',1,6,1,3),P('Temperature',.1,2,.05,1),select('Attention mask',['Full','Causal'],1)],String.raw`A=\operatorname{softmax}(QK^\top/(\sqrt{d}\,T))`,'Fixed two-dimensional educational embeddings serve as queries and keys. Masked future keys receive zero weight. This computes attention directly and has no trained language model.',([size,query,temp,mask])=>{
 const weights=attention(size,Boolean(mask),temp),row=weights[Math.min(query-1,size-1)];
 return {lines:weights.flatMap((r,i)=>r.map((w,j)=>L([[-.7+1.4*j/(size-1),-.65+1.3*i/(size-1)],[-.56+1.4*j/(size-1),-.65+1.3*i/(size-1)]],w===0?'#3b315c':cyan,1+25*w))),dots:[],metrics:[M('Selected query',Math.min(query,size)),M('Row sum',row.reduce((a,b)=>a+b,0)),M('Maximum selected weight',Math.max(...row))],data:weights.map((r,i)=>({label:'Query '+(i+1),points:r.map((w,j)=>[j+1,w])}))};
});
lab(ai,'Attention Weights',transformer);
lab(ai,'Sequence masking',{...transformer,parameters:transformer.parameters.map(p=>({...p,value:p.label==='Attention mask'?1:p.value}))});
lab(ai,'Softmax class probabilities',model([P('First logit',-5,5,.05,1.5),P('Second logit',-5,5,.05,.5),P('Third logit',-5,5,.05,-.3),P('Temperature',.1,3,.05,1)],String.raw`p_i=e^{z_i/T}/\sum_j e^{z_j/T}`,'Stable softmax subtracts the largest logit before exponentiating.',([a,b,c,t])=>{
 const p=softmax([a,b,c],t);
 return {lines:p.map((v,i)=>L([[i*.6-.6,-.7],[i*.6-.6,v*1.4-.7]],cyan,14)),dots:[],metrics:p.map((v,i)=>M('Class '+(i+1),v)),data:[{label:'Class probabilities',points:p.map((v,i)=>[i+1,v])}]};
}));
lab(ai,'K-nearest neighbor regions',model([P('Test x',-1,1,.01,.24),P('Test y',-1,1,.01,.31),P('Neighbors',1,21,2,5),P('Seed',1,100,1,15)],String.raw`\hat y=\operatorname{majority}(y_i : i\in N_k(x))`,'The predicted class is the unweighted majority vote of the closest points in Euclidean distance.',([x,y,k,seed])=>{
 const samples=dataset(1,seed,54),chosen=[...samples].sort((a,b)=>Math.hypot(a[0]-x,a[1]-y)-Math.hypot(b[0]-x,b[1]-y)).slice(0,k),positive=chosen.reduce((s,p)=>s+p[2],0);
 return {lines:chosen.map(([a,b])=>L([[x,y],[a,b]],white,1)),dots:samples.map(([a,b,c])=>D(a,b,3,c?gold:cyan)).concat([D(x,y,8,violet,'Query')]),metrics:[M('Class 1 votes',positive),M('Prediction',Number(positive>k/2))],data:[{label:'Neighbor labels by rank',points:chosen.map((p,i)=>[i+1,p[2]])}]};
}));
export function qGrid(seed:number,episodes:number,epsilon:number,alpha:number,gamma:number,barrier:number){
 const n=6,goal=n*n-1,wall=new Set([8,14,20,26].filter(cell=>cell!==8+6*barrier));
 const random=rng(seed),q=Array.from({length:n*n},()=>[0,0,0,0]);
 const next=(cell:number,a:number)=>{
  const x=cell%n,y=Math.floor(cell/n),nx=x+(a===0?1:a===1?-1:0),ny=y+(a===2?1:a===3?-1:0),target=nx+n*ny;
  return nx>=0&&nx<n&&ny>=0&&ny<n&&!wall.has(target)?target:cell;
 };
 const choose=(state:number)=>q[state].indexOf(Math.max(...q[state]));
 const scores:[number,number][]=[];
 for(let i=0;i<episodes;i++){
  let state=0,score=0;
  for(let t=0;t<85;t++){
   const a=random()<epsilon?Math.floor(random()*4):choose(state),s=next(state,a),reward=s===goal?1:s===state?-.16:-.04;
   q[state][a]+=alpha*(reward+(s===goal?0:gamma*Math.max(...q[s]))-q[state][a]);
   state=s;score+=reward;if(s===goal)break;
  }
  scores.push([i+1,score]);
 }
 const path=[0];
 while(path.at(-1)!==goal&&path.length<=36){const s=path.at(-1)!,nextState=next(s,choose(s));if(path.includes(nextState))break;path.push(nextState);}
 return {path,scores,goal,wall,q};
}
export const reinforcement=model([P('Training episodes',5,550,5,180),P('Exploration epsilon',.01,1,.01,.25),P('Learning rate',.05,1,.05,.4),P('Discount factor',.1,.99,.01,.92),P('Barrier gap',0,3,1,1),P('Seed',1,100,1,64)],String.raw`Q(s,a)\leftarrow Q(s,a)+\alpha[r+\gamma \max_{a'}Q(s',a')-Q(s,a)]`,'Recompute a seeded grid-world training run. The replay traces the greedy policy learned from actual rewards. A loop ends the replay.',([episodes,epsilon,alpha,gamma,barrier,seed],time)=>{
 const run=qGrid(seed,episodes,epsilon,alpha,gamma,barrier),project=(cell:number):[number,number]=>[-.7+cell%6*.28,.7-Math.floor(cell/6)*.28];
 const points=run.path.map(project);
 return {lines:[L(points,cyan,3)],dots:[...Array.from({length:36},(_,i)=>D(...project(i),run.wall.has(i)?12:3,run.wall.has(i)?violet:white)),D(...project(run.goal),8,gold,'Goal'),D(...points[Math.floor(time*4)%points.length],8,cyan)],metrics:[M('Episodes',episodes),M('Greedy path steps',points.length-1),['Reached goal',run.path.at(-1)===run.goal?'Yes':'No']],data:[{label:'Return per episode',points:run.scores}]};
});
lab(ai,'Q-learning in a grid',reinforcement);
