import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from './tools';

export const roboticsNextMechanics:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(roboticsNextMechanics,name,model(...args));
const slate='#6d7b9d', panel='#1e2942', deep='#121a30', green='#72e2b7', coral='#ff9d8b';
const tau=2*Math.PI;
const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x));
const samples=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const poly=(points:Point[],fill:string,color=fill,width=1)=>({...L([...points,points[0]],color,width),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const circle=(x:number,y:number,r:number)=>samples(48,u=>[x+r*Math.cos(u*tau),y+r*Math.sin(u*tau)]);
const cap=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const dist=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const add3=(a:XYZ,b:XYZ):XYZ=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const scale3=(a:XYZ,s:number):XYZ=>[a[0]*s,a[1]*s,a[2]*s];
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.83)=>{
 const at=(v:number):Point=>[-.73+1.46*(v-min)/(max-min),y];
 return {label,parameter,at:at(value),min:at(min),max:at(max)};
};
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],slate,1.5);
const knob=(h:ReturnType<typeof rail>,color=gold)=>D(...h.at,5,color);

const tagBits=['00000000','00111010','01010000','01001010','01110100','00100110','01101000','00000000'];
const tagPattern=tagBits.map(row=>Array.from(row,cell=>cell==='1'));
const halfTag=.27;
const tagCorners:Point[]=[[-halfTag,halfTag],[halfTag,halfTag],[halfTag,-halfTag],[-halfTag,-halfTag]];
const imageOf=([x,y,z]:XYZ):Point=>[x/z,y/z];
export function aprilTagPose([depth,yaw,pitch,lateral]:number[]){
 const y=yaw*rad,p=pitch*rad,center:XYZ=[lateral,0,depth];
 const ex:XYZ=[Math.cos(y),0,-Math.sin(y)];
 const ey:XYZ=[Math.sin(y)*Math.sin(p),Math.cos(p),Math.cos(y)*Math.sin(p)];
 const world=([u,v]:Point):XYZ=>add3(center,add3(scale3(ex,u),scale3(ey,v)));
 const corners=tagCorners.map(world);
 return {corners,center,projected:corners.map(imageOf),pattern:tagPattern,world,ex,ey};
}

function solve(matrix:number[][]){
 for(let i=0;i<matrix.length;i++){
  let pivot=i;
  for(let j=i+1;j<matrix.length;j++)if(Math.abs(matrix[j][i])>Math.abs(matrix[pivot][i]))pivot=j;
  [matrix[i],matrix[pivot]]=[matrix[pivot],matrix[i]];
  const row=matrix[i], divisor=row[i];
  for(let k=i;k<row.length;k++)row[k]/=divisor;
  for(let j=0;j<matrix.length;j++){
   if(j===i)continue;
   const other=matrix[j], coefficient=other[i];
   for(let k=i;k<other.length;k++)other[k]-=row[k]*coefficient;
  }
 }
 return matrix.map(row=>row.at(-1)!);
}

export function reconstructTag(projected:Point[]){
 const m=tagCorners.flatMap(([x,y],i)=>{
  const [u,v]=projected[i];
  return [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]];
 });
 const [a,b,c,d,e,f,g,h]=solve(m);
 const depth=2/(Math.hypot(a,d,g)+Math.hypot(b,e,h));
 return {center:[c*depth,f*depth,depth] as XYZ,
  yaw:Math.atan2(-g,a)/rad,pitch:Math.atan2(Math.hypot(b,h),e)/rad*Math.sign(-g*b+a*h)};
}

add('AprilTag pose geometry',[
 P('Tag depth',1.12,3.40,.01,1.56,'m'),P('Tag yaw',-52,52,1,32,'°'),P('Tag pitch',-38,38,1,-19,'°'),
 P('Lateral position',-.34,.34,.01,.11,'m'),select('Corner display',['Image and rays','Image only'])
],String.raw`\lambda\begin{bmatrix}u\\v\\1\end{bmatrix}=K\begin{bmatrix}\mathbf r_1&\mathbf r_2&\mathbf t\end{bmatrix}\begin{bmatrix}X\\Y\\1\end{bmatrix}`,
 'Move the synthetic square fiducial away from the calibrated camera or tilt it. Its apparent size and four image corners change together. The diagram shows the rays and the inspector recovers translation and orientation from their planar homography. This uses an illustrative pattern and ideal corners, without performing camera detection or decoding.',
 ([depth,yaw,pitch,lateral,imageOnly])=>{
  const {corners,projected,pattern,world}=aprilTagPose([depth,yaw,pitch,lateral]), recovered=reconstructTag(projected);
  const camera=([-0.82,-.06] as Point);
  const axo=([x,y,z]:XYZ):Point=>[camera[0]+.20*z+.15*x,camera[1]+.104*z+.46*y-.10*x];
  const cameraImage=([u,v]:Point):Point=>[(imageOnly?0:.49)+u*(imageOnly?1.12:.65),.03+1.17*v];
  const square=projected.map(cameraImage),uOffset=imageOnly?-.66:.10,w=imageOnly?1.32:.78;
  const marker=pattern.flatMap((row,i)=>row.map((light,j)=>{
   const k=2*halfTag/8,u=-halfTag+j*k,v=halfTag-i*k;
   const corners:Point[]=[[u,v],[u+k,v],[u+k,v-k],[u,v-k]];
   return poly(corners.map(p=>cameraImage(imageOf(world(p)))),light?'#ecf0fc':'#0c1220');
  }));
  const probe=rail('tag depth',0,depth,1.12,3.40);
  return {lines:[box(uOffset,-.61,w,1.21,panel,'#465372'),
    ...(imageOnly?[]:[poly(corners.map(axo),'#495274',cyan,2),...corners.map(p=>L([camera,axo(p)],gold,1.2))]),
    ...marker,L([...square,square[0]],cyan,2.2),track(probe)],
   dots:[...(imageOnly?[]:[D(...camera,5,gold),cap(-.80,.79,'Corner sightlines',gold)]),
    cap(imageOnly?-.62:.15,.79,'Normalized camera image',cyan),...square.map(p=>D(...p,3,gold)),knob(probe)],
   handles:[probe],metrics:[M('Recovered depth',recovered.center[2],'m'),M('Recovered lateral offset',recovered.center[0],'m'),
    M('Recovered yaw',recovered.yaw,'°'),M('Recovered pitch',recovered.pitch,'°')],
   data:[{label:'Detected corner coordinates (normalized u, v)',points:projected}]};
 });

export function softFinger(s:number,k:number):Point{
 return k===0?[0,-s]:[(1-Math.cos(k*s))/k,-Math.sin(k*s)/k];
}
add('Soft gripper curvature',[
 P('Chamber pressure',0,90,1,49,'kPa'),P('Finger compliance',.45,1.60,.01,1,'×'),P('Object diameter',.16,.50,.01,.36,'m')
],String.raw`x(s)=\frac{1-\cos(\kappa s)}{\kappa},\quad y(s)=-\frac{\sin(\kappa s)}{\kappa}`,
 'Inflate the matching chambers and watch two silicone fingers bow toward the object. Pressure and compliance set the curvature in this constant-curvature model. The colored tips mark the free-space geometry. A negative clearance flags overlap and where a real finger would start to deform around the object.',
 ([pressure,compliance,diameter])=>{
  const k=pressure*.027*compliance,len=.68,r=diameter/2;
  const finger=(side:number,u:number,offset=0):Point=>{
   const s=len*u,[x,y]=softFinger(s,k);
   return [side*(.49-x+offset*Math.cos(k*s)),.52+y+offset*Math.sin(k*s)];
  };
  const probe=rail('chamber pressure',0,pressure,0,90);
  const center:Point=[0,.04],pts=samples(40,u=>finger(1,u));
  const clearance=Math.min(...pts.map(p=>dist(p,center)-r-.045));
  const tip=pts.at(-1)!;
  return {lines:[box(-.65,.52,1.30,.14,panel,slate),poly(circle(...center,r),'#53455d',coral,2),
    ...[-1,1].flatMap(side=>[
     poly([...samples(44,u=>finger(side,u,.048)),...samples(44,u=>finger(side,1-u,-.048))],side===1?'#376489':'#554675',side===1?cyan:violet,2),
     L(samples(44,u=>finger(side,u)),white,1.1),
     ...Array.from({length:10},(_,i)=>L([finger(side,(i+1)/11,-.035),finger(side,(i+1)/11,.035)],slate,1))
    ]),track(probe)],
   dots:[cap(-.67,.74,'Inflatable fingers'),D(...tip,5,clearance<0?coral:green),D(-tip[0],tip[1],5,clearance<0?coral:green),knob(probe)],
   handles:[probe],metrics:[M('Curvature',k,'m⁻¹'),M('Tip separation',2*Math.abs(tip[0]),'m'),M('Signed surface clearance',clearance,'m')],
   data:[{label:'Right finger centerline (m)',points:pts}]};
 });

export function dhChain([q1,q2,q3,twist]:number[]){
 const frames=[{origin:[0,0,0] as XYZ,x:[1,0,0] as XYZ,y:[0,1,0] as XYZ,z:[0,0,1] as XYZ}];
 const rows=[[q1,.26,.25,twist],[q2,0,.61,0],[q3,0,.42,0]];
 for(const [degrees,d,a,alpha] of rows){
  const p=frames.at(-1)!,c=Math.cos(degrees*rad),s=Math.sin(degrees*rad);
  const x=add3(scale3(p.x,c),scale3(p.y,s)),yp=add3(scale3(p.x,-s),scale3(p.y,c));
  const y=add3(scale3(yp,Math.cos(alpha*rad)),scale3(p.z,Math.sin(alpha*rad)));
  const z=add3(scale3(yp,-Math.sin(alpha*rad)),scale3(p.z,Math.cos(alpha*rad)));
  frames.push({origin:add3(p.origin,add3(scale3(p.z,d),scale3(x,a))),x,y,z});
 }
 return frames;
}
add('Denavit–Hartenberg chain',[
 P('Base angle',-155,155,1,29,'°'),P('Shoulder angle',-135,135,1,34,'°'),P('Elbow angle',-150,150,1,-52,'°'),
 P('First link twist',0,90,1,90,'°'),select('Frame display',['All frames','End frame only'])
],String.raw`{}^{i-1}T_i=R_z(\theta_i)T_z(d_i)T_x(a_i)R_x(\alpha_i)`,
 'Rotate the shoulder and reduce the first link twist to zero. Each Denavit–Hartenberg row rotates and translates a local frame, producing the next joint origin and axes. The end frame in cyan, gold, and coral makes the accumulated orientation visible. At zero twist the latter links move in parallel to the base plane.',
 ([q1,q2,q3,twist,onlyEnd])=>{
  const frames=dhChain([q1,q2,q3,twist]);
  const tip=frames[3].origin;
  const iso=([x,y,z]:XYZ):Point=>[.47*(x-.67*y),-.25+.52*z+.14*(x+y)];
  const links=frames.map(f=>iso(f.origin));
  const shown=onlyEnd?[frames[3]]:frames;
  const control=rail('shoulder angle',1,q2,-135,135);
  return {lines:[...[-1,-.5,0,.5,1].flatMap(v=>[
    L([iso([v,-1,0]),iso([v,1,0])],'#394665',1),L([iso([-1,v,0]),iso([1,v,0])],'#394665',1)]),
    L(links,'#393957',14),L(links,violet,8),
    ...shown.flatMap(f=>[f.x,f.y,f.z].flatMap((axis,i)=>arrow(iso(f.origin),iso(add3(f.origin,scale3(axis,.25))),[cyan,gold,coral][i]))),
    track(control)],
   dots:[cap(-.77,.80,'Local axes follow each joint'),...links.map((p,i)=>D(...p,i===0?8:6,i===3?green:white)),knob(control)],
   handles:[control],metrics:[M('Tool X',tip[0],'m'),M('Tool Y',tip[1],'m'),M('Tool Z',tip[2],'m')],
   data:[{label:'Frame origins X and Y (m)',points:frames.map(f=>[f.origin[0],f.origin[1]])},{label:'Origin height by frame index (m)',points:frames.map((f,i)=>[i,f.origin[2]])}]};
 });

export function trackPosition(left:number,right:number,t:number):Point{
 const v=(left+right)/2,w=(right-left)/.72;
 if(Math.abs(w)<1e-10)return [v*t,0];
 return [v*Math.sin(w*t)/w,v*(1-Math.cos(w*t))/w];
}
add('Tracked slip steering',[
 P('Right track command',-.50,1.20,.01,.83,'m/s'),P('Left track command',-.50,1.20,.01,.44,'m/s'),
 P('Right track slip',0,.75,.01,.33),P('Left track slip',0,.75,.01,.04),P('Travel time',.25,3,.05,2.25,'s')
],String.raw`v_i=(1-s_i)v_{i,\mathrm{cmd}},\qquad\omega=(v_R-v_L)/b`,
 'Command the two tracks and drag the right-side slip control. The dashed violet reference assumes all track motion reaches the ground. The cyan trace uses effective tread speeds reduced by side-specific slip. Watch the turn tighten, straighten, or reverse as the outer track loses traction.',
 ([right,left,rs,ls,time])=>{
  const vl=left*(1-ls),vr=right*(1-rs),g=(p:Point):Point=>[-.59+p[0]*.34,-.15+p[1]*.46];
  const actual=samples(70,u=>trackPosition(vl,vr,time*u)),ideal=samples(70,u=>trackPosition(left,right,time*u));
  const path=actual.map(g),reference=ideal.map(g),end=actual.at(-1)!;
  const yaw=(vr-vl)*time/.72,c=Math.cos(yaw),s=Math.sin(yaw);
  const body=(x:number,y:number):Point=>g([end[0]+x*c-y*s,end[1]+x*s+y*c]);
  const tread=(y:number,color:string)=>poly([body(-.22,y-.075),body(.22,y-.075),body(.22,y+.075),body(-.22,y+.075)],color,white);
  const drag=rail('right track slip',2,rs,0,.75);
  return {lines:[box(-.90,-.62,1.78,1.27,deep,panel),
   ...reference.slice(1).flatMap((p,i)=>i%5<3?[L([reference[i],p],violet,2)]:[]),L(path,cyan,3.5),
   tread(-.17,gold),tread(.17,green),L([body(-.13,0),body(.25,0)],white,4),track(drag)],
   dots:[cap(-.82,.79,'Effective ground path',cyan),cap(-.12,.79,'No-slip reference',violet),D(...path[0],4,white),knob(drag)],
   handles:[drag],metrics:[M('Left ground speed',vl,'m/s'),M('Right ground speed',vr,'m/s'),M('Yaw rate',(vr-vl)/.72/rad,'°/s'),M('Heading difference',((vr-vl)-(right-left))*time/.72/rad,'°')],
   data:[{label:'Actual ground trajectory (m)',points:actual},{label:'No-slip ground trajectory (m)',points:ideal}]};
 });

type Rect={x0:number;x1:number;y0:number;y1:number};
type Edge={a:number;b:number;weight:number};
const inside=([x,y]:Point,b:Rect)=>x>b.x0&&x<b.x1&&y>b.y0&&y<b.y1;
function interiorBetween(a:Point,b:Point,r:Rect){
 let from=0,to=1;
 const bounds:[[number,number],[number,number]]=[[r.x0,r.x1],[r.y0,r.y1]];
 for(const axis of [0,1] as const){
  const delta=b[axis]-a[axis],[low,high]=bounds[axis];
  if(Math.abs(delta)<1e-10){
   if(a[axis]<=low||a[axis]>=high)return false;
  }else{
   const t0=(low-a[axis])/delta,t1=(high-a[axis])/delta;
   from=Math.max(from,Math.min(t0,t1));
   to=Math.min(to,Math.max(t0,t1));
  }
 }
 return to-from>1e-8;
}
const clear=(a:Point,b:Point,obstacles:Rect[])=>!obstacles.some(r=>interiorBetween(a,b,r));
function shortest(nodes:Point[],edges:Edge[],start=0,goal=1){
 const distance=nodes.map(()=>Infinity),predecessor=nodes.map(()=>-1),seen=nodes.map(()=>false);
 const outgoing=nodes.map(()=>[] as [number,number][]);
 for(const {a,b,weight} of edges){outgoing[a].push([b,weight]);outgoing[b].push([a,weight]);}
 distance[start]=0;
 for(let i=0;i<nodes.length;i++){
  const here=distance.reduce((best,d,j)=>!seen[j]&&(best<0||d<distance[best])?j:best,-1);
  if(here<0||!Number.isFinite(distance[here])||here===goal)break;
  seen[here]=true;
  for(const [next,length] of outgoing[here]){
   const cost=distance[here]+length;
   if(cost<distance[next]){distance[next]=cost;predecessor[next]=here;}
  }
 }
 const path:number[]=[];
 if(Number.isFinite(distance[goal]))for(let i=goal;i>=0;i=predecessor[i])path.unshift(i);
 return {path,cost:distance[goal]};
}
const edgesOf=(points:Point[],accept:(a:Point,b:Point)=>boolean)=>points.flatMap((a,i)=>
 points.slice(i+1).flatMap((b,j)=>accept(a,b)?[{a:i,b:i+j+1,weight:dist(a,b)}]:[]));
const obstacle=(b:Rect,fill='#343652')=>box(b.x0,b.y0,b.x1-b.x0,b.y1-b.y0,fill,slate);
function seedRandom(seed:number){
 let state=seed>>>0;
 return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};
}
add('Probabilistic roadmap',[
 P('Sample budget',8,94,1,46),P('Connection radius',.15,.82,.01,.40),
 P('Passage width',.10,.52,.01,.24),P('Sample seed',1,40,1,5)
],String.raw`E=\{(q_i,q_j):\lVert q_i-q_j\rVert\leq r,\ \overline{q_iq_j}\subset C_{\rm free}\}`,
 'Build a roadmap through a narrow gate. Raise the sample budget until nodes land in useful places, then grow their connection radius. Only collision-free straight edges enter the graph. The highlighted route minimizes summed edge length on this particular seeded graph.',
 ([budget,radius,gap,seed])=>{
  const obstacles:Rect[]=[{x0:-.16,x1:.15,y0:-.59,y1:.09-gap/2},{x0:-.16,x1:.15,y0:.09+gap/2,y1:.64}];
  const world:Rect={x0:-.87,x1:.87,y0:-.59,y1:.64};
  const random=seedRandom(seed);
  const proposed=Array.from({length:budget},():Point=>[world.x0+random()*(world.x1-world.x0),world.y0+random()*(world.y1-world.y0)]);
  const free=proposed.filter(p=>!obstacles.some(b=>inside(p,b)));
  const nodes:Point[]=[[-.75,-.30],[.75,.42],...free];
  const edges=edgesOf(nodes,(a,b)=>dist(a,b)<=radius&&clear(a,b,obstacles));
  const {path,cost}=shortest(nodes,edges);
  const probe=rail('roadmap sample budget',0,budget,8,94);
  return {lines:[obstacle(world,deep),...obstacles.map(b=>obstacle(b)),...edges.map(({a,b})=>L([nodes[a],nodes[b]],'#4b527c',1)),
    ...(path.length?[L(path.map(i=>nodes[i]),green,4)]:[]),track(probe)],
   dots:[...free.map(p=>D(...p,2.1,cyan)),D(...nodes[0],5,gold),D(...nodes[1],5,coral),
    cap(-.81,.79,'Roadmap through the gate'),knob(probe)],
   handles:[probe],metrics:[M('Accepted samples',free.length),M('Roadmap edges',edges.length),['Route length',path.length?cost.toFixed(3):'Disconnected']],
   data:[{label:'Accepted roadmap states (x, y)',points:nodes},...(path.length?[{label:'Shortest graph route (x, y)',points:path.map(i=>nodes[i])}]:[])]};
 });

export function motorDeadband(command:number,threshold:number,compensated:boolean){
 if(command===0)return 0;
 const requested=compensated?Math.sign(command)*(threshold+(1-threshold)*Math.abs(command)):command;
 return Math.sign(requested)*Math.max(0,(Math.abs(requested)-threshold)/(1-threshold));
}
add('Motor position deadband',[
 P('Position error command',-1,1,.01,.19),P('Breakaway threshold',.04,.60,.01,.26),select('Command map',['Raw command','Inverse deadband'])
],String.raw`y=\operatorname{sgn}(u)\max(0,(|u|-b)/(1-b))`,
 'Sweep the position-error command through zero. The motor makes no normalized motion inside the breakaway range. Compare the raw map with an ideal inverse map that adds the threshold before applying a nonzero command. The inverse assumes the threshold is known and leaves little room for real friction variability.',
 ([input,threshold,compensated])=>{
  const map=([x,y]:Point):Point=>[.79*x,.08+.54*y];
  const g=(x:number)=>motorDeadband(x,threshold,Boolean(compensated));
  const points=samples(100,u=>[2*u-1,g(2*u-1)]);
  const probe=rail('position error command',0,input,-1,1,-.82);
  return {lines:[box(-.79*threshold,-.46,1.58*threshold,1.08,'#383752'),
    L([map([-1,0]),map([1,0])],slate),L([map([0,-1]),map([0,1])],slate),
    L([map([-1,-1]),map([1,1])],'#455174',1),
    L(samples(90,u=>map([2*u-1,motorDeadband(2*u-1,threshold,false)])),violet,2),
    L(points.map(map),compensated?green:violet,3),L([map([input,0]),map([input,g(input)])],gold,2),track(probe)],
   dots:[cap(-.78,.78,'Command → normalized motor motion'),D(...map([input,g(input)]),5,gold),knob(probe)],
   handles:[probe],metrics:[M('Input command',input),M('Normalized movement',g(input)),M('Raw deadband width',2*threshold)],
   data:[{label:'Selected motor response by command',points}]};
 });

const rotate=([x,y]:Point,a:number):Point=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
function pivotCalibration(sweep:number,noise:number){
 const center:Point=[.16,.22],offset:Point=[.30,-.11];
 const observations=Array.from({length:6},(_,i)=>{
  const theta=(-.5+i/5)*sweep*rad, [x,y]=rotate(offset,theta);
  return {theta,flange:[center[0]-x+noise*Math.sin(2.4*i),center[1]-y+noise*Math.cos(3.7*i)] as Point};
 });
 const mean=(f:(observation:typeof observations[number])=>number)=>observations.reduce((sum,s)=>sum+f(s),0)/observations.length;
 const px=mean(p=>p.flange[0]),py=mean(p=>p.flange[1]),mc=mean(p=>Math.cos(p.theta)),ms=mean(p=>Math.sin(p.theta));
 const design=observations.map(({theta,flange:[x,y]})=>({c:Math.cos(theta)-mc,s:Math.sin(theta)-ms,x:px-x,y:py-y}));
 const information=design.reduce((sum,{c,s})=>sum+c*c+s*s,0);
 const leastSquares:Point=[design.reduce((sum,{c,s,x,y})=>sum+c*x+s*y,0)/information,
  design.reduce((sum,{c,s,x,y})=>sum-s*x+c*y,0)/information];
 return {observations,leastSquares,center,information};
}
add('Tool center point calibration',[
 P('Guess local X offset',.08,.50,.01,.19,'m'),P('Guess local Y offset',-.31,.12,.01,-.03,'m'),
 P('Calibration sweep',25,280,5,155,'°'),P('Simulated flange error',0,.065,.001,.008,'m'),
 select('Solution',['Your guess','Least squares'])
],String.raw`\underset{\mathbf c,\mathbf d}{\arg\min}\sum_i\|\mathbf p_i+R_i\mathbf d-\mathbf c\|^2`,
 'Several flange poses touch the same physical pivot. Drag the assumed tool offset until the calculated tips converge, then compare the least-squares fit. A wider angular sweep makes the offset easier to distinguish from the unknown pivot. The calibration here uses planar poses.',
 ([x,y,sweep,noise,fit])=>{
  const {observations,leastSquares,center,information}=pivotCalibration(sweep,noise), selected:Point=fit?leastSquares:[x,y];
  const tips=observations.map(({theta,flange:[x,y]}):Point=>{
   const d=rotate(selected,theta);return [x+d[0],y+d[1]];
  });
  const centroid:Point=[tips.reduce((a,p)=>a+p[0],0)/tips.length,tips.reduce((a,p)=>a+p[1],0)/tips.length];
  const rms=Math.sqrt(tips.reduce((a,p)=>a+dist(p,centroid)**2,0)/tips.length);
  const m=([x,y]:Point):Point=>[-.08+x*1.05,.04+y*1.15];
  const probe=rail('local X offset',0,x,.08,.50);
  return {lines:[box(-.77,-.59,1.54,1.24,deep,panel),
    L(circle(...m(center),.075),slate,1),...observations.map((o,i)=>L([m(o.flange),m(tips[i])],i%2?cyan:violet,2.8)),
    ...tips.map(p=>L([m(p),m(centroid)],coral,1)),...(fit?[]:[track(probe)])],
   dots:[cap(-.72,.78,'Tool tips should meet at one pivot'),...observations.map(o=>D(...m(o.flange),4,slate)),
    ...tips.map(p=>D(...m(p),4,coral)),D(...m(centroid),6,green),...(fit?[]:[knob(probe)])],
   handles:fit?[]:[probe],metrics:[M('Estimated offset X',selected[0],'m'),M('Estimated offset Y',selected[1],'m'),
    M('RMS tip spread',rms,'m'),M('Sweep information',information)],
   data:[{label:'Reconstructed tool tip positions (m)',points:tips}]};
 });

export function bipedPressure(weight:number,transfer:number,leftToe:number,rightToe:number,spacing:number){
 const feet:Point[]=[[-spacing/2,-.14],[-spacing/2,.14],[spacing/2,-.14],[spacing/2,.14]];
 const force=[weight*(1-transfer)*(1-leftToe),weight*(1-transfer)*leftToe,weight*transfer*(1-rightToe),weight*transfer*rightToe];
 return {feet,force,center:[0,1].map(axis=>feet.reduce((sum,p,i)=>sum+p[axis]*force[i]/weight,0)) as Point};
}
add('Biped center of pressure',[
 P('Load on right foot',0,100,1,66,'%'),P('Left foot toe share',0,100,1,30,'%'),
 P('Right foot toe share',0,100,1,78,'%'),P('Stance width',.24,.72,.01,.46,'m')
],String.raw`\mathbf p_{\rm CoP}=\frac{\sum_i F_i\mathbf p_i}{\sum_i F_i}`,
 'Shift weight from heel to toe and across both feet. The force circles grow with the load on each sensor. The resulting center of pressure is their force-weighted position. With both feet loaded it can lie in the gap, even though there is no sensor at that point.',
 ([right,leftToe,rightToe,width])=>{
  const {feet,force,center}=bipedPressure(610,right/100,leftToe/100,rightToe/100,width);
  const g=([x,y]:Point):Point=>[1.55*x,2.10*y+.03];
  const [lc,rc]=[-width/2,width/2].map(x=>g([x,0])[0]);
  const sensor=feet.map(g),badge=g(center);
  const probe=rail('weight transfer',0,right,0,100);
  return {lines:[box(lc-.16,-.46,.32,1.00,'#3d4160',slate),box(rc-.16,-.46,.32,1.00,'#3d4160',slate),
    L([sensor[0],sensor[1],sensor[3],sensor[2],sensor[0]],cyan,1.5),
    ...sensor.map(p=>L([p,badge],slate,1)),L(circle(...badge,.07),gold,2.4),track(probe)],
   dots:[cap(-.76,.78,'Force-weighted support map'),...sensor.map((p,i)=>D(...p,3+10*Math.sqrt(force[i]/610),i<2?violet:green)),
    D(...badge,4,gold),knob(probe)],
   handles:[probe],metrics:[M('Total force',force.reduce((sum,f)=>sum+f,0),'N'),M('Center lateral position',center[0],'m'),
    M('Center fore–aft position',center[1],'m'),M('Right foot force',force[2]+force[3],'N')],
   data:[{label:'Force by sensor index (N)',points:force.map((f,i)=>[i,f])},{label:'Center of pressure (m)',points:[center]}]};
 });

export function velocityTracking(t:number,speed:number,gain:number,feedForward:number){
 return speed*t-(1-feedForward)*speed*(-Math.expm1(-gain*t))/gain;
}
add('Velocity feedforward',[
 P('Feedforward weight',0,1.25,.01,.70),P('Position feedback gain',.35,2.5,.05,.85,'s⁻¹'),
 P('Reference speed',.25,1.25,.01,.92,'m/s'),P('Observation time',0,4,.05,2.6,'s')
],String.raw`\dot x=k_p(r-x)+k_{ff}\dot r,\quad e_\infty=(1-k_{ff})v/k_p`,
 'Match the speed of the moving target. The violet cart moves using position feedback alone. The cyan cart adds a velocity term in advance. In this first-order model the right feedforward term removes the lag during constant-speed travel.',
 ([feed,gain,speed,probeTime],time)=>{
  const t=(probeTime+time*.75)%4.05, reference=speed*t;
  const pure=velocityTracking(t,speed,gain,0),active=velocityTracking(t,speed,gain,feed);
  const px=(x:number)=>-.78+.27*x;
  const y=[.37,.05,-.27];
  const probe=rail('feedforward weight',0,feed,0,1.25);
  return {lines:[...y.flatMap((row,i)=>[box(-.83,row-.07,1.65,.12,panel),...Array.from({length:9},(_,j)=>L([[-.79+.194*j,row-.07],[-.79+.194*j,row-.02]],slate,1)),
    box(px([reference,pure,active][i])-.035,row-.035,.075,.075,[gold,violet,cyan][i])]),
    L([[px(reference),y[0]],[px(reference),y[2]]],'#687695',1.3),track(probe)],
   dots:[cap(-.79,.64,'Same target · two controllers'),cap(-.76,.47,'Reference',gold),
    cap(-.76,.15,'Feedback only',violet),cap(-.76,-.17,'With feedforward',cyan),knob(probe)],
   handles:[probe],metrics:[M('Time',t,'s'),M('Feedback-only lag',reference-pure,'m'),M('Feedforward lag',reference-active,'m'),
    M('Predicted steady lag',(1-feed)*speed/gain,'m')],
   data:[{label:'Feedback-only lag by time (m)',points:samples(80,u=>[u*4,u*4*speed-velocityTracking(u*4,speed,gain,0)])},
    {label:'Feedforward lag by time (m)',points:samples(80,u=>[u*4,u*4*speed-velocityTracking(u*4,speed,gain,feed)])}]};
 });

export function payloadTorque(mass:number,length:number,elevation:number){
 const horizontalArm=length*Math.cos(elevation*rad);
 return 9.81*horizontalArm*(mass+.55/2);
}
add('End-effector payload torque',[
 P('Arm elevation',-35,90,1,26,'°'),P('Payload mass',.10,2.50,.01,1.20,'kg'),
 P('Shoulder-to-tip distance',.35,1.10,.01,.86,'m'),P('Static motor capacity',1,24,.1,8,'N·m')
],String.raw`\tau_g=g\cos\theta\,L(m_{\rm load}+m_{\rm link}/2)`,
 'Raise the arm and trace the horizontal lever from the shoulder to the weight’s line of action. The same mass produces less gravity torque as the arm approaches vertical. The capacity bar compares the static holding demand with the selected motor limit. The uniform link has a mass of 0.55 kg.',
 ([degrees,mass,length,capacity])=>{
  const angle=degrees*rad,torque=payloadTorque(mass,length,degrees),shoulder:Point=[-.57,-.04];
  const target:Point=[shoulder[0]+.83*length*Math.cos(angle),shoulder[1]+.61*length*Math.sin(angle)];
  const center:Point=[(shoulder[0]+target[0])/2,(shoulder[1]+target[1])/2];
  const leverY=-.55, lever:Point=[target[0],leverY];
  const strength=torque>capacity?coral:green, gauge=(x:number)=>.53+.28*x/31;
  const probe=rail('arm elevation',0,degrees,-35,90);
  return {lines:[box(-.65,-.44,.16,.41,panel,slate),L([shoulder,target],'#475577',15),L([shoulder,target],cyan,7),
    box(target[0]-.045,target[1]-.095,.09,.09,'#685275',white),
    ...arrow([target[0],target[1]-.11],[target[0],target[1]-.20-mass*.032],coral),
    ...arrow([center[0],center[1]-.02],[center[0],center[1]-.14],violet),
    L([shoulder,[shoulder[0],leverY],lever,[target[0],target[1]-.11]],slate,1.3),
    L([[shoulder[0],leverY],lever],gold,2.4),
    box(.53,-.43,.28,.08,panel),box(.53,-.43,gauge(torque)-.53,.08,strength),
    L([[gauge(capacity),-.46],[gauge(capacity),-.32]],gold,2),track(probe)],
   dots:[cap(-.73,.80,'Gravity moment about the shoulder'),cap(-.73,-.62,'Horizontal lever',gold),
    cap(.49,-.22,'Motor limit',gold),D(...shoulder,7,white),D(...target,4,white),knob(probe)],
   handles:[probe],metrics:[M('Gravity holding torque',torque,'N·m'),M('Payload lever arm',length*Math.cos(angle),'m'),
    M('Motor reserve',capacity-torque,'N·m')],
   data:[{label:'Holding torque by arm elevation (degrees, N·m)',points:samples(80,u=>[-35+125*u,payloadTorque(mass,length,-35+125*u)])}]};
 });

const strideOffsets=[[0,.5,.75,.25],[0,.5,.5,0],[0,0,.5,.5]];
const pawNames=['Front left','Front right','Hind left','Hind right'];
const cycle=(u:number)=>((u%1)+1)%1;
export function gaitContacts(phase:number,duty:number,style:number){
 return strideOffsets[style].map(p=>cycle(phase-p)<duty);
}
add('Quadruped gait duty factor',[
 P('Stance fraction',.25,.85,.01,.60),P('Cycle phase',0,1,.01,.26),
 select('Gait phase pattern',['Walk','Trot','Bound']),P('Stride frequency',.25,2,.05,.75,'Hz')
],String.raw`D=T_{\rm stance}/T,\qquad c_i=\mathbf 1[(\phi-\phi_i)\bmod 1<D]`,
 'Sweep the cycle cursor or press Play. Watch the paw map and compare the four stance bars. Duty factor is the fraction of a cycle that each foot is on the ground. Switching gait changes the phase relationship between feet, which changes how many paw contacts overlap.',
 ([duty,base,style,frequency],t)=>{
  const phase=cycle(base+t*frequency),contact=gaitContacts(phase,duty,style);
  const paws:Point[]=[[-.63,.42],[-.31,.42],[-.63,-.30],[-.31,-.30]];
  const x=(u:number)=>-.05+.80*u;
  const ys=[.45,.23,.01,-.21],probe=rail('cycle phase',1,base,0,1);
  const active=paws.filter((_,i)=>contact[i]).sort((a,b)=>Math.atan2(a[1]-.06,a[0]+.47)-Math.atan2(b[1]-.06,b[0]+.47));
  return {lines:[box(-.55,-.26,.17,.64,panel,slate),...paws.map(p=>L([p,[-.46,p[1]*.7]],slate,2)),
    ...(active.length>=3?[poly(active,'#2f605c',green,1.5)]:active.length===2?[L(active,green,2)]:[]),
    ...ys.flatMap((row,i)=>{
     const start=strideOffsets[style][i], end=start+duty;
     return [box(x(0),row-.05,.80,.09,panel),
      box(x(start),row-.05,x(Math.min(1,end))-x(start),.09,i%2?cyan:green),
      ...(end>1?[box(x(0),row-.05,x(end-1)-x(0),.09,i%2?cyan:green)]:[])];
    }),L([[x(phase),-.34],[x(phase),.5]],gold,2.1),track(probe)],
   dots:[cap(-.79,.78,'Paw contacts'),cap(-.07,.78,'One stride cycle'),...paws.map((p,i)=>D(...p,8,contact[i]?green:slate)),
    ...ys.map((row,i)=>cap(x(0),row+.07,pawNames[i],contact[i]?green:white)),knob(probe)],
   handles:[probe],metrics:[M('Feet in stance',contact.filter(Boolean).length),M('Stance time',duty/frequency,'s'),
    M('Swing time',(1-duty)/frequency,'s'),M('Phase',phase)],
   data:pawNames.map((name,i)=>({label:name+' contact by phase',points:samples(100,u=>[u,Number(gaitContacts(u,duty,style)[i])])}))};
 });

const visibilityObstacles:Rect[]=[
 {x0:-.47,x1:-.12,y0:-.52,y1:.19},{x0:.11,x1:.42,y0:-.12,y1:.60}
];
export function visibilityRoute(start:Point,goal:Point,clearance:number){
 const obstacles=visibilityObstacles.map(b=>({x0:b.x0-clearance,x1:b.x1+clearance,y0:b.y0-clearance,y1:b.y1+clearance}));
 const nodes:Point[]=[start,goal,...obstacles.flatMap(({x0,x1,y0,y1}):Point[]=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]])];
 const edges=edgesOf(nodes,(a,b)=>clear(a,b,obstacles));
 return {nodes,edges,obstacles,...shortest(nodes,edges)};
}
add('Visibility graph',[
 P('Start along west edge',-.48,.52,.01,-.30),P('Goal along east edge',-.48,.52,.01,.26),
 P('Wall clearance',0,.12,.01,.05),select('Edges',['All visible connections','Winning route only'])
],String.raw`w_{ij}=\|\mathbf q_i-\mathbf q_j\|,\quad \overline{\mathbf q_i\mathbf q_j}\cap\operatorname{int}(\mathcal O)=\varnothing`,
 'Drag the start marker along the west boundary. The graph connects mutually visible endpoints and obstacle corners. The thick route is the shortest legal polyline across the graph. Increasing clearance first expands the obstacles as axis-aligned rectangles, which is a conservative stand-in for a rounded robot footprint.',
 ([start,goal,padding,routeOnly])=>{
  const {nodes,edges,obstacles,path,cost}=visibilityRoute([-.77,start],[.77,goal],padding);
  const probe={label:'start position',parameter:0,at:nodes[0],min:[-.77,-.48] as Point,max:[-.77,.52] as Point};
  return {lines:[box(-.90,-.71,1.80,1.48,deep,panel),...obstacles.map(r=>obstacle(r,'#454760')),
    ...visibilityObstacles.map(r=>obstacle(r,'#26377c')),
    ...(!routeOnly?edges.map(({a,b})=>L([nodes[a],nodes[b]],'#586e8a',1)):[]),
    ...(path.length?[L(path.map(i=>nodes[i]),green,4)]:[]),L([probe.min,probe.max],slate,1.3)],
   dots:[cap(-.83,.82,'Start',gold),cap(.61,.82,'Goal',coral),
    ...nodes.map((p,i)=>D(...p,i<2?5:3,i===0?gold:i===1?coral:cyan))],
   handles:[probe],metrics:[M('Visible connections',edges.length),['Shortest route length',Number.isFinite(cost)?cost.toFixed(3):'Disconnected'],
    M('Path bends',Math.max(path.length-2,0))],
   data:[{label:'Shortest route coordinates (x, y)',points:path.map(i=>nodes[i])}]};
 });

export function windupTrace(limit:number,integralGain:number,release:number,conditional:boolean){
 const dt=.025;
 let y=0, integral=0;
 return Array.from({length:321},(_,i)=>{
  const t=i*dt,r=t<release?1.8:.32,e=r-y,command=1.7*e+integral,u=clamp(command,-limit,limit);
  const sample={t,r,y,integral,u};
  const pushingMore=(command>=limit&&e>0)||(command<=-limit&&e<0);
  if(!conditional||!pushingMore)integral+=dt*integralGain*e;
  y+=dt*(u-y)/.68;
  return sample;
 });
}
add('Integral windup',[
 P('Actuator effort limit',.50,1.35,.01,.80),P('Integral gain',.20,2.35,.05,1.15,'s⁻¹'),
 P('Setpoint drop time',.75,5.50,.05,3.60,'s'),P('Time probe',0,8,.05,4.8,'s')
],String.raw`u=\operatorname{sat}(K_pe+I),\qquad \dot I=K_ie\quad\text{unless driving further into saturation}`,
 'Keep the first target beyond the motor’s maximum effort, then lower it. The violet controller keeps integrating while the actuator is saturated, delaying recovery after the drop. The cyan controller pauses accumulation when it would push farther into saturation. Move the time probe to compare their stored integral effort.',
 ([limit,gain,drop,time])=>{
  const normal=windupTrace(limit,gain,drop,false),guarded=windupTrace(limit,gain,drop,true);
  const at=clamp(Math.round(time/.025),0,normal.length-1);
  const x=(t:number)=>-.75+t*.174, y=(v:number)=>.05+.32*v;
  const scale=Math.max(1,...normal.map(v=>Math.abs(v.integral)),...guarded.map(v=>Math.abs(v.integral)));
  const y2=(v:number)=>-.45+.20*v/scale;
  const cursor={label:'measurement time',parameter:3,at:[x(time),-.78] as Point,min:[x(0),-.78] as Point,max:[x(8),-.78] as Point};
  return {lines:[box(-.79,.01,1.48,.67,panel),box(-.79,-.63,1.48,.39,deep,panel),
    L([[x(0),y(1.8)],[x(drop),y(1.8)],[x(drop),y(.32)],[x(8),y(.32)]],gold,2),
    L(normal.map(p=>[x(p.t),y(p.y)]),violet,2.8),L(guarded.map(p=>[x(p.t),y(p.y)]),cyan,2.3),
    L([[x(0),y2(0)],[x(8),y2(0)]],slate),L(normal.map(p=>[x(p.t),y2(p.integral)]),violet,2.5),
    L(guarded.map(p=>[x(p.t),y2(p.integral)]),cyan,2.2),L([[x(time),-.64],[x(time),.70]],white,1.3),track(cursor)],
   dots:[cap(-.76,.80,'Target and response',gold),cap(-.76,-.15,'Stored integral effort'),knob(cursor)],
   handles:[cursor],metrics:[M('Unprotected integral',normal[at].integral),M('Protected integral',guarded[at].integral),
    M('Unprotected position error',normal[at].r-normal[at].y),M('Protected position error',guarded[at].r-guarded[at].y)],
   data:[{label:'Unprotected response by time',points:normal.map(p=>[p.t,p.y])},
    {label:'Protected response by time',points:guarded.map(p=>[p.t,p.y])},
    {label:'Unprotected integral effort by time',points:normal.map(p=>[p.t,p.integral])},
    {label:'Protected integral effort by time',points:guarded.map(p=>[p.t,p.integral])}]};
 });
