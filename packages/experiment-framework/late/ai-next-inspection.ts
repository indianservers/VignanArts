import {D,L,M,P,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point} from '../combined/tools';

export const aiNextInspection:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(aiNextInspection,name,model(...args));
const dim='#657991', panel='#1f2d45', mint='#65e0bc', coral='#f39c87';
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point
});
const line=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.3);
const mean=(values:number[])=>values.reduce((a,b)=>a+b,0)/values.length;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

add('Residual connections',[
 P('Stack depth',2,24,1,12,'layers'),P('Residual branch derivative',-.45,.75,.01,.33),
 select('Readout',['Backpropagated gradient','Per-block amplification']),P('Layer to inspect',1,24,1,7)
],String.raw`\partial x_{\ell+1}/\partial x_\ell=f'_\ell\quad\text{or}\quad 1+f'_\ell`,
 'Trace a gradient through blocks with the same scalar derivative. In the plain stack it is multiplied by the branch derivative at each layer. With an identity shortcut it is multiplied by one plus that derivative. The log plot shows the change in magnitude, while the inspector retains the gradient sign.',
 ([layers,d,mode,probe])=>{
  const gain=(base:number,n:number)=>base**(mode?1:n);
  const plain=Array.from({length:layers+1},(_,i)=>gain(d,i)),skip=Array.from({length:layers+1},(_,i)=>gain(1+d,i));
  const scale=(g:number)=>Math.log10(Math.max(1e-12,Math.abs(g)));
  const top=Math.max(1,...skip.map(scale)),bottom=Math.min(-1,...plain.map(scale));
  const at=(i:number,g:number):Point=>[-.81+1.62*i/layers,-.51+1.13*(scale(g)-bottom)/(top-bottom)];
  const j=Math.min(probe,layers),h=rail('stack depth',0,layers,2,24);
  const glyphs=Array.from({length:5},(_,i)=>{
   const x=-.77+i*.16;return [rect(x,.76,.10,.10,panel,cyan),L([[x-.03,.87],[x-.03,.93],[x+.12,.93],[x+.12,.87]],gold)];
  }).flat();
  return {lines:[...glyphs,L([at(0,1),at(layers,1)],dim),L(plain.map((g,i)=>at(i,g)),violet,2.5),L(skip.map((g,i)=>at(i,g)),gold,2.5),line(h)],
   dots:[D(...at(j,plain[j]),4,violet),D(...at(j,skip[j]),5,gold),D(...h.at,5,gold),label(.16,.87,'Identity shortcuts',gold),
    label(-.78,.67,'Log gradient magnitude'),label(.30,-.64,'Plain · violet    Skip · gold')],
   handles:[h],metrics:[M('Blocks from output',j),M('Plain gradient',plain[j]),M('Residual gradient',skip[j])],
   data:[{label:'Plain signed gradient by depth',points:plain.map((g,i)=>[i,g])},{label:'Residual signed gradient by depth',points:skip.map((g,i)=>[i,g])}]};
 });

const pdCohort=[-.93,-.76,-.42,-.13,.07,.33,.72,.92];
export function responseExample(x:number,z:number,interaction:number){
 return .47+x*.21+z*.095+interaction*.23*x*z+.06*Math.sin(3*x-2*z);
}
export function partialDependence(x:number,interaction:number){
 return mean(pdCohort.map(z=>responseExample(x,z,interaction)));
}
add('Partial dependence curves',[
 P('Feature probe',-1,1,.02,.36),P('Feature interaction',0,1.6,.05,1.10),P('Cohort row',1,8,1,7),
 select('View',['Average and all individuals','Average and selected individual'])
],String.raw`f_S(x)=n^{-1}\sum_i f(x,z_i)`,
 'Drag one feature through its range while keeping the other feature fixed for each row. The thin lines show individual responses. Their average is the partial dependence curve. Compare opposite cohort rows when the interaction is strong to see differences the average can hide.',
 ([x,k,row,mode])=>{
  const at=(x:number,y:number):Point=>[.77*x,-.57+1.30*y],z=pdCohort[row-1];
  const individuals=(z:number)=>path(60,u=>at(2*u-1,responseExample(2*u-1,z,k)));
  const average=path(60,u=>at(2*u-1,partialDependence(2*u-1,k)));
  const h=rail('feature probe',0,x,-1,1);
  return {lines:[rect(-.84,-.62,1.69,1.33,panel),L([[.77*x,-.58],[.77*x,.70]],dim),
    ...(mode?[]:pdCohort.map(z=>L(individuals(z),'#425976',1.2))),L(individuals(z),violet,2.4),L(average,gold,3.2),line(h)],
   dots:[D(...at(x,responseExample(x,z,k)),5,violet),D(...at(x,partialDependence(x,k)),5,gold),D(...h.at,5,gold),
    label(-.81,.87,'Cohort mean',gold),label(.23,.87,'Selected row',violet)],
   handles:[h],metrics:[M('Average response',partialDependence(x,k)),M('Selected row response',responseExample(x,z,k)),
    M('Other feature in selected row',z)],
   data:[{label:'Partial dependence by feature value',points:path(60,u=>[2*u-1,partialDependence(2*u-1,k)])},
    {label:'Selected row response by feature value',points:path(60,u=>[2*u-1,responseExample(2*u-1,z,k)])}]};
 });

const cols=5,rows=4,goal=4,trap=9,walls=new Set([7,12]),directions:Point[]=[[1,0],[0,-1],[-1,0],[0,1]];
const terminal=(i:number)=>i===goal||i===trap;
const cells=Array.from({length:cols*rows},(_,i)=>i);
const move=(i:number,d:number)=>{
 const [dx,dy]=directions[d],x=i%cols+dx,y=Math.floor(i/cols)+dy,j=y*cols+x;
 return x<0||x>=cols||y<0||y>=rows||walls.has(j)?i:j;
};
export const exitReward=(state:number)=>state===goal?1:state===trap?-1:-.045;
const backup=(values:number[],i:number,action:number,gamma:number,slip:number)=>[
 [action,1-slip],[(action+1)%4,slip/2],[(action+3)%4,slip/2]
].reduce((sum,[d,p])=>{const j=move(i,d);return sum+p*(exitReward(j)+gamma*values[j]);},0);
const unavailable=(i:number)=>terminal(i)||walls.has(i);
const actions=(values:number[],i:number,gamma:number,slip:number)=>directions.map((_,d)=>backup(values,i,d,gamma,slip));
const greedy=(q:number[])=>q.indexOf(Math.max(...q));
export function dynamicProgram(count:number,gamma:number,slip:number,policyMethod:boolean){
 let values=cells.map(()=>0),previous=values,policy=cells.map<number>(i=>i%2?0:1),changed=0;
 for(let pass=0;pass<count;pass++){
  previous=values;
  if(policyMethod){
   for(let k=0;k<320;k++){
    const next=cells.map(i=>unavailable(i)?0:backup(values,i,policy[i],gamma,slip));
    const residual=Math.max(...next.map((v,i)=>Math.abs(v-values[i])));
    values=next;
    if(residual<1e-8)break;
   }
   const next=cells.map(i=>unavailable(i)?0:greedy(actions(values,i,gamma,slip)));
   changed=next.filter((d,i)=>!unavailable(i)&&d!==policy[i]).length;
   policy=next;
  }else{
   policy=cells.map(i=>unavailable(i)?0:greedy(actions(values,i,gamma,slip)));
   values=cells.map(i=>unavailable(i)?0:backup(values,i,policy[i],gamma,slip));
  }
 }
 const residual=Math.max(...cells.map(i=>unavailable(i)?0:Math.abs(Math.max(...actions(values,i,gamma,slip))-values[i])));
 return {values,previous,policy,changed,residual};
}
const cellColor=(v:number)=>{
 const intensity=clamp(Math.abs(v),0,1);
 const [r,g,b]=v>=0?[mix(32,55,intensity),mix(45,140,intensity),mix(69,126,intensity)]:[mix(32,148,intensity),mix(45,65,intensity),mix(69,86,intensity)];
 return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
};
add('Policy iteration',[
 P('Evaluate-and-improve rounds',1,10,1,2),P('Discount',.15,.95,.01,.83),P('Sideways slip chance',0,.38,.01,.16),
 select('Overlay',['Recommended actions','Evaluation only'])
],String.raw`V^\pi(s)=\mathbb E_\pi[r+\gamma V^\pi(s')],\quad \pi'(s)=\arg\max_a\mathbb E[r+\gamma V^\pi(s')]`,
 'Step through evaluate-and-improve rounds on a maze. Each round estimates the returns of the fixed policy to numerical convergence, then picks better actions from those estimates. Cell color reports the just-evaluated policy. Arrows report its proposed replacement.',
 ([round,gamma,slip,only])=>{
  const {values,policy,changed,residual}=dynamicProgram(round,gamma,slip,true);
  const at=(i:number):Point=>[-.58+i%cols*.27,.49-Math.floor(i/cols)*.29];
  const h=rail('policy improvement rounds',0,round,1,10);
  const arrows=cells.filter(i=>!unavailable(i)).map(i=>{
   const [x,y]=at(i),[dx,dy]=directions[policy[i]];
   return L([[x-.05*dx,y+.05*dy],[x+.079*dx,y-.079*dy],[x+.034*dx-.024*dy,y-.034*dy-.024*dx]],gold,2.2);
  });
  return {lines:[...cells.map(i=>{const [x,y]=at(i);return rect(x-.125,y-.128,.25,.257,walls.has(i)?'#101a31':i===goal?'#338275':i===trap?'#95495c':cellColor(values[i]),i===goal?mint:i===trap?coral:panel);}),
   ...(only?[]:arrows),line(h)],
   dots:[label(-.81,.86,'Evaluated policy and next actions'),label(...at(goal),'Goal',mint),label(...at(trap),'Trap',coral),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Recommended action changes',changed),M('Value at starting corner',values.at(-1)!),M('Bellman optimality residual',residual)],
   data:[{label:'Evaluated policy value by cell index',points:values.map((v,i)=>[i,v])},{label:'Improved action index by cell index',points:policy.map((a,i)=>[i,a])}]};
 });

add('Value iteration',[
 P('Bellman sweeps',1,25,1,4),P('Discount',.15,.95,.01,.84),P('Sideways slip chance',0,.38,.01,.12),P('State to inspect',1,20,1,17)
],String.raw`V_{k+1}(s)=\max_a\mathbb E[r+\gamma V_k(s')]`,
 'Advance one synchronous Bellman sweep at a time. Reward information travels outward from the exits. Pick a state and compare the four action backups. The selected bar chart uses only the previous sweep, just as the heat map does.',
 ([sweeps,gamma,slip,state])=>{
  const {values,previous,residual}=dynamicProgram(sweeps,gamma,slip,false),selected=state-1;
  const q=unavailable(selected)?[0,0,0,0]:actions(previous,selected,gamma,slip),at=(i:number):Point=>[-.68+i%cols*.215,.47-Math.floor(i/cols)*.245];
  const scale=.18/Math.max(.04,...q.map(Math.abs));
  const h=rail('Bellman sweep',0,sweeps,1,25);
  return {lines:[...cells.map(i=>{const [x,y]=at(i);return rect(x-.099,y-.107,.20,.214,walls.has(i)?'#121a2c':i===goal?'#388374':i===trap?'#994961':cellColor(values[i]),selected===i?gold:panel);}),
    L([[.66,-.42],[.66,.61]],dim),...q.map((v,i)=>L([[.66,.47-i*.24],[.66+v*scale,.47-i*.24]],i===greedy(q)?gold:violet,6)),line(h)],
   dots:[label(-.82,.85,'Value after current sweep'),label(.26,.79,'Action backups'),...['Right','Up','Left','Down'].map((s,i)=>label(.30,.47-i*.24,s)),
    label(.43,-.58,unavailable(selected)?'Exit or wall':'Selected state'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Bellman residual',residual),M('Selected state value',values[selected]),M('Best backup from prior sweep',Math.max(...q))],
   data:[{label:'Current sweep value by state',points:values.map((v,i)=>[i+1,v])},{label:'Previous sweep value by state',points:previous.map((v,i)=>[i+1,v])},
    {label:'Action backups (0 right, 1 up, 2 left, 3 down)',points:q.map((v,i)=>[i,v])}]};
 });

const hash=(i:number,seed:number)=>(Math.imul((i+1)^(seed*37),2654435761)>>>0)%10069;
const records=Array.from({length:48},(_,i)=>({
 id:i,label:i%2,score:.49+.18*(i%2?1:-1)+.28*Math.sin(i*1.75)+.11*Math.cos(i*.48)
}));
export function splitStudy(seed:number,train:number,mode:number,threshold:number){
 const ordered=records.slice().sort((a,b)=>hash(a.id,seed)-hash(b.id,seed));
 const groups=mode?[ordered.filter(r=>!r.label),ordered.filter(r=>r.label)]:[ordered];
 const out=[0,1,2].map(i=>groups.flatMap(g=>{
  const n=g.length,b=Math.floor(train*n/100),c=Math.floor(.2*n);
  return i===0?g.slice(0,b):i===1?g.slice(b,b+c):g.slice(b+c);
 }));
 const candidate=[.32,.42,.52,.62,.72];
 const center=mean(out[0].filter(r=>r.label===1).map(r=>r.score));
 const lower=mean(out[0].filter(r=>r.label===0).map(r=>r.score));
 const fit=Number.isFinite(center+lower)?(center+lower)/2:.50;
 const cut=clamp(fit+candidate[threshold]-.52,.10,.95);
 const accuracy=out.map(g=>mean(g.map(r=>Number(Number(r.score>=cut)===r.label))));
 return {out,cut,accuracy};
}
add('Train validation test splits',[
 P('Training allocation',40,68,1,56,'%'),P('Shuffle seed',1,40,1,18),
 select('Assignment',['Random','Class-stratified'],1),select('Threshold candidate',['−0.20','−0.10','Fit only','+0.10','+0.20'],2),
 select('Test report',['Keep test sealed','Reveal final test'])
],String.raw`I_{\rm train}\cap I_{\rm val}=I_{\rm train}\cap I_{\rm test}=I_{\rm val}\cap I_{\rm test}=\varnothing`,
 'Shuffle a labeled feature table into three disjoint groups. The training lane fits a midpoint classifier. Try threshold offsets with the validation lane, then reveal the independent test lane when you have chosen one. Stratification preserves the class proportions approximately.',
 ([train,seed,mode,threshold,reveal])=>{
  const {out,cut,accuracy}=splitStudy(seed,train,mode,threshold), colors=[cyan,violet,gold];
  const h=rail('training allocation',0,train,40,68);
  const at=(i:number,j:number):Point=>[-.79+(j%16)*.102,.42-i*.46-Math.floor(j/16)*.112];
  return {lines:[...out.map((_,i)=>rect(-.85,.20-i*.46,1.70,.40,panel,colors[i])),
    ...out.flatMap((g,i)=>g.map((r,j)=>{const [x,y]=at(i,j);return rect(x-.027,y-.044,.054,.084,i===2&&!reveal?'#53617a':r.label?coral:mint);})),line(h)],
   dots:[label(-.83,.55,'Train',cyan),label(-.83,.09,'Validation',violet),
    label(-.83,-.37,reveal?'Test results':'Test · sealed',gold),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Training rows',out[0].length),M('Validation rows',out[1].length),M('Held-out rows',out[2].length),M('Fitted threshold',cut),
    M('Validation accuracy',accuracy[1]*100,'%'),...(reveal?[M('Test accuracy',accuracy[2]*100,'%')]:[])],
   data:[{label:'Partition index by row ID (0 train, 1 validation, 2 test)',points:out.flatMap((g,i)=>g.map((r):Point=>[r.id,i]))}]};
 });

const bandPoints:Point[]=[[-.9,-.10],[-.72,.46],[-.59,-.52],[-.41,.19],[-.41,-.19],[-.62,.71]];
const marginRows=(gap:number)=>bandPoints.flatMap(([x,y])=>{
 const a=x-gap+.40;
 return [{x:a,y,label:-1},{x:-a,y:-y,label:1}];
});
add('Support vector margins',[
 P('Boundary rotation',-42,42,1,0,'°'),P('Boundary offset',-.52,.52,.01,0),
 P('Class clearance',.14,.45,.01,.22),select('Constraint view',['Nearest samples','All signed distances'])
],String.raw`m=\min_i y_i(w^\top x_i-b)/\|w\|`,
 'Rotate and shift a linear boundary to maximize its smallest signed distance from the samples. The nearest examples are the support vectors at the maximum margin. A negative signed margin marks a point assigned to the wrong side.',
 ([degrees,offset,gap,all])=>{
  const rows=marginRows(gap),a=degrees*rad,normal:Point=[Math.cos(a),Math.sin(a)],direction:Point=[-normal[1],normal[0]];
  const signed=rows.map(r=>r.label*(r.x*normal[0]+r.y*normal[1]-offset)),margin=Math.min(...signed);
  const at=([x,y]:Point):Point=>[x*.71,y*.76+.07];
  const guide=(b:number)=>[-1.03,1.03].map(t=>at([b*normal[0]+t*direction[0],b*normal[1]+t*direction[1]]));
  const see=rows.flatMap((r,i)=>{
   if(!all&&signed[i]>margin+1e-7)return [];
   return [L([at([r.x,r.y]),at([r.x-signed[i]*r.label*normal[0],r.y-signed[i]*r.label*normal[1]])],signed[i]<0?coral:gold,1.7)];
  });
  const h=rail('boundary rotation',0,degrees,-42,42);
  return {lines:[L(guide(offset),white,2.5),...(margin>0?[L(guide(offset+margin),gold),L(guide(offset-margin),gold)]:[]),...see,line(h)],
   dots:[...rows.map((r,i)=>D(...at([r.x,r.y]),signed[i]<=margin+1e-7?7:4,r.label>0?mint:violet)),D(...h.at,5,gold),
    label(-.83,.88,'Maximum-margin workbench'),label(.30,.78,'Nearest samples',gold)],
   handles:[h],metrics:[M('Smallest signed margin',margin),M('Misclassified points',signed.filter(d=>d<0).length),
    M('Maximum margin in this symmetric layout',gap+.01)],
   data:[{label:'Signed boundary distance by sample index',points:signed.map((d,i)=>[i,d])}]};
 });

const cloud=Array.from({length:13},(_,i)=>{
 const turn=i*.51,z=i*.15+.028*Math.sin(i*1.33);
 return [Math.sin(turn),Math.cos(turn),z] as const;
});
function neighbors(distances:number[][],k:number){
 return distances.map((ds,i)=>ds.map((_,j)=>j).filter(j=>j!==i).sort((a,b)=>ds[a]-ds[b]).slice(0,k));
}
export function fuzzyEmbedding(k:number,steps:number){
 const distance=cloud.map(a=>cloud.map(b=>Math.hypot(...a.map((x,i)=>x-b[i]))));
 const near=neighbors(distance,k);
 const directed=near.map((list,i)=>{
  const rho=distance[i][list[0]],target=Math.log2(k);
  let min=.0001,max=6;
  for(let s=0;s<26;s++){
   const middle=(min+max)/2,weight=list.reduce((sum,j)=>sum+Math.exp(-Math.max(0,distance[i][j]-rho)/middle),0);
   if(weight<target)min=middle;else max=middle;
  }
  return cloud.map((_,j)=>list.includes(j)?Math.exp(-Math.max(0,distance[i][j]-rho)/max):0);
 });
 const weights=directed.map((row,i)=>row.map((a,j)=>a+directed[j][i]-a*directed[j][i]));
 const layout:Point[]=cloud.map((p,i)=>[p[0]+.12*Math.sin(i*2),p[1]+.12*Math.cos(i*3)]);
 for(let t=0;t<steps;t++){
  const gradients=layout.map(()=>[0,0] as Point);
  for(let i=0;i<layout.length;i++)for(let j=i+1;j<layout.length;j++){
   const [dx,dy]=[layout[i][0]-layout[j][0],layout[i][1]-layout[j][1]],r2=dx*dx+dy*dy+.014;
   const factor=2*(weights[i][j]-1/(1+r2))/r2;
   gradients[i][0]+=dx*factor;gradients[j][0]-=dx*factor;
   gradients[i][1]+=dy*factor;gradients[j][1]-=dy*factor;
  }
  layout.forEach((p,i)=>{p[0]-=clamp(.062*gradients[i][0],-.20,.20);p[1]-=clamp(.062*gradients[i][1],-.20,.20);});
 }
 const near2=neighbors(layout.map(a=>layout.map(b=>Math.hypot(a[0]-b[0],a[1]-b[1]))),k);
 return {near,near2,weights,layout};
}
add('UMAP neighborhood continuity concept',[
 P('Neighborhood size',2,7,1,4),P('Layout optimization steps',0,95,1,57),P('Point to inspect',1,13,1,8),
 select('Graph',['Selected point edges','All strong edges'])
],String.raw`p_{ij}=p_{i\mid j}+p_{j\mid i}-p_{i\mid j}p_{j\mid i},\quad q_{ij}=(1+\|y_i-y_j\|^2)^{-1}`,
 'Choose a point on a 3D coil. The left view projects the coil fibers, but its fuzzy links use the original 3D distances. Optimize the right layout by attracting strong links and repelling weak ones. The shared-neighbor count compares original and embedded neighborhoods. This small full-batch example illustrates UMAP’s graph and objective.',
 ([k,steps,index,all])=>{
  const {near,near2,weights,layout}=fuzzyEmbedding(k,steps),s=index-1;
  const first:Point[]=cloud.map(([x,y,z])=>[-.54+.24*x+.12*(z-.9),.14+.30*y-.10*z]);
  const loX=Math.min(...layout.map(p=>p[0])),hiX=Math.max(...layout.map(p=>p[0]));
  const loY=Math.min(...layout.map(p=>p[1])),hiY=Math.max(...layout.map(p=>p[1]));
  const span=Math.max(hiX-loX,hiY-loY,1e-6);
  const embed=layout.map(([x,y]):Point=>[.48+.70*(x-(loX+hiX)/2)/span,.09+.70*(y-(loY+hiY)/2)/span]);
  const edges=(points:Point[])=>weights.flatMap((row,i)=>row.flatMap((p,j)=>{
   if(j<=i||p<(all?.30:.035)||(!all&&s!==i&&s!==j))return [];
   return [L([points[i],points[j]],s===i||s===j?gold:dim,.6+2*p)];
  }));
  const shared=near[s].filter(j=>near2[s].includes(j)).length,h=rail('layout optimization steps',1,steps,0,95);
  return {lines:[rect(-.89,-.57,.82,1.22,panel),rect(.07,-.57,.82,1.22,'#282640'),L(first,dim),
    ...edges(first),...edges(embed),line(h)],
   dots:[...first.map((p,i)=>D(...p,i===s?6:4,i===s?gold:cyan)),...embed.map((p,i)=>D(...p,i===s?6:4,i===s?gold:violet)),
    label(-.86,.83,'Input coil and fuzzy links',cyan),label(.12,.83,'Optimized 2D layout',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Selected point',index),M('Shared nearest neighbors',shared),M('Neighborhood retention',100*shared/k,'%')],
   data:[{label:'Fuzzy edge to selected point by point index',points:weights[s].map((p,j)=>[j+1,p])},{label:'Embedded coordinates',points:layout}]};
 });

const poolSide=8;
const sourcePatch=(pattern:number)=>Array.from({length:poolSide**2},(_,i)=>{
 const x=i%poolSide,y=Math.floor(i/poolSide);
 return pattern===0?Math.exp(-((x-4)**2+(y-2.5)**2)/5):pattern===1?((x+y)%4===0?1:.08):((x===y||x+y===7)?.92:.09);
});
export function poolWindows(source:number[],size:number,stride:number){
 const windows=[];
 for(let y=0;y+size<=poolSide;y+=stride)for(let x=0;x+size<=poolSide;x+=stride){
  const samples=Array.from({length:size*size},(_,i)=>source[(y+Math.floor(i/size))*poolSide+x+i%size]);
  windows.push({x,y,maximum:Math.max(...samples),average:mean(samples)});
 }
 return windows;
}
const tileColor=(v:number,palette:number)=>{
 const low=[26,34,56],high=palette?[195,153,249]:[78,226,214];
 return `rgb(${low.map((a,i)=>Math.round(mix(a,high[i],clamp(v,0,1)))).join(',')})`;
};
add('Max and average pooling',[
 P('Window side',2,4,1,2,'pixels'),P('Stride',1,3,1,2,'pixels'),select('Input feature map',['Soft peak','Sparse peaks','Crossed ridges']),
 P('Output scan position',0,100,1,45,'%')
],String.raw`y_{\max}=\max_{i\in W}x_i,\quad y_{\rm avg}=|W|^{-1}\sum_{i\in W}x_i`,
 'Move the window through a feature map and compare pooled maps. Max pooling preserves the strongest response. Average pooling spreads the effect of a peak over the whole window. Stride controls which windows are visited. Only windows fully inside the grid are used.',
 ([size,stride,pattern,cell])=>{
  const source=sourcePatch(pattern),windows=poolWindows(source,size,stride),outSide=Math.sqrt(windows.length),
   focus=Math.round(cell*(windows.length-1)/100),current=windows[focus],anchor:Point=[-.87,.54],d=.105;
  const block=(x:number,y:number,x0:number,y0:number,dx:number,dy:number)=>[x0+x*dx,y0-(y+1)*dy] as Point;
  const h=rail('output scan position',3,cell,0,100);
  const output=(kind:'maximum'|'average',y0:number)=>windows.map((w,i)=>{
   const width=.51/outSide,height=.43/outSide;
   const [x,y]=block(i%outSide,Math.floor(i/outSide),.28,y0,width,height);
   return rect(x,y,width-.006,height-.006,tileColor(w[kind],kind==='average'?1:0),i===focus?gold:panel);
  });
  const [sx,sy]=block(current.x,current.y+size-1,...anchor,d,d);
  return {lines:[...source.map((v,i)=>rect(...block(i%8,Math.floor(i/8),...anchor,d,d),d-.006,d-.006,tileColor(v,0),panel)),
    L([[sx,sy],[sx+d*size,sy],[sx+d*size,sy+d*size],[sx,sy+d*size],[sx,sy]],gold,2.5),
    ...output('maximum',.57),...output('average',-.05),line(h)],
   dots:[label(-.86,.77,'Input and selected window'),label(.28,.73,'Max pool',cyan),label(.28,.10,'Average pool',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Output width and height',outSide,'cells'),M('Selected output cell',focus+1),M('Window maximum',current.maximum),M('Window mean',current.average)],
   data:[{label:'Window maximum by output index',points:windows.map((w,i)=>[i+1,w.maximum])},
    {label:'Window mean by output index',points:windows.map((w,i)=>[i+1,w.average])}]};
 });

const patchCols=11,patchRows=9;
function classifierInk(preference:number,patch:number,maskX:number,maskY:number,size:number){
 const pixels=Array.from({length:patchCols*patchRows},(_,i)=>{
  const x=i%patchCols,y=Math.floor(i/patchCols),shape=patch?(x===2||y===6)&&x>=2&&x<=7&&y>=2&&y<=6:
   (x===2||x===7||y===2||y===6)&&x>=2&&x<=7&&y>=2&&y<=6;
  const corner=x>=9&&y<=2;
  return {x,y,shape,corner,pixel:shape?.86:corner?.71:.06};
 });
 const weight=(x:number,y:number)=>x>=9&&y<=2?preference*.24:
  x===7&&y>=2&&y<=6?.50:x>=2&&x<=7&&(y===2||y===6)?.14:-.025;
 const logistic=(x:number)=>1/(1+Math.exp(-x));
 const score=(mx:number,my:number)=>logistic(-1.9+pixels.reduce((sum,{x,y,pixel})=>{
  return sum+(Math.abs(x-mx)<=size&&Math.abs(y-my)<=size?.06:pixel)*weight(x,y);
 },0));
 const baseline=score(-99,-99),masked=score(maskX,maskY);
 return {pixels,baseline,masked,heat:pixels.map(({x,y})=>baseline-score(x,y))};
}
add('Occlusion sensitivity in a classifier',[
 P('Mask center column',0,10,1,7),P('Mask center row',0,8,1,4),P('Mask half width',0,2,1,1,'pixels'),
 P('Corner cue weight',0,1.8,.05,.8),select('Input glyph',['Closed outline','Open corner'])
],String.raw`S(i,j)=f(I)-f(I_{\rm masked\ at\ }(i,j))`,
 'Slide a mask over a synthetic glyph or its corner cue. Each heat tile reports how much the fixed toy classifier’s score changes when that region is covered. Raise the corner weight to see how a classifier can lean on an incidental marker. Changing the mask baseline or size can change the map.',
 ([mx,my,size,weight,glyph])=>{
  const {pixels,baseline,masked,heat}=classifierInk(weight,glyph,mx,my,size),dx=.068,dy=.097;
  const at=(x:number,y:number,origin:number):Point=>[origin+x*dx,.57-y*dy];
  const mask=(x:number,y:number)=>Math.abs(x-mx)<=size&&Math.abs(y-my)<=size;
  const anchor:Point=[-.86,-.71],edge=(x:number)=>anchor[0]+x*.070;
  const max=Math.max(.15,...heat.map(Math.abs));
  return {lines:[...pixels.flatMap(({x,y,pixel},i)=>{
   const color=mask(x,y)?'#903e63':tileColor(pixel,0);
   return [rect(...at(x,y,-.88),dx-.004,dy-.004,color,panel),rect(...at(x,y,.10),dx-.004,dy-.004,
    tileColor(Math.abs(heat[i])/max,heat[i]<0?1:0),x===mx&&y===my?gold:panel)];
  }),L([anchor,[edge(10),anchor[1]]],dim)],
   dots:[label(-.86,.83,'Masked input'),label(.11,.83,'Drop in class score'),D(edge(mx),anchor[1],5,gold)],
   handles:[{label:'mask column',parameter:0,at:[edge(mx),anchor[1]],min:anchor,max:[edge(10),anchor[1]]}],
   metrics:[M('Original class score',baseline),M('Masked class score',masked),M('Score drop',baseline-masked)],
   data:[{label:'Masked score drop by pixel index',points:heat.map((drop,i)=>[i,drop])}]};
 });
