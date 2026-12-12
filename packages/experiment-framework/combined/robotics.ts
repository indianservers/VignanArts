import { astar } from '../../numerical-engine';
import { circle,curve,tau } from '../../geometry-engine';
import { D,L,M,P,S,cyan,gold,lab,model,pink,rad,response,select,violet,white,type Bank,type Point } from './tools';

export function forward(lengths:number[],joints:number[]){
 let x=0,y=0,a=0;
 const points:Point[]=[[0,0]];
 for(let i=0;i<lengths.length;i++){a+=joints[i];x+=lengths[i]*Math.cos(a);y+=lengths[i]*Math.sin(a);points.push([x,y]);}
 return points;
}
export function inverseCCD(lengths:number[],target:Point,limit:number){
 const q=lengths.map<number>((_,i)=>i===0?.23:i%2?-.57:.4);
 for(let n=0;n<70;n++){
   for(let k=q.length-1;k>=0;k--){
     const points=forward(lengths,q),a=points[k],end=points.at(-1)!;
     const vx=end[0]-a[0],vy=end[1]-a[1],tx=target[0]-a[0],ty=target[1]-a[1];
     q[k]=Math.max(-limit,Math.min(limit,q[k]+Math.atan2(vx*ty-vy*tx,vx*tx+vy*ty)));
   }
   const [x,y]=forward(lengths,q).at(-1)!;if(Math.hypot(x-target[0],y-target[1])<1e-5)break;
 }
 return q;
}
const link=(name:string,value:number)=>P(name,.14,.75,.01,value,'m');
const xTarget=P('Target x',-.9,.9,.01,.60,'m'),yTarget=P('Target y',-.9,.9,.01,.39,'m');
export const robotBuilder=model([select('Links',['Two links','Three links','Four links'],1),link('First link',.51),link('Second link',.41),link('Third link',.28),link('Fourth link',.22),P('Joint angle limit',15,180,1,140,'°'),xTarget,yTarget],
 '\\mathbf p_k=\\sum_{i\\leq k} L_i(\\cos\\Theta_i,\\sin\\Theta_i)',
 'Cyclic coordinate descent solves a planar chain with symmetric joint limits. A nonzero residual indicates unreachable geometry or a local solution. The reach circle is a length bound, not a collision guarantee.',
 ([count,a,b,c,d,l,x,y],t,points)=>{
   const lengths=[a,b,c,d].slice(0,count+2),reach=lengths.reduce((s,l)=>s+l,0),scale=.82/Math.max(1,reach);
   if(points.length){const p=points.at(-1)!;x=(p[0]-.5)*2.25/scale;y=(.5-p[1])*2.25/scale;}
   const target:Point=[x,y],angles=inverseCCD(lengths,target,l*rad),phase=Math.min(1,t*2+.25);
   const joints=forward(lengths,angles.map(q=>q*phase)),end=joints.at(-1)!,answer=forward(lengths,angles).at(-1)!;
   const project=([x,y]:Point):Point=>[scale*x,scale*y];
   return {lines:[L(circle(0,0,reach*scale),violet,1),L(joints.map(project),cyan,7)],dots:[...joints.map(p=>D(...project(p),7,white)),D(...project(target),6,pink,'Target')],metrics:[M('Endpoint x',end[0],'m'),M('Endpoint y',end[1],'m'),M('IK residual',Math.hypot(answer[0]-x,answer[1]-y),'m'),...angles.map((q,i)=>M('Joint '+(i+1),q/rad,'°'))],data:[{label:'Solved joint angles (degrees)',points:angles.map((q,i)=>[i+1,q/rad])}]};
 });
export function drive(left:number,right:number,track:number,time:number){
 const v=(left+right)/2,w=(right-left)/track;
 return Math.abs(w)<1e-8?[v*time,0,0] as const:[v*Math.sin(w*time)/w,v*(1-Math.cos(w*time))/w,w*time] as const;
}
const drives=[P('Left wheel linear speed',-.8,.8,.01,.28,'m/s'),P('Right wheel linear speed',-.8,.8,.01,.51,'m/s'),P('Track width',.15,.8,.01,.43,'m')];
const robotics:Bank={};
const add=(n:string,m:Parameters<typeof lab>[2])=>lab(robotics,n,m);
for(const n of ['Differential Drive','Wheel odometry drift','Wheel and gyro calibration']){
 const drift=n!=='Differential Drive';
 add(n,model([...drives,...(drift?[P('Right encoder scale bias',-.25,.25,.01,.09)]:[])],'v=(v_R+v_L)/2,\\quad\\omega=(v_R-v_L)/b',
   'Ideal planar differential drive under constant wheel speed. The estimated path uses the selected encoder scale and ignores wheel slip.',
 ([left,right,b,bias=0],t)=>{
  const at=(s:number,r:number):Point=>{const [x,y]=drive(left,r,b,s);return [x/4-.1,y/4];};
  const [x,y,yaw]=drive(left,right,b,t%6),estimate=drive(left,right*(1+bias),b,t%6);
  return {lines:[L(curve(120,u=>at(u*6,right)),cyan),...(drift?[L(curve(120,u=>at(u*6,right*(1+bias))),pink)]:[])],dots:[D(...at(t%6,right),9,gold,'Vehicle')],metrics:[M('Heading',yaw/rad,'°'),M('Position x',x,'m'),M('Position y',y,'m'),...(drift?[M('Estimated position error',Math.hypot(estimate[0]-x,estimate[1]-y),'m')]:[])],data:[S('Heading (deg) vs time (s)',6,s=>drive(left,right,b,s)[2]/rad)]};
 }));
}
add('Three-link redundant arm',robotBuilder);
add('Reachability under joint limits',robotBuilder);
add('Differential inverse kinematics',model([link('First link',.5),link('Second link',.38),P('First angle',-160,160,1,30,'°'),P('Second angle',-160,160,1,-60,'°'),P('Desired x velocity',-.7,.7,.01,.27,'m/s'),P('Desired y velocity',-.7,.7,.01,.18,'m/s')],
 '\\dot{\\mathbf p}=J\\dot{\\mathbf q}',
 'Analytic joint rates from the local two-joint Jacobian. The singularity threshold suppresses unstable inversion near collinear links.',
 ([a,b,q1,q2,vx,vy])=>{
  const x=q1*rad,y=q2*rad,z=x+y,j11=-a*Math.sin(x)-b*Math.sin(z),j12=-b*Math.sin(z),j21=a*Math.cos(x)+b*Math.cos(z),j22=b*Math.cos(z),det=j11*j22-j12*j21;
  return {lines:[L(forward([a,b],[x,y]),cyan,6)],dots:forward([a,b],[x,y]).map(p=>D(...p,7)),metrics:[M('Jacobian determinant',det),...(Math.abs(det)>1e-4?[M('Joint 1 rate',(j22*vx-j12*vy)/det,'rad/s'),M('Joint 2 rate',(j11*vy-j21*vx)/det,'rad/s')]:[['Solution','Near singular'] as [string,string]])]};
 }));
add('Jacobian velocity mapping',model([link('First link',.5),link('Second link',.38),P('First angle',-160,160,1,30,'°'),P('Second angle',-160,160,1,-60,'°'),P('Joint one rate',-2,2,.05,.6,'rad/s'),P('Joint two rate',-2,2,.05,-.8,'rad/s')],
 '\\dot{\\mathbf p}=J\\dot{\\mathbf q}','Exact differentiation of a planar two-link chain. Link compliance is omitted.',
 ([a,b,q1,q2,u,v])=>{const x=q1*rad,y=(q1+q2)*rad,pts=forward([a,b],[x,q2*rad]),[p,q]=pts.at(-1)!;
 const vx=-a*Math.sin(x)*u-b*Math.sin(y)*(u+v),vy=a*Math.cos(x)*u+b*Math.cos(y)*(u+v);
 return {lines:[L(pts,cyan,6),L([[p,q],[p+.3*vx,q+.3*vy]],pink,3)],dots:pts.map(q=>D(...q)),metrics:[M('Endpoint x velocity',vx,'m/s'),M('Endpoint y velocity',vy,'m/s')]};}));
export function searchGrid(n:number,start:number,goal:number,blocked:Set<number>,kind:number){
 if(kind===0)return astar(n,start,goal,blocked);
 const queue=[start],seen=new Set([start]),previous=new Map<number,number>();
 while(queue.length){
  const p=kind===2?queue.pop()!:queue.shift()!;
  if(p===goal){
    const path=[p];while(path[0]!==start)path.unshift(previous.get(path[0])!);return path;
  }
  const x=p%n,y=Math.floor(p/n);
  for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
    const a=x+dx,b=y+dy,c=a+n*b;
    if(a<0||b<0||a>=n||b>=n||blocked.has(c)||seen.has(c))continue;
    seen.add(c);previous.set(c,p);queue.push(c);
  }
 }
 return [];
}
for(const [name,kind] of [['Breadth-first maze planning',1],['Dijkstra navigation cost',1],['Path-planning comparison',0]] as const){
 add(name,model([select('Search algorithm',['A*','Breadth first / unit-cost Dijkstra','Depth first'],kind),P('Wall gap row',0,9,1,4),P('Goal row',0,9,1,8)],
 'f(n)=g(n)+h(n)','Four-neighbor grid with unit moves. Equal-cost Dijkstra reduces to breadth-first search. Depth first does not guarantee a shortest route.',
 ([algorithm,gap,row],time,points)=>{
  const n=10,blocked=new Set(Array.from({length:n},(_,i)=>i*n+5).filter((_,i)=>i!==gap)),start=10,goal=row*n+9;
  for(const p of points){const x=Math.min(9,Math.floor(p[0]*10)),y=Math.min(9,Math.floor(p[1]*10));if(x+y*n!==start&&x+y*n!==goal)blocked.add(x+y*n);}
  const route=searchGrid(n,start,goal,blocked,algorithm);
  const p=(i:number):Point=>[-.81+(i%n)*.18,.81-Math.floor(i/n)*.18];
  const cols=Array.from({length:11},(_,i)=>-.9+i*.18);
  const lines=[...cols.flatMap(n=>[L([[n,-.9],[n,.9]],violet,1),L([[-.9,n],[.9,n]],violet,1)]),...(route.length?[L(route.map(p),cyan,4)]:[])];
  return {lines,dots:[...Array.from(blocked,i=>D(...p(i),7,pink)),D(...p(start),6,white,'Start'),D(...p(goal),7,gold,'Goal'),...(route.length?[D(...p(route[Math.min(route.length-1,Math.floor(time*5))]),5,cyan)]:[])],metrics:[['Result',route.length?'Route found':'No route'],M('Steps',Math.max(0,route.length-1)),M('Blocked cells',blocked.size)]};
 }));
}
export function raycast(origin:Point,dir:Point,center:Point,radius:number){
 const dx=origin[0]-center[0],dy=origin[1]-center[1],k=dx*dir[0]+dy*dir[1],c=dx*dx+dy*dy-radius*radius,discriminant=k*k-c;
 if(discriminant<0)return null;
 const roots=[-k-Math.sqrt(discriminant),-k+Math.sqrt(discriminant)];
 return roots.find(d=>d>0)??null;
}
add('Planar LiDAR scan geometry',model([P('Obstacle x',.14,.72,.01,.52),P('Obstacle y',-.45,.52,.01,.12),P('Obstacle radius',.08,.31,.01,.22),P('Ray count',12,96,4,44)],
 '\\|\\mathbf o+t\\mathbf d-\\mathbf c\\|^2=r^2','Ideal geometric rays intersect a circular obstacle. No actual sensor signal, reflectivity or ranging noise is simulated.',
 ([x,y,r,n])=>{
  const origin:Point=[-.52,0],center:Point=[x,y],hits:number[]=[];
  const lines=[L(circle(x,y,r),pink,3)];
  for(let i=0;i<n;i++){const a=-1.15+2.3*i/(n-1),dir:Point=[Math.cos(a),Math.sin(a)],d=raycast(origin,dir,center,r);if(d!==null)hits.push(d);lines.push(L([origin,[origin[0]+dir[0]*(d??1.52),dir[1]*(d??1.52)]],d===null?'#5d6383':cyan,1));}
  return {lines,dots:[D(...origin,8,gold,'Sensor')],metrics:[M('Hits',hits.length),['Nearest hit',hits.length?Math.min(...hits).toFixed(3)+' scene units':'None']]};
 }));
add('Ultrasonic time of flight',response([P('Target distance',.1,5,.05,1.6,'m'),P('Air temperature',-5,38,1,23,'°C')],'t=2d/c','Straight-path ideal echo. Sound speed uses the near-room-temperature dry-air approximation.','m','Round-trip echo time','ms',([,t],d)=>2000*d/(331.3+.606*t)));
add('Stereo depth triangulation',response([P('Disparity',1,100,1,23,'px'),P('Focal length',120,1200,5,650,'px'),P('Baseline',.04,.5,.01,.14,'m')],'Z=fb/d','Ideal rectified pinhole stereo pair. Small disparities amplify measurement noise.','px','Depth','m',([,f,b],d)=>f*b/d));
add('Suction cup holding load',response([P('Cup radius',5,80,1,26,'mm'),P('Pressure difference',5,85,1,46,'kPa')],'F=\\Delta P\\pi r^2','Static pressure-area force for an ideal sealed cup. No load or safety rating is implied.','mm','Ideal holding force','N',([,p],r)=>p*.001*Math.PI*r*r));
add('PID Control',model([P('Proportional gain',0,10,.1,4),P('Integral gain',0,5,.1,1),P('Derivative gain',0,4,.1,.8),P('Target position',.2,2,.05,1,'m')],
 'u=K_p(r-x)+K_i\\int(r-x)dt-K_d\\dot x','Dimensionless unit-mass damped plant. Bounded drive and bounded integral limit windup. Fixed-step semi-implicit integration shows one finite response.',
 ([kp,ki,kd,r],time)=>{
  let x=0,v=0,integ=0;
  const data:Point[]=[];
  for(let i=0;i<=600;i++){
    const err=r-x;integ=Math.max(-3,Math.min(3,integ+.01*err));
    const u=Math.max(-8,Math.min(8,kp*err+ki*integ-kd*v));v+=.01*(u-.8*v);x+=.01*v;
    if(i%5===0)data.push([i*.01,x]);
  }
  const current=data[Math.min(data.length-1,Math.floor(time*20))][1];
  return {lines:[L([[-.9,-.3],[.9,-.3]],white),L([[.7,-.55],[.7,.45]],pink)],dots:[D(Math.max(-.83,Math.min(.83,-.7+1.4*current/r)),-.2,11,cyan)],metrics:[M('Position',current,'m'),M('Tracking error',r-current,'m')],data:[{label:'Closed-loop position (m) vs time (s)',points:data}]};
 }));
add('Conveyor pick timing',response([P('Belt velocity',.1,2,.02,.5,'m/s'),P('Sensor-to-pick distance',.1,2,.05,.8,'m'),P('Controller delay',0,.3,.01,.05,'s')],'t_c=d/v-t_d','Constant belt velocity. Negative lead time indicates that the selected controller delay already exceeds the available travel time.','m/s','Command lead time','s',([,d,l],v)=>d/v-l));
export const gantry=model([P('From file',1,8,1,2),P('From rank',1,8,1,1),P('To file',1,8,1,3),P('To rank',1,8,1,3),P('Axis speed',.08,.7,.01,.25,'m/s'),P('Lift height',.025,.15,.005,.06,'m')],
 '\\mathbf p(t)=[x(t),y(t),z(t)]','A virtual four-finger chessboard gantry follows a lift–translate–lower sequence for a selected square pair. It models the transport mechanism, with move legality and collision checking outside scope.',
 ([a,b,c,d,s,h],t)=>{
  const xy=(f:number,r:number):Point=>[(f-4.5)*.20,(r-4.5)*.20],start=xy(a,b),end=xy(c,d),length=Math.hypot(c-a,d-b)*.047,up=h/s,travel=length/s,total=2*up+travel+.3,time=t%total;
  const u=travel>0?Math.max(0,Math.min(1,(time-up)/travel)):time>up?1:0;
  const height=Math.max(0,time<up?time*s:time<up+travel?h:h-(time-up-travel)*s);
  const x=start[0]+u*(end[0]-start[0]),y=start[1]+u*(end[1]-start[1]);
  const lines=Array.from({length:9},(_,i)=>-.8+i*.2).flatMap(v=>[L([[v,-.8],[v,.8]],violet),L([[-.8,v],[.8,v]],violet)]);
  lines.push(L([start,end],gold,2),L([[-.86,y],[.86,y]],cyan,3));
  const fingers=Array.from({length:4},(_,i)=>i*tau/4).map(q=>L([[x+.075*Math.cos(q),y+.075*Math.sin(q)],[x+.042*Math.cos(q),y+.042*Math.sin(q)]],pink,4));
  return {lines:[...lines,...fingers],dots:[D(x,y,5,white,'Gripper')],metrics:[M('X carriage',(a-1+u*(c-a))*.047,'m'),M('Y carriage',(b-1+u*(d-b))*.047,'m'),M('Z lift',height,'m'),M('Cycle duration',total,'s')],data:[S('Transport fraction',total,v=>travel>0?Math.max(0,Math.min(1,(v-up)/travel)):Number(v>up))]};
 });
add('Cartesian gantry axes',gantry);
export { robotics };
