import {D,L,M,P,arrow,cyan,gold,lab,model,pink,rad,select,violet,white,type Bank,type Point} from './tools';

export const roboticsNextFoundations:Bank={};
const add=(name:string,...definition:Parameters<typeof model>)=>lab(roboticsNextFoundations,name,model(...definition));
const slate='#536886',panel='#18263b',emerald='#61e4b2',coral='#ff947b';
const poly=(p:Point[],fill:string,color=fill,width=1)=>({...L([...p,p[0]],color,width),fill});
const box=(x1:number,y1:number,x2:number,y2:number,fill:string,color=fill)=>poly([[x1,y1],[x2,y1],[x2,y2],[x1,y2]],fill,color);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,2,color,label);
const range=(count:number)=>Array.from({length:count},(_,i)=>i);
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const rail=(label:string,parameter:number,value:number,low:number,high:number,y=-.80)=>{
 const x=(n:number)=>-.73+1.46*(n-low)/(high-low);
 return {label,parameter,at:[x(value),y] as Point,min:[x(low),y] as Point,max:[x(high),y] as Point};
};
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],slate,1.25);
const needle=(h:ReturnType<typeof rail>)=>D(...h.at,5,gold);

const mapSize=17;
const wall=(x:number,y:number)=>x===0||y===0||x===mapSize-1||y===mapSize-1||(x===10&&y>=4&&y<=12)||(y===13&&x>=4&&x<=9);
function lidarScan(x:number,y:number,beams:number,heading:number){
 return range(beams).map(i=>{
  const angle=heading*rad+(i/(beams-1)-.5)*1.9;
  const cells:Point[]=[];
  for(let t=0;t<=24;t+=.18){
   const next:Point=[Math.floor(x+.5+t*Math.cos(angle)),Math.floor(y+.5+t*Math.sin(angle))];
   if(cells.some(p=>p[0]===next[0]&&p[1]===next[1]))continue;
   cells.push(next);
   if(wall(...next))break;
  }
  return cells;
 });
}
add('Occupancy Mapping',[
 P('Sensor heading',-170,170,1,19,'°'),P('Rays per scan',5,31,2,19),P('Sensor row',3,12,1,7),select('Overlay',['Occupancy only','Beams and hidden walls'],1)
],String.raw`\ell_i=\sum_k\log\frac{p(m_i\mid z_k)}{1-p(m_i\mid z_k)},\qquad p_i=(1+e^{-\ell_i})^{-1}`,
 'Rotate the rangefinder and compare cells the beams cross with the cells where they stop. Traversed cells accumulate evidence for free space. A return adds evidence for an occupied cell. Unseen cells stay at their prior probability. The hidden-wall overlay shows what the scan has yet to observe.',
 ([heading,beams,row,overlay])=>{
  const scan=lidarScan(5,row,beams,heading), logOdds=range(mapSize*mapSize).map(()=>0);
  const cell=(x:number,y:number):Point=>[-.50+(x-8)*.044,.03+(y-8)*.078];
  scan.forEach(cells=>cells.forEach(([x,y],i)=>{logOdds[y*mapSize+x]+=i===cells.length-1?.85:-.42;}));
  const palette=['#18433e','#23574d','#2f5a53','#26364b','#78574f','#bf765f','#f2a478'];
  const probability=(value:number)=>1/(1+Math.exp(-value));
  const h=rail('sensor heading',0,heading,-170,170);
  const robot=cell(5,row);
  return {lines:[...logOdds.map((v,i)=>{
    const x=i%mapSize,y=Math.floor(i/mapSize),[px,py]=cell(x,y);
    return box(px-.021,py-.037,px+.021,py+.037,palette[Math.round(probability(v)*6)],
     overlay&&wall(x,y)?'#7d809d':'#172338');
   }),...(overlay?scan.map(cells=>L([robot,cell(...cells.at(-1)!)],'#5ac9c88a',.7)):[]),
   ...arrow(robot,cell(5+2*Math.cos(heading*rad),row+2*Math.sin(heading*rad)),gold),track(h)],
   dots:[D(...robot,5,gold),needle(h),mark(.04,.53,'Log-odds map'),mark(.04,.28,'Free evidence',emerald),
    mark(.04,.08,'Unseen',white),mark(.04,-.12,'Return evidence',coral)],
   handles:[h],metrics:[M('Cells with free evidence',logOdds.filter(v=>v<0).length),M('Cells with occupied evidence',logOdds.filter(v=>v>0).length),
    M('Unobserved cells',logOdds.filter(v=>v===0).length)],
   data:[{label:'Occupancy probability by row-major cell index',points:logOdds.map((v,i)=>[i,probability(v)])}]};
 });

export function scalarKalman(predicted:number,predVariance:number,measured:number,sensorVariance:number){
 const gain=predVariance/(predVariance+sensorVariance);
 return {gain,estimate:predicted+gain*(measured-predicted),variance:(1-gain)*predVariance};
}
add('Kalman Localization',[
 P('Landmark position fix',-2.5,2.5,.05,1.15,'m'),P('Wheel prediction uncertainty',.10,1.6,.05,.65,'m'),
 P('Landmark uncertainty',.10,1.6,.05,.40,'m')
],String.raw`K=P^-/(P^-+R),\quad x^+=x^-+K(z-x^-),\quad P^+=(1-K)P^-`,
 'Drag the landmark fix along a one-dimensional track. The wheel prediction and landmark observation have independent uncertainty bands. The update moves toward the more precise estimate and narrows the band according to the Kalman gain.',
 ([z,process,sensor])=>{
  const predicted=-.54, step=scalarKalman(predicted,process**2,z,sensor**2);
  const x=(u:number)=>.145*u;
  const layers=[{name:'Wheel prediction',mean:predicted,spread:process,y:.51,color:violet},
   {name:'Landmark fix',mean:z,spread:sensor,y:.08,color:coral},
   {name:'Updated estimate',mean:step.estimate,spread:Math.sqrt(step.variance),y:-.35,color:emerald}];
  const probe={label:'landmark fix',parameter:0,at:[x(z),.08] as Point,min:[x(-2.5),.08] as Point,max:[x(2.5),.08] as Point};
  return {lines:[...layers.flatMap(({mean,spread,y,color})=>[
    box(-.79,y-.071,.79,y+.071,panel),box(x(mean-2*spread),y-.062,x(mean+2*spread),y+.062,
     color+'25',color),L([[x(mean),y-.083],[x(mean),y+.083]],color,2)
   ]),...range(11).map(i=>L([[x(i-5),-.64],[x(i-5),-.58]],slate))],
   dots:layers.map(({name,mean,y,color})=>D(x(mean),y,4,color,name)),
   handles:[probe],metrics:[M('Innovation',z-predicted,'m'),M('Kalman gain',step.gain),M('Updated position',step.estimate,'m'),
    M('Posterior standard deviation',Math.sqrt(step.variance),'m')],
   data:layers.map(({name,mean,spread})=>({label:name+' mean and ±2 σ bounds',points:[[-2,mean-2*spread],[0,mean],[2,mean+2*spread]]}))};
 });

export function travelProfile(u:number,order:number){
 if(!order)return {s:u,v:1,a:0};
 if(order===1)return {s:3*u*u-2*u**3,v:6*u*(1-u),a:6-12*u};
 return {s:10*u**3-15*u**4+6*u**5,v:30*u*u*(1-u)**2,a:60*u*(1-u)*(1-2*u)};
}
add('Trajectory Planning',[
 select('Time law',['Linear','Cubic easing','Quintic easing'],2),P('Move duration',.8,5,.10,2.40,'s'),
 P('Progress through move',0,1,.01,.38),P('Route bend',.12,.85,.01,.48)
],String.raw`s_5(u)=10u^3-15u^4+6u^5,\qquad u=t/T`,
 'Scrub a robot through a fixed route. Switching time laws changes where it is at the same instant and how fast it moves along the route. The quintic starts and ends with zero progress speed and acceleration. The linear profile assumes abrupt starts and stops outside the plotted interval.',
 ([order,duration,time,bend])=>{
  const path=(u:number):Point=>[-.78+1.56*u,.27+bend*.54*Math.sin(Math.PI*u)];
  const q=travelProfile(time,order), current=path(q.s);
  const h=rail('move progress',2,time,0,1);
  const plot=range(61).map(i=>travelProfile(i/60,order));
  const x=(u:number)=>-.70+1.4*u;
  return {lines:[L(range(51).map(i=>path(i/50)),slate,9),L(range(51).map(i=>path(i/50*q.s)),cyan,3.6),
    L(plot.map(({v},i)=>[x(i/60),-.47+.20*v]),violet,2.4),
    L(plot.map(({a},i)=>[x(i/60),-.48+.031*a]),coral,2),L([[x(time),-.64],[x(time),-.02]],gold,1),
    track(h)],
   dots:[D(...path(0),5,emerald),D(...path(1),5,pink),D(...current,7,gold),needle(h),
    mark(-.82,.75,'Fixed route'),mark(-.76,-.08,'Speed shape',violet),mark(.32,-.08,'Acceleration',coral)],
   handles:[h],metrics:[M('Elapsed move time',duration*time,'s'),M('Route progress',q.s*100,'%'),M('Progress speed',q.v/duration,'s⁻¹'),
    M('Progress acceleration',q.a/duration**2,'s⁻²')],
   data:[{label:'Progress vs time in seconds',points:plot.map(({s},i)=>[duration*i/60,s])},
    {label:'Progress speed vs time (s⁻¹)',points:plot.map(({v},i)=>[duration*i/60,v/duration])},
    {label:'Progress acceleration vs time (s⁻²)',points:plot.map(({a},i)=>[duration*i/60,a/duration**2])}]};
 });

export function pinchForces(weight:number,eccentricity:number,halfWidth:number):Point{
 return [weight/2*(1-eccentricity/halfWidth),weight/2*(1+eccentricity/halfWidth)];
}
add('Grasp Stability',[
 P('Grip force per jaw',1,24,.5,12,'N'),P('Friction coefficient',.10,1,.01,.48),P('Payload mass',.15,1.7,.05,.62,'kg'),
 P('Center of mass offset',-.07,.07,.002,.043,'m')
],String.raw`f_{L,R}=\tfrac{mg}{2}(1\mp e/a),\qquad f_{L,R}\leq\mu N`,
 'Move the payload’s center of mass and adjust the squeeze. Both jaws have the same normal force, but an off-center weight demands more upward friction on one side. Compare each demand to its friction limit. This static cross-section assumes equal jaw contact heights and neglects contact moments.',
 ([force,friction,mass,offset])=>{
  const width=.10, weight=mass*9.81, needed=pinchForces(weight,offset,width), max=force*friction;
  const cap=needed.map(n=>n<=max), x=(e:number)=>e*2.85;
  const y=-.07;
  const h={label:'center of mass',parameter:3,at:[x(offset),y+.22] as Point,min:[x(-.07),y+.22] as Point,max:[x(.07),y+.22] as Point};
  return {lines:[box(-.28,y-.18,.28,y+.42,'#40506c','#9cb2d0'),
   ...[-1,1].flatMap((s,i)=>{
    const edgeX=s*.28, jaw=s*.42, color=cap[i]?emerald:coral;
    return [box(Math.min(jaw,edgeX),y-.085,Math.max(jaw,edgeX),y+.085,'#264057',cyan),
     ...arrow([s*.71,y],[jaw,y],cyan),...arrow([edgeX,y],[edgeX,y+.065+needed[i]*.034],color),
     box(s*.47-.045,-.63,s*.47+.045,-.63+max*.009,'#324857',cyan),
     L([[s*.47-.085,-.63+needed[i]*.009],[s*.47+.085,-.63+needed[i]*.009]],color,3)];
   }),...arrow([x(offset),y+.22],[x(offset),y-.25],gold)],
   dots:[D(...h.at,5,gold),mark(-.23,.69,'Pinch balance'),mark(-.68,-.74,'Left jaw'),mark(.34,-.74,'Right jaw')],
   handles:[h],metrics:[M('Friction capacity per jaw',max,'N'),M('Left friction demand',needed[0],'N'),M('Right friction demand',needed[1],'N'),
    ['Static hold',cap.every(Boolean)?'Sufficient friction':'At least one jaw slips']],
   data:[{label:'Demand by jaw (N)',points:[[-1,needed[0]],[1,needed[1]]]},{label:'Capacity by jaw (N)',points:[[-1,max],[1,max]]}]};
 });

export function precisionFuse(a:number,b:number,sa:number,sb:number){
 const wa=1/sa**2, wb=1/sb**2;
 return {mean:(a*wa+b*wb)/(wa+wb),spread:Math.sqrt(1/(wa+wb)),firstWeight:wa/(wa+wb)};
}
add('Sensor Fusion',[
 P('Sonar observation',-1.7,1.7,.05,-.46,'m'),P('Optical observation',-1.7,1.7,.05,.86,'m'),
 P('Sonar standard deviation',.18,1,.01,.56,'m'),P('Optical standard deviation',.18,1,.01,.34,'m')
],String.raw`\hat x=\frac{x_1/\sigma_1^2+x_2/\sigma_2^2}{1/\sigma_1^2+1/\sigma_2^2}`,
 'Compare two simultaneous range offsets with different uncertainty. Change one sensor’s spread and watch the fused likelihood and precision weights move. The model assumes independent, unbiased Gaussian errors and a locally flat prior.',
 ([a,b,sa,sb])=>{
  const fused=precisionFuse(a,b,sa,sb);
  const gaussian=(x:number,mean:number,spread:number)=>Math.exp(-.5*((x-mean)/spread)**2)/(Math.sqrt(2*Math.PI)*spread);
  const span=range(111).map(i=>-2.75+i*.05), x=(u:number)=>u*.296;
  const layers=[{label:'Sonar likelihood',center:a,spread:sa,color:cyan},{label:'Optical likelihood',center:b,spread:sb,color:coral},
   {label:'Fused location density',center:fused.mean,spread:fused.spread,color:emerald}];
  const h=rail('sonar observation',0,a,-1.7,1.7);
  return {lines:[box(-.85,-.45,.85,.71,panel),...layers.map(({center,spread,color})=>L(span.map(u=>[x(u),-.42+.32*gaussian(u,center,spread)]),color,2.5)),
   box(-.70,-.63,-.70+1.40*fused.firstWeight,-.55,cyan),box(-.70+1.40*fused.firstWeight,-.63,.70,-.55,coral),track(h)],
   dots:[D(x(fused.mean),-.42,5,emerald),mark(-.81,.78,'Overlaid likelihoods'),mark(-.79,-.47,'Precision weights'),needle(h)],
   handles:[h],metrics:[M('Fused offset',fused.mean,'m'),M('Fused uncertainty',fused.spread,'m'),M('Sonar weight',100*fused.firstWeight,'%')],
   data:layers.map(({label,center,spread})=>({label,points:span.map(u=>[u,gaussian(u,center,spread)])}))};
 });

function jointTrial(friction:number,compensation:number,gain:number){
 let angle=0,speed=0;
 const data:{t:number;target:number;angle:number;speed:number;friction:number;command:number}[]=[];
 for(let i=0;i<=600;i++){
  const t=i*.01,target=.78*Math.sin(1.35*t), targetSpeed=.78*1.35*Math.cos(1.35*t);
  const feedback=gain*(target-angle)+.72*(targetSpeed-speed);
  const command=feedback+compensation*Math.tanh(targetSpeed/.075);
  const resistance=friction*Math.tanh(speed/.075);
  if(i%5===0)data.push({t,target,angle,speed,friction:resistance,command});
  speed+=(command-resistance-.26*speed)*.01;
  angle+=speed*.01;
 }
 return data;
}
add('Joint friction compensation',[
 P('Coulomb friction level',0,1.3,.01,.72,'N·m'),P('Feedforward friction estimate',0,1.5,.01,.50,'N·m'),
 P('Position feedback gain',2,12,.25,6),P('Trial time',0,6,.05,1.45,'s')
],String.raw`I\ddot q=\tau_{PD}+\hat\tau_c\tanh(\dot q_d/\epsilon)-\tau_c\tanh(\dot q/\epsilon)-b\dot q`,
 'Watch the commanded joint reverse direction. Dry friction resists motion and can leave a tracking error near reversal. Compare the same trial with and without feedforward friction compensation. The friction sign is smoothed near zero, so this demonstrator does not model static stiction.',
 ([friction,compensation,gain,t])=>{
  const trial=jointTrial(friction,compensation,gain),base=jointTrial(friction,0,gain),now=trial[Math.round(t/.05)];
  const pivot:Point=[-.50,-.03], tip=(q:number):Point=>[pivot[0]+.29*Math.sin(q),pivot[1]+.49*Math.cos(q)];
  const signals=[{label:'Desired angle',color:white,values:trial.map(d=>d.target)},{label:'Compensated angle',color:emerald,values:trial.map(d=>d.angle)},
   {label:'Uncompensated angle',color:coral,values:base.map(d=>d.angle)}];
  const x=(s:number)=>-.07+s*.136;
  const h=rail('trial time',3,t,0,6);
  return {lines:[L([pivot,tip(now.target)],white,3),L([pivot,tip(now.angle)],emerald,8),
   L([pivot,tip(base[Math.round(t/.05)].angle)],coral,3),
   ...signals.map(({values,color})=>L(values.map((q,i)=>[x(i*.05),.02+q*.38]),color,2)),
   L([[x(t),-.44],[x(t),.48]],gold),track(h)],
   dots:[D(...pivot,11,slate),D(...tip(now.angle),5,emerald),mark(-.79,.69,'Joint reversal'),mark(-.05,.69,'Tracking over the trial'),
    mark(-.03,-.53,'Compensated',emerald),mark(.39,-.53,'Baseline',coral),needle(h)],
   handles:[h],metrics:[M('Friction torque',now.friction,'N·m'),M('Command torque',now.command,'N·m'),M('Tracking error',now.target-now.angle,'rad'),
    M('Baseline error',now.target-base[Math.round(t/.05)].angle,'rad')],
   data:signals.map(({label,values})=>({label:label+' (rad) by trial time (s)',points:values.map((q,i)=>[i*.05,q])}))};
 });

export function mecanumRates(vx:number,vy:number,omega:number,radius=.10,lever=.45){
 return [vx-vy-lever*omega,vx+vy+lever*omega,vx+vy-lever*omega,vx-vy+lever*omega].map(v=>v/radius);
}
add('Mecanum wheel mixing',[
 P('Forward velocity',-1.2,1.2,.05,.60,'m/s'),P('Leftward velocity',-1.2,1.2,.05,.35,'m/s'),
 P('Yaw rate',-2.5,2.5,.05,-.60,'rad/s'),P('Wheel speed limit',5,30,1,14,'rad/s')
],String.raw`r\,\boldsymbol\omega=\begin{bmatrix}1&-1&-a\\1&1&a\\1&1&-a\\1&-1&a\end{bmatrix}\begin{bmatrix}v_x\\v_y\\\Omega\end{bmatrix}`,
 'Mix forward travel, sideways travel and yaw on an X-pattern Mecanum chassis. Inspect which wheel reverses, then lower the wheel speed limit. All wheel rates scale together when one hits the limit, preserving the commanded body-twist proportions in the ideal no-slip model.',
 ([vx,vy,omega,limit])=>{
  const requested=mecanumRates(vx,vy,omega),peak=Math.max(...requested.map(Math.abs));
  const scale=peak>limit?limit/peak:1, rates=requested.map(n=>n*scale);
  const wheelNames=['Front left','Front right','Rear left','Rear right'];
  const positions:Point[]=[[-.27,.36],[-.27,-.36],[-.76,.36],[-.76,-.36]];
  const origin:Point=[-.515,0],h=rail('wheel speed limit',3,limit,5,30);
  return {lines:[box(-.78,-.30,-.25,.30,'#304559',slate),
   ...arrow(origin,[origin[0]+.32*vx*scale,origin[1]+.36*vy*scale],gold),
   ...(Math.abs(omega)<.001?[]:[L(range(18).map(i=>{
    const a=i*omega/18;
    return [origin[0]+.145*Math.cos(a),origin[1]+.20*Math.sin(a)];
   }),violet,2.4)]),
   ...positions.flatMap(([x,y],i)=>[box(x-.09,y-.058,x+.09,y+.058,'#6a7290',slate),
    ...[-.065,-.02,.025,.07].map(a=>L([[x+a-.027,y-.052],[x+a+.027,y+.052]],(i===0||i===3)?cyan:violet,1.45)),
    ...arrow([x,y+Math.sign(y)*.11],[x+rates[i]*.016,y+Math.sign(y)*.11],rates[i]>=0?emerald:coral)]),
   ...rates.flatMap((rate,i)=>{
    const y=.48-.27*i,x=.49,dx=.25/32;
    return [L([[x-.27,y],[x+.27,y]],slate,1),L([[x,y],[x+requested[i]*dx,y]],white,2),
     L([[x,y],[x+rate*dx,y]],rate>=0?emerald:coral,5)];
   }),track(h)],
   dots:[...wheelNames.map((n,i)=>mark(.19,.52-.27*i,n)),D(...origin,3,gold),needle(h)],
   handles:[h],metrics:[M('Largest requested wheel rate',peak,'rad/s'),M('Command retained',100*scale,'%'),M('Actual yaw rate',omega*scale,'rad/s')],
   data:[{label:'Requested wheel rate (rad/s), FL FR RL RR',points:requested.map((v,i)=>[i,v])},
    {label:'Delivered wheel rate (rad/s), FL FR RL RR',points:rates.map((v,i)=>[i,v])}]};
 });

function controlledStep(kp:number,kd:number,force:(x:number,v:number,kp:number,kd:number)=>number){
 let x=0,v=0;
 const series:{t:number;x:number;v:number;a:number}[]=[];
 for(let i=0;i<=800;i++){
  const a=force(x,v,kp,kd);
  if(i%4===0)series.push({t:i*.01,x,v,a});
  v+=a*.01; x+=v*.01;
 }
 return series;
}
add('State feedback pole placement',[
 P('Natural frequency',.5,4,.05,1.8,'rad/s'),P('Damping ratio',.1,2,.01,.48),P('Time cursor',0,8,.04,2.04,'s')
],String.raw`\lambda_{1,2}=-\zeta\omega_n\pm\omega_n\sqrt{\zeta^2-1},\qquad k_p=\omega_n^2,\quad k_d=2\zeta\omega_n`,
 'Move the requested poles by changing damping and frequency. Compare their locations with a simulated step response of a unit double integrator. A complex pair can ring while two negative real poles settle without oscillation.',
 ([frequency,damping,time])=>{
  const kp=frequency**2,kd=2*damping*frequency;
  const root=frequency*Math.sqrt(Math.abs(damping*damping-1)), real=-damping*frequency;
  const poles:Point[]=damping<1?[[real,root],[real,-root]]:[[real+root,0],[real-root,0]];
  const series=controlledStep(kp,kd,(x,v,kp,kd)=>kp*(1-x)-kd*v);
  const point=series[Math.round(time/.04)];
  const mapPole=([re,im]:Point):Point=>[-.20+.042*re,.11+.125*im];
  const plot=(s:number,v:number):Point=>[.05+s*.094,-.42+.50*v];
  const h=rail('response time',2,time,0,8);
  return {lines:[box(-.86,-.50,-.14,.65,panel),L([[-.83,.11],[-.16,.11]],slate),L([[-.20,-.48],[-.20,.63]],slate),
   L([plot(0,1),plot(8,1)],white,.85),L(series.map(({t,x})=>plot(t,x)),emerald,3.2),track(h),
   ...poles.flatMap(p=>{const [x,y]=mapPole(p);return [L([[x-.018,y-.025],[x+.018,y+.025]],pink,2.8),L([[x+.018,y-.025],[x-.018,y+.025]],pink,2.8)];})],
   dots:[mark(-.82,.74,'Complex plane'),mark(.12,.73,'Unit step response'),D(...plot(time,point.x),6,gold),needle(h)],
   handles:[h],metrics:[M('Position gain',kp),M('Velocity gain',kd),M('Peak overshoot',100*(Math.max(1,...series.map(s=>s.x))-1),'%'),
    M('Cursor position',point.x)],
   data:[{label:'Pole real and imaginary parts',points:poles},{label:'Step displacement by time (s)',points:series.map(d=>[d.t,d.x])}]};
 });

function rand(seed:number){
 return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
}
const survey=(()=>{const next=rand(2026);return range(82).map((i):Point=>{
 if(i>=63)return [next()*2-1,next()*1.8-.9];
 const a=next(), err=(next()-.5)*.075;
 return i<31?[-.63+a*1.17,-.31+err]:[.49+err,-.29+a*.95];
 });})();
add('Point cloud outlier rejection',[
 P('Neighborhood size',2,12,1,5),P('Cutoff in standard deviations',.05,3,.05,1.10),
 P('Sample to inspect',1,82,1,72),select('Show',['All classified points','Keep inliers only'])
],String.raw`d_i=\frac1k\sum_{j\in N_k(i)}\lVert p_i-p_j\rVert,\qquad \text{reject if }d_i>\mu_d+c\sigma_d`,
 'Select a laser return and inspect its nearest neighbors. Points on the scanned wall tend to have close neighbors. Increase the cutoff or the neighborhood size and compare which returns are removed. A sparse genuine feature can also be rejected by this density rule.',
 ([k,cutoff,inspect,filter])=>{
  const sorted=survey.map((p,i)=>survey.map((q,j)=>({j,d:distance(p,q)})).filter(q=>q.j!==i).sort((a,b)=>a.d-b.d).slice(0,k));
  const scores=sorted.map(neighbors=>neighbors.reduce((sum,x)=>sum+x.d,0)/k);
  const mean=scores.reduce((a,b)=>a+b,0)/scores.length, spread=Math.sqrt(scores.reduce((a,b)=>a+(b-mean)**2,0)/scores.length);
  const threshold=mean+cutoff*spread, reject=scores.map(v=>v>threshold), index=inspect-1;
  const at=([x,y]:Point):Point=>[-.30+x*.52,.04+y*.63];
  const choice=at(survey[index]), h=rail('return index',2,inspect,1,82);
  const sortedScore=scores.slice().sort((a,b)=>a-b), max=Math.max(threshold,...scores)*1.08;
  const strip=(i:number,v:number):Point=>[.36+i*(.48/81),-.55+.98*v/max];
  return {lines:[box(-.85,-.58,.25,.66,panel),...sorted[index].map(({j})=>L([choice,at(survey[j])],gold,.75)),
   L(sortedScore.map((v,i)=>strip(i,v)),cyan,2),L([strip(0,threshold),strip(81,threshold)],coral,2),track(h)],
   dots:[...survey.flatMap((p,i)=>!filter||!reject[i]||i===index?[D(...at(p),2.9,reject[i]?coral:emerald)]:[]),
    D(...choice,6,gold),mark(-.81,.75,'Depth-scan returns'),mark(.34,.63,'Sorted scores'),mark(.37,-.60,'Cutoff',coral),needle(h)],
   handles:[h],metrics:[M('Returns rejected',reject.filter(Boolean).length),M('Selected mean distance',scores[index],'m'),M('Rejection cutoff',threshold,'m')],
   data:[{label:'Mean neighbor distance (m) by sample',points:scores.map((v,i)=>[i+1,v])},
    {label:'Binary rejection by sample',points:reject.map((v,i)=>[i+1,Number(v)])}]};
 });

export function omniRates(vx:number,vy:number,omega:number){
 const angles=[0,2*Math.PI/3,4*Math.PI/3];
 return angles.map(a=>(-Math.sin(a)*vx+Math.cos(a)*vy+.32*omega)/.08);
}
add('Omnidirectional drive',[
 P('Translation direction',-180,180,1,45,'°'),P('Translation speed',0,1.4,.05,.8,'m/s'),
 P('Yaw rate',-3,3,.05,.65,'rad/s')
],String.raw`r\omega_i=\hat{\mathbf t}_i\cdot\mathbf v+R\Omega,\quad \hat{\mathbf t}_i=(-\sin\alpha_i,\cos\alpha_i)`,
 'Rotate the desired translation arrow around a triangular platform. Each of the three omni wheels contributes only along its tangential driven direction. Add yaw and see the same rotational contribution added to every wheel.',
 ([direction,speed,omega])=>{
  const a=direction*rad, vx=speed*Math.cos(a),vy=speed*Math.sin(a),rates=omniRates(vx,vy,omega);
  const center:Point=[-.27,.02], local=([x,y]:Point):Point=>[center[0]+.42*x,center[1]+.53*y];
  const angles=[0,2*Math.PI/3,4*Math.PI/3], edge=angles.map((a):Point=>[.87*Math.cos(a),.87*Math.sin(a)]);
  const path=range(36).map(i=>{const t=i*.046, w=omega*t;
   return local(Math.abs(omega)<.001?[vx*t*.52,vy*t*.52]:
    [(.52/omega)*(vx*Math.sin(w)+vy*(Math.cos(w)-1)),(.52/omega)*(vx*(1-Math.cos(w))+vy*Math.sin(w))]);});
  const h=rail('translation direction',0,direction,-180,180);
  return {lines:[poly(edge.map(local),'#263950',slate,2),L(path,violet,2.4),...arrow(center,local([vx*.72,vy*.72]),gold),
   ...angles.flatMap((theta,i)=>{
    const r:Point=edge[i], tangent:Point=[-Math.sin(theta),Math.cos(theta)],delta=rates[i]/32;
    const p=(t:number)=>local([r[0]+t*tangent[0],r[1]+t*tangent[1]]);
    return [L([p(-.22),p(.22)],white,6),...arrow(p(0),p(delta),rates[i]>=0?emerald:coral)];
   }),track(h)],
   dots:[D(...center,4,gold),needle(h),mark(-.73,.69,'Three tangent drives'),mark(.30,.23,'Body command',gold),
    mark(.30,.00,'Predicted track',violet)],
   handles:[h],metrics:rates.map((v,i)=>M('Wheel '+(i+1)+' rate',v,'rad/s')),
   data:[{label:'Omni wheel rate by wheel index (rad/s)',points:rates.map((v,i)=>[i+1,v])}]};
 });

const obstacle={left:-.25,right:.28,bottom:-.44,top:.46}, start:Point=[-.74,-.50],goal:Point=[.72,.55];
export function roboticsRrtSegmentBlocked(a:Point,b:Point){
 let low=0,high=1;
 for(const axis of [0,1] as const){
  const bounds=axis?[obstacle.bottom,obstacle.top]:[obstacle.left,obstacle.right],delta=b[axis]-a[axis];
  if(Math.abs(delta)<1e-10){if(a[axis]<bounds[0]||a[axis]>bounds[1])return false;continue;}
  const t0=(bounds[0]-a[axis])/delta,t1=(bounds[1]-a[axis])/delta;
  low=Math.max(low,Math.min(t0,t1));high=Math.min(high,Math.max(t0,t1));
  if(low>high)return false;
 }
 return true;
}
export function exploreTree(iterations:number,step:number,bias:number,seed:number){
 const next=rand(seed),nodes:Point[]=[start],parents=[-1],sample:Point[]=[];
 let finish=-1, accepted=0;
 for(let i=0;i<iterations;i++){
  const p:Point=next()<bias?goal:[1.76*next()-.88,1.48*next()-.74];sample.push(p);
  const nearest=nodes.reduce((best,n,j)=>distance(n,p)<distance(nodes[best],p)?j:best,0);
  const a=nodes[nearest],dist=distance(a,p);
  if(dist<1e-9)continue;
  const scale=Math.min(1,step/dist);
  const b:Point=[a[0]+(p[0]-a[0])*scale,a[1]+(p[1]-a[1])*scale];
  if(roboticsRrtSegmentBlocked(a,b))continue;
  nodes.push(b);parents.push(nearest);accepted++;
  if(finish<0&&distance(b,goal)<=step&&!roboticsRrtSegmentBlocked(b,goal)){
   if(distance(b,goal)>1e-9){nodes.push(goal);parents.push(nodes.length-2);}
   finish=nodes.length-1;
  }
 }
 const path:Point[]=[];
 for(let j=finish;j>=0;j=parents[j])path.unshift(nodes[j]);
 return {nodes,parents,path,sample,accepted};
}
add('Rapidly exploring random trees',[
 P('Sampling attempts',5,180,1,85),P('Extension step',.04,.35,.01,.17),P('Goal sample probability',0,.55,.01,.14),
 P('Seed',1,60,1,9)
],String.raw`q_{\rm new}=q_{\rm near}+\min(1,\delta/\lVert q_{\rm rand}-q_{\rm near}\rVert)(q_{\rm rand}-q_{\rm near})`,
 'Advance a seeded sampling budget. Accepted branches extend from the closest node toward their sample and stop before any edge that would cross the obstacle. A highlighted path appears once the tree can connect to the goal. Changing the seed or goal bias explores different branches.',
 ([iterations,step,bias,seed])=>{
  const tree=exploreTree(iterations,step,bias,seed), h=rail('sampling attempts',0,iterations,5,180,-.86);
  const length=tree.path.reduce((sum,p,i)=>i?sum+distance(tree.path[i-1],p):sum,0);
  return {lines:[box(-.88,-.74,.88,.74,panel),box(obstacle.left,obstacle.bottom,obstacle.right,obstacle.top,'#653b59',pink),
   ...tree.nodes.slice(1).map((n,i)=>L([tree.nodes[tree.parents[i+1]],n],cyan,.9)),
   ...(tree.path.length?[L(tree.path,gold,4)]:[]),track(h)],
   dots:[D(...start,6,emerald,'Start'),D(...goal,7,gold,'Goal'),D(...tree.sample.at(-1)!,4,coral),
    mark(-.83,.82,'Sample-and-extend tree'),needle(h)],
   handles:[h],metrics:[M('Accepted extensions',tree.accepted),['Goal status',tree.path.length?'Connected':'Searching'],
    M('Route length',length,'m')],
   data:[{label:'Network samples x and y',points:tree.sample},{label:'Accepted tree nodes x and y',points:tree.nodes},
    ...(tree.path.length?[{label:'Connected path x and y',points:tree.path}]:[])]};
 });

export function cartLqrGains(positionCost:number,speedCost:number,effortCost:number){
 const kp=Math.sqrt(positionCost/effortCost),kd=Math.sqrt(speedCost/effortCost+2*kp);
 return {kp,kd};
}
add('LQR cart position',[
 P('Position error weight',.5,10,.25,4),P('Velocity weight',.05,4,.05,.6),P('Acceleration penalty',.15,4,.05,.9),
 P('Time cursor',0,8,.04,1.08,'s')
],String.raw`J=\int(q_x e^2+q_v\dot e^2+r u^2)\,dt,\qquad k_x=\sqrt{q_x/r},\quad k_v=\sqrt{q_v/r+2k_x}`,
 'Tune the costs on cart position, speed, and acceleration. The gains come from the continuous LQR solution for a unit-mass double integrator. Increase acceleration cost and compare the slower movement and the smaller initial push in the force strip.',
 ([q,rSpeed,rEffort,t])=>{
  const {kp,kd}=cartLqrGains(q,rSpeed,rEffort);
  const series=controlledStep(kp,kd,(x,v,kp,kd)=>kp*(1-x)-kd*v),now=series[Math.round(t/.04)];
  const xCart=-.58+1.10*now.x, top=.46, forcePlot=(t:number,a:number):Point=>[-.78+1.56*t/8,-.47+.27*a/Math.max(kp,1)];
  const h=rail('trial time',3,t,0,8);
  return {lines:[L([[-.80,top-.12],[.78,top-.12]],slate,3),
   box(xCart-.12,top-.075,xCart+.12,top+.13,'#2e6b70',emerald),
   L([[.52,top-.17],[.52,top+.24]],white,1.4),...arrow([xCart,top+.19],[xCart+.08*now.a,top+.19],gold),
   box(-.82,-.69,.82,-.13,panel),L([[-.78,-.47],[.78,-.47]],slate,1),L(series.map(s=>forcePlot(s.t,s.a)),violet,2.4),
   L([forcePlot(t,-.58),forcePlot(t,1.28)],gold,1),track(h)],
   dots:[D(xCart-.075,top-.09,5,white),D(xCart+.075,top-.09,5,white),mark(.55,.74,'Goal'),
    mark(-.76,-.08,'Commanded acceleration',violet),D(...forcePlot(t,now.a),4,gold),needle(h)],
   handles:[h],metrics:[M('Position gain',kp),M('Velocity gain',kd),M('Initial acceleration',series[0].a,'m/s²'),M('Cart position',now.x,'m')],
   data:[{label:'Position (m) by time (s)',points:series.map(s=>[s.t,s.x])},{label:'Acceleration (m/s²) by time (s)',points:series.map(s=>[s.t,s.a])}]};
 });

const reference:Point[]=[[-.57,-.43],[-.47,-.04],[-.34,.22],[-.15,.44],[.24,.52],[.39,.32],[.55,.12],[.48,-.17],[.26,-.22],[.13,-.42],[-.15,-.47]];
function rigid(p:Point,angle:number,shift:Point):Point{
 const c=Math.cos(angle),s=Math.sin(angle);
 return [c*p[0]-s*p[1]+shift[0],s*p[0]+c*p[1]+shift[1]];
}
const centroid=(points:Point[]):Point=>points.reduce(([x,y],[u,v])=>[x+u/points.length,y+v/points.length],[0,0]);
const closest=(p:Point)=>reference.reduce((best,q)=>distance(p,q)<distance(p,best)?q:best,reference[0]);
export function registerPlanarCloud(angle:number,offset:number,steps:number){
 const initial=reference.map(p=>rigid(p,angle*rad,[offset,-.13]));
 let moved=initial;
 const errors:Point[]=[];
 for(let j=0;j<=steps;j++){
  const pairs=moved.map(closest);
  errors.push([j,Math.sqrt(moved.reduce((sum,p,i)=>sum+distance(p,pairs[i])**2,0)/moved.length)]);
  if(j===steps)break;
  const [sx,sy]=centroid(moved),[tx,ty]=centroid(pairs);
  let dot=0,cross=0;
  moved.forEach(([x,y],i)=>{const [u,v]=pairs[i];dot+=(x-sx)*(u-tx)+(y-sy)*(v-ty);cross+=(x-sx)*(v-ty)-(y-sy)*(u-tx);});
  const yaw=Math.atan2(cross,dot),origin=rigid([sx,sy],yaw,[0,0]);
  moved=moved.map(p=>rigid(p,yaw,[tx-origin[0],ty-origin[1]]));
 }
 return {initial,moved,errors,pairs:moved.map(closest)};
}
add('ICP rigid registration',[
 P('Alignment iterations',0,15,1,2),P('Initial rotation',-70,70,1,34,'°'),P('Initial horizontal offset',-.6,.6,.01,.34),
 select('Evidence',['Correspondences','Initial pose ghost'])
],String.raw`\min_{R,t}\sum_i\lVert Rp_i+t-q_{\pi(i)}\rVert^2,\qquad \pi(i)=\arg\min_j\lVert p_i-q_j\rVert`,
 'Start from an offset point cloud and advance iterative closest point. Each iteration pairs the current samples to nearest reference points, then fits a rigid turn and translation. Bad initial alignment can converge to a wrong match. The error strip measures nearest-point distances.',
 ([iterations,angle,offset,reveal])=>{
  const {initial,moved,errors,pairs}=registerPlanarCloud(angle,offset,iterations);
  const p=([x,y]:Point):Point=>[-.29+.44*x,.03+.72*y],h=rail('ICP iteration',0,iterations,0,15);
  const plot=([i,error]:Point):Point=>[.36+i*.033,-.42+.89*error];
  return {lines:[box(-.85,-.62,.26,.66,panel),
   ...(reveal?[]:moved.map((n,i)=>L([p(n),p(pairs[i])],gold,1))),
   L(reference.map(p),cyan,1.6),L(moved.map(p),violet,1.6),
   L([[.36,.39],[.36,-.43],[.87,-.43]],slate),L(errors.map(plot),emerald,2.4),track(h)],
   dots:[...reference.map(n=>D(...p(n),4,cyan)),...moved.map(n=>D(...p(n),4,violet)),
    ...(reveal?initial.map(n=>D(...p(n),3,slate)):[]),D(...plot(errors.at(-1)!),4,emerald),
    mark(-.81,.75,'Reference and moving scan'),mark(.35,.58,'Residual'),needle(h)],
   handles:[h],metrics:[M('Iterations',iterations),M('Initial RMS residual',errors[0][1],'m'),M('Current RMS residual',errors.at(-1)![1],'m')],
   data:[{label:'Nearest-point RMS by iteration (m)',points:errors},{label:'Transformed points',points:moved}]};
 });
