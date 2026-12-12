import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Frame,type Point} from './tools';

export const roboticsNextControl:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(roboticsNextControl,name,model(...args));
const slate='#344764', muted='#74849e', coral='#fc9a89', jade='#69dfb5', tau=2*Math.PI;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1.1),fill});
const plate=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const caption=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.78)=>({
 label,parameter,at:[-.73+1.46*(value-min)/(max-min),y] as Point,min:[-.73,y] as Point,max:[.73,y] as Point
});
const trace=(h:ReturnType<typeof rail>)=>L([h.min,h.max],slate,2);

function cartRelease(initial:number,forceLimit:number,controller:number){
 const dt=.01,n=500,result:number[][]=[];
 let x=0,v=0,a=initial*rad,w=0;
 for(let i=0;i<=n;i++){
  const force=controller?clamp(46*Math.sin(a)+11*w+2.1*x+3.8*v,-forceLimit,forceLimit):0;
  result.push([i*dt,x,v,a,w,force]);
  if(Math.abs(x)>=1.65||Math.abs(a)>=Math.PI/2)break;
  const s=Math.sin(a),c=Math.cos(a),m=.22,l=.44,g=9.81;
  const xdd=(force+m*s*(l*w*w-g*c))/(1+m*s*s);
  w+=dt*(g*s-c*xdd)/l;
  v+=dt*xdd;
  x+=dt*v;
  a+=dt*w;
 }
 return result;
}
add('Self-balancing cart',[
 P('Release angle',-28,28,1,13,'°'),P('Force limit',1,28,.5,17,'N'),
 select('Controller',['Open loop','Feedback'],1),P('Time probe',0,5,.01,.6,'s')
],String.raw`\ddot\theta=(g\sin\theta-\ddot x\cos\theta)/\ell`,
 'Tilt and release a pendulum riding on a sliding cart. Compare open loop with feedback, which pushes the cart under the pole. The phase portrait shows angle and angular rate together. The simulated run ends if the rail travel or tilt limit is reached.',
 ([release,limit,controller,probe],t)=>{
  const run=cartRelease(release,limit,controller),current=run[Math.min(run.length-1,Math.round((probe+t)/.01))];
  const [time,x,,angle,w,force]=current,cx=-.47+x*.19;
  const pivot:Point=[cx,-.24],tip:Point=[cx+.27*Math.sin(angle),-.24+.55*Math.cos(angle)];
  const portrait=([,,,a,rate]:number[]):Point=>[.43+.23*clamp(a,-1.6,1.6),.13+.12*clamp(rate,-6,6)];
  const h=rail('release angle',0,release,-28,28);
  return {lines:[plate(-.90,-.59,.87,1.22,'#182538'),L([[-.87,-.39],[-.06,-.39]],muted,2),
    plate(cx-.078,-.37,.156,.13,slate),L([pivot,[cx,.32]],muted,1),L([pivot,tip],cyan,5),
    ...arrow([cx,-.49],[cx+force*.009,-.49],gold),L([[.05,.13],[.83,.13]],slate),L([[.43,-.59],[.43,.85]],slate),
    L(run.map(portrait),violet,2.5),trace(h)],
   dots:[D(cx-.048,-.39,6,white),D(cx+.048,-.39,6,white),D(...tip,8,coral),D(...portrait(current),6,gold),D(...h.at,4,gold),
    caption(-.85,.79,'Cart and pole'),caption(.07,.85,'Angle and angular rate',violet)],
   handles:[h],metrics:[M('Time',time,'s'),M('Pole angle',angle/rad,'°'),M('Angular rate',w/rad,'°/s'),M('Actuator force',force,'N'),
    ['Run outcome',run.length<501?'Travel or tilt limit':'Five-second trial']],
   data:[{label:'Pole angle (deg) by time (s)',points:run.map(r=>[r[0],r[3]/rad])},{label:'Force (N) by time (s)',points:run.map(r=>[r[0],r[5]])}]};
 });

const goal:Point=[.68,.14];
function fieldObstacles(spacing:number):Point[]{return [[-.027,.14+spacing],[-.027,.14-spacing]];}
function field(x:number,y:number,spacing:number,gain:number){
 let u=.5*((x-goal[0])**2+(y-goal[1])**2),dx=x-goal[0],dy=y-goal[1];
 const sigma=.24;
 for(const [ox,oy] of fieldObstacles(spacing)){
  const e=gain*Math.exp(-((x-ox)**2+(y-oy)**2)/(2*sigma*sigma));
  u+=e;dx-=e*(x-ox)/(sigma*sigma);dy-=e*(y-oy)/(sigma*sigma);
 }
 return {u,dx,dy};
}
add('Potential-field local minima',[
 P('Obstacle half spacing',.10,.60,.01,.19),P('Repulsion strength',0,1.4,.01,.85),P('Starting offset from centerline',-.58,.58,.01,0),
 select('Display',['Terrain and paths','Terrain with force vectors'],1)
],String.raw`U=\tfrac12\|p-g\|^2+k\sum_i e^{-\|p-o_i\|^2/(2\sigma^2)},\qquad \dot p=-\nabla U`,
 'Open the passage between two repulsive hills or move the start away from their shared centerline. Compare the paths from two start points. A marker can settle where repulsion exactly balances attraction even while the goal is still far away.',
 ([gap,gain,offset,show],t)=>{
  const run=(shift:number)=>{
   let x=-.82,y=.14+shift;
   return Array.from({length:161},():Point=>{const p:Point=[x,y],f=field(x,y,gap,gain);x-=.046*f.dx;y-=.046*f.dy;return p;});
  };
  const levels=['#122d40','#164252','#1c5263','#2e6270','#526674','#796574','#9b6672','#bc786c','#d9976f'];
  const map=([x,y]:Point):Point=>[x*.98,y*.80+.08];
  const grid=Array.from({length:36*29},(_,i)=>{
   const x=-.93+(i%36)*.051,y=-.88+Math.floor(i/36)*.061;
   const k=Math.floor(Math.min(8,field(x+.025,y+.03,gap,gain).u*5.5));
   const p=map([x,y]);
   return plate(...p,.051,.05,levels[k]);
  });
  const main=run(offset),other=run(clamp(offset+.12,-.58,.58));
  const current=main[Math.min(160,Math.round(t*30))],end=main.at(-1)!,residual=field(...end,gap,gain);
  const gapToGoal=Math.hypot(end[0]-goal[0],end[1]-goal[1]),gradient=Math.hypot(residual.dx,residual.dy);
  const start=map(main[0]);
  return {lines:[...grid,...(show?Array.from({length:35},(_,i)=>{
    const p:Point=[-.75+(i%7)*.25,-.62+Math.floor(i/7)*.31],f=field(...p,gap,gain),n=Math.max(.8,Math.hypot(f.dx,f.dy));
    return L([map(p),map([p[0]-.092*f.dx/n,p[1]-.092*f.dy/n])],'#bcd9ca',1);
   }):[]),L(other.map(map),jade,2),L(main.map(map),gold,3),L([map([-.82,-.44]),map([-.82,.72])],muted)],
   dots:[...fieldObstacles(gap).map(p=>D(...map(p),6,coral)),D(...map(goal),5,cyan,'Goal'),
    D(...map(current),5,gold),D(...map(end),4,gold),caption(-.86,.88,'Potential landscape')],
   handles:[{label:'starting offset',parameter:2,at:start,min:map([-.82,-.44]),max:map([-.82,.72])}],
   metrics:[M('Final distance to goal',gapToGoal),M('Final gradient norm',gradient),['Condition',gapToGoal>.10&&gradient<.001?'Stationary away from goal':gapToGoal<.10?'Near goal':'Still descending']],
   data:[{label:'Main path coordinates',points:main},{label:'Perturbed path coordinates',points:other}]};
 });

add('Cascade control loops',[
 P('Inner speed bandwidth',.7,28,.1,12,'s⁻¹'),P('Outer position gain',.35,8,.05,4,'s⁻¹'),P('Position step',.20,1.7,.05,1,'m'),
 select('Signal strip',['Position and speed','Speed demand and actuator'])
],String.raw`v^*=k_p(r-x),\qquad \dot v=\omega_i(v^*-v),\qquad \dot x=v`,
 'Tune the nested speed and position loops separately. The outer loop converts position error into speed demand. The inner loop chases that demand. Lower the inner bandwidth at fixed outer gain to see how speed lag changes overshoot.',
 ([inner,outer,step,mode])=>{
  let x=0,v=0;
  const dt=.006,n=750,run=Array.from({length:n+1},(_,i)=>{
   const requested=outer*(step-x),accel=inner*(requested-v),sample=[i*dt,x,v,requested,accel];
   v+=accel*dt;x+=v*dt;return sample;
  });
  const top=(r:number[])=>mode?r[3]:r[1]/step;
  const bottom=(r:number[])=>mode?r[4]:r[2];
  const strip=(read:(r:number[])=>number,y:number)=>{const peak=Math.max(.1,...run.map(r=>Math.abs(read(r))));return run.map((r,i):Point=>[-.81+1.57*i/n,y+.29*read(r)/peak]);};
  const h=rail('inner-loop bandwidth',0,inner,.7,28);
  const overshoot=Math.max(0,...run.map(r=>r[1]/step-1))*100;
  return {lines:[plate(-.87,.06,1.70,.68,'#1c2d42'),plate(-.87,-.67,1.70,.68,'#252b46'),
    L([[-.81,.39],[.76,.39]],muted),L([[-.81,-.32],[.76,-.32]],muted),
    L(strip(top,.39),cyan,2.5),L(strip(bottom,-.32),violet,2.5),trace(h)],
   dots:[caption(-.82,.89,mode?'Outer loop · speed demand':'Position response',cyan),caption(-.82,.04,mode?'Inner loop · commanded acceleration':'Actual speed',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Inner time constant',1/inner,'s'),M('Outer-to-inner gain ratio',outer/inner),M('Position overshoot',overshoot,'%')],
   data:[{label:'Position (m) by time (s)',points:run.map(r=>[r[0],r[1]])},{label:'Speed (m/s) by time (s)',points:run.map(r=>[r[0],r[2]])},
    {label:'Speed demand (m/s) by time (s)',points:run.map(r=>[r[0],r[3]])}]};
 });

export function backlashOperator(motor:number[],width:number){
 let carriage=motor[0]+width/2;
 return motor.map(position=>{carriage=clamp(carriage,position-width/2,position+width/2);return carriage;});
}
add('Axis backlash and repeatability',[
 P('Backlash width',0,.64,.01,.20,'mm'),P('Motor stroke',.40,1.5,.01,1.20,'mm'),
 P('Cycle probe',0,100,1,63,'%'),select('Return trial',['Same approach direction','Opposite approach direction'],1)
],String.raw`x_{k+1}=\operatorname{clip}(x_k,m_{k+1}-b/2,m_{k+1}+b/2)`,
 'Reverse the motor near the center mark and compare the driven carriage with the encoder pointer. The carriage can stay still while the motor crosses the clearance between gear faces. Equal motor readings reached from opposite sides can give different carriage positions.',
 ([width,stroke,probe,returnTrial])=>{
  const motor=Array.from({length:201},(_,i)=>stroke*(i<=100?-1+i*.02:3-i*.02));
  const output=backlashOperator(motor,width),index=probe*2;
  const x=(mm:number)=>mm*.48;
  const h=rail('cycle probe',2,probe,0,100);
  const tape=(y:number)=>[L([[-.80,y],[.80,y]],muted,3),...Array.from({length:17},(_,i)=>L([[-.80+i*.10,y-.026],[-.80+i*.10,y+.026]],slate))];
  const branch=(i:number):Point=>[x(motor[i]),output[i]*.28-.32];
  return {lines:[...tape(.57),...tape(.28),L([[0,-.72],[0,.71]],muted,1),L(motor.map((_,i)=>branch(i)),jade,2.4),trace(h),
    ...arrow([x(motor[index]),.65],[x(motor[index]),.54],gold),...arrow([x(output[index]),.39],[x(output[index]),.24],cyan)],
   dots:[caption(-.82,.84,'Encoder pointer',gold),caption(-.82,.41,'Carriage pointer',cyan),caption(-.81,.05,'Motor–carriage loop',jade),D(...branch(index),5,white),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Encoder reading',motor[index],'mm'),M('Carriage reading',output[index],'mm'),
    M('Return difference at zero',returnTrial?Math.abs(output[150]-output[50]):0,'mm')],
   data:[{label:'Carriage position by encoder position (mm)',points:motor.map((m,i)=>[m,output[i]])}]};
 });

export function windowArc(v:number,w:number,time:number):Point{
 return Math.abs(w)<1e-8?[v*time,0]:[v*Math.sin(w*time)/w,v*(1-Math.cos(w*time))/w];
}
const bodyRadius=.15, obstacleRadius=.22;
add('Dynamic window braking',[
 P('Requested forward speed',.04,1.38,.01,.85,'m/s'),P('Requested yaw rate',-1.5,1.5,.05,.30,'rad/s'),
 P('Obstacle lateral offset',-.78,.78,.01,.14,'m'),P('Deceleration available',.25,1.4,.05,.65,'m/s²')
],String.raw`t_b=v/a,\quad s_b=v^2/(2a),\quad \omega(t)/v(t)=\omega_0/v_0`,
 'Move the obstacle across the arc fan and pick a candidate speed and yaw rate. Candidates must be reachable from the current motion and able to brake clear of the obstacle. Each arc stops at the distance needed under constant deceleration and the same curvature.',
 ([v,w,offset,a])=>{
  const obstacle:Point=[.95,offset];
  const at=([x,y]:Point):Point=>[-.72+.55*x,.24+.51*y];
  const assess=(speed:number,yaw:number)=>{
   const end=speed/(2*a);
   const arc=path(100,u=>windowArc(speed,yaw,u*end));
   const clearance=Math.min(...arc.map(p=>Math.hypot(p[0]-obstacle[0],p[1]-obstacle[1])))-bodyRadius-obstacleRadius;
   return {arc,reach:Math.abs(speed-.55)<=a*.65&&Math.abs(yaw)<=1.18,clearance};
  };
  const active=assess(v,w),p=at(obstacle),vr=rail('requested yaw rate',1,w,-1.5,1.5);
  const disk=([x,y]:Point,r:number)=>path(48,u=>at([x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]));
  const candidate=Array.from({length:21},(_,i)=>assess(.32+Math.floor(i/7)*.30,-1.5+(i%7)*.50));
  return {lines:[plate(-.88,-.54,1.74,1.26,'#19273c'),...candidate.map(c=>L(c.arc.map(at),!c.reach?muted:c.clearance<0?coral:jade,1)),
   polygon(disk(obstacle,obstacleRadius),'#674352',coral),L(disk(obstacle,bodyRadius+obstacleRadius),coral),
   L(active.arc.map(at),gold,3.2),L([at([.95,-.78]),at([.95,.78])],muted),trace(vr)],
   dots:[D(...at([0,0]),6,cyan),D(...at(active.arc.at(-1)!),5,gold),D(...vr.at,5,gold),caption(-.85,.87,'Braking arcs'),caption(.44,-.61,'Gold · requested',gold)],
   handles:[{label:'obstacle lateral offset',parameter:2,at:p,min:at([.95,-.78]),max:at([.95,.78])},vr],
   metrics:[M('Stopping distance',v*v/(2*a),'m'),M('Minimum clearance',active.clearance,'m'),
    ['Acceleration window',active.reach?'Reachable':'Outside window'],['Candidate',active.reach&&active.clearance>0?'Admissible':'Rejected']],
   data:[{label:'Requested stopping arc x and y (m)',points:active.arc}]};
 });

add('Torque saturation',[
 P('Requested acceleration',-15,15,.1,8,'rad/s²'),P('Motor torque limit',.15,2,.05,1,'N·m'),
 P('Drum inertia',.08,.46,.01,.20,'kg·m²'),P('External resisting torque',-.50,.50,.01,.14,'N·m')
],String.raw`\tau_m=\operatorname{clip}(J\alpha^*+\tau_L,-\tau_{\max},\tau_{\max}),\quad \alpha=(\tau_m-\tau_L)/J`,
 'Ask a flywheel to accelerate harder than the motor can supply. Watch the command hit either torque rail, then compare the requested and achieved accelerations. Load torque shifts the point where the motor clips.',
 ([accel,limit,inertia,load],t)=>{
  const req=inertia*accel+load,actual=clamp(req,-limit,limit),result=(actual-load)/inertia;
  const center:Point=[-.47,.08],turn=.5*result*(t%4)**2;
  const rim=(phase:number,r:number):Point=>[center[0]+r*Math.cos(phase),center[1]+r*Math.sin(phase)];
  const transfer=(request:number):Point=>[.46+.095*request,.08+.27*clamp(request,-limit,limit)];
  const h=rail('requested acceleration',0,accel,-15,15);
  return {lines:[polygon(path(72,u=>rim(tau*u,.30)),'#20364e',cyan),
   ...Array.from({length:8},(_,i)=>L([rim(turn+i*tau/8,.085),rim(turn+i*tau/8,.28)],i?muted:gold,i?1.5:4)),
   L([[.06,.08],[.87,.08]],muted),L([[.46,-.53],[.46,.68]],muted),
   L([[.06,.08+limit*.27],[.87,.08+limit*.27]],coral,1),L([[.06,.08-limit*.27],[.87,.08-limit*.27]],coral,1),
   L(path(80,u=>transfer(-4+8*u)),jade,2.6),trace(h)],
   dots:[D(...center,7,white),D(...transfer(req),6,gold),D(...h.at,5,gold),caption(-.81,.79,'Flywheel'),caption(.07,.79,'Applied vs requested torque',jade)],
   handles:[h],metrics:[M('Requested torque',req,'N·m'),M('Applied torque',actual,'N·m'),M('Resulting acceleration',result,'rad/s²')],
   data:[{label:'Applied torque by demand (N·m)',points:path(80,u=>{const q=-4+8*u;return [q,clamp(q,-limit,limit)];})}]};
 });

const waypoints:Point[]=[[-.86,-.37],[-.30,-.37],[.10,-.27],[.34,.01],[.34,.52],[.73,.69]];
const lookTarget=(p:Point,look:number,next:number):{target:Point;next:number}=>{
 for(let i=next;i<waypoints.length-1;i++){
  const [ax,ay]=waypoints[i], [bx,by]=waypoints[i+1],dx=bx-ax,dy=by-ay,rx=ax-p[0],ry=ay-p[1];
  const a=dx*dx+dy*dy,b=rx*dx+ry*dy,d=b*b-a*(rx*rx+ry*ry-look*look);
  if(d<0)continue;
  const f=(-b+Math.sqrt(d))/a;
  if(f>=0&&f<=1)return {target:[ax+f*dx,ay+f*dy],next:i};
 }
 return {target:waypoints.at(-1)!,next:waypoints.length-2};
};
function pursue(look:number,offset:number){
 let x=-.84,y=-.37+offset,heading=0,next=0;
 const out:{at:Point;aim:Point;k:number;heading:number}[]=[];
 for(let i=0;i<173;i++){
  const at:Point=[x,y],q=lookTarget(at,look,next);next=q.next;
  const dx=q.target[0]-x,dy=q.target[1]-y;
  const r2=dx*dx+dy*dy;
  if(r2<.0015)break;
  const k=2*(-Math.sin(heading)*dx+Math.cos(heading)*dy)/r2;
  out.push({at,aim:q.target,k,heading});
  const ds=Math.min(.015,Math.sqrt(r2)*.21);
  x+=ds*Math.cos(heading);y+=ds*Math.sin(heading);heading+=k*ds;
 }
 return out;
}
add('Waypoint following with pure pursuit',[
 P('Lookahead radius',.13,.67,.01,.27,'m'),P('Starting lateral offset',-.12,.12,.01,.08,'m'),
 P('Drive progress',0,100,1,40,'%'),select('Show alternate path',['Hide','Compare longer lookahead'],1)
],String.raw`\kappa=2y_{\rm target}/\|p_{\rm target}-p_{\rm robot}\|^2`,
 'Move the lookahead radius and scrub the drive around the corner. The algorithm seeks the path’s forward intersection with the lookahead circle. A longer lookahead can cut the corner, so compare the requested route with the observed track.',
 ([look,offset,probe,compare],t):Frame=>{
  const run=pursue(look,offset),alternate=compare?pursue(Math.min(.85,look+.22),offset):[];
  const i=Math.min(run.length-1,Math.round((probe/100+t/12)*(run.length-1))),{at,aim,k,heading}=run[i];
  const h=rail('lookahead radius',0,look,.13,.67,-.83),project=([x,y]:Point):Point=>[x*.92,y*.84+.04];
  const radius=Math.abs(k)>1e-5?1/Math.abs(k):0;
  const lookCircle=path(64,u=>project([at[0]+look*Math.cos(u*tau),at[1]+look*Math.sin(u*tau)]));
  return {lines:[L(waypoints.map(project),muted,4),...(compare?[L(alternate.map(p=>project(p.at)),violet,2)]:[]),L(run.map(p=>project(p.at)),cyan,3),
   L(lookCircle,slate,1.3),L([project(at),project(aim)],gold,1.9),
   ...arrow(project(at),project([at[0]+.17*Math.cos(heading),at[1]+.17*Math.sin(heading)]),cyan),trace(h)],
   dots:[...waypoints.map(p=>D(...project(p),4,muted)),D(...project(at),6,cyan),D(...project(aim),6,gold),D(...h.at,5,gold),
    caption(-.81,.85,'Track and pursuit path'),caption(-.81,.72,'Gold · current lookahead',gold)],
   handles:[h],metrics:[M('Commanded curvature',k,'m⁻¹'),M('Distance to target',Math.hypot(aim[0]-at[0],aim[1]-at[1]),'m'),
    ['Turn radius',radius?M('',radius,'m')[1]:'Straight']],
   data:[{label:'Robot trajectory x and y (m)',points:run.map(p=>p.at)},{label:'Curvature by path step',points:run.map((p,i)=>[i,p.k])}]};
 });
