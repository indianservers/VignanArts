import {D,L,M,P,arrow,cyan,gold,lab,model,select,violet,white,type Bank,type Point} from '../combined/tools';

export const aiNextLearning:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(aiNextLearning,name,model(...args));
const ink='#16243c', bay='#223653', grid='#475b77', muted='#899bb5', mint='#69e6b8', coral='#ff9d94';
const colors=[cyan,violet,mint,coral,gold];
const range=(n:number)=>Array.from({length:n},(_,i)=>i);
const sum=(xs:number[])=>xs.reduce((a,b)=>a+b,0);
const mean=(xs:number[])=>sum(xs)/xs.length;
const clamp=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const sample=(n:number,f:(u:number)=>Point):Point[]=>range(n+1).map(i=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill,width=1)=>({...L([...points,points[0]],color,width),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,color?:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const ring=(x:number,y:number,r:number)=>sample(56,u=>[x+r*Math.cos(u*2*Math.PI),y+r*Math.sin(u*2*Math.PI)]);
const label=(x:number,y:number,s:string,color=white)=>D(x,y,1,color,s);
const pair=(x:number,y:number):Point=>[x,y];
const lineBetween=(a:Point,b:Point,color=grid,width=1.5)=>L([a,b],color,width);
function rail(label:string,parameter:number,value:number,min:number,max:number,y=-.83){
 const at=(x:number):Point=>[-.74+1.48*(x-min)/(max-min),y];
 return {label,parameter,at:at(value),min:at(min),max:at(max)};
}
function seedFn(seed:number){
 let state=seed;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}

const mixturePoints:Point[]=range(24).map(i=>{
 const classId=i>=12?1:0,a=(i%12)*2.39996;
 const scale=.11+.31*((i%12+1)/12);
 return [(classId?.49:-.49)+scale*Math.cos(a), (classId?.17:-.16)+.89*scale*Math.sin(a)];
});
const variance=.092;
const logDensity=(p:Point,c:Point)=>-Math.log(2*Math.PI*variance)-((p[0]-c[0])**2+(p[1]-c[1])**2)/(2*variance);
export function fixedVarianceMixture(left:number,right:number,iteration:number){
 let centers:Point[]=[[left,-.19],[right,.19]],weights=[.5,.5];
 const measure=()=>{
  const logs=mixturePoints.map(p=>centers.map((c,j)=>Math.log(weights[j])+logDensity(p,c)));
  const normalization=logs.map(terms=>{const biggest=Math.max(...terms);return biggest+Math.log(sum(terms.map(v=>Math.exp(v-biggest))));});
  return {r:logs.map((terms,i)=>terms.map(v=>Math.exp(v-normalization[i]))),likelihood:sum(normalization)};
 };
 const history:number[]=[];
 for(let j=0;j<iteration;j++){
  const {r,likelihood}=measure();
  history.push(likelihood);
  const counts=[0,1].map(k=>sum(r.map(row=>row[k])));
  centers=counts.map((count,k)=>[0,1].map(axis=>sum(mixturePoints.map((p,i)=>p[axis]*r[i][k]))/count) as Point);
  weights=counts.map(count=>count/mixturePoints.length);
 }
 const computed=measure();
 return {centers,weights,history:[...history,computed.likelihood],...computed};
}
add('Gaussian mixture EM',[
 P('Left starting center',-.84,-.12,.01,-.68),P('Right starting center',.12,.84,.01,.30),
 P('Completed E/M updates',0,12,1,0),P('Inspect observation',1,24,1,9)
],String.raw`r_{ik}=\frac{\pi_k\mathcal N(x_i\mid\mu_k,\sigma^2I)}{\sum_j\pi_j\mathcal N(x_i\mid\mu_j,\sigma^2I)},\quad\mu'_k=\frac{\sum_i r_{ik}x_i}{\sum_i r_{ik}}`,
 'Drag the two starting centers and step through the likelihood updates. Each observation is split into fractional memberships. The next center uses those memberships as weights. This model fits two means and mixing weights with a shared, fixed variance.',
 ([left,right,step,probe])=>{
  const fitted=fixedVarianceMixture(left,right,step),{centers,r,history,weights,likelihood}=fitted;
  const at=([x,y]:Point):Point=>[x*.58-.18,.94*y+.11];
  const h=rail('completed updates',2,step,0,12);
  const init=centers.map((_,i)=>at([i?right:left,i?.19:-.19]));
  const leftTrack={label:'left center x',parameter:0,at:init[0],min:at([-.84,-.19]),max:at([-.12,-.19])};
  const rightTrack={label:'right center x',parameter:1,at:init[1],min:at([.12,.19]),max:at([.84,.19])};
  const y=.08,w=.43;
  return {lines:[box(-.84,-.54,1.17,1.15,ink),...centers.flatMap((c,j)=>[.24,.39].map(radius=>L(ring(...c,radius).map(at),colors[j],radius>.3?1:2))),
   ...mixturePoints.flatMap((p,i)=>{
    const [x,y]=at(p),a0=r[i][0];
    return [L(sample(22,u=>[x+.022*Math.cos(2*Math.PI*a0*u),y+.030*Math.sin(2*Math.PI*a0*u)]),cyan,2),
     L(sample(22,u=>[x+.022*Math.cos(2*Math.PI*(a0+(1-a0)*u)),y+.030*Math.sin(2*Math.PI*(a0+(1-a0)*u))]),violet,2)];
   }),box(.43,y,w,.15,bay),box(.43,y,w*r[probe-1][0],.15,cyan),box(.43+w*r[probe-1][0],y,w*r[probe-1][1],.15,violet),
   lineBetween(leftTrack.min,leftTrack.max,muted),lineBetween(rightTrack.min,rightTrack.max,muted),lineBetween(h.min,h.max)],
   dots:[label(-.82,.74,'Mixture and memberships'),label(.43,.48,'Selected point'),
    ...centers.map((c,i)=>D(...at(c),7,colors[i])),D(...at(mixturePoints[probe-1]),3,gold),D(...h.at,4,gold)],
   handles:[h,leftTrack,rightTrack],metrics:[M('Log likelihood',likelihood),M('Left membership',r[probe-1][0]),M('Right membership',r[probe-1][1]),M('Fitted left component weight',weights[0])],
   data:[{label:'Observed log likelihood by update',points:history.map((v,i)=>[i,v])},{label:'Left responsibility by observation',points:r.map((row,i)=>[i+1,row[0]])}]};
 });

const normalTray=[1,2,3,4,5];
export function normalizeTray(xs:number[],epsilon:number,center=mean(xs),variance=mean(xs.map(x=>(x-center)**2))){
 return xs.map(x=>(x-center)/Math.sqrt(variance+epsilon));
}
add('Batch normalization statistics',[
 P('Outlying activation',-1,11,.1,8.6),P('Learned scale',.25,2,.05,1),P('Learned offset',-1,1,.05,0),
 P('Numerical epsilon',.01,.51,.01,.05),select('Batch fixture',['Five values + probe','Constant batch'])
],String.raw`y_i=\gamma(x_i-\mu)/\sqrt{\sigma^2+\varepsilon}+\beta`,
 'Drag the last activation on the raw row. Compare the training row, which recomputes the batch moments, with the inference row, which uses stored moments from an earlier calibration. The constant-batch preset shows why epsilon prevents a zero denominator.',
 ([out,scale,offset,eps,fixture])=>{
  const values=fixture?range(6).map(()=>out):[...normalTray,out],mu=mean(values),v=mean(values.map(n=>(n-mu)**2));
  const affine=(xs:number[])=>xs.map(x=>scale*x+offset);
  const trained=affine(normalizeTray(values,eps,mu,v)),inferred=affine(normalizeTray(values,eps,3,2));
  const raw=(x:number)=>-.77+1.54*(x+1)/12;
  const normalized=(x:number)=>-.75+1.50*(x+8)/21;
  const h={label:'outlying activation',parameter:0,at:pair(raw(out),.46),min:pair(raw(-1),.46),max:pair(raw(11),.46)};
  const rows=[{y:.46,project:raw,items:values,text:'Activations',color:mint},
   {y:-.04,project:normalized,items:trained,text:'Training · live batch',color:cyan},
   {y:-.55,project:normalized,items:inferred,text:'Inference · stored moments',color:violet}];
  return {lines:rows.flatMap(({y,project})=>[
   box(-.86,y-.15,1.72,.31,ink),
   lineBetween([-.77,y],[.78,y],grid,2),L([[project(0),y-.105],[project(0),y+.105]],muted),
   ...range(13).map(i=>lineBetween([-.76+i*.128,y-.07],[-.76+i*.128,y-.034],grid))]),
   dots:rows.flatMap(({y,items,project,text,color})=>[label(-.82,y+.22,text,color),
    ...items.map((x,i)=>D(clamp(project(x),-.84,.84),i===5?y:y-.03, i===5?7:4,i===5?gold:color))]),
   handles:[h],metrics:[M('Live mean',mu),M('Live population variance',v),M('Training probe',trained[5]),M('Inference probe',inferred[5])],
   data:[{label:'Training value by activation',points:trained.map((y,i)=>[i+1,y])},{label:'Inference value by activation',points:inferred.map((y,i)=>[i+1,y])}]};
 });

export function tdTarget(reward:number,value:number,gamma:number,terminal:boolean){return reward+(terminal?0:gamma*value);}
add('Temporal difference targets',[
 P('Immediate reward',-3,5,.1,1),P('Successor estimate',-3,8,.1,5),P('Discount factor',0,1,.01,.8),
 P('Step size',0,1,.01,.25),select('Picked transition',['A → B','B → terminal'])
],String.raw`y=r+\gamma V(s'),\quad V_{\rm new}(s)=V(s)+\alpha[y-V(s)]`,
 'Pick an edge and add its immediate reward to the discounted value of the next state. Move the step size to send the current estimate partway toward the target. When the destination is terminal the successor term is zero.',
 ([reward,next,gamma,alpha,terminal])=>{
  const prior=terminal?next:2, successor=terminal?0:gamma*next,target=tdTarget(reward,next,gamma,Boolean(terminal)), updated=prior+alpha*(target-prior);
  const x=(v:number)=>v*.069-.08;
  const centers:Point[]=[[-.65,.57],[0,.57],[.64,.57]];
  const h={label:'step size',parameter:3,min:pair(-.72,-.76),max:pair(.72,-.76),at:pair(-.72+1.44*alpha,-.76)};
  const bar=(from:number,to:number,y:number,color:string)=>box(Math.min(x(from),x(to)),y,Math.abs(x(to)-x(from)),.12,color);
  return {lines:[...arrow([-.54,.57],[-.12,.57],terminal?grid:cyan),...arrow([.11,.57],[.52,.57],terminal?cyan:grid),
    ...centers.map(p=>polygon(ring(...p,.11),bay,grid,2)),
    lineBetween([-.79,-.18],[.85,-.18]),lineBetween([x(0),-.21],[x(0),.20],muted),
    bar(0,reward,-.04,cyan),bar(reward,target,-.04,violet),
    lineBetween([-.78,-.43],[.86,-.43]),lineBetween([x(prior),-.43],[x(target),-.43],grid,5),
    lineBetween([x(prior),-.43],[x(updated),-.43],mint,5),lineBetween(h.min,h.max)],
   dots:[label(-.67,.54,'A'),label(-.023,.54,'B'),label(.54,.38,'Terminal'),label(-.79,.24,'Reward',cyan),label(-.23,.24,'Discounted successor',violet),
    label(-.79,-.56,'Estimate update',mint),D(x(prior),-.43,4,muted),D(x(target),-.43,5,gold),D(x(updated),-.43,6,mint),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Composed target',target),M('Bootstrapped term',successor),M('TD error',target-prior),M('Updated estimate',updated)],
   data:[{label:'Target, prior and updated estimate',points:[[0,target],[1,prior],[2,updated]]}]};
 });

const rawCoefficients=[2,-1.45,1.07,.61,-.28],validCoefficients=[1.72,-1.19,.72,0,0];
export function coefficientAt(raw:number,lambda:number,ridge:boolean){
 return ridge?raw/(1+lambda):Math.sign(raw)*Math.max(0,Math.abs(raw)-lambda);
}
add('Regularization paths',[
 P('Penalty strength',0,2.5,.025,.42),select('Penalty family',['Lasso · L1','Ridge · L2']),P('Coefficient to inspect',1,5,1,3)
],String.raw`\hat\beta^{L_1}_j=\operatorname{sign}(z_j)(|z_j|-\lambda)_+,\qquad \hat\beta^{L_2}_j=z_j/(1+\lambda)`,
 'Drag the penalty gate through the coefficient paths. With independent, standardized features, L1 switches coefficients off exactly. L2 continuously shrinks them. Inspect how a selected coefficient contributes to squared error on a synthetic validation fixture.',
 ([lambda,method,selected])=>{
  const at=([l,b]:Point):Point=>[-.82+l*.63,.18+b*.26];
  const coeffs=rawCoefficients.map(b=>coefficientAt(b,lambda,Boolean(method)));
  const paths=rawCoefficients.map(b=>sample(80,u=>[u*2.5,coefficientAt(b,u*2.5,Boolean(method))]));
  const h={label:'penalty strength',parameter:0,at:pair(at([lambda,0])[0],-.80),min:pair(-.82,-.80),max:pair(.755,-.80)};
  const error=coeffs.map((b,i)=>(b-validCoefficients[i])**2);
  const j=selected-1;
  return {lines:[box(-.87,-.38,1.68,1.16,ink),lineBetween(at([0,0]),at([2.5,0])),
    ...paths.map((p,i)=>L(p.map(at),colors[i],i===j?4:1.7)),
    lineBetween([h.at[0],-.39],[h.at[0],.77],gold,1.8),
    ...error.map((value,i)=>box(-.78+.32*i,-.61,.25*clamp(value/1.5,0,1),.07,colors[i])),
    lineBetween(h.min,h.max)],
   dots:[label(-.83,.88,'Coefficient paths'),label(-.83,-.48,'Validation error by coefficient'),D(...h.at,5,gold),
    ...coeffs.map((b,i)=>D(...at([lambda,b]),i===j?6:3,colors[i]))],
   handles:[h],metrics:[M('Selected coefficient',coeffs[j]),M('Selected validation error',error[j]),M('Total validation error',sum(error)),M('Nonzero coefficients',coeffs.filter(x=>Math.abs(x)>1e-12).length)],
   data:paths.map((points,i)=>({label:'Coefficient '+(i+1)+' by penalty strength',points}))};
 });

const forestData=range(32).map(i=>{
 const random=seedFn(i+14),x=2*(i%8)/7-1,y=2*Math.floor(i/8)/3-1,z=random();
 return {features:[x,y],y:Number(x+.28*Math.sin(4*y)+.53*y+(z-.5)*.64>0)};
});
function growForest(seed:number){
 const random=seedFn(seed);
 return range(5).map(()=>{
  const boot=range(forestData.length).map(()=>Math.floor(random()*forestData.length));
  const feature=random()<.5?0:1;
  const impurity=(indices:number[])=>{
   const p=mean(indices.map(i=>forestData[i].y));
   return indices.length*2*p*(1-p);
  };
  const candidates=range(13).map(i=>-.85+i*.14).map(threshold=>{
   const a=boot.filter(i=>forestData[i].features[feature]<threshold),b=boot.filter(i=>forestData[i].features[feature]>=threshold);
   return {threshold,a,b,loss:a.length&&b.length?impurity(a)+impurity(b):Infinity};
  });
  const best=candidates.reduce((a,b)=>a.loss<b.loss?a:b);
  const majority=(indices:number[])=>Number(mean((indices.length?indices:boot).map(i=>forestData[i].y))>=.5);
  return {feature,boot,threshold:best.threshold,votes:[majority(best.a),majority(best.b)]};
 });
}
add('Random forest votes',[
 P('Query feature x',-1,1,.01,.24),P('Query feature y',-1,1,.01,.31),P('Resample seed',1,99,1,12),P('Inspect tree',1,5,1,2)
],String.raw`\hat y=\operatorname{mode}\{h_1(x),\ldots,h_5(x)\}`,
 'Drag the query across a training map. Follow the highlighted branch in five independently bootstrapped stumps and compare their votes. Selecting a tree reveals its split and which samples it drew. Vote share is a fraction of trees.',
 ([x,y,seed,focus])=>{
  const trees=growForest(seed),chosen=trees[focus-1];
  const vote=trees.map(tree=>tree.votes[[x,y][tree.feature]>=tree.threshold?1:0]),count=sum(vote);
  const at=([x,y]:Point):Point=>[-.48+.32*x,.28+.29*y];
  const h={label:'query feature x',parameter:0,at:at([x,y]),min:at([-1,y]),max:at([1,y])};
  const branch=trees.flatMap((tree,i)=>{
   const cx=-.73+.36*i,cy=-.29;
   const selected=[x,y][tree.feature]>=tree.threshold?1:0;
   return [box(cx-.14,cy-.31,.28,.51,i===focus-1?bay:ink),...[-1,1].map((s,k)=>lineBetween([cx,cy+.07],[cx+s*.075,cy-.11],k===selected?gold:grid,k===selected?3:1.5)),
    box(cx-.1,cy-.23,.20,.074,vote[i]?cyan:violet)];
  });
  const split:Point[]=chosen.feature===0?[[chosen.threshold,-1],[chosen.threshold,1]]:[[-1,chosen.threshold],[1,chosen.threshold]];
  return {lines:[box(-.84,-.05,.73,.66,ink),lineBetween(at(split[0]),at(split[1]),gold,1.7),...branch,
    box(.13,.25,.69,.17,bay),box(.13,.25,.69*count/5,.17,cyan),box(.13+.69*count/5,.25,.69*(1-count/5),.17,violet)],
   dots:[label(-.83,.73,'Selected bootstrap sample'),label(.12,.57,'Vote share'),
    ...forestData.map((record,i)=>D(...at(record.features as Point),chosen.boot.includes(i)?4:2,chosen.boot.includes(i)?record.y?cyan:violet:muted)),
    D(...h.at,5,gold),...range(5).map(i=>label(-.84+.36*i,-.70,'Tree '+(i+1),i===focus-1?gold:white))],
   handles:[h],metrics:[M('Class 1 votes',count),M('Class 0 votes',5-count),M('Predicted class',Number(count>=3)),M('Selected split threshold',chosen.threshold)],
   data:[{label:'Class vote by tree',points:vote.map((v,i)=>[i+1,v])}]};
 });

const moon:Point[]=range(16).map(i=>{
 const a=Math.PI*(i%8)/7;
 return i<8?[-.30+.62*Math.cos(a),-.14+.55*Math.sin(a)]:[.30-.62*Math.cos(a),.17-.55*Math.sin(a)];
});
const sqDist=(a:Point,b:Point)=>(a[0]-b[0])**2+(a[1]-b[1])**2;
function jacobi(input:number[][]){
 const n=input.length,a=input.map(row=>row.slice());
 const v=range(n).map(i=>range(n).map((j):number=>+(i===j)));
 for(let step=0;step<220;step++){
  let p=0,q=1,best=0;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(a[i][j])>best){best=Math.abs(a[i][j]);p=i;q=j;}
  if(best<1e-11)break;
  const diagP=a[p][p],diagQ=a[q][q],off=a[p][q];
  const phi=.5*Math.atan2(2*off,diagQ-diagP),c=Math.cos(phi),s=Math.sin(phi);
  for(let k=0;k<n;k++){
   const vp=v[k][p],vq=v[k][q];
   v[k][p]=c*vp-s*vq;v[k][q]=s*vp+c*vq;
   if(k!==p&&k!==q){
    const kp=a[k][p],kq=a[k][q];
    a[k][p]=a[p][k]=c*kp-s*kq;
    a[k][q]=a[q][k]=s*kp+c*kq;
   }
  }
  a[p][p]=c*c*diagP+s*s*diagQ-2*s*c*off;
  a[q][q]=s*s*diagP+c*c*diagQ+2*s*c*off;
  a[p][q]=a[q][p]=0;
 }
 return range(n).map(i=>({lambda:a[i][i],vector:v.map(row=>row[i])})).sort((a,b)=>a.lambda-b.lambda);
}
export function moonLaplacian(radius:number,sigma:number){
 const weights=moon.map((p,i)=>moon.map((q,j)=>{
  const d=sqDist(p,q);
  return i!==j&&d<=radius*radius?Math.exp(-d/(2*sigma*sigma)):0;
 }));
 const laplacian=weights.map((row,i)=>row.map((v,j)=>i===j?sum(row):-v));
 return {weights,eigen:jacobi(laplacian)};
}
add('Spectral clustering similarity',[
 P('Connection radius',.17,.75,.01,.28),P('Gaussian bandwidth',.1,.7,.01,.23),P('Node to follow',1,16,1,5)
],String.raw`W_{ij}=\exp[-\|x_i-x_j\|^2/(2\sigma^2)],\quad L=D-W`,
 'Expand the graph radius until the two curved chains connect. Thick edges mean high similarity. The right plot shows coordinates from two low Laplacian eigenvectors. The highlighted observation is the same node in both views. When the graph is disconnected, the basis of its zero eigenvalue subspace can rotate.',
 ([radius,sigma,probe])=>{
  const {weights,eigen}=moonLaplacian(radius,sigma), j=probe-1;
  const at=([x,y]:Point):Point=>[-.45+.40*x,.08+.73*y];
  const norm=Math.max(.3,...eigen[1].vector.map(Math.abs),...eigen[2].vector.map(Math.abs));
  const embedded=(i:number):Point=>[.46+.31*eigen[1].vector[i]/norm,.12+.48*eigen[2].vector[i]/norm];
  const h=rail('connection radius',0,radius,.17,.75);
  const edges=weights.flatMap((row,i)=>row.flatMap((w,k)=>i<k&&w>0?[L([at(moon[i]),at(moon[k])],i===j||k===j?gold:grid,1+3*w)]:[]));
  return {lines:[box(-.87,-.57,.84,1.26,ink),box(.03,-.57,.84,1.26,ink),...edges,
    lineBetween([.12,.12],[.80,.12]),lineBetween([.46,-.43],[.46,.60]),lineBetween(h.min,h.max)],
   dots:[label(-.84,.81,'Weighted neighbor graph'),label(.06,.81,'Laplacian embedding'),...moon.flatMap((p,i)=>[
    D(...at(p),i===j?7:4,i===j?gold:colors[+(i>=8)]),D(...embedded(i),i===j?7:4,i===j?gold:colors[+(i>=8)])]),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Connected components',eigen.filter(v=>Math.abs(v.lambda)<1e-7).length),M('Selected weighted degree',sum(weights[j])),M('Second eigenvalue',Math.max(0,eigen[1].lambda))],
   data:[{label:'Laplacian eigenvalue by sorted index',points:eigen.map((v,i)=>[i+1,v.lambda])},{label:'Selected-node edge weight by neighbor',points:weights[j].map((w,i)=>[i+1,w])}]};
 });

const activations=[.8,-.45,.62,1.12];
export function dropoutDeck(keep:number){
 return range(16).map(mask=>{
  const bits=range(4).map(i=>(mask>>i)&1);
  const n=sum(bits);
  return {bits,p:keep**n*(1-keep)**(4-n),output:sum(activations.map((a,i)=>a*bits[i]/keep))};
 });
}
add('Dropout ensemble intuition',[
 P('Keep probability',.25,.95,.01,.5),P('Mask card',0,15,1,5),P('Input gain',.4,1.6,.05,1)
],String.raw`z_m=\sum_i m_ia_i/p,\quad m_i\sim\operatorname{Bernoulli}(p),\quad E[z_m]=\sum_i a_i`,
 'Step through the sixteen masks for four hidden units. Dropped units stop sending a signal, while kept activations are divided by the keep probability. Weighted mask outputs preserve the expected linear output. The equality applies before a nonlinear activation.',
 ([keep,index,gain])=>{
  const masks=dropoutDeck(keep),chosen=masks[index];
  const low=Math.min(...masks.map(m=>m.output))*gain,high=Math.max(...masks.map(m=>m.output))*gain;
  const maxProbability=Math.max(...masks.map(m=>m.p));
  const p=(v:number)=>-.77+(v-low)*1.54/(high-low);
  const h=rail('mask card',1,index,0,15);
  const nodes=range(4).map(i=>pair(-.51+i*.34,.29));
  const reference=sum(activations)*gain;
  return {lines:[...nodes.flatMap(([x,y],i)=>[box(x-.09,y-.10,.18,.20,chosen.bits[i]?bay:ink),
    ...(chosen.bits[i]?[lineBetween([0,.57],[x,y+.10],cyan,2),lineBetween([x,y-.10],[0,-.04],mint,2)]:[])]),
    box(-.08,-.16,.16,.16,bay,mint),lineBetween([-.80,-.60],[.80,-.60]),
    ...masks.map(({p:prob,output},i)=>lineBetween([p(output*gain),-.60],[p(output*gain),-.60+.25*prob/maxProbability],i===index?gold:violet,i===index?5:2)),
    lineBetween([p(reference),-.65],[p(reference),-.33],mint,2),lineBetween(h.min,h.max)],
   dots:[label(-.78,.82,'Mask-controlled network'),label(-.78,-.27,'Weighted output deck'),D(0,.57,7,cyan),D(0,-.08,5,mint),
    ...nodes.map(([x,y],i)=>D(x,y,chosen.bits[i]?6:3,chosen.bits[i]?white:muted)),D(...h.at,4,gold)],
   handles:[h],metrics:[M('Kept units',sum(chosen.bits)),M('Selected output',chosen.output*gain),M('Selected mask probability',chosen.p),
    M('Expected masked output',sum(masks.map(m=>m.output*m.p))*gain),M('Output with no mask',reference)],
   data:[{label:'Output by mask index',points:masks.map((m,i)=>[i,m.output*gain])},{label:'Probability by mask index',points:masks.map((m,i)=>[i,m.p])}]};
 });

function shuffled(items:number[],seed:number){
 const copy=items.slice(),random=seedFn(seed);
 for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
 return copy;
}
const permuteData=range(18).map(i=>{
 const x=Math.sin(i*1.13),u=Math.cos(i*2.03),z=Math.sin(i*2.614+.8),e=.13*Math.sin(3.1*i);
 return {x,u,z,y:1.11*x+.69*u+e};
});
add('Permutation importance',[
 select('Unlock feature',['Signal x','Signal u','Unused decoy','Shuffle both signals']),P('Shuffle seed',1,101,1,12),
 P('Feature correlation',0,.95,.05,.45),P('Selected held-out row',1,18,1,7)
],String.raw`I_j=\operatorname{MSE}(y,f(X_{\pi(j)}))-\operatorname{MSE}(y,f(X))`,
 'Shuffle one feature column while keeping each label in place. The fixed predictor then scores the changed records. Shuffling its unused decoy leaves every prediction unchanged. Correlated features change the inputs and can make shuffling create combinations the predictor would seldom see.',
 ([feature,seed,correlation,row])=>{
  const xs=permuteData.map(r=>r.x),us=permuteData.map(r=>correlation*r.x+Math.sqrt(1-correlation**2)*r.u),zs=permuteData.map(r=>r.z);
  const before=[xs,us,zs], after=before.map((col,i)=>feature===i||feature===3&&i<2?shuffled(col,seed):col);
  const truth=permuteData.map((r,i)=>r.y+.69*(us[i]-r.u));
  const predict=(cols:number[][])=>truth.map((_,i)=>1.11*cols[0][i]+.69*cols[1][i]);
  const orig=predict(before),changed=predict(after),error=(xs:number[])=>mean(xs.map((v,i)=>(v-truth[i])**2));
  const e0=error(orig),e1=error(changed);
  const h=rail('selected held-out row',3,row,1,18);
  const heat=(n:number)=>n>0?n>.44?'#39bbad':'#417b86':n<-.44?'#8c6dbf':'#544a7e';
  const cells=(cols:number[][],x0:number)=>cols.flatMap((col,j)=>col.map((n,i)=>box(x0+j*.18,.53-i*.054,.162,.043,heat(n))));
  const y=.51-(row-1)*.054;
  return {lines:[box(-.89,-.46,.61,1.12,ink),box(-.10,-.46,.61,1.12,ink),...cells(before,-.84),...cells(after,-.05),
   lineBetween([-.87,y],[.50,y],gold,1.5),...arrow([-.25,.08],[-.12,.08],gold),
   box(.58,-.4,.28,.93,bay),box(.63,-.35,.064,.66*clamp(e0/2.5,0,1),cyan),
   box(.75,-.35,.064,.66*clamp(e1/2.5,0,1),violet),lineBetween(h.min,h.max)],
   dots:[label(-.86,.79,'Original rows'),label(-.08,.79,'Permuted rows'),label(.58,.66,'MSE'),D(...h.at,4,gold)],
   handles:[h],metrics:[M('Original error',e0),M('Permuted error',e1),M('Error increase',e1-e0),M('Selected prediction change',changed[row-1]-orig[row-1])],
   data:[{label:'Original prediction by held-out row',points:orig.map((v,i)=>[i+1,v])},{label:'Permuted prediction by held-out row',points:changed.map((v,i)=>[i+1,v])}]};
 });

export function delayedReturn(reward:number,gamma:number,delay:number,horizon:number){return delay<=horizon?gamma**delay*reward:0;}
add('Discount factor and horizon',[
 P('Discount factor',0,1,.01,.72),P('Delayed reward step',1,8,1,3),P('Evaluation horizon',0,8,1,8),
 P('Delayed reward amount',1,8,.1,4)
],String.raw`G_{0:H}=\sum_{t=0}^{H}\gamma^tr_t`,
 'Move the larger reward farther down the second route. The upper route pays two units immediately. The height of a filled tile shows discounted value, and the horizon gate excludes rewards beyond it. Find where the earlier and later choices tie.',
 ([gamma,delay,horizon,amount])=>{
  const x=(step:number)=>-.69+step*.18;
  const h={label:'delayed reward step',parameter:1,at:pair(x(delay),-.41),min:pair(x(1),-.41),max:pair(x(8),-.41)};
  const delayed=delayedReturn(amount,gamma,delay,horizon);
  const frame=(y:number)=>[lineBetween([x(0),y],[x(8),y],grid,2),...range(9).map(i=>lineBetween([x(i),y-.018],[x(i),y+.038],muted))];
  return {lines:[box(-.86,-.58,1.75,1.13,ink),...frame(.22),...frame(-.41),
   box(x(0)-.042,.22,.084,.082,cyan),box(x(delay)-.043,-.41,.086,.041*amount,bay,violet),
   box(x(delay)-.033,-.41,.066,.041*delayed,violet),
   lineBetween([x(horizon),-.55],[x(horizon),.55],gold,.9),
   lineBetween([-.70,-.68],[.77,-.68]),box(-.70,-.78,.18,.075,cyan),box(-.48,-.78,.09*delayed,.075,violet)],
   dots:[label(-.82,.74,'Which route pays more?'),label(-.81,.36,'Immediate route',cyan),label(-.81,-.25,'Delayed route',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Early return',2),M('Later return',delayed),M('Return difference',delayed-2),['Better route',Math.abs(delayed-2)<1e-10?'Tie':delayed>2?'Delayed':'Immediate']],
   data:[{label:'Discounted value by reward step',points:range(9).map(i=>[i,delayedReturn(amount,gamma,i,horizon)])}]};
 });

const truthCurve=(x:number)=>.68*Math.sin(3.8*x)+.28*x;
function trainPolynomial(xs:number[],ys:number[],degree:number){
 const cols=degree+1;
 const table=range(cols).map(i=>[
  ...range(cols).map(j=>sum(xs.map(x=>x**(i+j)))+(i===j?1e-5:0)),
  sum(xs.map((x,j)=>x**i*ys[j]))
 ]);
 for(let i=0;i<cols;i++){
  const pivot=range(cols).slice(i).reduce((a,k)=>Math.abs(table[k][i])>Math.abs(table[a][i])?k:a,i);
  [table[i],table[pivot]]=[table[pivot],table[i]];
  const denom=table[i][i];
  for(let j=i;j<=cols;j++)table[i][j]/=denom;
  for(let k=0;k<cols;k++)if(k!==i){
   const f=table[k][i];
   for(let j=i;j<=cols;j++)table[k][j]-=f*table[i][j];
  }
 }
 const fit=table.map(row=>row[cols]);
 return (x:number)=>sum(fit.map((c,i)=>c*x**i));
}
export function errorDecomposition(predictions:number[],truth:number,noiseVariance:number){
 const average=mean(predictions),bias=(average-truth)**2,variance=mean(predictions.map(v=>(v-average)**2));
 return {bias,variance,noiseVariance,total:bias+variance+noiseVariance};
}
add('Bias variance decomposition',[
 P('Polynomial degree',0,7,1,3),P('Observation noise',0,.5,.01,.23),P('Probe location',-1,1,.01,.61),P('Training ensembles',8,28,2,18)
],String.raw`E[(Y-\hat f(x))^2]=\operatorname{Bias}(x)^2+\operatorname{Var}(\hat f(x))+\sigma^2`,
 'Raise polynomial degree to change both the ensemble’s fit and its sensitivity to the training sample. Each trace is fitted to different observations of the same curve. Move the probe to split expected test error into squared bias, prediction variance, and independent observation noise.',
 ([degree,noise,probe,count])=>{
  const fitted=range(count).map((_,i)=>{
   const random=seedFn(721+i*5729),xs=range(15).map(j=>-.88+1.76*(j+random()-.5)/14);
   const ys=xs.map(x=>truthCurve(x)+noise*(random()*2-1)*Math.sqrt(3));
   return trainPolynomial(xs,ys,degree);
  });
  const at=([x,y]:Point):Point=>[-.15+x*.62,.13+clamp(y,-1.8,1.8)*.32];
  const traces=fitted.map(f=>sample(55,u=>[2*u-1,f(2*u-1)]));
  const predictions=fitted.map(f=>f(probe)),truth=truthCurve(probe);
  const {bias,variance,noiseVariance,total}=errorDecomposition(predictions,truth,noise*noise);
  const h={label:'probe location',parameter:2,min:at([-1,-1.8]),max:at([1,-1.8]),at:at([probe,-1.8])};
  const pieces=[bias,variance,noiseVariance],denom=Math.max(.1,total);
  return {lines:[box(-.84,-.49,1.33,1.22,ink),lineBetween(at([-1,0]),at([1,0])),
   ...traces.map(curve=>L(curve.map(at),'#536597',1.05)),L(sample(72,u=>[u*2-1,truthCurve(u*2-1)]).map(at),mint,2.7),
   lineBetween([h.at[0],-.48],[h.at[0],.73],gold,1.25),
   ...pieces.map((part,i)=>box(.61,-.41+.34*i,.22*part/denom,.15,colors[i])),
   lineBetween(h.min,h.max)],
   dots:[label(-.82,.86,'Fits across training samples'),label(.56,.73,'Test error'),
    label(.56,-.22,'Bias squared',cyan),label(.56,.12,'Variance',violet),label(.56,.46,'Noise',mint),
    D(...at([probe,truth]),5,mint),D(...at([probe,mean(predictions)]),5,gold),D(...h.at,4,gold)],
   handles:[h],metrics:[M('Squared bias',bias),M('Ensemble variance',variance),M('Independent test noise variance',noiseVariance),M('Expected squared error estimate',total)],
   data:[{label:'Ensemble prediction at probe',points:predictions.map((v,i)=>[i+1,v])},{label:'Bias squared, variance, noise',points:pieces.map((v,i)=>[i+1,v])}]};
 });

const boostData=range(21).map(i=>{
 const x=-1+i*.1;
 return {x,y:.64*Math.sin(3.6*x)+.31*x+.20*Math.cos(i*1.8)};
});
export function boostedStumps(rounds:number,rate:number){
 const baseline=mean(boostData.map(v=>v.y));
 const fit=boostData.map(()=>baseline);
 const history=[mean(fit.map((f,i)=>(boostData[i].y-f)**2))];
 const stumps:{threshold:number;left:number;right:number}[]=[];
 let residuals=fit.map((f,i)=>boostData[i].y-f);
 for(let round=0;round<rounds;round++){
  residuals=fit.map((f,i)=>boostData[i].y-f);
  const steps=range(boostData.length-1).map(i=>{
   const left=mean(residuals.slice(0,i+1)),right=mean(residuals.slice(i+1));
   return {threshold:boostData[i].x+.05,left,right,loss:sum(residuals.map((r,k)=>(r-(k<=i?left:right))**2))};
  });
  const best=steps.reduce((a,b)=>a.loss<=b.loss?a:b);
  stumps.push(best);
  fit.forEach((_,i)=>{fit[i]+=rate*(boostData[i].x<best.threshold?best.left:best.right);});
  history.push(mean(fit.map((f,i)=>(boostData[i].y-f)**2)));
 }
 return {fit,history,stumps,residuals};
}
add('Boosted stump sequence',[
 P('Boosting rounds',0,18,1,4),P('Shrinkage rate',.05,1,.05,.50),
 select('Evidence panel',['Residuals used for latest stump','Training loss by round'])
],String.raw`f_m(x)=f_{m-1}(x)+\eta h_m(x),\quad h_m\text{ fits }y-f_{m-1}(x)`,
 'Add one regression stump at a time. Each stump picks the threshold and two residual means that reduce squared training error most. Compare its step-shaped contribution with the residuals it was trained on. A smaller shrinkage rate adds a smaller part of each correction.',
 ([rounds,rate,mode])=>{
  const {fit,history,stumps,residuals}=boostedStumps(rounds,rate);
  const current=stumps.at(-1),at=([x,y]:Point):Point=>[x*.77,.30+y*.33];
  const h=rail('boosting rounds',0,rounds,0,18);
  const fitLine=fit.flatMap((y,i)=>i?[at([boostData[i].x-.05,fit[i-1]]),at([boostData[i].x-.05,y]),at([boostData[i].x,y])]:[at([-1,y])]);
  const baseline=-.43,probe=(x:number)=>x*.77;
  return {lines:[box(-.85,-.04,1.70,.80,ink),box(-.85,-.68,1.70,.53,ink),L(fitLine,cyan,2.8),
   ...(current?[lineBetween([probe(current.threshold),-.66],[probe(current.threshold),.73],gold,1.5)]:[]),
   ...(mode?[L(history.map((v,i)=>[-.78+1.56*i/18,-.65+v/history[0]*.43]),violet,2.5)]:
    [lineBetween([-.78,baseline],[.78,baseline]),...residuals.map((r,i)=>lineBetween([probe(boostData[i].x),baseline],[probe(boostData[i].x),baseline+r*.25],r>0?mint:coral,2))]),
   lineBetween(h.min,h.max)],
   dots:[label(-.80,.88,'Combined step predictions'),label(-.80,-.077,mode?'Training loss':'Residuals before latest update'),
    ...boostData.map(p=>D(...at([p.x,p.y]),3,white)),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Training MSE',history.at(-1)!),M('Starting MSE',history[0]),
    current?M('Latest split',current.threshold):['Latest split','Add an update']],
   data:[{label:'Training loss by round',points:history.map((v,i)=>[i,v])},{label:'Fitted output by training input',points:fit.map((v,i)=>[boostData[i].x,v])}]};
 });

const tsInputs=range(16).map(i=>{
 const g=Math.floor(i/4),a=(i%4)*1.61+.22*g;
 return [Math.cos(g*Math.PI*.5)*1.54+.48*Math.cos(a),Math.sin(g*Math.PI*.5)*1.54+.48*Math.sin(a),.55*Math.sin(g*1.1+a)] as const;
});
export function exactTsne(perplexity:number,iterations:number,seed:number){
 const n=tsInputs.length,ids=range(n);
 const target=Math.log(perplexity);
 const conditional=tsInputs.map((p,i)=>{
  const distances=tsInputs.map((q,j)=>i===j?Infinity:sum(p.map((a,k)=>(a-q[k])**2)));
  const min=Math.min(...distances);
  let low=0,high=256,row:number[]=[];
  for(let s=0;s<36;s++){
   const beta=(low+high)/2,terms=distances.map(d=>Math.exp(-beta*(d-min))),denom=sum(terms);
   row=terms.map(w=>w/denom);
   const h=-sum(row.map(w=>w>0?w*Math.log(w):0));
   if(h>target)low=beta;else high=beta;
  }
  return row;
 });
 const joint=ids.map(i=>ids.map(j=>(conditional[i][j]+conditional[j][i])/(2*n)));
 const random=seedFn(seed),coordinates:Point[]=ids.map(()=>[(random()-.5)*.35,(random()-.5)*.35]);
 const currentWeights=()=>coordinates.map((p,i)=>coordinates.map((q,j)=>i===j?0:1/(1+sqDist(p,q))));
 const velocity:Point[]=ids.map(()=>[0,0]);
 for(let k=0;k<iterations;k++){
  const weight=currentWeights(),z=sum(weight.map(sum));
  const gradient=ids.map(i=>ids.reduce<Point>((a,j)=>{
   const factor=4*(joint[i][j]-weight[i][j]/z)*weight[i][j];
   return [a[0]+factor*(coordinates[i][0]-coordinates[j][0]),a[1]+factor*(coordinates[i][1]-coordinates[j][1])];
  },[0,0]));
  coordinates.forEach((p,i)=>{
   const [dx,dy]=gradient[i];
   velocity[i][0]=.64*velocity[i][0]-8*dx;
   velocity[i][1]=.64*velocity[i][1]-8*dy;
   p[0]+=velocity[i][0];p[1]+=velocity[i][1];
  });
 }
 const weight=currentWeights(),normalization=sum(weight.map(sum)),output=weight.map(row=>row.map(w=>w/normalization));
 const kl=sum(joint.map((row,i)=>sum(row.map((p,j)=>i!==j&&p>0?p*Math.log(p/output[i][j]):0))));
 return {joint,output,coordinates,kl};
}
add('t-SNE embedding intuition',[
 P('Perplexity',2,12,1,5),P('Optimization steps',0,150,5,105),P('Layout seed',1,15,1,4),P('Point to follow',1,16,1,6)
],String.raw`p_{ij}=(p_{j\mid i}+p_{i\mid j})/(2n),\quad q_{ij}\propto(1+\|z_i-z_j\|^2)^{-1},\quad C=\operatorname{KL}(P\|Q)`,
 'Select a point and compare its source links with links in the live embedding. Perplexity sets the effective neighborhood size. Change the seed or scrub the optimizer to see how layouts can move globally while retaining local neighbors. This exact solver uses sixteen synthetic records.',
 ([perplexity,steps,seed,point])=>{
  const {joint,output,coordinates,kl}=exactTsne(perplexity,steps,seed),j=point-1;
  const source=(i:number):Point=>[-.45+.19*tsInputs[i][0],.10+.26*tsInputs[i][1]];
  const scale=Math.max(.25,...coordinates.map(p=>Math.max(Math.abs(p[0]),.72*Math.abs(p[1]))));
  const target=(i:number):Point=>[.45+.35*coordinates[i][0]/scale,.10+.41*coordinates[i][1]/scale];
  const h=rail('optimization steps',1,steps,0,150);
  const links=(map:(i:number)=>Point,matrix:number[][],color:string)=>matrix[j].map((p,i)=>({p,i})).filter(v=>v.i!==j&&v.p>0)
   .sort((a,b)=>b.p-a.p).slice(0,5).map(v=>lineBetween(map(j),map(v.i),color,1+54*v.p));
  const centroidDifference=mean(joint[j].map((p,i)=>Math.abs(p-output[j][i])));
  return {lines:[box(-.88,-.58,.86,1.29,ink),box(.02,-.58,.86,1.29,ink),...links(source,joint,cyan),...links(target,output,violet),lineBetween(h.min,h.max)],
   dots:[label(-.82,.84,'Source features'),label(.07,.84,'Live embedding'),
    ...range(16).flatMap(i=>[D(...source(i),i===j?7:4,i===j?gold:colors[Math.floor(i/4)]),D(...target(i),i===j?7:4,i===j?gold:colors[Math.floor(i/4)])]),D(...h.at,5,gold)],
   handles:[h],metrics:[M('KL divergence',kl),M('Selected joint-probability difference',centroidDifference),M('Perplexity',perplexity),M('Iterations',steps)],
   data:[{label:'Source joint probability from selected point',points:joint[j].map((p,i)=>[i+1,p])},
    {label:'Embed joint probability from selected point',points:output[j].map((p,i)=>[i+1,p])}]};
 });
