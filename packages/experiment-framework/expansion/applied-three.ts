import {D,L,M,P,cyan,gold,model,violet,white,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionAppliedThree:ExpansionLab[]=[];
const slate='#263a56', mint='#79e7c0', pink='#ff9fac', muted='#7188ad';
const rad=Math.PI/180;
const sample=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const label=(x:number,y:number,value:string,color=white)=>D(x,y,1,color,value);
const fill=(points:Point[],color:string)=>({...L([...points,points[0]],color,1),fill:color});
const box=(x:number,y:number,w:number,h:number,color:string)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
const handle=(label:string,parameter:number,value:number,min:number,max:number,y=-.82,x1=-.76,x2=.76)=>({
 label,parameter,at:[x1+(x2-x1)*(value-min)/(max-min),y] as Point,min:[x1,y] as Point,max:[x2,y] as Point
});
const rail=(h:ReturnType<typeof handle>)=>L([h.min,h.max],muted,1);

export function quinticMove(u:number,distance:number,duration:number){
 return {position:distance*u**3*(10-15*u+6*u*u),acceleration:distance/duration**2*60*u*(1-u)*(1-2*u),
  velocity:distance/duration*30*u*u*(1-u)**2,jerk:distance/duration**3*60*(1-6*u+6*u*u)};
}
expansionAppliedThree.push({studioId:16,name:'Quintic motion endpoint matching',category:'Robot trajectories',
 objective:'Scrub a gantry move and compare endpoint velocity and acceleration with a cubic move.',model:model([
  P('Move progress',0,1,.01,.27),P('Move duration',.6,3,.05,1.3,'s'),P('Travel',.3,2,.05,1.2,'m')
 ],'s=d(10u^3-15u^4+6u^5),\\quad u=t/T',
 'Scrub a gantry move along its rail. Both the cubic and quintic profiles start and end at rest. The quintic also matches zero acceleration at each endpoint, so it joins a stationary segment without a jump in acceleration. Shorter moves at the same distance raise acceleration and jerk.',
 ([u,T,d])=>{
  const m=quinticMove(u,d,T),cubic=d*u*u*(3-2*u),h=handle('move progress',0,u,0,1,-.77,-.79,.79);
  const x=(s:number)=>-.74+1.47*s/d, a=(v:number)=>d/T**2*6*(1-2*v);
  const plot=(v:number,acc:number):Point=>[-.72+1.44*v,-.29+acc/(6*d/T**2)*.24];
  return {lines:[box(-.8,.11,1.6,.57,slate),L([[-.74,.43],[.73,.43]],muted,3),L([[-.74,.22],[.73,.22]],muted,3),
    box(x(m.position)-.055,.38,.11,.10,'#327c87'),box(x(cubic)-.052,.17,.104,.10,'#765483'),
    L([plot(0,0),plot(1,0)],muted),L(sample(64,v=>plot(v,quinticMove(v,d,T).acceleration)),cyan,2),
    L(sample(64,v=>plot(v,a(v))),violet,2),rail(h)],
   dots:[label(-.78,.81,'Gantry · quintic / cubic'),label(-.78,-.005,'Acceleration · quintic / cubic'),
    D(...plot(u,m.acceleration),4,cyan),D(...plot(u,a(u)),4,violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Gantry position',m.position,'m'),M('Quintic velocity',m.velocity,'m/s'),M('Quintic acceleration',m.acceleration,'m/s²'),M('Cubic acceleration',a(u),'m/s²'),M('Quintic jerk',m.jerk,'m/s³')],
   data:[{label:'Quintic acceleration (m/s²)',points:sample(80,v=>[v*T,quinticMove(v,d,T).acceleration])},
    {label:'Cubic acceleration (m/s²)',points:sample(80,v=>[v*T,a(v)])}]};
 })});

const rotate=([x,y]:Point,a:number):Point=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
const robotMoves:Point[]=[[.83,.16],[-.14,.77],[-.62,-.42],[.33,-.68]];
export function frameAlignment(angle:number,noise:number){
 const sensed=robotMoves.map(([x,y],i)=>rotate([x+noise*Math.sin(i*3+1),y+noise*Math.cos(i*2+1)],-32*rad));
 const aligned=sensed.map(p=>rotate(p,angle*rad));
 const errors=aligned.map(([x,y],i)=>Math.hypot(x-robotMoves[i][0],y-robotMoves[i][1]));
 const dot=sensed.reduce((sum,[x,y],i)=>sum+x*robotMoves[i][0]+y*robotMoves[i][1],0);
 const cross=sensed.reduce((sum,[x,y],i)=>sum+x*robotMoves[i][1]-y*robotMoves[i][0],0);
 return {sensed,aligned,errors,best:Math.atan2(cross,dot)/rad,rms:Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length)};
}
expansionAppliedThree.push({studioId:16,name:'Robot sensor-frame alignment from motion',category:'Robot calibration',
 objective:'Rotate a sensor frame to minimize misalignment across four paired displacement vectors.',model:model([
  P('Trial frame rotation',-60,80,1,15,'°'),P('Displacement noise',0,.24,.01,.04,'m')
 ],'\\widehat{\\theta}=\\operatorname{atan2}(\\sum_i s_i\\times r_i,\\sum_i s_i\\cdot r_i)',
 'The robot and its sensor recorded the same four moves in different axes. Rotate the sensor arrows until their tips line up with the robot arrows. With noise, some tip error remains even at the best angle. The least-squares rotation minimizes the sum of squared tip errors across all four pairs.',
 ([angle,noise])=>{
  const g=frameAlignment(angle,noise),h=handle('sensor frame rotation',0,angle,-60,80);
  const at=([x,y]:Point):Point=>[-.27+x*.56,.03+y*.56];
  return {lines:[box(-.83,-.60,1.1,1.22,slate),L([at([-1,0]),at([1,0])],muted),L([at([0,-.82]),at([0,.82])],muted),
    ...robotMoves.flatMap((p,i)=>[L([at([0,0]),at(p)],cyan,2.8),L([at([0,0]),at(g.aligned[i])],gold,2),
     L([at(p),at(g.aligned[i])],pink,1.4),
     L([[.38,.41-i*.25],[.38+g.errors[i]*.29,.41-i*.25]],pink,4)]),rail(h)],
   dots:[label(-.81,.82,'Robot ↔ aligned sensor'),label(.36,.82,'Tip errors'),
    ...robotMoves.flatMap((p,i)=>[D(...at(p),4,cyan),D(...at(g.aligned[i]),3,gold)]),D(...h.at,5,gold)],
   handles:[h],metrics:[M('RMS tip error',g.rms,'m'),M('Least-squares rotation',g.best,'°')],
   data:[{label:'RMS displacement residual (m) by rotation (°)',points:sample(100,u=>{const a=-60+140*u;return [a,frameAlignment(a,noise).rms];})}]};
 })});

expansionAppliedThree.push({studioId:17,name:'Mixup training example interpolation',category:'Data augmentation',
 objective:'Blend two feature points and watch the same weights transfer to their class targets.',model:model([
  P('Weight on class B',0,1,.01,.34),P('Anchor separation',.4,1.7,.02,1.24),P('Anchor angle',-50,50,1,21,'°')
 ],'\\widetilde{x}=(1-\\lambda)x_A+\\lambda x_B,\\quad \\widetilde{y}=(1-\\lambda)y_A+\\lambda y_B',
 'Mixup creates a synthetic training example between two original examples. Move the gold point to see the same interpolation applied to both the input features and the two target weights. At the midpoint, the target asks the model to allocate equal probability to A and B. The diagram shows the augmented example presented during training.',
 ([w,d,a])=>{
  const center:Point=[-.24,.12],delta=rotate([d*.30,0],a*rad),p:Point=[center[0]-delta[0],center[1]-delta[1]],q:Point=[center[0]+delta[0],center[1]+delta[1]];
  const blend=(u:number):Point=>[p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u],h={label:'mixup feature point',parameter:0,at:blend(w),min:p,max:q};
  return {lines:[box(-.84,-.52,1.19,1.16,slate),L([[-.79,.12],[.29,.12]],muted),L([[-.24,-.47],[-.24,.58]],muted),
    L([p,h.at],cyan,3),L([h.at,q],violet,3),box(.42,-.46,.35,.95,'#304866'),
    box(.42,-.46,.35,.95*(1-w),'#3f939d'),box(.42,-.46+.95*(1-w),.35,.95*w,'#795ca2')],
   dots:[label(-.83,.83,'Feature plane'),label(.40,.83,'Soft target'),D(...p,6,cyan,'A'),D(...q,6,violet,'B'),D(...h.at,5,gold),
    label(.45,-.62,'A / B weights')],
   handles:[h],metrics:[M('Class A weight',100*(1-w),'%'),M('Class B weight',100*w,'%'),M('Feature x',h.at[0]-center[0]),M('Feature y',h.at[1]-center[1])],
   data:[{label:'Target weight of A',points:[[0,1],[1,0]]},{label:'Target weight of B',points:[[0,0],[1,1]]}]};
 })});

const cohort:Point[]=[[-.66,-.29],[-.57,-.40],[-.51,-.17],[-.48,-.33],[-.35,-.32],[-.40,-.12],[-.32,-.20],[-.49,-.08],[-.28,-.15]];
export function centroidMedoid(x:number,y:number){
 const members=[...cohort,[x,y] as Point];
 const mean:Point=[0,1].map(axis=>members.reduce((s,p)=>s+p[axis],0)/members.length) as Point;
 const costs=members.map(p=>members.reduce((sum,q)=>sum+Math.hypot(p[0]-q[0],p[1]-q[1]),0));
 const medoid=members[costs.indexOf(Math.min(...costs))];
 return {mean,medoid,costs,members};
}
expansionAppliedThree.push({studioId:17,name:'Medoid and centroid under an outlier',category:'Robust representatives',
 objective:'Pull a point away from its cluster and compare the mean with the member minimizing total distance.',model:model([
  P('Outlier x',-.27,.77,.01,.52),P('Outlier y',-.41,.65,.01,.25)
 ],'\\bar{x}=n^{-1}\\sum_i x_i,\\quad m=\\operatorname*{argmin}_{p\\in X}\\sum_i\\|p-x_i\\|_2',
 'Drag the pink observation away from the cluster. The cyan centroid moves because it averages all coordinates. The violet medoid must be an observed member and minimizes total Euclidean distance to the observations. The connectors show how those distances enter its objective.',
 ([x,y])=>{
  const g=centroidMedoid(x,y),p:Point=[x,y],h={label:'outlier position x',parameter:0,at:p,min:[-.27,y] as Point,max:[.77,y] as Point};
  return {lines:[box(-.82,-.57,1.67,1.35,slate),...g.members.map(q=>L([g.medoid,q],'#63578d',1)),L([g.mean,p],cyan,2)],
   dots:[label(-.80,.88,'Drag the outlier'),...cohort.map(q=>D(...q,3,white)),
    D(...g.medoid,7,violet),D(...g.mean,6,cyan),D(...p,6,pink),label(-.80,-.70,'Cyan mean · violet medoid')],
   handles:[h],metrics:[M('Mean x',g.mean[0]),M('Medoid x',g.medoid[0]),M('Minimum total distance',Math.min(...g.costs))],
   data:[{label:'Total distance by candidate member',points:g.costs.map((cost,i)=>[i+1,cost])}]};
 })});

export function oceanModes(upper:number,total:number,deltaDensity:number){
 const lower=total-upper;
 return {surface:Math.sqrt(9.81*total),interface:Math.sqrt(9.81*deltaDensity/1025*upper*lower/total),lower};
}
expansionAppliedThree.push({studioId:18,name:'Surface and internal long-wave race',category:'Stratified waves',
 objective:'Move the density interface and watch two wave pulses cross equal distances at different speeds.',model:model([
  P('Upper layer depth',10,90,1,32,'m'),P('Total depth',100,200,5,120,'m'),
  P('Density jump',.3,4,.1,1.8,'kg/m³'),P('Elapsed time',0,900,5,270,'s')
 ],'c_s=\\sqrt{gH},\\quad c_i\\simeq\\sqrt{g(\\Delta\\rho/\\rho_0)h_1h_2/H}',
 'Launch a small surface pulse and an internal pulse in the same direction. Surface gravity acts with full gravity, while the density interface feels only reduced gravity from the two layers’ small density difference. The long-wave model neglects dispersion. Pulse heights are exaggerated and the packets exit at the right edge.',
 ([upper,H,jump,t],time)=>{
  const g=oceanModes(upper,H,jump),iY=.54-1.15*upper/H;
  const h={label:'upper layer depth',parameter:0,at:[-.72,iY] as Point,min:[-.72,.54-11.5/H] as Point,max:[-.72,.54-103.5/H] as Point};
  const elapsed=t+time*9,range=28000;
  const section=(y:number,c:number,height:number)=>sample(120,u=>[-.83+1.66*u,y+height*Math.exp(-(((u-(.10+c*elapsed/range))/.049)**2))]);
  const sea=section(.54,g.surface,.12),inter=section(iY,g.interface,Math.min(.12,(.54-iY)*.68));
  const gauge=(c:number,y:number)=>L([[-.53,y],[-.53+1.22*c/g.surface,y]],y<-.75?gold:cyan,3.5);
  return {lines:[fill([...inter,[.83,-.61],[-.83,-.61]],'#212c54'),fill([...sea,...[...inter].reverse()],'#22485d'),
    L(sea,cyan,2.6),L(inter,gold,2.4),gauge(g.surface,-.71),gauge(g.interface,-.84)],
   dots:[label(-.82,.85,'Surface pulse · cyan'),label(.10,.85,'Internal pulse · gold'),D(...h.at,5,gold),label(-.83,-.72,'Speeds')],
   handles:[h],metrics:[M('Surface phase speed',g.surface,'m/s'),M('Internal phase speed',g.interface,'m/s'),M('Surface / internal',g.surface/g.interface,'×')],
   data:[{label:'Surface pulse distance (m)',points:sample(90,u=>[900*u,900*u*g.surface])},
    {label:'Internal pulse distance (m)',points:sample(90,u=>[900*u,900*u*g.interface])}]};
 })});

export function mixedLayerGas(days:number,depth:number,piston:number,initial:number){
 const remaining=initial*Math.exp(-piston*days/depth);
 return {remaining,flux:piston*remaining,halfTime:Math.log(2)*depth/piston};
}
expansionAppliedThree.push({studioId:18,name:'Gas equilibration of a mixed layer',category:'Air–sea exchange',
 objective:'Adjust mixed-layer depth and compare how rapidly the same air–water exchange erases excess dissolved gas.',model:model([
  P('Mixed-layer depth',10,95,1,36,'m'),P('Gas transfer velocity',.5,12,.25,5,'m/day'),
  P('Initial concentration excess',10,60,1,42,'µmol/m³'),P('Elapsed days',0,90,1,12,'d')
 ],'\\Delta C(t)=\\Delta C_0 e^{-kt/H},\\quad F=k\\Delta C',
 'An ocean patch starts with more dissolved gas than it would hold in equilibrium with the air. Move the bottom of the mixed layer. The interface initially loses the same amount per square metre regardless of depth. A deeper layer contains more gas per square metre and takes longer to approach equilibrium.',
 ([depth,k,initial,days])=>{
  const g=mixedLayerGas(days,depth,k,initial),y=(d:number)=>.44-d*.01;
  const h={label:'mixed-layer base',parameter:0,at:[-.73,y(depth)] as Point,min:[-.73,y(10)] as Point,max:[-.73,y(95)] as Point};
  const chart=(t:number,value:number):Point=>[.06+t/90*.74,-.53+value/initial*.97];
  const p=chart(days,g.remaining),atmosphere=box(-.82,.45,.77,.24,'#334460');
  return {lines:[atmosphere,box(-.82,-.62,.77,1.06,'#20304c'),box(-.82,y(depth),.77,.44-y(depth),'#26707d'),
    L([[-.82,.44],[-.05,.44]],cyan,2),L([chart(0,0),chart(90,0)],muted),L([chart(0,0),chart(0,initial)],muted),
    L(sample(90,u=>chart(90*u,mixedLayerGas(90*u,depth,k,initial).remaining)),mint,3),
    L([chart(days,0),p],muted),...Array.from({length:4},(_,i)=>{const x=-.68+.14*i,tip=.48+.18*g.remaining/initial;
     return L([[x,.32],[x,tip],[x-.03,tip-.04],[x,tip],[x+.03,tip-.04]],mint,1.6);})],
   dots:[label(-.81,.83,'Mixed-layer column'),label(.06,.83,'Excess over time'),D(...h.at,5,gold),D(...p,5,gold),label(.06,-.69,'Day 0'),label(.67,-.69,'Day 90')],
   handles:[h],metrics:[M('Remaining excess',g.remaining,'µmol/m³'),M('Outward flux',g.flux,'µmol/m²/day'),M('Equilibration half-time',g.halfTime,'days')],
   data:[{label:'Dissolved gas excess (µmol/m³)',points:sample(90,u=>[90*u,mixedLayerGas(90*u,depth,k,initial).remaining])}]};
 })});

export function pondingIteration(seed:number,gain:number,step:number){
 const values=[seed];
 for(let i=0;i<step;i++)values.push(seed+gain*values[i]);
 return values;
}
expansionAppliedThree.push({studioId:19,name:'Roof ponding feedback',category:'Structural serviceability',
 objective:'Vary feedback gain and step through successive water-load and sag estimates.',model:model([
  P('Feedback gain',.10,1.18,.01,.73),P('Initial sag increment',.5,2,.05,1.2,'mm'),
  P('Load recomputation',0,9,1,4)
 ],'d_{n+1}=d_0+Gd_n',
 'Each pass estimates how added water in a sagging roof bay increases the sag. In this one-mode demonstration the increase is proportional to the previous estimate. Below unit gain the estimates approach a finite value. At and above unit gain they keep growing. Deflection and water depth are visually exaggerated.',
 ([gain,seed,step])=>{
  const values=pondingIteration(seed,gain,9),current=values[step],max=Math.max(12,...values),h=handle('ponding feedback gain',0,gain,.10,1.18);
  const roof=(u:number):Point=>[-.85+.84*u,.24-(.035+.42*current/max)*Math.sin(Math.PI*u)];
  const span=sample(80,roof),plot=(i:number,n:number):Point=>[.12+i/9*.68,-.52+.96*n/max];
  const color=gain>=1?pink:mint;
  return {lines:[box(-.91,-.28,.06,.54,'#536682'),box(-.01,-.28,.06,.54,'#536682'),
    fill([...span,[ -.01,.24],[-.85,.24]],'#2b7c94'),L([[-.85,.24],[-.01,.24]],cyan,1.6),L(span,gold,3),
    L([plot(0,0),plot(9,0)],muted),L([plot(0,0),plot(0,max)],muted),L(values.map((n,i)=>plot(i,n)),color,2.4),rail(h)],
   dots:[label(-.83,.82,'Water and deflected roof'),label(.12,.82,'Sag by load pass'),D(...plot(step,current),5,gold),D(...h.at,5,gold),
    label(.12,-.63,gain>=1?'Estimates grow':'Estimates converge',color)],
   handles:[h],metrics:[M('Current sag estimate',current,'mm'),M('Change on next pass',seed+gain*current-current,'mm'),
    ['Model behavior',gain>=1?'No finite equilibrium':'Convergent']],
   data:[{label:'Sag estimate (mm)',points:values.map((n,i)=>[i,n])}]};
 })});

export function ceilingResonator(volumeLitres:number,neckRadiusCm:number,neckLengthCm:number){
 const r=neckRadiusCm/100,length=neckLengthCm/100,volume=volumeLitres/1000;
 const effectiveLength=length+1.45*r;
 return {r,length,volume,effectiveLength,f0:343/(2*Math.PI)*Math.sqrt(Math.PI*r*r/(volume*effectiveLength))};
}
export function ceilingBank(volumesRatio:number,volume:number,radius:number,length:number){
 const first=ceilingResonator(volume,radius,length),second=ceilingResonator(volume*volumesRatio,radius,length);
 const loss=(f:number,resonance:number)=>{
  const r=f/resonance,damping=r/4;
  return damping**2/((1-r*r)**2+damping**2);
 };
 return {first,second,loss,average:(f:number)=>(loss(f,first.f0)+loss(f,second.f0))/2};
}
expansionAppliedThree.push({studioId:19,name:'Stagger-tuned acoustic ceiling cavities',category:'Room acoustics',
 objective:'Detune two equal-area cavity banks and compare their combined loss curve with the identical-cavity ceiling.',spatial:true,model:model([
  P('Bank B / A volume ratio',.45,2,.01,1.46),P('Bank A cavity volume',3,11,.25,7,'L'),
  P('Shared neck radius',.9,2.8,.05,1.8,'cm'),P('Shared physical neck length',2,9,.25,4,'cm'),
  P('Driving tone',30,350,1,92,'Hz')
 ],'f_i=\\frac{c}{2\\pi}\\sqrt{\\frac{A}{V_i L_{\\mathrm{eff}}}},\\quad R=\\tfrac12(R_A+R_B)',
 'A ceiling panel uses two interleaved banks of acoustic cavities. Equal volumes concentrate their response near one frequency. Stagger the volumes to spread the response over neighboring frequencies while reducing the peak. Each bank is modeled as an independent damped resonator. The average is a normalized dissipation proxy, with no room or inter-cavity coupling.',
 ([ratio,volume,radius,length,f],time)=>{
  const bank=ceilingBank(ratio,volume,radius,length),nw=.024+.042*(radius-.9)/1.9,nh=.10+.16*(length-2)/7;
  const cavity=(x:number,litres:number,f0:number,color:string)=>{
   const plug=.040*Math.sqrt(bank.loss(f,f0))*Math.cos(time*4.3);
   return [box(x-.18,-.02+nh,.36,.19+.33*litres/22,color),box(x-nw,-.16,2*nw,nh+.14,'#257386'),
    box(x-nw,-.12+plug,2*nw,.038,'#82dec2')];
  };
  const chart=(frequency:number,loss:number):Point=>[.12+(frequency-30)/320*.71,-.48+loss*.93];
  const trace=(loss:(frequency:number)=>number)=>sample(140,u=>{const hz=30+320*u;return chart(hz,loss(hz));});
  const h=handle('relative cavity volume',0,ratio,.45,2),point=chart(f,bank.average(f));
  return {lines:[box(-.88,-.16,.94,.10,'#4e6185'),...cavity(-.65,volume,bank.first.f0,'#2c556f'),
    ...cavity(-.19,ratio*volume,bank.second.f0,'#504674'),L([[.12,-.48],[.83,-.48]],muted),
    L(trace(hz=>bank.loss(hz,bank.first.f0)),cyan,1.4),L(trace(hz=>bank.loss(hz,bank.second.f0)),violet,1.4),
    L(trace(bank.average),mint,2.6),L([[point[0],-.48],point],gold,1.2),rail(h)],
   dots:[label(-.86,.84,'Ceiling cavity banks'),label(.11,.84,'Bank losses and mean'),label(-.69,-.30,'A',cyan),label(-.23,-.30,'B',violet),
    D(...point,5,gold),D(...h.at,5,gold),label(.11,-.60,'30 Hz'),label(.64,-.60,'350 Hz')],
   handles:[h],metrics:[M('Bank A resonance',bank.first.f0,'Hz'),M('Bank B resonance',bank.second.f0,'Hz'),
    M('Bank A proxy loss',bank.loss(f,bank.first.f0)),M('Bank B proxy loss',bank.loss(f,bank.second.f0)),M('Equal-area mean loss',bank.average(f))],
   data:[{label:'Bank A relative loss',points:sample(160,u=>[30+320*u,bank.loss(30+320*u,bank.first.f0)])},
    {label:'Bank B relative loss',points:sample(160,u=>[30+320*u,bank.loss(30+320*u,bank.second.f0)])},
    {label:'Equal-area mean loss',points:sample(160,u=>[30+320*u,bank.average(30+320*u)])}]};
 })});
