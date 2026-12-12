import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from './tools';

export const roboticsCompletionCore:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(roboticsCompletionCore,name,model(...args));
const dark='#172940', slate='#405777', muted='#8198b3', coral='#ff9f8f', jade='#6de3b6', ink='#233e59';
const TAU=Math.PI*2;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const samples=(count:number,f:(u:number)=>Point):Point[]=>Array.from({length:count+1},(_,i)=>f(i/count));
const ring=(p:Point,r:number)=>samples(48,u=>[p[0]+r*Math.cos(TAU*u),p[1]+r*Math.sin(TAU*u)]);
const polygon=(p:Point[],fill:string,color=fill)=>({...L([...p,p[0]],color,1.2),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const caption=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const track=(label:string,parameter:number,value:number,min:number,max:number,y=-.76)=>({
 label,parameter,at:[-.73+1.46*(value-min)/(max-min),y] as Point,min:[-.73,y] as Point,max:[.73,y] as Point
});
const bar=(h:ReturnType<typeof track>)=>L([h.min,h.max],muted,1.3);
const knob=(h:ReturnType<typeof track>)=>D(...h.at,5,gold);
const norm=([x,y]:Point)=>Math.hypot(x,y);
const dot=([x,y]:Point,[a,b]:Point)=>x*a+y*b;
const offset=([x,y]:Point,[a,b]:Point,s=1):Point=>[x+s*a,y+s*b];

export function firstContact(separation:Point,closing:Point,radius:number){
 const c=dot(separation,separation)-radius*radius;
 if(c<=0)return 0;
 const a=dot(closing,closing),b=dot(separation,closing),disc=b*b-a*c;
 if(a<1e-12||b<=0||disc<0)return undefined;
 return c/(b+Math.sqrt(disc));
}

add('Velocity obstacles',[
 P('Command heading',-95,95,1,14,'°'),P('Command speed',.10,1.6,.01,.92,'m/s'),
 P('Crossing agent offset',-.80,.80,.01,.35,'m'),P('Prediction horizon',.5,4,.05,2.5,'s')
],String.raw`\|p-t(v_r-v_o)\|\le R,\ 0\le t\le H`,
 'Drag the candidate heading and watch it move across the collision region in velocity space. In the map, two trajectories can cross at different times. The shaded commands bring the agents within a combined radius before the prediction horizon.',
 ([heading,speed,y,horizon],time)=>{
  const p:Point=[1.65,y],other:Point=[-.18,-.22],v:Point=[speed*Math.cos(heading*rad),speed*Math.sin(heading*rad)],R=.35;
  const collision=(command:Point)=>firstContact(p,offset(command,other,-1),R);
  const hit=collision(v),unsafe=hit!==undefined&&hit<=horizon;
  const corners:Point[]=[[0,0],p,offset([0,0],v,horizon),offset(p,other,horizon)];
  const xs=corners.map(p=>p[0]),ys=corners.map(p=>p[1]);
  const cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
  const scale=Math.min(.38/(Math.max(...xs)-Math.min(...xs)+.5),.52/(Math.max(...ys)-Math.min(...ys)+.5))*2;
  const world=([x,y]:Point):Point=>[-.48+(x-cx)*scale,.12+(y-cy)*scale];
  const vel=([x,y]:Point):Point=>[.40+x*.235,.16+y*.25];
  const t=Math.min(horizon,time),a=offset([0,0],v,t),b=offset(p,other,t);
  const h=track('command heading',0,heading,-95,95);
  const heat=Array.from({length:25*23},(_,i)=>{
   const vx=-1.68+(i%25)*.146,vy=-1.62+Math.floor(i/25)*.145,tt=collision([vx+.073,vy+.0725]);
   const [x,y]=vel([vx,vy]);
   return rect(x,y,.035,.037,tt!==undefined&&tt<=horizon?'#8f4b63':'#23384f');
  });
  return {lines:[rect(-.90,-.45,.85,1.14,dark),...heat,L([vel([-1.72,0]),vel([2,0])],muted),L([vel([0,-1.65]),vel([0,1.73])],muted),
   L([world([0,0]),world(offset([0,0],v,horizon))],cyan,2.1),L([world(p),world(offset(p,other,horizon))],violet,2.1),
   polygon(ring(b,.19).map(world),'#573d67',violet),polygon(ring(a,.16).map(world),'#205263',cyan),
   ...arrow(vel([0,0]),vel(v),unsafe?coral:gold),bar(h)],
   dots:[caption(-.84,.85,'Crossing map'),caption(.02,.85,'Command velocity'),D(...vel(v),5,unsafe?coral:gold),knob(h)],
   handles:[h],metrics:[['Command',unsafe?'Collision predicted':'Clear for this horizon'],['First contact',hit===undefined?'Closest approach misses':M('',hit,'s')[1]],
    M('Current separation',norm(offset(b,a,-1)),'m')],
   data:[{label:'Separation (m) by prediction time (s)',points:samples(80,u=>{
    const t=horizon*u;return [t,norm(offset(p,offset(other,v,-1),t))];
   })}]};
 });

add('Impedance and compliance',[
 P('Applied load',2,24,.5,10,'N'),P('Virtual stiffness',85,400,5,200,'N/m'),P('Virtual damping',1,32,.5,7,'N·s/m'),
 P('Release probe',0,2,.01,.55,'s')
],String.raw`m\ddot{x}+b\dot{x}+kx=F_{\mathrm{load}},\quad x_\infty=F_{\mathrm{load}}/k`,
 'Drag the load on the virtual wrist and compare its movement with the spring’s equilibrium marker. Softening the virtual spring increases the final deflection. Damping changes how the wrist settles under the same load.',
 ([load,k,c,probe],t)=>{
  const dt=.004,n=500,equilibrium=load/k;
  let x=0,v=0;
  const motion=Array.from({length:n+1},(_,i)=>{
   const state=[i*dt,x,v];
   v+=(load-k*x-c*v)*dt/.8;x+=dt*v;return state;
  });
  const state=motion[Math.min(n,Math.floor((probe+t)/dt))],deflection=state[1];
  const wrist:Point=[-.54,.30-deflection*1.77],base:Point=[-.54,.51];
  const coil=samples(32,u=>[base[0]+(u===0||u===1?0:.030*(Math.floor(u*32)%2?1:-1)),base[1]+u*(wrist[1]-base[1])]);
  const stage=([s,x]:number[]):Point=>[-.03+s*.398,-.42+x/Math.max(.035,equilibrium*1.9)*.91];
  const h=track('virtual stiffness',1,k,85,400);
  const loadY=(n:number)=>-.34-(n-2)*.009;
  const loadHandle={label:'applied load',parameter:0,at:[-.66,loadY(load)] as Point,min:[-.66,loadY(2)] as Point,max:[-.66,loadY(24)] as Point};
  return {lines:[rect(-.88,-.59,.69,1.26,dark),rect(-.68,.51,.28,.08,slate),L(coil,cyan,2.5),
   L([[-.75,.30-equilibrium*1.77],[-.32,.30-equilibrium*1.77]],jade,1.7),rect(wrist[0]-.07,wrist[1]-.07,.14,.13,ink,cyan),
   ...arrow(wrist,[wrist[0],wrist[1]-.09-load/130],gold),L([[-.03,-.42],[.77,-.42]],muted),
   L([stage([0,equilibrium]),stage([2,equilibrium])],jade,1.5),L(motion.map(stage),violet,3),bar(h),bar(loadHandle)],
   dots:[caption(-.82,.82,'Compliant wrist'),caption(-.06,.82,'Deflection over time'),D(...stage(state),5,gold),knob(h),knob(loadHandle)],
   handles:[loadHandle,h],metrics:[M('Current deflection',deflection*100,'cm'),M('Static deflection',equilibrium*100,'cm'),
    M('Spring reaction',k*deflection,'N'),M('Time',state[0],'s')],
   data:[{label:'Deflection (m) by time (s)',points:motion.map(([s,x])=>[s,x])}]};
 });

export function encoderAngle(angle:number,counts:number){const quantum=360/counts;return Math.round(angle/quantum)*quantum;}
add('Encoder quantization',[
 P('True shaft angle',0,160,.1,67.2,'°'),P('Encoder counts per revolution',24,720,12,72),
 P('Shaft rate',.5,18,.5,6,'°/s'),P('Averaging samples',1,16,1,5)
],String.raw`\hat\theta=\frac{360^\circ}{N}\operatorname{round}(N\theta/360^\circ)`,
 'Turn the shaft through a tick boundary. The true pointer moves smoothly while the reported pointer jumps between codes. The magnified staircase compares nearby angles. A longer velocity window averages jumps over more time.',
 ([angle,n,speed,window],t)=>{
  const trueAngle=angle+speed*t,reported=encoderAngle(trueAngle,n),q=360/n,dt=.10;
  const dial:(a:number,r:number)=>Point=(a,r)=>[-.49+r*Math.cos(a*rad),.14+r*Math.sin(a*rad)];
  const graph=([x,y]:Point):Point=>[.43+(x-reported)*.082/q,.20+(y-reported)*.086/q];
  const extent=4.4,s=9,steps=Array.from({length:s},(_,i)=>reported+(i-4)*q);
  const h=track('shaft angle',0,angle,0,160);
  return {lines:[polygon(ring([-.49,.14],.31),'#1e344c',slate),
   ...Array.from({length:48},(_,i)=>L([dial(i*7.5,i%4?.27:.24),dial(i*7.5,.30)],i%4?slate:muted)),
   L([dial(0,0),dial(trueAngle,.29)],cyan,3),L([dial(0,0),dial(reported,.23)],gold,2),
   rect(.04,-.23,.78,.78,dark),L([graph([reported-q*extent,reported-q*extent]),graph([reported+q*extent,reported+q*extent])],cyan,1.3),
   L(steps.flatMap(x=>[graph([x-q/2,x]),graph([x+q/2,x])]),gold,2.6),bar(h)],
   dots:[D(-.49,.14,6,white),D(...graph([trueAngle,reported]),5,gold),caption(-.86,.75,'Turn the encoder'),caption(.04,.75,'Nine adjacent codes'),knob(h)],
   handles:[h],metrics:[M('One count',q,'°'),M('Reported angle',reported,'°'),M('Position error',reported-trueAngle,'°'),
    M('Instantaneous estimate',(reported-encoderAngle(trueAngle-speed*dt,n))/dt,'°/s'),
    M('Averaged estimate',(reported-encoderAngle(trueAngle-speed*dt*window,n))/(dt*window),'°/s')],
   data:[{label:'Reported angle by true angle (deg)',points:samples(90,u=>{const x=reported+q*(9*u-4.5);return [x,encoderAngle(x,n)];})}]};
 });

add('Mobile battery run time',[
 P('Usable battery capacity',80,800,5,400,'Wh'),P('Route grade',0,14,.5,7,'%'),
 P('Idle dwell per lap',0,30,1,12,'min'),P('Elapsed time',0,8,.05,2.25,'h')
],String.raw`E(t)=\max(0,E_0-\int_0^t P_\mathrm{elec}(s)\,ds),\quad P_\mathrm{elec}=P_\mathrm{aux}+P_\mathrm{drive}/\eta`,
 'Set capacity and route grade, then drag the time probe around a repeated lap. Compare level travel, uphill travel, and idle. The battery ledger includes 20 W auxiliary power and 80% drive efficiency, then stops at zero.',
 ([capacity,grade,idle,probe],clock)=>{
  const durations=[.2,1/6,idle/60],powers=[59.2,59.2+5.92*grade,0].map(p=>20+p/.8),cycle=durations.reduce((a,b)=>a+b);
  const use=durations.reduce((s,d,i)=>s+d*powers[i],0);
  const remaining=(t:number)=>{
   const lap=Math.floor(t/cycle);
   let left=t-lap*cycle,total=lap*use;
   for(let i=0;i<3;i++){total+=Math.min(durations[i],left)*powers[i];left=Math.max(0,left-durations[i]);}
   return Math.max(0,capacity-total);
  };
  const elapsed=Math.min(8,probe+clock/8),p=elapsed%cycle,segment=p<durations[0]?0:p<durations[0]+durations[1]?1:2;
  const h=track('elapsed time',3,probe,0,8),energy=samples(265,u=>[8*u,remaining(8*u)]);
  const yE=(e:number)=>-.50+.57*e/capacity,xE=(t:number)=>-.82+1.62*t/8;
  let start=-.82;
  const colors=[cyan,coral,violet];
  const blocks=durations.map((d,i)=>{
   const w=1.64*d/cycle,item=rect(start,.32,w,.19,i===segment?colors[i]:ink,colors[i]);start+=w;return item;
  });
  return {lines:[...blocks,L([[-.82,.28],[.82,.28]],muted),L([[-.82,-.50],[.80,-.50]],muted),
   polygon([...energy.map(([x,y]):Point=>[xE(x),yE(y)]),[.80,-.50],[-.82,-.50]],'#1b494f'),
   L(energy.map(([x,y]):Point=>[xE(x),yE(y)]),jade,2.7),bar(h)],
   dots:[caption(-.83,.77,'Repeated route · flat, grade, idle'),D(-.82+1.64*p/cycle,.29,5,gold),caption(-.82,.15,'Remaining energy',jade),
    D(xE(elapsed),yE(remaining(elapsed)),6,gold),knob(h)],
   handles:[h],metrics:[M('Elapsed',elapsed,'h'),M('Current electrical demand',powers[segment],'W'),M('Remaining usable energy',remaining(elapsed),'Wh'),
    M('Electrical energy per lap',use,'Wh'),M('Lap-average demand',use/cycle,'W')],
   data:[{label:'Battery energy (Wh) by elapsed time (h)',points:energy},{label:'Electrical demand (W) by lap segment',points:powers.map((w,i)=>[i+1,w])}]};
 });

export function stewartPose([height,lateral,pitch]:number[]){
 const theta=pitch*rad,base:XYZ[]=[],top:XYZ[]=[],center:XYZ=[lateral,height,0];
 const limits:[number,number]=[.53,1.43];
 for(let i=0;i<6;i++){
  const a=TAU*i/6;
  base.push([.77*Math.cos(a),0,.77*Math.sin(a)]);
  const u=.52*Math.cos(a+.28),v=.52*Math.sin(a+.28);
  top.push([lateral+u*Math.cos(theta),height+u*Math.sin(theta),v]);
 }
 const lengths=base.map((p,i)=>Math.hypot(...top[i].map((v,j)=>v-p[j])));
 return {base,top,lengths,center,limits};
}

add('Stewart platform pose range',[
 P('Platform height',.45,1.45,.01,.90,'m'),P('Lateral shift',-.50,.50,.01,.17,'m'),
 P('Platform pitch',-35,35,1,21,'°'),select('Display',['Mechanism and stroke gauges','Leg witness detail'])
],String.raw`\ell_i=\|R(p_i)+t-b_i\|,\qquad \ell_{\min}\le\ell_i\le\ell_{\max}`,
 'Pitch and translate a platform held by six telescoping legs. Read one stroke gauge per leg, then rotate the same geometry in 3D. Near the edge of the workspace, one leg can run out of travel while the others still fit.',
 (values)=>{
  const {base,top,lengths,limits:[min,max]}=stewartPose(values);
  const project=([x,y,z]:XYZ):Point=>[-.24+.53*(x-.44*z),-.47+.60*(y+.39*z)];
  const color=(n:number)=>n<min||n>max?coral:cyan;
  const h=track('platform pitch',2,values[2],-35,35);
  const gauge=(n:number)=>-.30+(n-.25)*.62;
  return {lines:[polygon(base.map(project),ink,muted),...base.map((p,i)=>L([project(p),project(top[i])],color(lengths[i]),4)),
   polygon(top.map(project),'#355d72',gold),
   L([[.42,gauge(min)],[.84,gauge(min)]],jade,1.4),L([[.42,gauge(max)],[.84,gauge(max)]],jade,1.4),
   ...lengths.map((n,i)=>L([[.46+i*.069,gauge(.25)],[.46+i*.069,gauge(n)]],color(n),5)),
   ...(values[3]?base.map((a,i)=>L([project(a),project(top[i])],color(lengths[i]),1.2)):[]),bar(h)],
   dots:[...top.map((p,i)=>D(...project(p),5,color(lengths[i]),values[3]?String(i+1):undefined)),
    caption(-.81,.83,'Suspended platform'),caption(.39,.80,'Six stroke gauges'),knob(h)],
   handles:[h],metrics:[M('Shortest leg',Math.min(...lengths),'m'),M('Longest leg',Math.max(...lengths),'m'),
    M('Legs outside stroke',lengths.filter(l=>l<min||l>max).length)],
   data:[{label:'Leg length (m) by leg number',points:lengths.map((v,i)=>[i+1,v])}]};
 });

add('Line follower steering',[
 P('Tape lateral shift',-.68,.68,.01,.13,'m'),P('Tape bend',-.48,.48,.01,.20),
 P('Sensor footprint width',.03,.20,.01,.085,'m'),P('Sensor bar lookahead',.18,.58,.01,.43,'m')
],String.raw`e=\sum_i w_ix_i/\sum_iw_i\quad(\sum_iw_i\ge\tau)`,
 'Slide a curved tape under a row of downward-facing sensors. The tall bars show each response and the marker shows the weighted tape position sent to steering. If the tape misses the array, the follower reports a lost line.',
 ([shift,bend,width,lookahead])=>{
  const tape=(y:number)=>shift+bend*(y+.20)**2;
  const offsets=Array.from({length:7},(_,i)=>(i-3)*.12);
  const weights=offsets.map(x=>Math.exp(-.5*((x-tape(lookahead))/width)**2));
  const sum=weights.reduce((a,b)=>a+b),valid=sum>.17,error=valid?dotProduct(offsets,weights)/sum:0;
  const xCenter=-.42;
  const map=([x,y]:Point):Point=>[xCenter+.53*x,-.10+.65*y];
  const trackLine=samples(70,u=>map([tape(1.27*u-.42),1.27*u-.42]));
  const chassis:Point[]=[[-.28,-.19],[.28,-.19],[.28,.26],[-.28,.26]];
  const h=track('tape lateral shift',0,shift,-.68,.68);
  const plots=offsets.map((x,i)=>rect(.41+x*.78,-.35,.063,weights[i]*.78,'#2e6b80',cyan));
  return {lines:[rect(-.88,-.48,.91,1.11,dark),polygon(chassis.map(map),ink,slate),L(trackLine,'#e0ead3',6),
   L([map([-.42,lookahead]),map([.42,lookahead])],gold,3),
   ...plots,L([[.11,-.35],[.78,-.35]],muted),...(valid?arrow(map([0,0]),map([error,.44]),jade):[]),bar(h)],
   dots:[...offsets.map((x,i)=>D(...map([x,lookahead]),3+weights[i]*4,weights[i]>.35?cyan:muted)),
    ...(valid?[D(.44+error*.78,-.44,6,gold)]:[]),caption(-.84,.84,'Tape beneath the robot'),caption(.10,.84,'Sensor responses'),knob(h)],
   handles:[h],metrics:[['Tracking',valid?'Line located':'Line lost'],['Weighted position',valid?M('',error,'m')[1]:'Unavailable'],
    M('Sum of responses',sum)],
   data:[{label:'Sensor response by lateral offset (m)',points:offsets.map((x,i)=>[x,weights[i]])}]};
 });

const dotProduct=(a:number[],b:number[])=>a.reduce((s,x,i)=>s+x*b[i],0);
export function crossingOverlap(a:number,b:number,c:number,d:number){return Math.max(0,Math.min(b,d)-Math.max(a,c));}
add('Multi-robot crossing conflicts',[
 P('Westbound route departure',0,3,.05,.32,'s'),P('Northbound route departure',0,3,.05,1.10,'s'),
 P('Crossing reservation duration',.40,1.8,.05,1,'s'),P('Clock probe',0,7,.05,2,'s')
],String.raw`\Delta t=\max(0,\min(b_A,b_B)-\max(a_A,a_B))`,
 'Slide either departure on the reservation ruler. The colored bars reserve the same cell while the two robots follow separate routes. Overlapping bars indicate a conflict. If one reservation ends exactly as the other begins, the cell is available.',
 ([d1,d2,duration,probe],t)=>{
  const time=Math.min(7,probe+t),a=d1+1.2,b=d2+.8;
  const overlap=crossingOverlap(a,a+duration,b,b+duration),toX=(s:number)=>-.83+s*1.63/7;
  const h={label:'northbound departure',parameter:1,at:[toX(d2),-.71] as Point,min:[toX(0),-.71] as Point,max:[toX(3),-.71] as Point};
  const progress=(begin:number,enter:number)=>time<enter?-.48+.32*clamp((time-begin)/(enter-begin),0,1):
   time<enter+duration?-.16+.32*(time-enter)/duration:.16+.34*clamp(time-enter-duration,0,1);
  const x=progress(d1,a),y=progress(d2,b);
  return {lines:[rect(-.60,.03,1.20,.28,ink),rect(-.14,-.12,.28,.66,ink),
   rect(-.14,.03,.28,.28,overlap?'#644853':'#386177',overlap?coral:muted),
   rect(toX(a),-.35,toX(duration)-toX(0),.10,'#315b75',cyan),rect(toX(b),-.52,toX(duration)-toX(0),.10,'#52436b',violet),
   ...(overlap?[rect(toX(Math.max(a,b)),-.55,overlap*1.63/7,.32,'#75495b',coral)]:[]),
   L([[toX(time),-.59],[toX(time),-.23]],gold,2),bar(h)],
   dots:[D(-x,.17,9,cyan),D(0,.17+y*.69,9,violet),caption(-.82,.78,'Shared crossing cell'),caption(-.82,-.17,'Reservations and clock'),knob(h)],
   handles:[h],metrics:[M('Reservation overlap',overlap,'s'),M('Westbound cell entry',a,'s'),M('Northbound cell entry',b,'s'),M('Clock',time,'s')],
   data:[{label:'Reservation A occupancy',points:[[0,0],[a,0],[a,1],[a+duration,1],[a+duration,0],[7,0]]},
    {label:'Reservation B occupancy',points:[[0,0],[b,0],[b,1],[b+duration,1],[b+duration,0],[7,0]]}]};
 });

const springK=300;
add('Force tracking on a spring',[
 P('Contact force reference',2,16,.25,8,'N'),P('Force feedback gain',.006,.055,.001,.038,'m/(N·s)'),
 P('Velocity response time',.022,.24,.002,.14,'s'),P('Inspect time',0,1.8,.01,.46,'s')
],String.raw`F=k\max(0,x),\qquad \tau\dot v=\operatorname{clip}(K(F^*-F),-v_m,v_m)-v`,
 'Set a force target and scrub through the approach. The tool initially moves through free space and reads zero force. After touching the spring, feedback slows or reverses it. Changing the velocity response time exposes overshoot after contact.',
 ([target,gain,tau,probe],clock)=>{
  let x=-.024,v=0;
  const dt=.003,n=600;
  const ran=Array.from({length:n+1},(_,i)=>{
   const f=springK*Math.max(0,x),demand=clamp(gain*(target-f),-.30,.30),row=[i*dt,x,v,f,demand];
   v+=(demand-v)*dt/tau;x+=dt*v;return row;
  });
  const state=ran[Math.min(n,Math.round((probe+clock)/dt))],fx=state[3];
  const toolX=-.52+3*state[1],touch=-.52;
  const coil=samples(44,u=>[Math.max(toolX,touch)+u*(-.18-Math.max(toolX,touch)),.20+(u===0||u===1?0:.06*(Math.round(u*44)%2?1:-1))]);
  const py=(force:number)=>-.41+force*.037,tx=(t:number)=>.01+t*.43;
  const h=track('force reference',0,target,2,16);
  const first=ran.find(r=>r[1]>0)?.[0];
  return {lines:[rect(-.88,-.19,.76,.66,dark),rect(-.20,.04,.06,.33,slate),
   rect(toolX-.14,.08,.14,.23,ink,cyan),L(coil,violet,2.5),L([[touch,-.16],[touch,.46]],muted),
   L([[.01,-.41],[.82,-.41]],muted),L([[.01,py(target)],[.82,py(target)]],gold),
   L(ran.map(r=>[tx(r[0]),py(r[3])]),jade,2.5),...(first===undefined?[]:[L([[tx(first),-.41],[tx(first),.48]],coral,1.3)]),bar(h)],
   dots:[caption(-.84,.73,'Tool approaching a spring'),caption(.01,.73,'Measured and target force'),D(tx(state[0]),py(fx),5,jade),knob(h)],
   handles:[h],metrics:[M('Measured force',fx,'N'),M('Peak force',Math.max(...ran.map(r=>r[3])),'N'),M('Tool speed',state[2],'m/s'),
    ['Contact state',state[1]>0?'Spring compressed':'Free space']],
   data:[{label:'Measured force (N) by time (s)',points:ran.map(r=>[r[0],r[3]])},
    {label:'Requested velocity (m/s) by time (s)',points:ran.map(r=>[r[0],r[4]])}]};
 });

function localizationParticles(observed:number,noise:number,prior:number,phase:number){
 const candidates=Array.from({length:48},(_,i)=>{
  const right=i>=24,j=i%24, dx=(j-11.5)*.016;
  const position=(right?4.2:1.4)+dx,expectation=(right?1.55:.62)-dx;
  const weight=(right?1-prior:prior)*Math.exp(-.5*((expectation-observed)/noise)**2);
  return {position,expectation,weight,right};
 });
 const total=candidates.reduce((s,c)=>s+c.weight,0);
 const weighted=candidates.map(c=>({...c,weight:phase===0?(c.right?1-prior:prior)/24:c.weight/total}));
 let cursor=0, cdf=weighted[0].weight;
 return {weighted,draw:phase===2?candidates.map((_,i)=>{
  const u=(i+.46)/candidates.length;
  while(u>cdf&&cursor<weighted.length-1)cdf+=weighted[++cursor].weight;
  return weighted[cursor];
 }):weighted};
}
add('Particle-filter localization',[
 P('Measured range to landmark',.35,1.85,.01,.66,'m'),P('Range noise standard deviation',.07,.62,.01,.19,'m'),
 P('Prior weight of left hypothesis',.05,.95,.01,.50),select('Filter phase',['Prior hypotheses','Weight by observation','Systematic resampling'],1)
],String.raw`w_i'\propto w_i\exp[-(z-h(x_i))^2/(2\sigma^2)]`,
 'Drag the observed range between two plausible positions in a corridor. First inspect the prior, then weight particles according to how well each predicts the observation. In resampling, strong candidates leave more copies and weak candidates can disappear.',
 ([z,sigma,prior,phase])=>{
  const {weighted,draw}=localizationParticles(z,sigma,prior,phase);
  const left=weighted.filter(p=>!p.right).reduce((s,p)=>s+p.weight,0),h=track('measured range',0,z,.35,1.85);
  const at=(position:number)=>-.84+position*.29;
  const pLook=phase===2?draw.filter(p=>!p.right).length/draw.length:left;
  const stacks=new Map<number,number>();
  const dots=draw.map(p=>{
   const x=at(p.position),id=Math.round(x*75),stack=stacks.get(id)??0;
   stacks.set(id,stack+1);
   return D(x,.14+stack%8*.056,phase===2?3:2+Math.min(7,65*p.weight),p.right?violet:cyan);
  });
  return {lines:[rect(-.87,.07,1.74,.58,dark),L([[at(0),.47],[at(5.5),.47]],slate),
   ...[1.4,4.2].map(x=>L([[at(x),.11],[at(x),.64]],muted)),
   ...[2.02,5.75].map(x=>L([[at(x),.48],[at(x),.65]],gold,4)),
   rect(-.76,-.42,1.52*pLook,.16,ink,cyan),rect(-.76+1.52*pLook,-.42,1.52*(1-pLook),.16,'#4a406b',violet),bar(h)],
   dots:[...dots,caption(-.82,.82,'Two corridor hypotheses'),caption(-.80,-.16,phase===2?'Resampled count share':'Probability mass'),knob(h)],
   handles:[h],metrics:[M('Left probability mass',left),M('Right probability mass',1-left),M('Displayed left particles',draw.filter(p=>!p.right).length)],
   data:[{label:'Normalized weight by particle position (m)',points:weighted.map(p=>[p.position,p.weight])}]};
 });

add('Workcell cycle timing',[
 P('Pick duration',.6,4,.1,2,'s'),P('Placement duration',.6,4,.1,3,'s'),
 P('Inspection duration',.6,4,.1,1,'s'),select('Workcell resources',['One shared station','Independent stations'],1),
 P('Clock probe',0,12,.05,3.1,'s')
],String.raw`T=t_{\rm pick}+\begin{cases}t_{\rm place}+t_{\rm check},&\text{shared}\\ \max(t_{\rm place},t_{\rm check}),&\text{independent}\end{cases}`,
 'Drag the placement duration and compare two workcell schedules. Placement and inspection on a separate sampled item both require the initial pick. They can run in parallel on independent stations, while a shared bench makes inspection wait.',
 ([pick,place,check,parallel,probe],clock)=>{
  const t=Math.min(12,probe+clock),startCheck=pick+(parallel?0:place),end=Math.max(pick+place,startCheck+check);
  const x=(s:number)=>-.82+s*1.61/12;
  const h={label:'placement duration',parameter:1,at:[x(pick+place),.05] as Point,min:[x(pick+.6),.05] as Point,max:[x(pick+4),.05] as Point};
  const block=(from:number,duration:number,y:number,color:string)=>rect(x(from),y,x(from+duration)-x(from),.18,ink,color);
  const activities=[{start:0,end:pick,y:.37,color:cyan,name:'Pick'},{start:pick,end:pick+place,y:.00,color:violet,name:'Place'},
   {start:startCheck,end:startCheck+check,y:-.37,color:jade,name:'Inspect'}];
  return {lines:[...activities.flatMap(a=>[L([[x(0),a.y],[x(12),a.y]],muted),block(a.start,a.end-a.start,a.y,a.color)]),
    L([[x(pick),.35],[x(pick),-.39]],cyan,1.2),L([[x(t),-.46],[x(t),.58]],gold,1.6),
    ...(parallel?[]:[rect(x(pick),-.37,x(startCheck)-x(pick),.18,'#584559',coral)]),L([h.min,h.max],muted)],
   dots:[...activities.map(a=>caption(-.80,a.y+.23,a.name,a.color)),...(t<end?activities.filter(a=>t>=a.start&&t<a.end)
      .map(a=>D(x(t),a.y+.09,5,a.color)):[]),caption(-.82,.83,'Schedule and resource waits'),knob(h)],
   handles:[h],metrics:[M('Makespan',end,'s'),M('Inspection begins',startCheck,'s'),
    M('Wait for shared resource',startCheck-pick,'s'),['Mode',parallel?'Parallel after pick':'Serialized after pick']],
   data:[{label:'Task start by task index (s)',points:activities.map((a,i)=>[i+1,a.start])},
    {label:'Task end by task index (s)',points:activities.map((a,i)=>[i+1,a.end])}]};
 });

type WXYZ=[number,number,number,number];
const quatMul=([a,x,y,z]:WXYZ,[b,u,v,w]:WXYZ):WXYZ=>[a*b-x*u-y*v-z*w,a*u+x*b+y*w-z*v,a*v-x*w+y*b+z*u,a*w+x*v-y*u+z*b];
export function wristVector(q:WXYZ,p:XYZ):XYZ{
 const [a,x,y,z]=q,[,u,v,w]=quatMul(quatMul(q,[0,...p]),[a,-x,-y,-z]);
 return [u,v,w];
}
export function wristPose([yaw,turn,phase,negate]:number[]){
 const q=(degrees:number,axis:XYZ):WXYZ=>{
  const a=degrees*rad*.5,n=Math.hypot(...axis),s=Math.sin(a)/n;
  return [Math.cos(a),axis[0]*s,axis[1]*s,axis[2]*s];
 };
 const start=q(yaw,[0,1,0]),target=quatMul(start,q(turn,[.40,.82,.40]));
 const end=target.map(x=>negate?-x:x) as WXYZ;
 const product=dotProduct(start,end),aligned=end.map(x=>product<0?-x:x) as WXYZ;
 const theta=Math.acos(clamp(Math.abs(product),0,1)),sin=Math.sin(theta);
 const a=sin<1e-7?1-phase:Math.sin((1-phase)*theta)/sin,b=sin<1e-7?phase:Math.sin(phase*theta)/sin;
 const sum=start.map((x,i)=>a*x+b*aligned[i]),norm=Math.hypot(...sum);
 return {start,end,orientation:sum.map(x=>x/norm) as WXYZ,angle:phase*theta*2/rad};
}

add('Quaternion end-effector rotation',[
 P('Start wrist yaw',-145,145,1,-22,'°'),P('Turn to target',0,170,1,103,'°'),P('Interpolation phase',0,1,.01,.38),
 select('Target quaternion sign',['Original sign','Negated quaternion'])
],String.raw`q(u)=\frac{\sin((1-u)\theta)}{\sin\theta}q_0+\frac{\sin(u\theta)}{\sin\theta}q_1`,
 'Scrub the turn between the wrist poses. Equally spaced ticks in time cover equal rotation angles. Negate the target quaternion and compare again. The same physical rotation follows because the interpolation aligns both quaternions to the same hemisphere.',
 ([yaw,turn,phase,negate],time)=>{
  const t=Math.min(1,phase+time*.25),{start,end,orientation,angle}=wristPose([yaw,turn,t,negate]);
  const palette=[coral,jade,cyan];
  const project=([x,y,z]:XYZ,cx=0,cy=.05,scale=.47):Point=>[cx+scale*(x-.43*z),cy+scale*(y+.30*z)];
  const tip=samples(72,u=>project(wristVector(wristPose([yaw,turn,u,negate]).orientation,[1,0,0])));
  const axes=(q:WXYZ,cx:number,cy:number,scale:number)=>{
   const directions:XYZ[]=[[1,0,0],[0,1,0],[0,0,1]];
   return directions.map((p,i)=>L([[cx,cy],project(wristVector(q,p),cx,cy,scale)],palette[i],scale>.2?4:2.5));
  };
  const h=track('interpolation phase',2,phase,0,1);
  return {lines:[L(tip,violet,2.8),...axes(start,-.62,.46,.16),...axes(end,.62,.46,.16),...axes(orientation,0,.05,.46),bar(h)],
   dots:[...Array.from({length:9},(_,i)=>D(...tip[i*9],i===0||i===8?5:2.5,violet)),D(0,.05,7,white),
    caption(-.83,.83,'Start wrist'),caption(.45,.83,'Target wrist'),caption(-.73,-.52,'Equal-angle interpolation',violet),knob(h)],
   handles:[h],metrics:[M('Interpolation phase',t),M('Angle swept',angle,'°'),M('Rotation remaining',turn-angle,'°'),M('Target scalar component',end[0])],
   data:[{label:'Angle swept (deg) by interpolation phase',points:samples(80,u=>[u,wristPose([yaw,turn,u,negate]).angle])}]};
 });

export function cubicPoint(a:Point,b:Point,c:Point,d:Point,u:number):Point{
 const v=1-u,k=[v*v*v,3*v*v*u,3*v*u*u,u*u*u],p=[a,b,c,d];
 return [k.reduce((s,v,i)=>s+v*p[i][0],0),k.reduce((s,v,i)=>s+v*p[i][1],0)];
}
add('Spline smoothing with clearance',[
 P('First handle height',.04,1.40,.01,.94,'m'),P('Second handle height',.04,1.40,.01,.66,'m'),
 P('Robot footprint radius',.05,.34,.01,.18,'m'),select('Evidence',['Smoothed path','Path with control polygon'],1)
],String.raw`B(u)=(1-u)^3P_0+3u(1-u)^2P_1+3u^2(1-u)P_2+u^3P_3`,
 'Raise or lower each Bézier handle over an obstacle. The smooth path can cut inside the control polygon. The inner disk is the obstacle and the outer ring includes the robot footprint. Compare the sampled closest point with a conservative clearance bound.',
 ([first,second,body,show])=>{
  const a:Point=[-1,-.32],b:Point=[-.63,first],c:Point=[.57,second],d:Point=[1,-.30],obstacle:Point=[.06,.04],r=.25,n=160;
  const curve=samples(n,u=>cubicPoint(a,b,c,d,u));
  const at=([x,y]:Point):Point=>[x*.77,.68*y-.32];
  const near=curve.reduce((best,p)=>norm(offset(p,obstacle,-1))<norm(offset(best,obstacle,-1))?p:best);
  const sampled=norm(offset(near,obstacle,-1))-r-body;
  const slopeBound=3*Math.max(norm(offset(a,b,-1)),norm(offset(b,c,-1)),norm(offset(c,d,-1)));
  const lower=sampled-slopeBound/(2*n);
  const handle=(point:Point,parameter:number)=>({label:parameter?'second Bézier handle':'first Bézier handle',parameter,
   at:at(point),min:at([point[0],.04]),max:at([point[0],1.40])});
  const h1=handle(b,0),h2=handle(c,1);
  return {lines:[polygon(ring(obstacle,r+body).map(at),'#40334f',coral),polygon(ring(obstacle,r).map(at),'#644251',coral),
   ...(show?[L([a,b,c,d].map(at),muted,1.5)]:[]),L(curve.map(at),lower>0?jade:coral,3),
   L([at(near),at(obstacle)],gold,2),L([h1.min,h1.max],muted),L([h2.min,h2.max],muted)],
   dots:[D(...at(a),5,white),D(...at(d),5,white),knob(h1),knob(h2),D(...at(near),5,gold),
    caption(-.86,.86,'Drag the two control heights'),caption(-.81,-.78,'Inner disk and inflated boundary',coral)],
   handles:[h1,h2],metrics:[M('Sampled minimum clearance',sampled,'m'),M('Conservative lower bound',lower,'m'),
    ['Path',sampled<0?'Overlap found':lower>0?'Clears inflated obstacle':'Near boundary']],
   data:[{label:'Curve centerline x and y (m)',points:curve},{label:'Sampled clearance (m) by curve parameter',points:curve.map((p,i)=>[i/n,norm(offset(p,obstacle,-1))-r-body])}]};
 });

const desiredPosition=(step:number)=>step<6?0:1;
export function solvePositionHorizon(initial:number,reference:number[],uMax:number,penalty:number){
 const n=reference.length,u=Array<number>(n).fill(0),state=Array<number>(n).fill(initial);
 for(let pass=0;pass<72;pass++){
  let motion=0;
  for(let i=0;i<n;i++){
   let derivative=penalty*u[i];
   for(let j=i;j<n;j++)derivative+=state[j]-reference[j];
   const step=clamp(u[i]-derivative/(penalty+n-i),-uMax,uMax)-u[i];
   u[i]+=step;motion=Math.max(motion,Math.abs(step));
   for(let j=i;j<n;j++)state[j]+=step;
  }
  if(motion<1e-7)break;
 }
 return {u,state};
}

add('MPC horizon tradeoff',[
 P('Prediction horizon',1,11,1,5,'steps'),P('Command bound',.05,.54,.01,.26,'m/step'),
 P('Command effort penalty',.08,3,.02,.70),P('Current control step',0,15,1,3)
],String.raw`x_{k+1}=x_k+u_k,\qquad J=\sum_{k=0}^{H-1}[(x_{k+1}-r_{k+1})^2+\lambda u_k^2]`,
 'Extend the forecast so the controller sees an upcoming position change. At every step the solver plans several commands and applies only the first. The next solve starts from the result. Compare the plan at the current step with the applied history.',
 ([horizon,bound,penalty,cursor],time)=>{
  const k=Math.min(15,cursor+Math.floor(time*2)),rows:{x:number;u:number;future:number[]}[]=[];
  let x=0;
  for(let i=0;i<=15;i++){
   const ans=solvePositionHorizon(x,Array.from({length:horizon},(_,j)=>desiredPosition(i+j+1)),bound,penalty);
   rows.push({x,u:ans.u[0],future:ans.state});x+=ans.u[0];
  }
  const current=rows[k],px=(s:number)=>-.81+s*1.64/27, py=(x:number)=>-.13+x*.64;
  const h=track('prediction horizon',0,horizon,1,11);
  return {lines:[rect(-.87,-.59,1.75,1.26,dark),L([[px(0),py(0)],[px(6),py(0)],[px(6),py(1)],[px(26),py(1)]],muted,2),
   L(rows.slice(0,k+1).map((p,i)=>[px(i),py(p.x)]),jade,3.1),
   L([[px(k),py(current.x)],...current.future.map((x,i):Point=>[px(k+i+1),py(x)])],violet,2.8),
   L([[px(k),-.50],[px(k),.62]],gold,1.5),
   ...rows.slice(0,k+1).map((p,i)=>L([[px(i),-.41],[px(i),-.41+p.u*.34/bound]],i===k?gold:jade,i===k?4:2.1)),bar(h)],
   dots:[D(px(k),py(current.x),5,gold),D(px(k+1),py(current.future[0]),6,gold),
    caption(-.82,.86,'Executed path and forecast'),caption(.26,-.43,'Applied commands',jade),knob(h)],
   handles:[h],metrics:[M('Current position',current.x,'m'),M('First command applied',current.u,'m/step'),M('Forecast end position',current.future.at(-1)!,'m'),
    M('Forecast steps',horizon)],
   data:[{label:'Predicted position (m) by step',points:current.future.map((x,i)=>[k+i+1,x])},
    {label:'Applied command (m/step) by step',points:rows.slice(0,k+1).map((p,i)=>[i,p.u])}]};
 });
