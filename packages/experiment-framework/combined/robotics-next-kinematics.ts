import {D,L,M,P,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from './tools';
import {forward} from './robotics';

export const roboticsNextKinematics:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(roboticsNextKinematics,name,model(...args));
const slate='#354a68', muted='#8295ad', coral='#fa9b86', jade='#66dbb5', tau=Math.PI*2;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const ring=(x:number,y:number,r:number)=>path(72,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1.2),fill});
const caption=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const clamp=(n:number,low:number,high:number)=>Math.min(high,Math.max(low,n));
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.74+1.48*(value-min)/(max-min),y] as Point,min:[-.74,y] as Point,max:[.74,y] as Point
});
const trace=(h:ReturnType<typeof rail>)=>L([h.min,h.max],slate,1.5);
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

const obstacleRadius=.22, linkRadius=.071;
const plan=(x:number,y:number):Point=>[x,y];
export const armObstacleRadii={obstacleRadius,linkRadius};
export function armEnvelope([a,b,wallX,wallY,toolOnly]:number[]){
 const path=forward([.58,.46],[a*rad,b*rad]),fixture:Point=[wallX,wallY];
 const checked=toolOnly?[path.slice(-1),path.slice(-1)]:[path.slice(0,2),path.slice(1)];
 const candidates=checked.map(([start,end=start])=>{
  const dx=end[0]-start[0],dy=end[1]-start[1],span=dx*dx+dy*dy;
  const u=span?clamp(((wallX-start[0])*dx+(wallY-start[1])*dy)/span,0,1):0;
  const nearest:Point=[start[0]+u*dx,start[1]+u*dy];
  return {nearest,clearance:distance(nearest,fixture)-obstacleRadius-linkRadius};
 });
 const critical=candidates.reduce((first,second)=>first.clearance<=second.clearance?first:second);
 return {path,fixture,critical};
}
const capsule=(a:Point,b:Point,r:number)=>{
 const t=Math.atan2(b[1]-a[1],b[0]-a[0]);
 return [...path(18,u=>[b[0]+r*Math.cos(t-Math.PI/2+Math.PI*u),b[1]+r*Math.sin(t-Math.PI/2+Math.PI*u)]),
  ...path(18,u=>[a[0]+r*Math.cos(t+Math.PI/2+Math.PI*u),a[1]+r*Math.sin(t+Math.PI/2+Math.PI*u)])];
};
add('Robot arm collision envelope',[
 P('Shoulder jog',-60,135,1,36,'°'),P('Elbow jog',-150,150,1,-42,'°'),P('Fixture x',-.26,1,.01,.53,'m'),
 P('Fixture y',-.58,.72,.01,.37,'m'),select('Geometry checked',['Both link capsules','Tool capsule only'])
],String.raw`c=\operatorname{dist}(o,[p_i,p_{i+1}])-r_o-r_{\rm link}`,
 'Jog the arm past the circular fixture. Switch between checking the tool alone and checking both links. A tool point can clear a fixture while the upper arm hits it. The witness line identifies the closest part of the geometry being checked.',
 (values)=>{
  const [a,b,wx,wy]=values,{path:joints,fixture,critical}=armEnvelope(values);
  const at=([x,y]:Point):Point=>[-.25+.72*x,.06+.66*y];
  const g=rail('shoulder jog',0,a,-60,135), color=critical.clearance<0?coral:jade;
  const [base,elbow,tool]=joints;
  return {lines:[polygon(ring(...fixture,obstacleRadius).map(at),'#533b4e',coral),
   polygon(capsule(base,elbow,linkRadius).map(at),'#234861',cyan),polygon(capsule(elbow,tool,linkRadius).map(at),'#2f4569',violet),
   L(joints.map(at),white,2),L([at(critical.nearest),at(fixture)],color,2.8),
   L(path(70,u=>{const angle=(-60+195*u)*rad;return at([.58*Math.cos(angle),.58*Math.sin(angle)]);}),muted,1),trace(g)],
   dots:[D(...at(base),7,cyan),D(...at(elbow),5,cyan),D(...at(tool),5,violet),D(...at(critical.nearest),4,color),
    D(...g.at,5,gold),caption(-.84,.85,'Link envelopes and clearance witness',color)],
   handles:[{label:'fixture x',parameter:2,at:at([wx,wy]),min:at([-.26,wy]),max:at([1,wy])},g],
   metrics:[M('Signed clearance',critical.clearance,'m'),['Contact',critical.clearance<=0?'Touching or overlapping':'Clear']],
   data:[{label:'Signed clearance (m) by shoulder angle (deg)',points:path(65,u=>{
    const theta=-60+195*u;return [theta,armEnvelope([theta,b,wx,wy,values[4]]).critical.clearance];
   })}]};
 });

const scaraLinks=[.60,.35], scaraHeight=.62;
export function scaraPose([x,y,height,branch]:number[]){
 const r=Math.hypot(x,y),[a,b]=scaraLinks,min=a-b,max=a+b;
 const legal=r>=min&&r<=max;
 const q2=(branch?-1:1)*Math.acos(clamp((r*r-a*a-b*b)/(2*a*b),-1,1));
 const q1=Math.atan2(y,x)-Math.atan2(b*Math.sin(q2),a+b*Math.cos(q2));
 const joints=forward(scaraLinks,[q1,q2]);
 return {joints,q1,q2,target:plan(x,y),height,baseHeight:scaraHeight,legal,min,max};
}
add('SCARA reach map',[
 P('Tool target x',-.93,.93,.01,.57,'m'),P('Tool target y',-.85,.85,.01,.27,'m'),
 P('Vertical travel',.12,.55,.01,.29,'m'),select('Elbow branch',['Left-hand bend','Right-hand bend'])
],String.raw`|a-b|\leq\sqrt{x^2+y^2}\leq a+b,\qquad \cos q_2=(x^2+y^2-a^2-b^2)/(2ab)`,
 'Drag the target across the inner blind spot and outer reach boundary. Switch elbow branches and lower the vertical tool. Both branches can reach the same valid XY point. Vertical travel extrudes the annular reach region without changing its radii.',
 (values)=>{
  const {joints,target,q1,q2,height,legal,min,max}=scaraPose(values);
  const at=([x,y]:Point):Point=>[-.24+.56*x,.06+.56*y];
  const rings=[max,min].map(r=>ring(0,0,r).map(at));
  const h=rail('vertical travel',2,height,.12,.55);
  return {lines:[polygon(rings[0],'#234b5a',cyan),polygon(rings[1],'#161d35',coral),
   L(joints.map(at),legal?cyan:muted,6),L([[.54,-.53],[.54,.61]],slate,10),
   L([[.49,-.53],[.59,-.53]],muted),L([[.49,.61],[.59,.61]],muted),
   L([[.54,.61],[.54,-.53+(height-.12)*1.14/.43]],violet,5),trace(h)],
   dots:[...joints.map(p=>D(...at(p),6,white)),D(...at(target),5,legal?gold:coral),D(.54,-.53+(height-.12)*1.14/.43,6,violet),
    D(...h.at,5,gold),caption(-.82,.83,'SCARA top view'),caption(.40,.76,'Z travel',violet)],
   handles:[{label:'tool target x',parameter:0,at:at(target),min:at([-.93,target[1]]),max:at([.93,target[1]])},h],
   metrics:[M('Target radius',Math.hypot(...target),'m'),M('Inner reach',min,'m'),M('Outer reach',max,'m'),M('Shoulder angle',q1/rad,'°'),M('Elbow angle',q2/rad,'°'),
    ['Requested target',legal?'Reachable':'Outside the annulus']],
   data:[{label:'Reach boundary and height band (m)',points:[[min,.12],[max,.12],[max,.55],[min,.55],[min,.12]]}]};
 });

const tri=[0,2*Math.PI/3,4*Math.PI/3];
export const deltaDimensions={upper:.37,forearm:.69,base:.55,plate:.16};
export function deltaPose([x,y,drop]:number[]){
 const {upper,forearm,base,plate}=deltaDimensions;
 const legs=tri.map(theta=>{
  const ux=Math.cos(theta),uy=Math.sin(theta);
  const a:XYZ=[base*ux,0,base*uy],p:XYZ=[x+plate*ux,-drop,y+plate*uy];
  const dx=p[0]-a[0],dy=p[2]-a[2],horizontal=dx*ux+dy*uy;
  const rhs=(dx*dx+dy*dy+drop*drop+upper*upper-forearm*forearm)/(2*upper);
  const span=Math.hypot(horizontal,drop),within=Math.abs(rhs)<=span;
  const phi=Math.atan2(drop,horizontal)-Math.acos(clamp(rhs/span,-1,1));
  const elbow:XYZ=[a[0]+upper*Math.cos(phi)*ux,-upper*Math.sin(phi),a[2]+upper*Math.cos(phi)*uy];
  return {a,elbow,p,phi,valid:within&&phi>=-.85&&phi<=2.18};
 });
 return {legs,center:[x,-drop,y] as XYZ,valid:legs.every(leg=>leg.valid)};
}
add('Delta parallel manipulator',[
 P('Platform x',-.49,.49,.01,.15,'m'),P('Platform y',-.49,.49,.01,.05,'m'),
 P('Distance below fixed base',.29,1.06,.01,.71,'m'),select('Geometry overlay',['Mechanism only','Leg constraints'],1)
],String.raw`(p_i-a_i)\cdot u_i\cos q_i+h\sin q_i=(\|p_i-a_i\|^2+L_1^2-L_2^2)/(2L_1)`,
 'Move the suspended platform off center and change its height. Three linkages must satisfy the same target. At the center their angles agree by symmetry. A red line marks a leg that would need to extend beyond its fixed length or rotate beyond its joint bound.',
 (values)=>{
  const {legs,valid}=deltaPose(values),colors=[cyan,violet,jade];
  const at=([x,y,z]:XYZ):Point=>[.68*(x-.49*z)-.17,.67*(y+.33*z)+.61];
  const h=rail('suspension height',2,values[2],.29,1.06);
  const segment=(leg:typeof legs[number],i:number)=>{
   const {a,elbow,p,valid}=leg;
   return [L([at(a),at(elbow)],colors[i],6),L([at(elbow),at(p)],valid?colors[i]:coral,valid?3.6:1.3)];
  };
  return {lines:[polygon(legs.map(leg=>at(leg.a)),'#2b3a53',muted),...legs.flatMap(segment),
   polygon(legs.map(leg=>at(leg.p)),valid?'#305b59':'#613a4a',valid?gold:coral),
   ...(values[3]?legs.map((leg,i)=>L([[.48,-.35+i*.25],[.48+.33*(leg.phi+.85)/3.3,-.35+i*.25]],leg.valid?colors[i]:coral,5)):[]),trace(h)],
   dots:[...legs.flatMap((leg,i)=>[D(...at(leg.elbow),5,colors[i]),D(...at(leg.p),4,white)]),
    D(...h.at,5,gold),caption(-.83,.86,'Parallel linkage'),...(values[3]?[caption(.45,.49,'Arm angles')]:[])],
   handles:[h],metrics:[...legs.map((leg,i)=>M('Arm '+(i+1)+' angle',leg.phi/rad,'°')),
    ['Platform solution',valid?'All legs feasible':'One or more leg bounds exceeded']],
   data:[{label:'Arm angle (deg) by leg index',points:legs.map((leg,i)=>[i+1,leg.phi/rad])},
    {label:'Forearm realized length by leg index (m)',points:legs.map((leg,i)=>[i+1,Math.hypot(...leg.p.map((p,j)=>p-leg.elbow[j]))])}]};
 });

export function tripodGait(phase:number,duty:number,stride:number){
 return Array.from({length:6},(_,i)=>{
  const side=i<3?-1:1,index=i%3,group=(index+Number(side>0))%2;
  const u=(phase+group*.5)%1,stance=u<duty,s=stance?u/duty:(u-duty)/(1-duty);
  const hip:XYZ=[side*.28,.22,(index-1)*.37],
   foot:XYZ=[side*(index===1?.81:.69),stance?0:.24*Math.sin(Math.PI*s),(index-1)*.53+stride*(stance?.5-s:s-.5)];
  return {hip,foot,group,stance,u};
 });
}
const area=(tips:Point[])=>Math.abs(tips.reduce((sum,p,i)=>sum+p[0]*tips[(i+1)%tips.length][1]-p[1]*tips[(i+1)%tips.length][0],0))/2;
function supportHull(feet:Point[]){
 const ordered=feet.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=(points:Point[])=>{
  const hull:Point[]=[];
  for(const p of points){
   while(hull.length>=2){
    const a=hull[hull.length-2],b=hull[hull.length-1];
    if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
    hull.pop();
   }
   hull.push(p);
  }
  return hull.slice(0,-1);
 };
 return [...half(ordered),...half(ordered.reverse())];
}
add('Hexapod tripod gait',[
 P('Stride phase',0,1,.01,.22),P('Duty factor',.35,.72,.01,.50),P('Step length',.10,.52,.01,.33,'m'),
 select('View',['Contact plan','Lifted leg cutaway'])
],String.raw`\phi_i=(\phi+g_i/2)\bmod1,\quad \text{stance if }\phi_i<d`,
 'Scrub the gait clock and watch the two groups of three feet alternate. Lower the duty factor to expose intervals with fewer contacts. The plan shows stance triangles, and the lifted-leg view shows each swing foot rise while the stance feet stay on the ground.',
 ([phase,duty,stride,view],t)=>{
  const p=(phase+t*.35)%1,feet=tripodGait(p,duty,stride);
  const at=([x,y,z]:XYZ):Point=>[-.11+.68*x,.06+.64*z+(view?y*.65:0)];
  const contact=feet.filter(leg=>leg.stance), colors=[cyan,coral];
  const raw=contact.map(({foot:[x,,z]}):Point=>[x,z]);
  const order=supportHull(raw);
  const h=rail('stride phase',0,phase,0,1);
  const body:XYZ[]=[[-.28,.22,-.49],[.28,.22,-.49],[.28,.22,.49],[-.28,.22,.49]];
  return {lines:[...(order.length>=3?[polygon(order.map(([x,z])=>at([x,0,z])),'#1b3c45',jade)]:[]),
    polygon(body.map(at),'#333c5e',muted),...feet.map(leg=>L([at(leg.hip),at(leg.foot)],colors[leg.group],leg.stance?4:2)),trace(h)],
   dots:[...feet.map(leg=>D(...at(leg.foot),leg.stance?6:3,colors[leg.group])),D(...h.at,5,gold),
    caption(-.81,.86,'Alternating contact groups'),caption(.38,.85,'Stance · large feet',jade)],
   handles:[h],metrics:[M('Feet in stance',contact.length),M('Stance polygon area',order.length>=3?area(order):0,'m²'),M('Stride phase',p)],
   data:[{label:'Stance state at current phase by leg index',points:feet.map((leg,i)=>[i+1,Number(leg.stance)])}]};
 });

type Quaternion=[number,number,number,number];
const identity:Quaternion=[1,0,0,0];
const multiply=([a,x,y,z]:Quaternion,[b,u,v,w]:Quaternion):Quaternion=>[a*b-x*u-y*v-z*w,a*u+x*b+y*w-z*v,a*v-x*w+y*b+z*u,a*w+x*v-y*u+z*b];
const deltaQuaternion=([x,y,z]:XYZ,dt:number):Quaternion=>{
 const norm=Math.hypot(x,y,z);
 if(norm<1e-12)return identity;
 const t=norm*dt/2,s=Math.sin(t)/norm;
 return [Math.cos(t),x*s,y*s,z*s];
};
export function inertialState(time:number,rate:number,bias:number,motion:number){
 const steps=Math.max(1,Math.ceil(time/.02)),dt=time/steps;
 let actual=identity,estimated=identity;
 for(let i=0;i<steps;i++){
  const angle=i*dt*1.22;
  const omega:XYZ=motion?[rate*rad*Math.sin(angle),rate*rad*.68,rate*rad*Math.cos(angle)]:[0,0,0];
  actual=multiply(actual,deltaQuaternion(omega,dt));
  estimated=multiply(estimated,deltaQuaternion([omega[0],omega[1]+bias*rad,omega[2]],dt));
 }
 return {actual,estimated,error:2*Math.acos(clamp(Math.abs(actual.reduce((s,x,i)=>s+x*estimated[i],0)),0,1))/rad};
}
export function rotateImu(p:XYZ,q:Quaternion):XYZ{
 const [w,x,y,z]=q;
 const [,a,b,c]=multiply(multiply(q,[0,...p]),[w,-x,-y,-z]);
 return [a,b,c];
}
const cube:XYZ[]=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const cubeEdges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
add('Inertial orientation integration',[
 P('Time since alignment',0,20,.1,9,'s'),P('True angular rate',0,65,1,29,'°/s'),
 P('Gyro yaw bias',-3,3,.05,1.15,'°/s'),select('Motion preset',['Stationary','Compound rotation'],1)
],String.raw`q_{k+1}=q_k\otimes[\cos(\|\omega\|\Delta t/2),\widehat\omega\sin(\|\omega\|\Delta t/2)]`,
 'Compare an unbiased reference cube with the attitude reconstructed from gyro readings. Set the true cube stationary and introduce a tiny bias. The estimated cube still turns, and its error grows with integration time.',
 ([time,rate,bias,motion],t)=>{
  const current=Math.min(20,time+t),{actual,estimated,error}=inertialState(current,rate,bias,motion);
  const mesh=(q:Quaternion,cx:number,color:string)=>{
   const p=cube.map(v=>rotateImu(v,q)).map(([x,y,z]):Point=>[cx+.182*(x-.34*z),.24+.182*(y+.38*z)]);
   return cubeEdges.map(([i,j])=>L([p[i],p[j]],color,2));
  };
  const series=path(40,u=>[current*u,inertialState(current*u,rate,bias,motion).error]),h=rail('integration time',0,time,0,20);
  return {lines:[...mesh(actual,-.43,cyan),...mesh(estimated,.43,gold),
   L([[-.81,-.63],[.80,-.63]],muted),L(series.map(([s,e]):Point=>[-.80+s*.08,-.63+e*.008]),coral,2.4),trace(h)],
   dots:[caption(-.78,.84,'True orientation',cyan),caption(.08,.84,'Gyro estimate',gold),caption(-.77,-.36,'Angle between orientations',coral),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Integration time',current,'s'),M('Orientation error',error,'°'),M('Gyro yaw bias',bias,'°/s')],
   data:[{label:'Orientation error (deg) by time (s)',points:series}]};
 });

export function fiveBarElbow(base:Point,end:Point,elbowSign:number){
 const a=.58,b=.50,dx=end[0]-base[0],dy=end[1]-base[1],r=Math.hypot(dx,dy);
 const denom=Math.max(r,1e-8),z=(a*a-b*b+r*r)/(2*denom),height=Math.sqrt(Math.max(0,a*a-z*z));
 const joint:Point=[base[0]+(dx*z-dy*elbowSign*height)/denom,base[1]+(dy*z+dx*elbowSign*height)/denom];
 return {joint,valid:r>=a-b&&r<=a+b};
}
add('Five-bar planar robot',[
 P('Shared end-point x',-.66,.66,.01,.10,'m'),P('Shared end-point y',.12,.98,.01,.67,'m'),
 select('Left elbow',['Outer','Inner']),select('Right elbow',['Outer','Inner']),select('Construction',['Linkage','Circle intersections'],1)
],String.raw`\|E_i-B_i\|=L_1,\quad \|T-E_i\|=L_2`,
 'Drag the common tool vertically and flip the two elbow choices. Each elbow is a circle intersection. The closed chain is feasible only when both sides have an intersection at the requested tool point.',
 ([x,y,left,right,evidence])=>{
  const baseA:Point=[-.39,0],baseB:Point=[.39,0],end:Point=[x,y],at=([x,y]:Point):Point=>[x*.72,y*.94-.44];
  const a=fiveBarElbow(baseA,end,left?1:-1),b=fiveBarElbow(baseB,end,right?-1:1);
  const h=rail('shared end-point x',0,x,-.66,.66);
  const legs=[{base:baseA,result:a,color:cyan},{base:baseB,result:b,color:violet}];
  return {lines:[L([at(baseA),at(baseB)],muted,4),
   ...legs.flatMap(({base,result,color})=>[
    ...(evidence?[L(ring(...base,.58).map(at),slate),L(ring(...end,.50).map(at),muted)]:[]),
    ...(result.valid?[L([at(base),at(result.joint),at(end)],color,5)]:[L([at(base),at(end)],coral,1.1)])
   ]),trace(h)],
   dots:[...legs.flatMap(({base,result,color})=>[D(...at(base),6,white),...(result.valid?[D(...at(result.joint),5,color)]:[])]),
    D(...at(end),6,a.valid&&b.valid?gold:coral),D(...h.at,5,gold),caption(-.82,.85,'Two circle-intersection constructions')],
   handles:[{label:'shared end-point y',parameter:1,at:at(end),min:at([x,.12]),max:at([x,.98])},h],
   metrics:[['Closed chain',a.valid&&b.valid?'Reachable':'Requested endpoint is out of reach'],
    ...legs.filter(({result})=>result.valid).map(({result,color})=>M(color===cyan?'Left distal length':'Right distal length',distance(result.joint,end),'m'))],
   data:[{label:'Base–target distance by side (m)',points:[[0,distance(baseA,end)],[1,distance(baseB,end)]]}]};
 });
