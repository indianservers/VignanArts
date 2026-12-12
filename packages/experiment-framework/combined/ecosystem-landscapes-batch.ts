import {ecosystem} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, pink, S, select, violet, white, type Frame, type Point} from './tools';

const tau=2*Math.PI, dark='#405973', leaf='#4eb793', bark='#d28e61';
const colors=[green,cyan,gold,violet,pink,'#eb986c','#9ed0af','#9dbbff'];
const add=(name:string,...item:Parameters<typeof model>)=>lab(ecosystem,name,model(...item));
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const fract=(x:number)=>x-Math.floor(x);
const sum=(array:number[])=>array.reduce((a,b)=>a+b,0);
const sample=(f:(u:number)=>Point,n=60)=>Array.from({length:n+1},(_,i)=>f(i/n));
const circle=(x:number,y:number,r:number,n=48)=>sample(u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)],n);
const polygon=(points:Point[],fill:string,stroke=fill,width=1)=>({...L([...points,points[0]],stroke,width),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,stroke=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,stroke);
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
function series(label:string,points:Point[]){return {label,points};}
function midpoint(state:number[],dt:number,rate:(state:number[])=>number[]){
 const slopes=rate(state.map(v=>Math.max(0,v)));
 const middle=state.map((v,i)=>Math.max(0,v+.5*dt*slopes[i]));
 const tangent=rate(middle);
 return state.map((v,i)=>Math.max(0,v+dt*tangent[i]));
}

add('Island Biogeography',[
 P('Distance from mainland',0,120,2,46,'km'),P('Island area',2,64,1,19,'km²'),P('Mainland species pool',12,60,1,40,'species')
],String.raw`I=I_0e^{-d/60}(1-S/P),\quad E=E_0(A/10)^{-0.45}S/P`,
 'Move the island toward the mainland and compare the falling immigration line with the rising extinction line. Their intersection is the predicted species richness. Its species can still turn over at equilibrium. Distance affects arrivals and area affects losses in this teaching model with interchangeable species.',
 ([distance,area,pool],time)=>{
  const capacity=5*Math.exp(-distance/60), mortality=3.8*(area/10)**-.45, predicted=pool*capacity/(capacity+mortality);
  const source:Point=[-.73,.38], island:Point=[-.43+distance*.0094,.38], radius=.052+.013*Math.sqrt(area);
  const x=(s:number)=>-.72+1.43*s/pool, y=(rate:number)=>-.66+.085*rate;
  const crossings=Array.from({length:Math.ceil(capacity)},(_,i)=>{
   const u=fract(.22*time+i*.27), angle=u*Math.PI;
   return D(mix(source[0],island[0],u),.38+.15*Math.sin(angle),3,cyan);
  });
  return {lines:[rect(-.84,.17,1.65,.50,'#10324c'),polygon([[-.84,.22],[-.68,.25],[-.63,.37],[-.71,.48],[-.66,.63],[-.84,.65]],'#326b52',leaf),
   polygon(circle(...island,radius),'#356453',green,2),
   L([[x(0),y(0)],[x(pool),y(0)]],dark,1),
   L([[x(0),y(capacity)],[x(pool),y(0)]],cyan,3),
   L([[x(0),y(0)],[x(pool),y(mortality)]],gold,3),
   L([[x(predicted),y(0)],[x(predicted),y(capacity*(1-predicted/pool))]],white,1)],
   dots:[...crossings,D(...source,4,leaf,'Mainland'),D(...island,4,green,'Island'),D(x(predicted),y(capacity*(1-predicted/pool)),5,white,'Equilibrium'),
    D(-.76,-.76,2,cyan,'Immigration'),D(-.05,-.76,2,gold,'Extinction')],
   handles:[{label:'the island',parameter:0,at:island,min:[-.43,.38],max:[.698,.38]}],
   metrics:[M('Equilibrium richness',predicted,'species'),M('Turnover at equilibrium',capacity*(1-predicted/pool),'species/yr'),M('Empty-island immigration',capacity,'species/yr')],
   data:[S('Immigration (species/yr) by richness',pool,s=>capacity*(1-s/pool)),S('Extinction (species/yr) by richness',pool,s=>mortality*s/pool)]};
 });

const successionLabels=['Bare substrate','Pioneer cover','Shrub cover','Tree cover'];
const successionColors=['#725744','#a2c668','#4eb793','#317c6b'];
function succession(age:number,soil:number,rain:number){
 const progress=(age*rain+(soil===1?15:0))/34;
 const survivor=Math.exp(-progress);
 const bare=survivor,pioneer=progress*survivor,shrub=.5*progress**2*survivor;
 return [bare,pioneer,shrub,1-bare-pioneer-shrub];
}
add('Ecological Succession',[
 P('Years since disturbance',0,155,1,46,'yr'),select('Starting surface',['New substrate','Retained soil'],1),P('Recovery rate multiplier',.35,1.8,.05,1)
],String.raw`C_j(t)=e^{-\lambda t}(\lambda t)^j/j!\ (j=0,1,2),\qquad C_3=1-\sum_{j=0}^2C_j`,
 'Scrub years since disturbance and compare bare ground, pioneers, shrubs, and trees in a recovering scene. Retained soil advances this illustrative succession relative to newly exposed substrate. The four stages are a simplified cover model. Real trajectories can branch, stall, or reverse.',
 ([age,soil,rain],time)=>{
  const now=Math.min(155,age+3*time), cover=succession(now,soil,rain);
  const ground=(x:number)=>.03+.075*Math.sin(5*x)+.045*Math.cos(12*x);
  const objects=Array.from({length:24},(_,i)=>{
   const x=-.78+1.56*i/23,y=ground(x),r=fract(i*.618);
   const stage=r<cover[0]?0:r<cover[0]+cover[1]?1:r<1-cover[3]?2:3;
   if(stage===0)return [L([[x-.012,y],[x+.012,y+.01]],bark,2)];
   if(stage===1)return [L([[x-.016,y+.004],[x+.01,y+.09],[x+.023,y+.055]],successionColors[1],2)];
   if(stage===2)return [polygon(circle(x,y+.06,.041,12),successionColors[2])];
   const h=.25+.15*fract(i*.33);
   return [L([[x,y],[x,y+h*.65]],bark,2),polygon([[x-.063,y+h*.4],[x,y+h],[x+.06,y+h*.4]],successionColors[3],green,1)];
  }).flat();
  let width=-.75;
  const bands=cover.map((fraction,i)=>{const bounded=Math.max(0,fraction);const bar=rect(width,-.48,1.50*bounded,.13,successionColors[i]);width+=1.50*bounded;return bar;});
  const cursor:Point=[-.75+1.5*age/155,-.64];
  return {lines:[polygon([...sample(u=>{const x=-.84+1.68*u;return [x,ground(x)];}),[.84,-.25],[-.84,-.25]],'#493832',bark),...objects,...bands,
   L([[-.75,-.64],[.75,-.64]],dark,1)],
   dots:[D(-.77,.61,3,white,'Recovering plot'),D(-.77,-.32,3,green,'Cover by stage'),D(.68,-.69,2,white,'155 yr')],
   handles:[{label:'time since disturbance',parameter:0,at:cursor,min:[-.75,-.64],max:[.75,-.64]}],
   metrics:[M('Elapsed time',now,'yr'),...successionLabels.map((label,i)=>M(label,100*cover[i],'%'))],
   data:successionLabels.map((label,i)=>S(label+' fraction by years since disturbance',155,t=>succession(t,soil,rain)[i]))};
 });

add('Habitat Fragmentation',[
 select('Habitat arrangement',['One continuous patch','Two fragments','Three fragments','Four fragments'],2),
 P('Edge influence depth',0,5,1,2,'cells'),P('Cell width',50,250,5,100,'m')
],String.raw`A_{\rm core}=\sum_i\max(0,w_i-2d)\,\max(0,h-2d)\,a_{\rm cell}`,
 'Split the same amount of habitat into more strips. The land area stays fixed while the fraction far from an edge can shrink. Amber cells are within the selected edge depth. This landscape omits differences in edge type and movement between fragments.',
 ([piecesIndex,edgeDepth,cellWidth])=>{
  const pieces=piecesIndex+1, totalCols=24, columns=totalCols/pieces, height=10, gap=3;
  const sx=.044, sy=.073, x=-.5*sx*(totalCols+(pieces-1)*gap);
  const core=Math.max(0,columns-2*edgeDepth)*Math.max(0,height-2*edgeDepth)*pieces;
  const raw=(cellWidth/1000)**2;
  const blocks=Array.from({length:pieces},(_,i)=>{
   const left=x+i*(columns+gap)*sx;
   return [rect(left,-.39,columns*sx,height*sy,'#96744d',gold),
    ...(core>0?[rect(left+edgeDepth*sx,-.39+edgeDepth*sy,(columns-2*edgeDepth)*sx,(height-2*edgeDepth)*sy,'#265b4e',green)]:[])];
  }).flat();
  return {lines:[rect(-.86,-.47,1.72,.92,'#203549'),...blocks],
   dots:[D(-.81,.59,3,white,'Fixed habitat area'),D(-.76,-.62,3,gold,'Edge habitat'),D(.12,-.62,3,green,'Core habitat')],
   metrics:[M('Habitat area',totalCols*height*raw,'km²'),M('Core area',core*raw,'km²'),M('Core fraction',100*core/(height*totalCols),'%')],
   data:[series('Core area (km²) by edge depth (cells)',Array.from({length:6},(_,d)=>[d,pieces*Math.max(0,columns-2*d)*Math.max(0,height-2*d)*raw]))]};
 });

add('Nutrient Cycling',[
 P('Mineralization rate',.05,.75,.01,.23,'yr⁻¹'),P('Plant uptake rate',.1,.9,.01,.54,'yr⁻¹'),P('Years after start',0,24,.25,6,'yr')
],String.raw`\dot S=k_m L-k_u S,\quad \dot P=k_u S-k_l P,\quad \dot L=k_l P-k_m L`,
 'Change decomposition or uptake while following conserved nutrient mass through mineral soil, plant tissue, and litter. Pool amounts fill their chambers and arrow thickness shows transfer rates. The loop is closed, with no fertilizer, leaching, or gaseous loss.',
 ([mineralization,uptake,elapsed],time)=>{
  const litterfall=.31, horizon=24, dt=.2, steps=120;
  const rate=([s,p,l]:number[])=>[mineralization*l-uptake*s,uptake*s-litterfall*p,litterfall*p-mineralization*l];
  const solutions=[[60,13,27]];
  for(let i=0;i<steps;i++)solutions.push(midpoint(solutions.at(-1)!,dt,rate));
  const cursor=Math.min(steps,Math.round((elapsed+.65*time)/dt));
  const values=solutions[cursor], edges=[uptake*values[0],litterfall*values[1],mineralization*values[2]];
  const names=['Mineral soil','Plants','Litter'], hue=[cyan,green,gold], positions:Point[]=[[-.57,.11],[0,.11],[.57,.11]];
  const lines:Frame['lines']=positions.flatMap(([x,y],i)=>[
   rect(x-.15,y-.24,.30,.48,'#102935',hue[i]),
   rect(x-.14,y-.23,.28,.46*clamp(values[i]/100),hue[i],hue[i])
  ]);
  lines.push(...edges.slice(0,2).flatMap((flow,i)=>{
   const from:Point=[positions[i][0]+.16,.16],to:Point=[positions[i+1][0]-.16,.16];
   return [...arrow(from,to,hue[i]),L([from,to],hue[i],1+.15*flow)];
  }));
  lines.push(L([[.57,-.16],[.57,-.43],[-.57,-.43],[-.57,-.17]],gold,1+.22*edges[2]),...arrow([-.57,-.39],[-.57,-.17],gold));
  return {lines,dots:positions.map(([x],i)=>D(x-.13,.48,3,hue[i],names[i])).concat([D(-.37,-.54,3,gold,'Mineralization')]),
   metrics:[M('Mineral soil',values[0],'units'),M('Plant tissue',values[1],'units'),M('Litter',values[2],'units'),M('Total nutrient',sum(values),'units')],
   data:names.map((name,i)=>series(name+' nutrient mass by year',solutions.map((v,j)=>[horizon*j/steps,v[i]])))};
 });

const plantNames=['Aster','Clover','Iris','Yarrow'];
const visitorNames=['Bee A','Bee B','Hoverfly','Moth'];
const visitation=[[6,2,3,0],[5,7,1,0],[0,2,0,4],[2,0,6,1]];
add('Pollination Networks',[
 select('Remove pollinator',['None',...visitorNames]),select('Plant to inspect',plantNames,2),P('Minimum visit frequency',1,7,1,2,'visits')
],String.raw`V_i=\sum_{j\in J_{\rm present}} w_{ij}\mathbf1(w_{ij}\geq w_{\min})`,
 'Remove a visitor and trace which plants lose all their links and which plants have alternatives. The line width represents the scripted visit count. Filtering weak links demonstrates how a sampling rule can change the apparent vulnerability. Visits alone do not imply successful pollination.',
 ([removed,selectedPlant,minValue])=>{
  const left=-.56,right=.56,y=(i:number)=>.52-.34*i;
  const surviving=visitation.map(row=>row.map((w,i)=>w>=minValue&&removed!==i+1?w:0));
  const degree=surviving.map(row=>row.filter(w=>w>0).length);
  return {lines:visitation.flatMap((row,i)=>row.flatMap((w,j)=>{
   if(w===0)return [];
   const active=surviving[i][j]>0,hue=active?i===selectedPlant?cyan:'#476587':'#263b50';
   const path=sample(u=>[mix(left,right,u),mix(y(i),y(j),u*u*(3-2*u))],24);
   return [L(path,hue,active?1+w*.39:1)];
  })),dots:[...plantNames.map((name,i)=>D(left,y(i),i===selectedPlant?8:5,degree[i]>0?green:pink,name)),
   ...visitorNames.map((name,i)=>D(right,y(i),6,removed===i+1?dark:gold,name)),
   D(left,-.68,3,green,'Plants'),D(right,-.68,3,gold,'Visitors')],
   metrics:[M('Links surviving',sum(degree)),M('Plants without links',degree.filter(x=>x===0).length),
    M(plantNames[selectedPlant]+' visits remaining',sum(surviving[selectedPlant]))],
   data:plantNames.map((name,i)=>series(name+' visits by pollinator index',surviving[i].map((n,j)=>[j+1,n])))};
 });

add('Competitive Exclusion',[
 P('Species B half-saturation',.75,4,.05,2.8,'resource units'),P('Resource supplied',2,14,.25,8,'units'),P('Elapsed time',0,52,1,30,'time units')
],String.raw`\dot N_i=N_i\!\left(\mu_{\max}R/(K_i+R)-d\right),\qquad R_i^*=K_i d/(\mu_{\max}-d)`,
 'Lower species B’s resource requirement and watch which competitor reduces the shared supply below the other species’ break-even level. Equal requirements remove that advantage. Two ideal consumers use one well-mixed resource, with equal maximum growth and washout.',
 ([halfB,supply,elapsed],time)=>{
  const halfA=1.8, wash=.35, growth=.91, dt=.30, steps=200;
  const rStarA=halfA*wash/(growth-wash),rStarB=halfB*wash/(growth-wash);
  const rate=([r,a,b]:number[])=>{
   const uA=growth*r/(halfA+r)*a,uB=growth*r/(halfB+r)*b;
   return [wash*(supply-r)-uA-uB,uA-wash*a,uB-wash*b];
  };
  const states=[[supply,.52,.52]];
  for(let i=0;i<steps;i++)states.push(midpoint(states.at(-1)!,dt,rate));
  const index=Math.min(steps,Math.floor((elapsed+time)/dt));
  const scale=Math.max(1,...states.map(q=>Math.max(q[1],q[2]))), x=(i:number)=>-.76+1.51*i/steps;
  const at=([r,a,b]:number[],i:number):Point[]=>[[x(i),-.65+.36*r/supply],[x(i),.02+.51*a/scale],[x(i),.02+.51*b/scale]];
  const hues=[gold,green,cyan];
  return {lines:[rect(-.76,.02,1.51,.52,'#113a42'),rect(-.76,-.65,1.51,.37,'#342f34'),
   ...hues.map((h,i)=>L(states.map((v,j)=>at(v,j)[i]),h,2.4)),
   L([[x(index),-.68],[x(index),.56]],white,1)],
   dots:hues.map((h,i)=>D(...at(states[index],index)[i],4,h)).concat([D(-.76,.65,2,green,'Consumer A'),D(.04,.65,2,cyan,'Consumer B'),D(-.76,-.23,3,gold,'Shared resource')]),
   metrics:[M('A break-even resource',rStarA),M('B break-even resource',rStarB),M('A biomass',states[index][1]),M('B biomass',states[index][2])],
   data:['Shared resource','Consumer A biomass','Consumer B biomass'].map((label,i)=>series(label+' by elapsed time',states.map((v,j)=>[j*dt,v[i]])))};
 });

add('Mutualism saturation',[
 P('Partner abundance',0,120,1,35,'partners'),P('Half-saturation abundance',5,70,1,28,'partners'),P('Maximum benefit',1,10,.25,6,'units')
],String.raw`B(N)=B_{\max}\frac{N}{K+N}`,
 'Add partners to a focal species and compare the same ten-partner increase at low and high abundance. Early partners add more benefit than later ones because the focal species has limited interaction capacity. Benefits here are prescribed and feedback to the partner population is omitted.',
 ([n,half,max],time)=>{
  const benefit=(x:number)=>max*x/(half+x);
  const p=(x:number,b:number):Point=>[-.72+1.43*x/120,-.65+.65*b/10];
  const interval=Math.min(10,120-n), items=Array.from({length:Math.round(n/4)},(_,i)=>{
   const a=i*2.399+time*.17,r=.063+.019*Math.sqrt(i);
   return D(r*Math.cos(a),.40+r*Math.sin(a)*.64,3,cyan);
  });
  const chosen=p(n,benefit(n)),next=p(n+interval,benefit(n+interval));
  return {lines:[polygon(circle(0,.4,.056),leaf,green),
   L([p(0,max),p(120,max)],dark,1),L([p(0,0),p(120,0)],dark,1),
   L(sample(u=>p(120*u,benefit(120*u))),green,3),
   L([chosen,[next[0],chosen[1]],next],gold,2)],
   dots:[...items,D(-.74,.66,3,cyan,'Partner abundance'),D(-.76,-.75,3,green,'Benefit curve'),
    D(...chosen,5,white),D(...next,4,gold)],
   handles:[{label:'partner abundance',parameter:0,at:[chosen[0],-.65],min:[-.72,-.65],max:[.71,-.65]}],
   metrics:[M('Current benefit',benefit(n),'units'),M('Benefit added by '+interval+' partners',benefit(n+interval)-benefit(n),'units'),M('Maximum available benefit',max,'units')],
   data:[S('Saturating benefit by partner abundance',120,benefit)]};
 });

add('Ecotone gradient sampling',[
 P('Transect center',-60,60,1,-4,'m'),P('Transition width',4,42,1,18,'m'),P('Spacing between quadrats',3,24,1,12,'m')
],String.raw`P_{\rm wet}(x)=\frac{1}{1+e^{(x-x_0)/w}}`,
 'Move a five-quadrat transect across a synthetic wet-to-dry habitat transition. Compare the mixture seen by the quadrats with the continuous gradient underneath. The two vegetation indicators respond to an illustrative logistic gradient. Counts are deterministic sample draws, with no spatial autocorrelation.',
 ([center,width,spacing])=>{
  const wet=(x:number)=>1/(1+Math.exp(x/width)), map=(x:number)=>.0069*x;
  const terrain=Array.from({length:35},(_,i)=>{
   const x=-115+i*230/35,v=wet(x+115/35);
   const r=Math.round(mix(143,28,v)),g=Math.round(mix(113,108,v)),b=Math.round(mix(55,110,v));
   return rect(map(x),-.26,230*.0069/35+.004,.53,'rgb('+r+','+g+','+b+')');
  });
  const locations=Array.from({length:5},(_,i)=>center+(i-2)*spacing), counts=locations.map((x,i)=>Array.from({length:9},(_,j)=>fract(i*.291+j*.618)<wet(x)?1:0));
  const dots=counts.flatMap((row,i)=>row.map((hit,j)=>D(map(locations[i])+((j%3)-1)*.015,.02+(Math.floor(j/3)-1)*.075,2.5,hit?cyan:gold)));
  return {lines:[...terrain,L([[map(-113),.02],[map(113),.02]],white,1),
   ...locations.map(x=>rect(map(x)-.027,-.095,.054,.23,'#213c46',white)),
   L(sample(u=>{const x=-115+230*u;return [map(x),-.64+.33*wet(x)];}),cyan,2),
   L(sample(u=>{const x=-115+230*u;return [map(x),-.64+.33*(1-wet(x))];}),gold,2)],
   dots:[...dots,D(-.78,.42,3,cyan,'Wetland indicators'),D(.22,.42,3,gold,'Dry-ground indicators'),D(0,.56,3,white,'Ecotone')],
   handles:[{label:'the five-quadrat transect',parameter:0,at:[map(center),.30],min:[map(-60),.30],max:[map(60),.30]}],
   metrics:[M('Wet indicators sampled',100*sum(counts.flat())/45,'%'),M('Wet cover at transect center',100*wet(center),'%'),M('Transect span',4*spacing,'m')],
   data:[series('Wet fraction observed by quadrat position (m)',counts.map((row,i)=>[locations[i],sum(row)/9])),S('Expected wet fraction by position (m)',115,wet,-115)]};
 });

const assembly=[[0,1],[0,1,3],[0,1,2],[2,3,4],[2,4],[1,4,5],[1,5,6],[3,6],[4,6,7],[0,4,6],[1,5],[0,1,7]];
const orders=[
 [0,1,2,3,4,5,6,7,8,9,10,11],
 [0,4,8,2,6,10,1,5,9,3,7,11],
 [11,10,9,8,7,6,5,4,3,2,1,0]
];
function noIncidence(total:number,incidence:number,count:number){
 let chance=1;
 for(let j=0;j<count;j++)chance*=Math.max(0,total-incidence-j)/(total-j);
 return chance;
}
add('Species accumulation curves',[
 P('Samples collected',1,12,1,5,'quadrats'),select('Survey order',['West to east','Spatially spread','East to west'])
],String.raw`S_k=\left|\bigcup_{i=1}^k Q_i\right|,\qquad E[S_k]=\sum_s[1-\binom{N-f_s}{k}/\binom Nk]`,
 'Add quadrats and change the order of the same twelve samples. Notice when a newly sampled quadrat contributes a species and when it only repeats previous finds. The second curve averages across all orders using species incidences. The toy inventory cannot infer richness beyond its sampled set.',
 ([count,order])=>{
  const sequence=orders[order], known=new Set<number>();
  const observed=sequence.map(i=>{assembly[i].forEach(s=>known.add(s));return known.size;});
  const expected=Array.from({length:12},(_,i)=>sum(colors.map((_,s)=>1-noIncidence(12,assembly.filter(q=>q.includes(s)).length,i+1))));
  const x=(i:number)=>-.77+1.53*i/12,y=(n:number)=>-.65+.085*n;
  const already=new Set(sequence.slice(0,count-1).flatMap(i=>assembly[i])), latest=assembly[sequence[count-1]].filter(s=>!already.has(s));
  const cards=sequence.flatMap((_,i)=>{
   const left=-.825+.138*i;
   return [rect(left,.36,.113,.20,i<count?'#274551':'#202d44',i===count-1?gold:dark),L([[left,.347],[left+.113,.347]],i<count?green:dark,2)];
  });
  const identities=sequence.flatMap((id,i)=>i>=count?[]:assembly[id].map((s,j)=>D(-.77+.138*i,.40+j*.056,2.5,colors[s])));
  const steps:Point[]=[[x(0),y(0)]];
  observed.forEach((v,i)=>steps.push([x(i+1),steps.at(-1)![1]],[x(i+1),y(v)]));
  return {lines:[...cards,L(steps,green,2.5),L(expected.map((q,i)=>[x(i+1),y(q)]),violet,2),L([[x(count),y(0)],[x(count),y(observed[count-1])]],white,1)],
   dots:[...identities,D(-.80,.67,3,gold,'Collection order'),D(x(count),y(observed[count-1]),5,green),D(-.76,-.75,2,green,'Observed'),D(.07,-.75,2,violet,'Order average')],
   handles:[{label:'the survey effort',parameter:0,at:[x(count),.27],min:[x(1),.27],max:[x(12),.27]}],
   metrics:[M('Richness observed',observed[count-1],'species'),M('Added by last quadrat',latest.length),M('Mean across possible orders',expected[count-1],'species')],
   data:[series('Cumulative observed species by quadrat count',observed.map((n,i)=>[i+1,n])),series('Order-averaged richness by quadrat count',expected.map((n,i)=>[i+1,n]))]};
 });

const fieldSide=12, individuals=96;
function quadratPopulation(pattern:number){
 const groups:Point[]=[[.25,.26],[.70,.68],[.32,.8]];
 return Array.from({length:individuals},(_,i):Point=>{
  if(pattern===0)return [fract(.087+i*.618033),fract(.233+i*.381966+i*i*.023)];
  const center=groups[i%groups.length], theta=i*2.399, radius=.025+.105*fract(.43+i*.4142);
  return [center[0]+radius*Math.cos(theta),center[1]+radius*Math.sin(theta)];
 });
}
add('Quadrat spatial variance',[
 select('Spatial pattern',['Spread individuals','Clustered individuals'],1),select('Quadrat side (cells)',['1','2','3','4','6'],2),P('Quadrat to inspect',1,144,1,5)
],String.raw`I=\frac{s^2}{\bar n},\qquad s^2=\frac{\sum_i(n_i-\bar n)^2}{Q-1}`,
 'Keep the number of individuals constant, change their spatial arrangement, and resize the quadrats. Inspect which quadrats are empty or crowded and compare variance with mean count. These are deterministic synthetic patterns. The variance-to-mean ratio depends on quadrat size; a single value does not prove a process.',
 ([pattern,sizeIndex,quadrat])=>{
  const width=[1,2,3,4,6][sizeIndex], n=fieldSide/width, count=n*n, population=quadratPopulation(pattern), bins=Array<number>(count).fill(0);
  population.forEach(([x,y])=>{bins[Math.floor(y*n)*n+Math.floor(x*n)]++;});
  const active=(quadrat-1)%count, mean=individuals/count, variance=sum(bins.map(b=>(b-mean)**2))/(count-1);
  const origin:Point=[-.76,-.59], map=(x:number,y:number):Point=>[origin[0]+.99*x,origin[1]+1.19*y];
  const amp=Math.max(...bins), freq=Array.from({length:amp+1},(_,i)=>bins.filter(v=>v===i).length), maxFreq=Math.max(...freq);
  const boundary=Array.from({length:n+1},(_,i)=>[L([map(0,i/n),map(1,i/n)],dark,1),L([map(i/n,0),map(i/n,1)],dark,1)]).flat();
  const point=map((active%n)/n,Math.floor(active/n)/n);
  const bars=freq.map((v,i)=>rect(.36,-.57+.95*i/(amp+1),.42*v/maxFreq,Math.max(.012,.85/(amp+1)),'#356d7d'));
  return {lines:[rect(...origin,.99,1.19,'#163a3e'),...boundary,rect(...point,.99/n,1.19/n,'#486756',gold),...bars],
   dots:[...population.map(([x,y])=>D(...map(x,y),2.2,green)),D(-.77,.70,3,green,'Survey field'),D(.36,.49,3,cyan,'Count distribution')],
   metrics:[M('Individuals total',individuals),M('Selected quadrat count',bins[active]),M('Mean per quadrat',mean),M('Variance to mean',variance/mean)],
   data:[series('Individuals by quadrat number',bins.map((c,i)=>[i+1,c])),series('Quadrat frequency by individuals per quadrat',freq.map((q,i)=>[i,q]))]};
 });

add('Allee effect',[
 P('Starting population',1,100,1,28,'individuals'),P('Allee threshold',8,60,1,31,'individuals'),P('Elapsed time',0,50,1,22,'time units')
],String.raw`\dot N=rN(1-N/K)(N/A-1)`,
 'Move the starting population from just below to just above the Allee threshold. The sign of growth reverses at the threshold, so two nearby starts can approach different outcomes. This is a deterministic strong Allee model with fixed carrying capacity and no rescue by immigration.',
 ([initial,threshold,elapsed],time)=>{
  const K=100,r=.34,steps=240,dt=.25;
  const rate=(n:number)=>r*n*(1-n/K)*(n/threshold-1);
  const values=[initial];
  for(let i=0;i<steps;i++)values.push(midpoint([values[i]],dt,([v])=>[rate(v)])[0]);
  const selected=Math.min(steps,Math.round((elapsed+time)/dt)), y=(n:number)=>-.63+1.09*n/K,x=(i:number)=>-.76+1.51*i/steps;
  const start:Point=[-.76,y(initial)];
  return {lines:[rect(-.76,-.63,1.51,y(threshold)+.63,'#442c46'),rect(-.76,y(threshold),1.51,.46-y(threshold),'#183d37'),
   L([[x(0),y(threshold)],[x(steps),y(threshold)]],pink,2),
   L(values.map((n,i)=>[x(i),y(n)]),initial>=threshold?green:gold,3),
   L([[x(selected),-.63],[x(selected),y(values[selected])]],white,1)],
   dots:[D(...start,4,white),D(x(selected),y(values[selected]),6,cyan),D(-.74,.59,3,green,'Carrying capacity'),D(.03,y(threshold)-.08,3,pink,'Threshold')],
   handles:[{label:'starting population',parameter:0,at:start,min:[-.76,y(1)],max:[-.76,y(K)]}],
   metrics:[M('Starting growth rate',rate(initial),'individuals/time'),M('Population now',values[selected],'individuals'),
    ['Initial position',initial<threshold?'Below the threshold':initial>threshold?'Above the threshold':'At the threshold']],
   data:[series('Population over time',values.map((v,i)=>[dt*i,v])),S('Signed growth by population',K,rate)]};
 });

const hostSteps=360,hostDt=.18;
const hostStates=(()=>{
 const states=[[15,2]];
 const rate=([h,p]:number[])=>[h*(.44-.045*p),p*(.025*h-.29)];
 for(let i=0;i<hostSteps;i++)states.push(midpoint(states[i],hostDt,rate));
 return states;
})();
const hostRange=[0,1].map(axis=>Math.max(...hostStates.map(state=>state[axis]))*1.05);
add('Host–parasite population cycles',[
 P('Time in the cycle',0,64,.5,24,'abstract time units'),select('View',['Population traces','Phase portrait'])
],String.raw`\dot H=H(a-bP),\qquad \dot P=P(cH-d)`,
 'Scrub a fixed cycle of two anonymous interacting populations. Compare the host peak with the later parasite peak, then switch to the phase portrait to see the lag as a loop. This Lotka–Volterra analogy has fixed illustrative coefficients and omits immunity, infection stages and environmental variation.',
 ([elapsed,mode],time)=>{
  const cursor=Math.min(hostSteps,Math.floor((elapsed+.8*time)/hostDt));
  const top=hostStates.slice(1,cursor+1);
  const peaks=[0,1].map(axis=>top.reduce((i,q,j)=>q[axis]>hostStates[i][axis]?j+1:i,0));
  const x=(t:number)=>-.76+1.52*t/hostSteps;
  const y=(n:number)=>-.64+1.22*n/Math.max(...hostRange);
  const phase=([h,p]:number[]):Point=>[-.76+1.52*h/hostRange[0],-.64+1.22*p/hostRange[1]];
  const now=hostStates[cursor], hues=[green,pink];
  const paths=mode===0?hues.map((color,i)=>L(hostStates.map((v,j)=>[x(j),y(v[i])]),color,2.4)):
   [L(hostStates.map(phase),'#4c5179',1),L(hostStates.slice(0,cursor+1).map(phase),pink,2.5)];
  const highlight=mode===0?hues.map((color,i)=>D(x(cursor),y(now[i]),5,color)):[D(...phase(now),6,gold)];
  return {lines:[L([[-.76,.59],[-.76,-.64],[.76,-.64]],dark,1),...paths,
   ...(mode===0?[L([[x(cursor),-.64],[x(cursor),.59]],white,1)]:[])],
   dots:[...highlight,D(-.76,.71,3,green,mode?'Host horizontal':'Host'),D(.04,.71,3,pink,mode?'Parasite vertical':'Parasite')],
   metrics:[M('Host population',now[0]),M('Parasite population',now[1]),M('Selected time',cursor*hostDt),
    ['Peak order seen so far',cursor===0?'Waiting':peaks[0]<peaks[1]?'Host peak precedes parasite peak':'Advance to observe the lag']],
   data:[...['Host','Parasite'].map((name,i)=>series(name+' abundance by time',hostStates.map((v,j)=>[j*hostDt,v[i]]))),series('Phase-space host and parasite abundances',hostStates.map(([h,p])=>[h,p]))]};
 });

const cols=16, rows=9, start=2*cols+1, finish=6*cols+14;
function routes(resistance:number[]){
 const cost=Array<number>(resistance.length).fill(Infinity), visited=Array<boolean>(resistance.length).fill(false), previous=Array<number>(resistance.length).fill(-1);
 cost[start]=0;
 for(let step=0;step<resistance.length;step++){
  let index=-1, cheapest=Infinity;
  for(let i=0;i<cost.length;i++){if(!visited[i]&&cost[i]<cheapest){index=i;cheapest=cost[i];}}
  if(index===finish||index<0)break;
  visited[index]=true;
  const x=index%cols,y=Math.floor(index/cols);
  for(const [dx,dy] of [[0,-1],[0,1],[-1,0],[1,0]]){
   const a=x+dx,b=y+dy;
   if(a<0||a>=cols||b<0||b>=rows)continue;
   const next=b*cols+a,total=cheapest+.5*(resistance[index]+resistance[next]);
   if(total<cost[next]){cost[next]=total;previous[next]=index;}
  }
 }
 const path=[finish];
 while(path.at(-1)!==start)path.push(previous[path.at(-1)!]);
 return {cost:cost[finish],path:path.reverse().map(i=>[i,cost[i]] as const)};
}
add('Habitat corridor placement',[
 P('Corridor center row',1,7,1,4),P('Corridor width',0,3,1,1,'cells'),P('Road crossing cost',6,24,1,15,'cost units')
],String.raw`C_{\rm path}=\sum_{i\to j}(w_i+w_j)/2`,
 'Place a corridor across the road between two habitat patches. Compare the least-cost route before and after its placement. A farther crossing can still be preferred if it avoids high resistance. Four-neighbor routing on the toy map illustrates relative cost, without predicting wildlife movement.',
 ([row,width,crossing],time)=>{
  const habitat=(x:number,y:number)=>(x<=3&&y>=1&&y<=3)||(x>=12&&y>=5&&y<=7);
  const baseline=Array.from({length:cols*rows},(_,i)=>{
   const x=i%cols,y=Math.floor(i/cols);
   return habitat(x,y)?1:x===7||x===8?crossing:4+2*Number(y<2||y>6);
  });
  const low=row-Math.floor((width-1)/2), high=low+width;
  const active=baseline.map((cost,i)=>{
   const x=i%cols,y=Math.floor(i/cols);
   return x>=4&&x<=11&&y>=low&&y<high?1.35:cost;
  });
  const original=routes(baseline),current=routes(active);
  const cx=(x:number)=>-.80+.10*x,cy=(y:number)=>-.55+.13*y;
  const locate=(i:number):Point=>[cx(i%cols)+.05,cy(Math.floor(i/cols))+.065];
  const painter=active.map((value,i)=>{
   const x=i%cols,y=Math.floor(i/cols);
   const fill=habitat(x,y)?'#235846':value===1.35?'#377c70':x===7||x===8?'#725a58':'#344558';
   return rect(cx(x),cy(y),.098,.127,fill);
  });
  const reference=original.path.map(([i])=>locate(i)),chosen=current.path.map(([i])=>locate(i));
  const cursor=Math.floor(time*3.2)%chosen.length;
  return {lines:[...painter,L(reference,gold,1.7),L(chosen,cyan,3)],
   dots:[D(...locate(start),6,green),D(...locate(finish),6,green),D(...chosen[cursor],5,white),D(-.78,.71,3,gold,'Original path'),D(.06,.71,3,cyan,'With corridor')],
   handles:[{label:'corridor placement',parameter:0,at:[.0,cy(row)+.065],min:[.0,cy(1)+.065],max:[.0,cy(7)+.065]}],
   metrics:[M('Original least cost',original.cost),M('Least cost with corridor',current.cost),M('Change in cost',current.cost-original.cost),M('Route length',chosen.length-1,'steps')],
   data:[series('Original cumulative resistance by step',original.path.map(([,c],i)=>[i,c])),series('Corridor cumulative resistance by step',current.path.map(([,c],i)=>[i,c]))]};
 });

add('Respiration and carbon balance',[
 P('Time of day',0,24,.25,13,'hour'),P('Peak photosynthetic capacity',2,24,.5,13,'µmol CO₂ m⁻² s⁻¹'),
 P('Reference respiration at 20 °C',1,10,.25,4,'µmol CO₂ m⁻² s⁻¹'),P('Afternoon temperature',14,36,.5,27,'°C')
],String.raw`F_{\rm atm}=R-GPP,\qquad R=R_{20}\,2^{(T-20)/10}`,
 'Move through a day and watch carbon alternate between net uptake and net release. Daylight promotes photosynthesis, while respiration continues in the dark. This illustrative model uses a prescribed light curve and Q₁₀ of two, with positive net flux indicating release to the atmosphere.',
 ([hour,capacity,r20,maximum],time)=>{
  const now=(hour+time*.55)%24, photo=(t:number)=>capacity*Math.max(0,Math.sin((t-6)*Math.PI/12));
  const temp=(t:number)=>maximum-4+4*Math.cos((t-15)*tau/24);
  const respiration=(t:number)=>r20*2**((temp(t)-20)/10);
  const net=(t:number)=>respiration(t)-photo(t);
  const x=(t:number)=>-.77+1.53*t/24, y=(v:number)=>-.38+.011*v;
  const netSeries=S('Atmospheric CO₂ flux (µmol m⁻² s⁻¹) by hour',24,net), respirationSeries=S('Respiration (µmol m⁻² s⁻¹) by hour',24,respiration),
   photosynthesisSeries=S('Photosynthesis (µmol m⁻² s⁻¹) by hour',24,photo);
  const grams=.25*3600*12e-6*sum(Array.from({length:96},(_,i)=>net((i+.5)/4)));
  const sun:Point=[x(now),.35+.23*Math.max(0,Math.sin((now-6)*Math.PI/12))];
  return {lines:[rect(x(0),-.68,x(6)-x(0),.60,'#192942'),rect(x(18),-.68,x(24)-x(18),.60,'#192942'),
   L([[x(0),y(0)],[x(24),y(0)]],white,1),
   L(respirationSeries.points.map(([t,v])=>[x(t),y(v)]),gold,1.7),
   L(photosynthesisSeries.points.map(([t,v])=>[x(t),y(-v)]),green,1.7),
   L(netSeries.points.map(([t,v])=>[x(t),y(v)]),cyan,2.4),
   L([[x(now),-.64],[x(now),-.09]],white,1),
   ...arrow([0,.13],[0,.13+.006*respiration(now)],gold),
   ...(photo(now)>0?[...arrow([.15,.18],[.15,.18-.008*photo(now)],green)]:[])],
   dots:[D(...sun,8,now>=6&&now<=18?gold:violet),D(x(now),y(net(now)),5,cyan),
    D(-.75,.66,3,gold,'Respiration ↑'),D(.03,.66,3,green,'CO₂ uptake ↓'),D(-.77,-.77,3,cyan,'Net atmospheric flux')],
   handles:[{label:'time of day',parameter:0,at:[x(hour),-.64],min:[x(0),-.64],max:[x(24),-.64]}],
   metrics:[M('Current hour',now),M('Net atmospheric CO₂ flux',net(now),'µmol m⁻² s⁻¹'),M('Daily carbon balance',grams,'g C/m²')],
   data:[netSeries,respirationSeries,photosynthesisSeries]};
 });

const survey=Array.from({length:108},(_,i)=>({
 x:fract(i*.61803+.15), y:fract(i*.41421+.38), draw:fract(i*.754877+.36)
}));
add('Distance sampling detection',[
 P('Detection scale σ',6,60,1,21,'m'),P('Transect half-width',20,75,1,55,'m'),P('Observation distance to inspect',0,75,1,34,'m')
],String.raw`g(x)=e^{-x^2/(2\sigma^2)},\quad w_{\rm eff}=\int_0^w g(x)\,dx,\quad \hat D=\frac{n}{2Lw_{\rm eff}}`,
 'Adjust visibility and survey width to see that objects farther from a line transect are more often missed. Compare density based on the full strip with the estimate based on effective strip width. The synthetic survey uses known half-normal detection, perfect visibility on the line and a 300 m transect.',
 ([sigma,width,inspection])=>{
  const g=(x:number)=>Math.exp(-x*x/(2*sigma*sigma)), effective=width*sum(Array.from({length:128},(_,i)=>g(width*(i+.5)/128)))/128;
  const observed=survey.filter(o=>Math.abs(o.y-.5)*150<=width&&o.draw<g(Math.abs(o.y-.5)*150));
  const inspected=Math.min(width,inspection), x=(d:number)=>-.76+1.51*d/75, y=(p:number)=>-.63+.45*p;
  const dy=.28*width/75;
  const widthCurve=sample(u=>[x(width*u),y(g(width*u))]);
  return {lines:[rect(-.77,.33-dy,1.52,2*dy,'#23525c'),L([[-.77,.33],[.75,.33]],white,2),
   polygon([...widthCurve,[x(width),y(0)],[x(0),y(0)]],'#244759',cyan,1),
   L([[x(effective),y(0)],[x(effective),y(1)]],gold,1),L([[x(inspected),y(0)],[x(inspected),y(g(inspected))]],white,1)],
   dots:[...survey.map(o=>D(-.77+1.52*o.x,.33+.56*(o.y-.5),observed.includes(o)?2.9:1.8,observed.includes(o)?green:'#657080')),
    D(x(inspected),y(g(inspected)),5,white),D(-.76,.70,3,green,'Detected objects'),D(-.76,-.73,3,cyan,'Detection probability'),D(.18,-.73,3,gold,'Effective width')],
   handles:[{label:'the inspected perpendicular distance',parameter:2,at:[x(inspection),y(0)],min:[x(0),y(0)],max:[x(75),y(0)]}],
   metrics:[M('Objects detected',observed.length),M('Effective half-width',effective,'m'),M('Naive strip density',1e6*observed.length/(600*width),'objects/km²'),
    M('Detection-adjusted density',1e6*observed.length/(600*effective),'objects/km²'),M('Detection at inspected distance',100*g(inspected),'%')],
   data:[S('Detection probability by perpendicular distance (m)',width,g),series('Detected objects (along and signed perpendicular distances in m)',observed.map(o=>[300*o.x,150*(o.y-.5)]))]};
 });
