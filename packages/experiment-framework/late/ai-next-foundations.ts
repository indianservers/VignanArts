import {D,L,M,P,cyan,gold,lab,model,select,violet,white,type Bank,type Frame,type Point} from '../combined/tools';

export const aiNextFoundations:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(aiNextFoundations,name,model(...args));
const ink='#172741', slate='#385174', dim='#7289aa', coral='#ff9d95', mint='#6de1ba';
const clusterColors=[cyan,coral,gold,violet,mint,'#db9ce2','#bfd795','#aebee2'];
const tau=2*Math.PI, rad=Math.PI/180;
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1];
const sub=(a:Point,b:Point):Point=>[a[0]-b[0],a[1]-b[1]];
const walk=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const ring=(x:number,y:number,r:number,n=72)=>walk(n,t=>[x+r*Math.cos(t*tau),y+r*Math.sin(t*tau)]);
const box=(x:number,y:number,w:number,h:number,fill=ink,edge=slate)=>({
 ...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],edge,1),fill
});
const caption=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const pointOn=(value:number,lo:number,hi:number,a:Point,b:Point):Point=>[mix(a[0],b[0],(value-lo)/(hi-lo)),mix(a[1],b[1],(value-lo)/(hi-lo))];
const handle=(label:string,parameter:number,value:number,lo:number,hi:number,min:Point,max:Point)=>({
 label,parameter,at:pointOn(value,lo,hi,min,max),min,max
});
const rail=(h:ReturnType<typeof handle>)=>L([h.min,h.max],slate,1.6);
function signedBar(x:number,y:number,width:number,value:number,color:string){
 return box(Math.min(x,x+width*value),y,Math.max(.002,Math.abs(width*value)),.057,color,color);
}
function ray(a:Point,b:Point,color:string){
 const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),s=.043;
 return [L([a,b],color,2),L([[b[0]-s*Math.cos(angle-.45),b[1]-s*Math.sin(angle-.45)],b,[b[0]-s*Math.cos(angle+.45),b[1]-s*Math.sin(angle+.45)]],color,2)];
}

const ellipseCloud:Point[]=[[-.89,-.44],[-.75,-.57],[-.64,-.21],[-.44,-.48],[-.34,-.08],[-.22,-.30],
 [-.15,.17],[.07,-.18],[.08,.03],[.17,.29],[.37,.06],[.42,.30],[.55,.16],[.69,.55],[.76,.26],[.87,.66]];
const simpleCloud:Point[]=[[-.84,0],[.84,0],[0,-.42],[0,.42]];
export function pcaComponents(points:Point[]){
 const mean:Point=[0,0];
 for(const [x,y] of points){mean[0]+=x/points.length;mean[1]+=y/points.length;}
 const centered=points.map(p=>sub(p,mean));
 let xx=0,xy=0,yy=0;
 for(const [x,y] of centered){xx+=x*x/points.length;xy+=x*y/points.length;yy+=y*y/points.length;}
 const angle=.5*Math.atan2(2*xy,xx-yy),gap=Math.hypot(xx-yy,2*xy);
 return {centered,mean,eigenvector:[Math.cos(angle),Math.sin(angle)] as Point,eigenvalues:[(xx+yy+gap)/2,(xx+yy-gap)/2]};
}
add('Principal Component Analysis',[
 P('Candidate axis angle',-90,90,1,-23,'°'),P('Point to reconstruct',1,16,1,5),
 select('Cloud',['Tilted measurements','Four symmetric points'])
],String.raw`z_i=v^\top(x_i-\bar x),\quad \widehat x_i=\bar x+z_i v`,
 'Rotate a line through the centered cloud. The perpendicular drops show which coordinates survive reconstruction from a single score. The mint axis is computed from the covariance and retains the most variance. In the four-point fixture a horizontal line retains 80 percent.',
 ([degrees,index,preset])=>{
  const cloud=preset?simpleCloud:ellipseCloud,{centered,eigenvector,eigenvalues}=pcaComponents(cloud);
  const v:Point=[Math.cos(degrees*rad),Math.sin(degrees*rad)], scores=centered.map(p=>dot(p,v));
  const projected=scores.map(z=>[z*v[0],z*v[1]] as Point);
  const at=([x,y]:Point):Point=>[x*.73,y*.73+.13];
  const j=(index-1)%centered.length, strip=(z:number):Point=>[z*.73,-.65];
  const h=handle('candidate axis angle',0,degrees,-90,90,[-.73,-.86],[.73,-.86]);
  const axis=(d:Point)=>[-1.07,1.07].map(s=>at([d[0]*s,d[1]*s]));
  const variance=scores.reduce((s,x)=>s+x*x,0)/scores.length,total=eigenvalues[0]+eigenvalues[1];
  return {lines:[L(axis(eigenvector),mint,1.4),L(axis(v),gold,2.8),
    ...centered.map((p,i)=>L([at(p),at(projected[i])],i===j?coral:slate,i===j?2.5:1)),L([strip(-1.08),strip(1.08)],dim),rail(h)],
   dots:[...centered.map((p,i)=>D(...at(p),i===j?7:4,i===j?coral:cyan)),
    ...scores.map((score,i)=>D(...strip(score),i===j?6:3,i===j?coral:gold)),D(...h.at,5,gold),
    caption(-.77,.86,'Centered points'),caption(.40,.86,'Mint: leading axis',mint),caption(-.76,-.49,'Projection scores',gold)],
   handles:[h],metrics:[M('Candidate variance retained',100*variance/total,'%'),M('Leading variance retained',100*eigenvalues[0]/total,'%'),
    M('Selected score',scores[j]),M('Reconstruction error',Math.hypot(...sub(centered[j],projected[j])))],
   data:[{label:'Projection score by point number',points:scores.map((score,i)=>[i+1,score])}]};
 });

const treeRows:{x:number;y:number;c:number}[]=[
 {x:.07,y:.14,c:0},{x:.13,y:.48,c:0},{x:.23,y:.31,c:0},{x:.30,y:.67,c:1},{x:.16,y:.72,c:0},{x:.34,y:.24,c:0},
 {x:.45,y:.38,c:0},{x:.40,y:.81,c:1},{x:.51,y:.22,c:0},{x:.53,y:.62,c:1},{x:.66,y:.72,c:1},{x:.61,y:.18,c:1},
 {x:.71,y:.48,c:1},{x:.78,y:.31,c:1},{x:.92,y:.84,c:1},{x:.84,y:.61,c:1},{x:.90,y:.16,c:0},{x:.97,y:.48,c:1}
];
type TreeRow=typeof treeRows[number];
export function gini(rows:{c:number}[]){
 const p=rows.length?rows.filter(row=>row.c===1).length/rows.length:0;
 return 2*p*(1-p);
}
const splitRows=(rows:TreeRow[],axis:'x'|'y',at:number)=>[rows.filter(p=>p[axis]<at),rows.filter(p=>p[axis]>=at)];
const treeCounts=(rows:TreeRow[])=>[rows.filter(row=>row.c===0).length,rows.filter(row=>row.c===1).length];
add('Decision Trees',[
 P('Root x split',.20,.88,.01,.54),P('Child y split',.14,.85,.01,.53),
 select('Branch to split',['Left of root fence','Right of root fence'])
],String.raw`G(S)=1-\sum_k p_k^2,\qquad G_{\mathrm{leaves}}=\sum_j \tfrac{|S_j|}{N}G(S_j)`,
 'Drag the gold fence to separate the samples by x. Add the mint fence to one branch and watch the tree and leaf counts update together. A child fence snaps inside the selected branch’s data range so both daughter leaves have samples.',
 ([threshold,requested,branch])=>{
  const left=-.87,bottom=-.47,w=1.03,height=1.04;
  const fx=(x:number)=>left+w*x,fy=(y:number)=>bottom+height*y;
  const trunk=splitRows(treeRows,'x',threshold),chosen=trunk[branch];
  const candidates=chosen.map(row=>row.y).sort((a,b)=>a-b);
  const cut=clamp(requested,(candidates[0]+candidates[1])/2,(candidates.at(-1)!+candidates.at(-2)!)/2);
  const children=splitRows(chosen,'y',cut),leaves=branch?[trunk[0],...children]:[...children,trunk[1]];
  const rootX=fx(threshold),childY=fy(cut);
  const xBounds:Point=branch?[rootX,fx(1)]:[left,rootX];
  const treeX=[.39,.72], root:Point=[.55,.52],parent:Point=[treeX[branch],.08];
  const rootHandle=handle('root x split',0,threshold,.20,.88,[fx(.20),.65],[fx(.88),.65]);
  const childHandle=handle('target y split',1,requested,.14,.85,[.22,fy(.14)],[.22,fy(.85)]);
  const lower:[Point,Point]=[[parent[0]-.10,-.43],[parent[0]+.10,-.43]];
  const paintNode=(p:Point,rows:TreeRow[])=>{
   const [a,b]=treeCounts(rows);
   return [box(p[0]-.085,p[1]-.035,.17,.07,'#263b59'),
    ...(a?[box(p[0]-.085,p[1]-.035,.17*a/rows.length,.07,cyan,cyan)]:[]),
    ...(b?[box(p[0]+.085-.17*b/rows.length,p[1]-.035,.17*b/rows.length,.07,coral,coral)]:[])];
  };
  const gain=gini(treeRows)-leaves.reduce((s,rows)=>s+rows.length*gini(rows)/treeRows.length,0);
  return {lines:[box(left,bottom,w,height),box(xBounds[0],bottom,xBounds[1]-xBounds[0],childY-bottom,'#21364c'),
    L([[rootX,bottom],[rootX,fy(1)]],gold,2.5),L([[xBounds[0],childY],[xBounds[1],childY]],mint,2.5),
    ...treeX.map(x=>L([root,[x,.08]],gold)),...lower.map(p=>L([parent,p],mint)),
    ...paintNode(root,treeRows),...treeX.flatMap((x,i)=>paintNode([x,.08],trunk[i])),
    ...lower.flatMap((p,i)=>paintNode(p,children[i])),rail(rootHandle),rail(childHandle)],
   dots:[...treeRows.map(p=>D(fx(p.x),fy(p.y),4,p.c?coral:cyan)),D(...rootHandle.at,4,gold),D(...childHandle.at,4,mint),
    caption(-.86,.84,'Features x and y'),caption(.35,.81,'Tree: class mix'),caption(-.86,-.66,'Gold: root split',gold),
    caption(-.86,-.82,'Mint: child split',mint)],
   handles:[rootHandle,childHandle],metrics:[M('Root Gini',gini(treeRows)),M('Gini reduction',gain),M('Effective child threshold',cut),
    ...leaves.map((rows,i):[string,string]=>['Leaf '+(i+1),treeCounts(rows).join(' / ')+' (blue / coral)'])],
   data:[{label:'Leaf number and blue count',points:leaves.map((p,i)=>[i+1,treeCounts(p)[0]])},
    {label:'Leaf number and coral count',points:leaves.map((p,i)=>[i+1,treeCounts(p)[1]])}]};
 });

const linkagePoints:Point[]=[[-.75,-.35],[-.68,-.55],[-.46,-.41],[-.23,.03],[.05,.18],[.22,.33],[.69,.42],[.79,.19]];
type ClusterNode={leaves:number[];height:number;children?:[ClusterNode,ClusterNode]};
export function agglomerate(points:Point[],complete:boolean){
 const groups=points.map((_,i):ClusterNode=>({leaves:[i],height:0}));
 const events:ClusterNode[]=[];
 while(groups.length>1){
  let nearest=Infinity,best:Point=[0,1];
  for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){
   const ds=groups[i].leaves.flatMap(a=>groups[j].leaves.map(b=>Math.hypot(...sub(points[a],points[b]))));
   const d=complete?Math.max(...ds):Math.min(...ds);
   if(d<nearest){nearest=d;best=[i,j];}
  }
  const [i,j]=best,a=groups[i],b=groups[j];
  const node:ClusterNode={height:nearest,leaves:[...a.leaves,...b.leaves],children:[a,b]};
  events.push(node);groups.splice(j,1);groups.splice(i,1,node);
 }
 return events;
}
function cutTree(node:ClusterNode,height:number):ClusterNode[]{
 return node.children&&node.height>height?node.children.flatMap(child=>cutTree(child,height)):[node];
}
add('Hierarchical clustering dendrogram',[
 P('Cut distance',.01,1.90,.01,.40),select('Linkage',['Single · nearest pair','Complete · farthest pair']),P('Point to trace',1,8,1,3)
],String.raw`d_{\rm single}(A,B)=\min_{i\in A,j\in B}d(i,j),\quad d_{\rm complete}=\max d(i,j)`,
 'Pull the gold cut through the dendrogram to change memberships in the point map. Switch linkage without moving the points. With single linkage one close pair can join groups. Complete linkage waits for their farthest pair.',
 ([cut,method,selected])=>{
  const events=agglomerate(linkagePoints,Boolean(method)),root=events.at(-1)!,groups=cutTree(root,cut);
  const cluster=(i:number)=>groups.findIndex(group=>group.leaves.includes(i));
  const row=(height:number)=>-.60+height*.73;
  const h=handle('dendrogram cut',0,cut,.01,1.90,[.83,row(.01)],[.83,row(1.90)]);
  const lx=(n:ClusterNode):number=>n.children?(lx(n.children[0])+lx(n.children[1]))/2:-.78+root.leaves.indexOf(n.leaves[0])*.208;
  const branches=(n:ClusterNode):Frame['lines']=>{
   if(!n.children)return [];
   const [a,b]=n.children,sty=n.height<=cut?clusterColors[cluster(n.leaves[0])]:dim;
   return [...branches(a),...branches(b),L([[lx(a),row(a.height)],[lx(a),row(n.height)],[lx(b),row(n.height)],[lx(b),row(b.height)]],sty,2.4)];
  };
  const at=([x,y]:Point):Point=>[x*.92,y*.32-.79];
  return {lines:[...branches(root),L([[-.84,row(cut)],[.81,row(cut)]],gold,2),rail(h),
    L([[-.84,-.66],[.81,-.66]],slate)],
   dots:[...root.leaves.map(i=>D(lx({leaves:[i],height:0}),row(0),i===selected-1?7:4,clusterColors[cluster(i)])),
    ...linkagePoints.map((p,i)=>D(...at(p),i===selected-1?7:4,clusterColors[cluster(i)])),
    caption(-.84,.88,'Merge distance'),caption(.27,-.94,'Point map'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Clusters at cut',groups.length),M('Cluster size containing point',groups[cluster(selected-1)].leaves.length),
    M('First merge height',events[0].height),M('Last merge height',root.height)],
   data:[{label:'Merge height by event',points:events.map((event,i)=>[i+1,event.height])},
    {label:'Cluster assignment by point',points:linkagePoints.map((_,i)=>[i+1,cluster(i)+1])}]};
 });

const recurrentTimes=8;
export function recurrence(weight:number,pulse:number,amplitude:number,nonlinear:boolean){
 const states:number[]=[];
 for(let i=0;i<recurrentTimes;i++){
  const a=(i===pulse-1?amplitude:0)+weight*(states.at(-1)??0);
  states.push(nonlinear?Math.tanh(a):a);
 }
 return states;
}
add('Recurrent state unrolling',[
 P('Pulse time card',1,8,1,2),P('Recurrent weight',-.95,.95,.01,.64),P('Pulse height',-.95,.95,.01,.86),
 select('State activation',['Linear cell','Tanh cell']),P('Inspect state at time',1,8,1,5)
],String.raw`h_t=\phi(x_t+w h_{t-1}),\quad h_0=0`,
 'Drop a pulse into one time card. Every card applies the same weight to the previous state. The strip shows whether the pulse fades or changes sign as the state passes through later cells. Switch to tanh to see the effect of a bounded activation.',
 ([pulse,weight,amplitude,activation,probe])=>{
  const states=recurrence(weight,pulse,amplitude,Boolean(activation)),x=(i:number)=>-.76+i*.215;
  const zero=-.42,plot=(i:number):Point=>[x(i),zero+.31*states[i]];
  const h=handle('pulse time card',0,pulse,1,8,[x(0),.73],[x(7),.73]);
  return {lines:[rail(h),...states.flatMap((state,i)=>{
    const c=x(i);
    return [box(c-.065,.22,.13,.18,i===pulse-1?'#70534a':'#263952',i===probe-1?gold:slate),
     ...(i?ray([x(i-1)+.071,.31],[c-.069,.31],mint):[]),L([[c,.22],[c,plot(i)[1]]],slate,1),
     signedBar(c,-.09,.077,state,mint)];
   }),L([[x(0),zero],[x(7),zero]],dim),L(states.map((_,i)=>plot(i)),cyan,2.5)],
   dots:[...states.map((_,i)=>D(...plot(i),i===probe-1?7:4,i===probe-1?gold:cyan)),
    ...states.map((_,i)=>caption(x(i)-.025,.17,String(i+1))),D(...h.at,5,gold),
    caption(-.81,.90,'Inject an input pulse'),caption(-.81,.49,'Shared weight at each step',mint),caption(-.81,-.82,'Hidden state over time',cyan)],
   handles:[h],metrics:[M('Hidden state at selected step',states[probe-1]),M('Input at selected step',probe===pulse?amplitude:0),
    M('Recurrent contribution',weight*(states[probe-2]??0))],
   data:[{label:'Hidden state by time',points:states.map((state,i)=>[i+1,state])},
    {label:'Input by time',points:states.map((_,i)=>[i+1,i===pulse-1?amplitude:0])}]};
 });

function seeded(seed:number){
 return ()=>{
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
 };
}
const banditProbabilities=[[.27,.47,.65],[0,1,.52]];
export function banditTrial(n:number,epsilon:number,seed:number,preset:number,first:number,second:number,third:number){
 const probabilities=banditProbabilities[preset],policy=seeded(seed*1889+19);
 const streams=probabilities.map((_,i)=>seeded(seed*4783+i*121139+551));
 const history:{arm:number;reward:number}[]=[],counts=[0,0,0],totals=[0,0,0];
 for(let t=0;t<n;t++){
  const guide=[first,second,third][t];
  const greedy=totals.reduce((best,r,i)=>r/(counts[i]||1)>totals[best]/(counts[best]||1)?i:best,0);
  const untried=counts.indexOf(0);
  const arm=guide!==undefined?guide:policy()<epsilon?Math.floor(policy()*3):untried!==-1?untried:greedy;
  const reward=Number(streams[arm]()<probabilities[arm]);
  history.push({arm,reward});counts[arm]++;totals[arm]+=reward;
 }
 return {history,counts,totals,probabilities};
}
const arms=['A · blue','B · coral','C · gold'];
add('Multi-armed bandit exploration',[
 P('Pull budget',6,36,1,22),P('Random exploration chance',0,1,.01,.20),select('First pull',arms),
 select('Second pull',arms,1),select('Third pull',arms,2),select('Reward table',['Three uncertain arms','Guaranteed winner B']),
 P('Repeatable seed',1,99,1,13),select('Reference',['Hide true means','Show true means'])
],String.raw`\widehat Q(a)=\frac{\sum_{t:A_t=a}R_t}{N(a)},\qquad A_t\sim\epsilon\text{-greedy}`,
 'Choose the first three pulls, then compare your seeded reward ledger with a greedy continuation. A bright token is a reward and a dim token is a miss. Random exploration can discover an overlooked arm. Both policies use the same reward stream for the nth pull of each arm.',
 ([budget,epsilon,first,second,third,preset,seed,reveal])=>{
  const run=banditTrial(budget,epsilon,seed,preset,first,second,third),greedy=banditTrial(budget,0,seed,preset,first,second,third);
  const x=(i:number)=>-.77+i*1.49/35;
  const h=handle('pull budget',0,budget,6,36,[-.48,-.86],[.75,-.86]);
  const cumulative=(history:typeof run.history)=>{let sum=0;return history.map(({reward},i):Point=>[i+1,sum+=reward]);};
  const historyA=cumulative(run.history),historyB=cumulative(greedy.history);
  const strip=(history:Point[],y:number)=>history.map(([i,score]):Point=>[x(i-1),y+score*.018]);
  const rows=[.62,.43,.24];
  return {lines:[...rows.flatMap((y,i)=>{
    const average=run.totals[i]/(run.counts[i]||1);
    return [box(-.77,y,.51,.07,'#223958'),box(-.77,y,Math.max(.002,.51*average),.07,clusterColors[i],clusterColors[i]),
     ...(reveal?[L([[-.77+.51*run.probabilities[i],y-.045],[-.77+.51*run.probabilities[i],y+.11]],white,1.3)]:[])];
   }),L(strip(historyA,-.61),mint,2.6),L(strip(historyB,-.61),violet,1.6),rail(h)],
   dots:[...run.history.map(({arm,reward},i)=>D(x(i),-.05,reward?4:2,reward?clusterColors[arm]:slate)),
    ...rows.map((y,i)=>caption(-.86,y+.04,String.fromCharCode(65+i),clusterColors[i])),D(...h.at,5,gold),
    caption(-.83,.89,'Estimated payouts'),caption(-.83,.04,'Reward ledger'),caption(-.83,-.76,'Mint: explored   Violet: greedy',mint)],
   handles:[h],metrics:[M('Total rewards',historyA.at(-1)![1]),M('Greedy comparison rewards',historyB.at(-1)![1]),
    ...run.counts.map((n,i)=>M('Pulls of '+String.fromCharCode(65+i),n))],
   data:[{label:'Exploration continuation reward total by pull',points:historyA},{label:'Greedy continuation reward total by pull',points:historyB}]};
 });

function segmentForNormal(normal:Point,bias:number,extent:number):Point[]{
 const [a,b]=normal,cuts:Point[]=[];
 const valid=(x:number)=>Math.abs(x)<=extent+1e-8;
 for(const v of [-extent,extent]){
  if(Math.abs(b)>1e-12){
   const y=(bias-a*v)/b;
   if(valid(y))cuts.push([v,y]);
  }
  if(Math.abs(a)>1e-12){
   const x=(bias-b*v)/a;
   if(valid(x))cuts.push([x,v]);
  }
 }
 return cuts.filter((p,i)=>cuts.findIndex(q=>Math.hypot(...sub(q,p))<1e-8)===i);
}
add('Linear classifier geometry',[
 P('Normal direction',-180,180,1,41,'°'),P('Bias offset',-.56,.56,.01,.11),P('Specimen x',-.70,.70,.01,.36),P('Specimen y',-.70,.70,.01,.21)
],String.raw`f(x)=w^\top x-b,\qquad d(x)=f(x)/\|w\|`,
 'Turn the normal and shift the bias. Drag the specimen across the fence and watch its signed distance change from one class to the other. The gold arrow follows the positive normal, while the short drop from the specimen meets the fence at a right angle.',
 ([angle,bias,x,y])=>{
  const normal:Point=[Math.cos(angle*rad),Math.sin(angle*rad)],test:Point=[x,y];
  const score=dot(test,normal)-bias,projection:Point=[x-score*normal[0],y-score*normal[1]];
  const at=([a,b]:Point):Point=>[a*.86,b*.86+.13];
  const origin:Point=[normal[0]*bias,normal[1]*bias],arrowEnd:Point=[origin[0]+.29*normal[0],origin[1]+.29*normal[1]];
  const gate=segmentForNormal(normal,bias,.90).map(at);
  const h=handle('specimen x',2,x,-.70,.70,at([-.70,y]),at([.70,y]));
  const a=handle('normal direction',0,angle,-180,180,[-.73,-.83],[.73,-.83]);
  const color=score>=0?mint:coral;
  return {lines:[box(-.78,-.644,1.56,1.548),...[-.5,0,.5].flatMap(k=>[L([at([k,-.90]),at([k,.90])],slate,1),L([at([-.90,k]),at([.90,k])],slate,1)]),
    L(gate,cyan,3),...ray(at(origin),at(arrowEnd),gold),L([at(projection),at(test)],color,2.8),rail(a)],
   dots:[D(...at(test),6,color),D(...at(projection),4,white),D(...a.at,5,gold),
    caption(-.77,.85,'Normal and boundary',cyan),caption(-.77,-.69,'Rotate normal',gold)],
   handles:[h,a],metrics:[M('Signed geometric distance',score),M('Decision score',score),['Predicted region',score>=0?'Positive':'Negative']],
   data:[{label:'Specimen and orthogonal foot (x,y)',points:[test,projection]},{label:'Signed distance by specimen x at fixed y',points:walk(50,t=>{
    const xp=mix(-.7,.7,t);return [xp,dot([xp,y],normal)-bias];
   })}]};
 });

const vocabulary=['None','Orbit','Launch','Roots','Bloom'];
const termCounts=[[8,6,1,0],[1,0,5,7]];
export function smoothedTermProbability(counts:number[],i:number,alpha:number){
 return (counts[i]+alpha)/(counts.reduce((sum,n)=>sum+n,0)+counts.length*alpha);
}
add('Naive Bayes toy corpus',[
 select('Word chip 1',vocabulary,1),select('Word chip 2',vocabulary,4),select('Word chip 3',vocabulary,2),
 P('Additive smoothing',.10,3,.05,1),P('Space document prior',.08,.92,.01,.50)
],String.raw`s(c)=\log P(c)+\sum_i\log P(w_i\mid c),\qquad P(w\mid c)=\frac{n_{wc}+\alpha}{N_c+\alpha V}`,
 'Assemble a tiny document from the word chips. The classifier adds separate prior evidence and a contribution for each token. Try Launch with reduced smoothing to see how an unseen token affects the Garden score. Repeated tokens contribute repeatedly; exact ties go to Space.',
 ([a,b,c,alpha,prior])=>{
  const chips=[a,b,c],elements=[Math.log(prior/(1-prior)),...chips.map(token=>token?
   Math.log(smoothedTermProbability(termCounts[0],token-1,alpha)/smoothedTermProbability(termCounts[1],token-1,alpha)):0)];
  const odds=elements.reduce((s,x)=>s+x,0), posterior=1/(1+Math.exp(-odds));
  const total=elements.reduce((acc,n)=>acc+Math.abs(n),1);
  const names=['Prior',...chips.map(x=>vocabulary[x])],ys=[.25,.07,-.11,-.29];
  const h=handle('additive smoothing',3,alpha,.10,3,[-.73,-.85],[.73,-.85]);
  return {lines:[...chips.map((v,i)=>box(-.82+i*.57,.53,.49,.18,v?'#243c59':'#1b2a42',v?mint:slate)),
    L([[.12,-.38],[.12,.36]],dim),...elements.map((score,i)=>signedBar(.12,ys[i],.65,score/total,score>0?cyan:coral)),
    box(-.77,-.61,1.56,.075,'#604057'),box(-.77,-.61,1.56*posterior,.075,'#358eae',cyan),rail(h)],
   dots:[...chips.map((v,i)=>caption(-.77+i*.57,.57,vocabDisplay(v),v?mint:dim)),
    ...names.map((label,i)=>caption(-.75,ys[i]+.017,label)),D(...h.at,5,gold),
    caption(-.81,.88,'Document tray'),caption(-.37,.34,'Garden  ←  evidence  →  Space'),caption(-.78,-.77,'Posterior class shares')],
   handles:[h],metrics:[M('Posterior Space',posterior*100,'%'),M('Space log-odds',odds),['Prediction',odds>=0?'Space':'Garden'],
    M('P(Launch | Garden)',smoothedTermProbability(termCounts[1],1,alpha))],
   data:[{label:'Space log-odds by contribution (0 = prior)',points:elements.map((p,i)=>[i,p])}]};
 });
const vocabDisplay=(token:number)=>token?vocabulary[token]:'Empty';

const densityCloud:Point[]=[...walk(12,u=>[-.44+.45*Math.cos((.08+u*.83)*Math.PI),.15+.46*Math.sin((.08+u*.83)*Math.PI)]),
 ...walk(12,u=>[.36+.41*Math.cos((1.02+u*.86)*Math.PI),-.08+.38*Math.sin((1.02+u*.86)*Math.PI)]),
 [-.67,-.53],[-.79,.03],[.74,.60],[.78,-.46],[.60,.27]];
export function densityCluster(points:Point[],radius:number,minimum:number){
 const neighbors=points.map(p=>points.flatMap((q,j)=>Math.hypot(...sub(p,q))<=radius+1e-10?[j]:[]));
 const core=neighbors.map(ns=>ns.length>=minimum),labels=points.map(()=>-1);
 let count=0;
 core.forEach((isCore,i)=>{
  if(!isCore||labels[i]!==-1)return;
  const queue=[i],cluster=count++;
  labels[i]=cluster;
  for(let j=0;j<queue.length;j++)for(const neighbor of neighbors[queue[j]]){
   if(labels[neighbor]!==-1)continue;
   labels[neighbor]=cluster;
   if(core[neighbor])queue.push(neighbor);
  }
 });
 return {neighbors,core,labels,count};
}
add('DBSCAN neighborhood radius',[
 P('Neighborhood radius',.05,.42,.01,.17),P('Minimum neighbors including self',2,10,1,3),
 P('Pinned point',1,31,1,10),select('Connection view',['Clusters and probe','Show core-to-core edges'],1)
],String.raw`N_\varepsilon(p)=\{q:d(p,q)\leq\varepsilon\},\qquad p\text{ is core if }|N_\varepsilon(p)|\geq m`,
 'Expand the gold neighborhood around the pinned point. The same radius is used everywhere. Solid points are core points, outlined points are attached borders, and gray points are noise. A chain of neighboring core points can join a curved cluster.',
 ([radius,minimum,pinned,edges])=>{
  const {neighbors,core,labels,count}=densityCluster(densityCloud,radius,minimum),i=pinned-1,pivot=densityCloud[i];
  const at=([x,y]:Point):Point=>[x*.81,y*.81+.05];
  const color=(j:number)=>labels[j]===-1?dim:clusterColors[labels[j]%clusterColors.length];
  const h=handle('neighborhood radius',0,radius,.05,.42,[-.75,-.84],[.74,-.84]);
  return {lines:[...(edges?neighbors.flatMap((ns,j)=>core[j]?ns.filter(k=>k>j&&core[k]).map(k=>L([at(densityCloud[j]),at(densityCloud[k])],color(j),1)):[]):[]),
    ...neighbors[i].filter(j=>j!==i).map(j=>L([at(pivot),at(densityCloud[j])],slate,1.6)),
    L(ring(...pivot,radius).map(at),gold,2),
    ...densityCloud.flatMap((p,j)=>!core[j]&&labels[j]>=0?[L(ring(...p,.038,24).map(at),color(j),1.9)]:[]),rail(h)],
   dots:[...densityCloud.flatMap((p,j)=>core[j]||labels[j]===-1?[D(...at(p),core[j]?5:3,color(j))]:[]),D(...at(pivot),3,gold),D(...h.at,5,gold),
    caption(-.81,.87,'Reachable neighborhoods'),caption(-.81,-.65,'Gold ring: pinned neighborhood',gold)],
   handles:[h],metrics:[M('Clusters',count),M('Neighbors of pinned point',neighbors[i].length),M('Noise points',labels.filter(x=>x===-1).length),
    ['Pinned type',core[i]?'Core':labels[i]===-1?'Noise':'Border']],
   data:[{label:'Neighborhood size by point',points:neighbors.map((q,k)=>[k+1,q.length])},
    {label:'Cluster ID by point (-1 = noise)',points:labels.map((q,k)=>[k+1,q])}]};
 });

export function gradientMagnitudes(depth:number,slope:number,bottleneck:number){
 const g=[1];
 for(let i=1;i<=depth;i++)g.push(g[i-1]*(i===bottleneck?0:slope));
 return g;
}
add('Vanishing gradients',[
 P('Number of layers',2,12,1,8),P('Repeated local derivative',.05,1.35,.01,.50),
 P('Probe backward steps',0,12,1,6),select('Layer condition',['Repeated derivatives','Zero derivative at third layer'])
],String.raw`g_{\mathrm{upstream}}=g_{\mathrm{output}}\prod_{k}|f'_k|`,
 'Follow a unit gradient backward through repeated derivatives. Compare equal linear arrows with the log-height strip below. Small derivatives shrink the upstream signal with every step. Turn on the zero derivative to see the exact break in the chain.',
 ([depth,slope,probe,mode])=>{
  const g=gradientMagnitudes(depth,slope,mode?3:0),chosen=Math.min(depth,probe);
  const x=(i:number)=>-.76+1.52*i/depth, top=.21;
  const powers=g.filter(value=>value>0).map(Math.log10);
  const lower=Math.min(-1,...powers),upper=Math.max(1,...powers);
  const logAt=(value:number)=>mix(-.67,-.33,(Math.log10(value)-lower)/(upper-lower));
  const a=handle('repeated local derivative',1,slope,.05,1.35,[-.75,-.85],[.75,-.85]);
  const nonzero=g.map((value,i):Point|null=>value>0?[x(i),logAt(value)]:null).filter((p):p is Point=>p!==null);
  const scale=.42/Math.max(...g);
  return {lines:[L([[x(0),top],[x(depth),top]],slate),L([[x(0),logAt(1)],[x(depth),logAt(1)]],slate,1.4),
    ...g.flatMap((value,i)=>{
     const far:Point=[x(i),top+value*scale];
     return [box(x(i)-.046,top-.07,.092,.07,i===chosen?'#84614e':'#253955',i===chosen?gold:slate),
      ...(value*scale>.017?ray([x(i),top],far,i===chosen?gold:cyan):[L([[x(i)-.018,top+.02],[x(i)+.018,top+.02]],value?cyan:coral,2)])];
    }),...(nonzero.length>1?[L(nonzero,mint,2.2)]:[]),rail(a)],
   dots:[...nonzero.map(p=>D(...p,3,mint)),...g.flatMap((value,i)=>value===0?[D(x(i),-.72,3,coral)]:[]),
    D(x(chosen),top-.105,4,gold),D(...a.at,5,gold),caption(-.82,.86,'Gradient amplitudes'),caption(-.81,-.29,'Log magnitude',mint),
    ...(mode&&depth>=3?[caption(-.80,-.75,'Coral marks: exact zero',coral)]:[])],
   handles:[a],metrics:[M('Selected gradient magnitude',g[chosen]),M('Input gradient magnitude',g[depth]),M('Backward steps inspected',chosen)],
    data:[{label:'Gradient magnitude by backward depth',points:g.map((value,i)=>[i,value])},
     {label:'Base ten log magnitude (nonzero depths only)',points:g.flatMap((value,i):Point[]=>value>0?[[i,Math.log10(value)]]:[])}]};
 });

const scalingSamples:Point[]=[[1,0],[0,2],[1.62,1.42],[-1.45,-1.47],[-1.30,1.3],[1.77,-1.55]];
export function scaledDistance(a:Point,b:Point,scale:number){
 return Math.hypot((a[0]-b[0])*scale,a[1]-b[1]);
}
add('Feature scaling effects',[
 P('Horizontal feature multiplier',.45,3.50,.05,1),P('Query x',-.65,.65,.01,0),P('Query y',-.65,.65,.01,0),P('Neighbors to compare',1,4,1,2)
],String.raw`d_s(p,q)=\sqrt{s^2(p_x-q_x)^2+(p_y-q_y)^2}`,
 'Stretch the horizontal feature without moving the samples in the original coordinate plane. The ellipse is a distance contour in that plane. Watch the nearest-neighbor ranking change even though the raw points have not moved.',
 ([scale,qx,qy,k])=>{
  const query:Point=[qx,qy],ranks=scalingSamples.map((p,i)=>({p,i,d:scaledDistance(p,query,scale)})).sort((a,b)=>a.d-b.d);
  const r=ranks[k-1].d,at=([x,y]:Point):Point=>[-.35+x*.23,.10+y*.23];
  const h=handle('horizontal feature multiplier',0,scale,.45,3.5,[-.76,-.80],[.74,-.80]);
  const q=handle('query x',1,qx,-.65,.65,at([-.65,qy]),at([.65,qy]));
  const contour=walk(100,u=>[qx+Math.cos(u*tau)*r/scale,qy+Math.sin(u*tau)*r]).map(at);
  const visible=([x,y]:Point)=>x>=-.90&&x<=.16&&y>=-.55&&y<=.66;
  const arcs=contour.slice(1).flatMap((p,i)=>visible(p)&&visible(contour[i])?[L([contour[i],p],gold,2)]:[]);
  const hi=Math.max(...ranks.map(p=>p.d));
  return {lines:[box(-.90,-.55,1.06,1.21),L([at([-2.31,0]),at([2.2,0])],slate),L([at([0,-2.80]),at([0,2.42])],slate),
    ...arcs,...ranks.slice(0,k).map(({p},i)=>L([at(p),at(query)],i?slate:mint,i?1.4:2.8)),
    ...ranks.map(({d,i},rank)=>signedBar(.37,.51-.163*rank,.42,d/hi,clusterColors[i])),rail(h)],
   dots:[...scalingSamples.map((p,i)=>D(...at(p),6,clusterColors[i])),D(...at(query),7,gold),D(...h.at,5,gold),
    ...ranks.map(({i},rank)=>caption(.23,.51-.163*rank,String.fromCharCode(65+i),clusterColors[i])),
    caption(-.87,.84,'Original feature units'),caption(.23,.80,'Distance rank'),caption(-.86,-.66,'Gold ellipse: distance to kth neighbor',gold)],
   handles:[h,q],metrics:[['Nearest sample',String.fromCharCode(65+ranks[0].i)],M('Nearest distance',ranks[0].d),M('Distance to selected rank',r)],
   data:[{label:'Scaled distance by sample index',points:ranks.map(({i,d})=>[i+1,d])}]};
 });

type Gaussian={mean:Point;sx:number;sy:number;prior:number};
export function gaussianParts(p:Point,g:Gaussian){
 const [x,y]=sub(p,g.mean),distance=.5*((x/g.sx)**2+(y/g.sy)**2),normalization=-Math.log(g.sx*g.sy),prior=Math.log(g.prior);
 return {distance,normalization,prior,score:prior+normalization-distance};
}
add('Gaussian discriminant analysis',[
 P('Class A horizontal spread',.24,.95,.01,.46),P('Class A vertical spread',.24,.95,.01,.73),
 select('Covariance',['Separate · quadratic boundary','Shared · linear boundary']),
 P('Probe x',-1.18,1.18,.01,.13),P('Probe y',-.95,.95,.01,.23),P('Class A prior',.10,.90,.01,.50)
],String.raw`s_k(x)=\log\pi_k-\tfrac12\log|\Sigma_k|-\tfrac12(x-\mu_k)^\top\Sigma_k^{-1}(x-\mu_k)`,
 'Resize the blue ellipse and probe its overlap with the coral class. The score includes distance from the class center, spread, and the prior. Link covariance to make both ellipses the same shape and remove the quadratic part of the decision boundary.',
 ([sx,sy,shared,x,y,prior])=>{
  const a:Gaussian={mean:[-.57,0],sx,sy,prior},b:Gaussian={mean:[.57,0],sx:shared?sx:.67,sy:shared?sy:.42,prior:1-prior};
  const p:Point=[x,y],parts=[gaussianParts(p,a),gaussianParts(p,b)],delta=parts[0].score-parts[1].score;
  const at=([x,y]:Point):Point=>[-.32+.40*x,.13+.43*y];
  const ellipse=(g:Gaussian,level:number)=>walk(72,u=>at([g.mean[0]+level*g.sx*Math.cos(u*tau),g.mean[1]+level*g.sy*Math.sin(u*tau)]));
  const w=3.02/28,h=2.47/21;
  const cells=Array.from({length:28*21},(_,i)=>{
   const gx=-1.51+(i%28)*w,gy=-1.23+Math.floor(i/28)*h;
   const q:Point=[gx+w/2,gy+h/2],d=gaussianParts(q,a).score-gaussianParts(q,b).score;
   const fill=d>.34?'#1f4261':d<-.34?'#57384c':'#4b4b5e';
   return box(...at([gx,gy]),w*.4+.001,h*.43+.001,fill,fill);
  });
  const spread=handle('horizontal spread of A',0,sx,.24,.95,at([-.33,0]),at([.38,0]));
  const probe=handle('probe x',3,x,-1.18,1.18,at([-1.18,y]),at([1.18,y]));
  const r=parts.map(s=>[s.prior,s.normalization,-s.distance]);
  const max=Math.max(1,...r.flat().map(Math.abs));
  return {lines:[...cells,...[a,b].flatMap((g,i)=>[L(ellipse(g,.5),i?coral:cyan,1.4),L(ellipse(g,1),i?coral:cyan,2.4)]),
    L([at(a.mean),at(p)],cyan,1.2),L([at(b.mean),at(p)],coral,1.2),
    ...r.flatMap((row,i)=>row.map((n,j)=>signedBar(.58,.47-i*.086-j*.33,.26,n/max,i?coral:cyan)))],
   dots:[D(...at(a.mean),5,cyan),D(...at(b.mean),5,coral),D(...probe.at,6,gold),D(...spread.at,4,cyan),
    caption(-.88,.86,'Gaussian classes'),caption(.30,.77,'Score terms'),caption(.28,.52,'Prior'),caption(.28,.19,'Spread'),caption(.28,-.14,'Distance'),
    caption(-.89,-.64,'Blue and coral mark predicted class')],
   handles:[spread,probe],metrics:[M('Class A log normalizer',parts[0].normalization),M('Class B log normalizer',parts[1].normalization),
    M('A minus B log score',delta),M('Posterior class A',100/(1+Math.exp(-delta)),'%'),['Prediction',delta>=0?'Class A':'Class B']],
   data:[{label:'Class A score contributions (prior, spread, distance)',points:r[0].map((p,i)=>[i+1,p])},
    {label:'Class B score contributions (prior, spread, distance)',points:r[1].map((p,i)=>[i+1,p])}]};
 });

const kernels=[
 [1,1,1,1,1,1,1,1,1].map(w=>w/9),
 [-1,0,1,-2,0,2,-1,0,1].map(w=>w/4),
 [-1,-2,-1,0,0,0,1,2,1].map(w=>w/4),
 [0,-1,0,-1,4,-1,0,-1,0]
];
const imageSide=11;
const print=Array.from({length:imageSide},(_,y)=>Array.from({length:imageSide},(_,x)=>{
 const u=(x-5)/5,v=(y-5)/5;
 return clamp(.17+.68*Number(u+.36*v>-.22)+.16*Number(Math.hypot(u+.1,v-.25)<.47)-.49*Number(Math.abs(v+.52)<.11),0,1);
}));
export function stencilAt(image:number[][],x:number,y:number,weights:number[]){
 return weights.map((weight,i)=>weight*image[clamp(y+Math.floor(i/3)-1,0,image.length-1)][clamp(x+i%3-1,0,image[0].length-1)]);
}
const gray=(n:number)=>{const c=Math.round(255*clamp(n,0,1));return 'rgb('+[c,c,c].join(',')+')';};
add('Convolution Filters',[
 select('Stencil',['Box blur','Horizontal Sobel','Vertical Sobel','Laplacian'],1),P('Probe column',1,11,1,5),P('Probe row',1,11,1,6),
 select('Edge output',['Signed (cool negative, warm positive)','Magnitude'])
],String.raw`y_{ij}=\sum_{a,b=-1}^1 w_{ab}\,x_{i+a,j+b}`,
 'Move the stencil across the print and compare the raw and filtered tiles. The bars show the nine weighted products behind the selected output. This is cross-correlation, the common CNN convention, with replicated border pixels. A zero-sum edge stencil returns zero on any constant patch.',
 ([k,column,row,view])=>{
  const x=column-1,y=row-1,weights=kernels[k],terms=stencilAt(print,x,y,weights);
  const response=print.map((line,j)=>line.map((_,i)=>stencilAt(print,i,j,weights).reduce((s,n)=>s+n,0)));
  const dx=.066,dy=.089,lower=-.27;
  const coord=(i:number,j:number,left:number):Point=>[left+dx*i,lower+dy*(10-j)];
  const panel=(grid:number[][],left:number,filtered:boolean)=>grid.flatMap((line,j)=>line.map((value,i)=>{
   const [x,y]=coord(i,j,left),z=clamp(Math.abs(value),0,1),light=k?Math.round(mix(33,242,z)):0;
   const fill=!filtered||!k?gray(value):view?gray(z):value<0?'rgb(37,89,'+light+')':'rgb('+light+',73,54)';
   const lit=filtered?i===column-1&&j===row-1:Math.abs(i-(column-1))<=1&&Math.abs(j-(row-1))<=1;
   return box(x,y,dx,dy,fill,lit?gold:'#203149');
  }));
  const h=handle('probe column',1,column,1,11,[-.835,-.42],[-.175,-.42]);
  const v=handle('probe row',2,row,1,11,[-.94,.66],[-.94,-.23]);
  return {lines:[...panel(print,-.868,false),...panel(response,.116,true),rail(h),rail(v),
    L([[-.81,-.70],[.80,-.70]],dim),...terms.map((term,i)=>{
     const x=-.75+i*.177,z=clamp(term*.155,-.22,.22);
     return box(x,Math.min(-.70,-.70+z),.13,Math.max(.004,Math.abs(z)),term<0?cyan:coral,term<0?cyan:coral);
    })],
   dots:[caption(-.87,.86,'Synthetic print'),caption(.11,.86,'Filter response'),caption(.14,-.46,'Weighted products'),D(...h.at,5,gold),D(...v.at,4,gold)],
   handles:[h,v],metrics:[M('Kernel sum',weights.reduce((s,w)=>s+w,0)),M('Selected output',response[y][x]),M('Central pixel',print[y][x])],
   data:[{label:'Weighted pixel contribution by stencil position',points:terms.map((p,i)=>[i+1,p])},
    {label:'Output intensity vs column in selected row',points:response[y].map((p,i)=>[i+1,p])}]};
 });
