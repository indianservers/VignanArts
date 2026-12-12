import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point} from './tools';
import {astar} from '../../numerical-engine';

export const roboticsCompletionMotion:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(roboticsCompletionMotion,name,model(...args));
const dim='#60738e', slate='#21344f', coral='#ff9b88', mint='#6edfbb', tau=2*Math.PI;
const bounded=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const ring=(x:number,y:number,r:number)=>path(48,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1.1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.77)=>({
 label,parameter,min:[-.78,y] as Point,max:[.78,y] as Point,at:[-.78+1.56*(value-min)/(max-min),y] as Point
});

const crossingPosition=(start:number,t:number)=>-1+2*bounded((t-start)/4,0,1);
export function crossingClearance(delay:number,startB:number,radius:number){
 const boundaries=[0,delay,startB,delay+4,startB+4].sort((a,b)=>a-b);
 let closest=Infinity,witness=0;
 const separation=(t:number)=>[crossingPosition(delay,t),crossingPosition(startB,t)];
 for(let i=1;i<boundaries.length;i++){
  const t=boundaries[i-1],dt=boundaries[i]-t,a=separation(t),b=separation(t+dt),dx=b[0]-a[0],dy=b[1]-a[1];
  const len=dx*dx+dy*dy,u=len?bounded(-(a[0]*dx+a[1]*dy)/len,0,1):0;
  const dist=Math.hypot(a[0]+u*dx,a[1]+u*dy);
  if(dist<closest){closest=dist;witness=t+dt*u;}
 }
 return {clearance:closest-2*radius,witness};
}
add('Collision avoidance in a shared workcell',[
 P('Robot B departure',0,3,.05,.15,'s'),P('Tool envelope radius',.10,.40,.01,.23,'m'),
 P('Time probe',0,8,.05,2,'s'),select('Coordination',['Independent departures','Wait until paths clear'])
],String.raw`c_{\min}=\min_t\|p_A(t)-p_B(t)\|-2r`,
 'Scrub two tool paths that cross in the same workcell. Increase the overlap by moving their departures together, then use the wait strategy. It delays B until the modeled tool envelopes have clearance throughout the motion. The plan and schedule show the spatial and timing evidence.',
 ([requested,r,probe,wait],time)=>{
  let depart=requested;
  if(wait)while(crossingClearance(0,depart,r).clearance<.000001)depart+=.025;
  const event=crossingClearance(0,depart,r),t=Math.min(8,probe+time),a=crossingPosition(0,t),b=crossingPosition(depart,t);
  const at=([x,y]:Point):Point=>[-.38+x*.42,.12+y*.60];
  const ends=[at([a,0]),at([0,b])],pts=[at([crossingPosition(0,event.witness),0]),at([0,crossingPosition(depart,event.witness)])];
  const color=event.clearance<0?coral:mint,clock=(s:number)=>.18+s*.082;
  const h=rail('departure B',0,requested,0,3);
  const bodies=[[a,0],[0,b]].map(([x,y],i)=>polygon(ring(x,y,r).map(at),i?'#624354':'#234954',i?coral:cyan));
  return {lines:[rect(-.86,-.55,.95,1.34,slate),L([at([-1,0]),at([1,0])],cyan,2.5),L([at([0,-1]),at([0,1])],violet,2.5),
    ...bodies,L(pts,color,2),L([[clock(0),.44],[clock(4),.44]],cyan,4),L([[clock(depart),.14],[clock(depart+4),.14]],violet,4),
    L([[clock(event.witness),-.30],[clock(event.witness),.57]],color,1.4),L([[clock(0),-.20],[clock(8),-.20]],dim),L([h.min,h.max],dim)],
   dots:[D(...ends[0],5,cyan),D(...ends[1],5,violet),D(clock(t),-.20,4,gold),D(...h.at,5,gold),
    label(-.84,.89,'Crossing tool envelopes'),label(.17,.70,'Departure schedule'),label(.17,.57,'Robot A',cyan),label(.17,.28,'Robot B',violet)],
   handles:[h],metrics:[M('Applied departure B',depart,'s'),M('Closest signed clearance',event.clearance,'m'),M('Closest approach time',event.witness,'s')],
   data:[{label:'Signed tool clearance by time (m)',points:path(160,u=>[u*8,Math.hypot(crossingPosition(0,u*8),crossingPosition(depart,u*8))-2*r])}]};
 });

export function rollBench(target:number,pulse:number,gain:number,mode:number){
 const dt=.015;
 let angle=0,rate=0;
 return Array.from({length:321},(_,i)=>{
  const t=i*dt, forcing=t<.60?pulse:0;
  const effort=bounded(forcing+(mode?gain*(target*rad-angle)-.42*rate:0),-1.25,1.25);
  const out={t,angle,rate,effort};
  rate+=(effort-.045*rate)/.16*dt;
  angle+=rate*dt;
  return out;
 });
}
add('Drone attitude dynamics',[
 P('Roll setpoint',-38,38,1,20,'°'),P('Torque pulse',-.63,.63,.01,.30,'N·m'),P('Roll gain',.20,2.2,.05,.85,'N·m/rad'),
 select('Bench mode',['Open pivot response','Attitude feedback'],1),P('Time probe',0,4.8,.015,.84,'s')
],String.raw`I\ddot\phi=\tau-b\dot\phi,\qquad \tau=\operatorname{clip}(k_p(\phi^*-\phi)-k_d\dot\phi+\tau_{\rm pulse})`,
 'On a simulated single-axis test stand, apply a torque pulse and watch the attitude and angular rate. Compare the open pivot with feedback on the same stand. The unequal thrust arrows illustrate the signed roll torque. Translation and flight dynamics are omitted.',
 ([target,pulse,gain,mode,probe],t)=>{
  const run=rollBench(target,pulse,gain,mode),current=run[Math.min(run.length-1,Math.round((probe+t)/.015))];
  const {angle,rate,effort}=current,center:Point=[-.47,.18];
  const pose=(x:number,y:number):Point=>[center[0]+x*Math.cos(angle)-y*Math.sin(angle),center[1]+x*Math.sin(angle)+y*Math.cos(angle)];
  const project=(t:number,a:number):Point=>[.13+.71*t/4.8,.10+.47*a/Math.max(1,...run.map(s=>Math.abs(s.angle)),Math.abs(target*rad))];
  const h=rail('torque pulse',1,pulse,-.63,.63);
  const rotors=[-.29,.29].flatMap((x,i)=>{
   const sign=i?1:-1;
   return [L([pose(x-.086,.05),pose(x+.086,.05)],i?cyan:violet,3),...arrow(pose(x,.08),pose(x,.24+sign*effort*.085),i?cyan:violet)];
  });
  return {lines:[L([[-.47,-.48],center],dim,5),L([[-.73,-.49],[-.20,-.49]],dim,3),
    L([pose(-.29,0),pose(.29,0)],white,6),...rotors,
    L([project(0,target*rad),project(4.8,target*rad)],gold,1.2),L([project(0,0),project(4.8,0)],dim),
    L(run.map(s=>project(s.t,s.angle)),mint,2.5),L([h.min,h.max],dim)],
   dots:[D(...center,8,coral),D(...project(current.t,angle),5,mint),D(...h.at,5,gold),
    label(-.84,.86,'Single-axis roll stand'),label(.10,.86,'Roll response',mint),label(.10,.72,'Setpoint',gold)],
   handles:[h],metrics:[M('Angle',angle/rad,'°'),M('Angular rate',rate/rad,'°/s'),M('Applied torque',effort,'N·m')],
   data:[{label:'Roll angle by time (deg)',points:run.map(s=>[s.t,s.angle/rad])},{label:'Roll torque by time (N·m)',points:run.map(s=>[s.t,s.effort])}]};
 });

const n=18,cell=(x:number,y:number)=>y*n+x;
export function coveragePlan(stride:number,radius:number,obstacle:number,vertical:number){
 const walls=new Set<number>();
 for(let x=0;x<n;x++)for(let y=0;y<n;y++)if(x===0||y===0||x===n-1||y===n-1||
  (obstacle&&x>=7&&x<=10&&y>=5&&y<=12))walls.add(cell(x,y));
 const free:Array<number>=Array.from({length:n*n},(_,i)=>i).filter(i=>!walls.has(i));
 const stops:number[]=[];
 for(let line=1;line<n-1;line+=stride){
  for(let k=1;k<n-1;k++){
   const along=((line-1)/stride)%2?n-1-k:k;
   const stop=vertical?cell(line,along):cell(along,line);
   if(!walls.has(stop))stops.push(stop);
  }
 }
 const route=[stops[0]];
 for(const target of stops.slice(1)){
  const start=route.at(-1)!;
  const distance=Math.abs(start%n-target%n)+Math.abs(Math.floor(start/n)-Math.floor(target/n));
  if(distance===1)route.push(target);
  else route.push(...astar(n,start,target,walls).slice(1));
 }
 return {walls,free,route,radius};
}
add('Coverage path planning',[
 P('Lane spacing',1,6,1,3,'cells'),P('Tool coverage radius',0,3,1,1,'cells'),
 select('Floor plan',['Open floor','Central island'],1),select('Sweep direction',['Across','Up and down']),
 P('Work completed',0,100,1,66,'%')
],String.raw`\text{coverage}=\left|\bigcup_{p\in\mathcal P}(B_r(p)\cap F)\right|/|F|`,
 'Sweep a gridded floor and compare lane spacing with the tool footprint. The planned waypoints reverse at alternating ends. Transit steps use shortest grid routes around the island. The shaded cells show what the tool actually covers so missed strips are visible.',
 ([spacing,radius,island,vertical,progress],t)=>{
  const {walls,free,route}=coveragePlan(spacing,radius,island,vertical);
  const travelled=route.slice(0,1+Math.floor(Math.min(100,progress+t*9)*(route.length-1)/100));
  const visits=new Map<number,number>();
  for(const i of travelled){
   for(let dx=-radius;dx<=radius;dx++)for(let dy=-radius;dy<=radius;dy++){
    if(dx*dx+dy*dy>radius*radius)continue;
    const x=i%n+dx,y=Math.floor(i/n)+dy;
    if(x<0||x>=n||y<0||y>=n||walls.has(cell(x,y)))continue;
    const target=cell(x,y);
    visits.set(target,(visits.get(target)??0)+1);
   }
  }
  const start:Point=[-.82,-.61],dx=.071,dy=.074,at=(i:number):Point=>[start[0]+(i%n+.5)*dx,start[1]+(Math.floor(i/n)+.5)*dy];
  const h=rail('work completed',4,progress,0,100,-.81);
  return {lines:[...Array.from({length:n*n},(_,i)=>{
    const [x,y]=at(i);return rect(x-dx/2,y-dy/2,dx-.004,dy-.004,walls.has(i)?'#5a4767':(visits.get(i)??0)>1?'#378477':visits.has(i)?'#2b5966':'#23304a');
   }),L(route.map(at),dim,1.2),L(travelled.map(at),gold,1.8),L([h.min,h.max],dim)],
   dots:[D(...at(travelled.at(-1)!),5,gold),D(...h.at,5,gold),label(-.82,.87,'Sweep and bypass route'),label(.52,.52,'Uncovered',white),
    label(.52,.36,'Covered',cyan),label(.52,.20,'Overlap',mint),label(.52,.04,'Obstacle',violet)],
   handles:[h],metrics:[M('Covered floor',100*visits.size/free.length,'%'),M('Uncovered cells',free.length-visits.size),M('Planned grid moves',route.length-1)],
   data:[{label:'Visit count by free cell index',points:free.map(i=>[i,visits.get(i)??0])}]};
 });

export function delayedServo(delay:number,gain:number,shape:number){
 const dt=.0125,lag=Math.round(delay/1000/dt),series:{t:number;demand:number;desired:number;applied:number;x:number}[]=[];
 let x=0;
 for(let i=0;i<=560;i++){
  const t=i*dt,demand=shape?(t<.8?0:t<3.65?1:-.56):t<.8?0:1;
  const current=bounded(gain*(demand-x),-4,4);
  const applied=lag?series[i-lag]?.desired??0:current;
  series.push({t,demand,desired:current,applied,x});
  x+=applied*dt;
 }
 return series;
}
add('Command latency effects',[
 P('Command transport delay',0,900,12.5,350,'ms'),P('Position loop gain',.4,5.2,.05,2.45,'s⁻¹'),
 select('Command profile',['Step','Reverse after step']),P('Cursor time',0,7,.05,2.50,'s')
],String.raw`\dot x(t)=\operatorname{clip}\big[k(r(t-\tau)-x(t-\tau))\big]`,
 'Insert delay between a controller and its simulated actuator. Scrub the traces to compare the newest command with the one being applied. Raise the gain and see how old corrections can keep the carriage moving beyond its target.',
 ([delay,gain,shape,probe])=>{
  const run=delayedServo(delay,gain,shape),current=run[Math.round(probe/.0125)],x=(t:number)=>-.83+1.62*t/7;
  const pos=(s:number)=>.36+.21*s,vel=(s:number)=>-.35+.067*s;
  const h=rail('latency',0,delay,0,900,-.84);
  return {lines:[rect(-.87,.03,1.72,.69,slate),rect(-.87,-.65,1.72,.64,'#292d4a'),
   L(run.map(s=>[x(s.t),pos(s.demand)]),white,1.2),L(run.map(s=>[x(s.t),pos(s.x)]),mint,2.5),
   L(run.map(s=>[x(s.t),vel(s.desired)]),violet,1.2),L(run.map(s=>[x(s.t),vel(s.applied)]),gold,2.1),
   L([[x(probe),-.65],[x(probe),.72]],dim,1),L([h.min,h.max],dim)],
   dots:[D(x(probe),pos(current.x),5,mint),D(x(probe),vel(current.applied),5,gold),D(...h.at,5,gold),
    label(-.84,.88,'Target and position',mint),label(-.85,-.005,'New and applied commands',gold)],
   handles:[h],metrics:[M('Position at cursor',current.x,'m'),M('New command',current.desired,'m/s'),M('Applied command',current.applied,'m/s'),
    M('Maximum tracking error',Math.max(...run.filter(s=>s.t>=.8).map(s=>Math.abs(s.demand-s.x))),'m')],
   data:[{label:'Position (m) by time (s)',points:run.map(s=>[s.t,s.x])},{label:'Applied command (m/s) by time (s)',points:run.map(s=>[s.t,s.applied])}]};
 });
