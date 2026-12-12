import {D,L,M,P,S,arrow,cyan,gold,lab,model,pink,rad,violet,type Point} from './tools';
import {forward,robotics} from './robotics';

const slate='#596989', pale='#d0d9ee', green='#62d2ae';
const sample=(count:number,fn:(u:number)=>Point)=>Array.from({length:count+1},(_,i)=>fn(i/count));
const polygon=(points:Point[],fill:string,color=slate)=>({...L([...points,points[0]],color,1.2),fill});
const box=(x1:number,y1:number,x2:number,y2:number,fill:string,color=slate)=>polygon([[x1,y1],[x2,y1],[x2,y2],[x1,y2]],fill,color);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y:number)=>{
 const x=(v:number)=>-.83+1.48*(v-min)/(max-min);
 return {label,parameter,at:[x(value),y] as Point,min:[x(min),y] as Point,max:[x(max),y] as Point};
};

export function armJacobian(a:number,b:number){
 const second=.42,s=Math.sin(a+b),c=Math.cos(a+b);
 return [-.58*Math.sin(a)-second*s,-second*s,.58*Math.cos(a)+second*c,second*c] as const;
}
lab(robotics,'Manipulator singularity',model([
 P('Shoulder angle',-85,105,1,30,'°'),P('Elbow angle',-180,180,1,55,'°'),
 P('Desired velocity direction',-180,180,1,10,'°'),P('Damping',.025,.25,.005,.07)
],String.raw`\det J=L_1L_2\sin q_2,\quad \dot q=J^\top(JJ^\top+\lambda^2I)^{-1}v`,
 'Straighten or fold the elbow and see the tool-space velocity ellipse flatten. The gold arrow requests a Cartesian velocity. The pink arrow shows the velocity achieved by the damped inverse, which limits extreme joint-rate demands near a singular posture.',
 ([qa,qb,direction,damping])=>{
  const a=qa*rad,b=qb*rad, [xx,xy,yx,yy]=armJacobian(a,b);
  const joints=forward([.58,.42],[a,b]);
  const origin:Point=[-.38,.12],at=([x,y]:Point):Point=>[origin[0]+.47*x,origin[1]+.66*y];
  const center:Point=[.55,.18],velocity=([u,v]:Point):Point=>[xx*u+xy*v,yx*u+yy*v];
  const screen=([x,y]:Point):Point=>[center[0]+.30*x,center[1]+.42*y];
  const requested:Point=[.62*Math.cos(direction*rad),.62*Math.sin(direction*rad)];
  const g1=xx*xx+xy*xy,g2=xx*yx+xy*yy,g3=yx*yx+yy*yy;
  const m11=g1+damping*damping,m22=g3+damping*damping,detM=m11*m22-g2*g2;
  const w1=(m22*requested[0]-g2*requested[1])/detM,w2=(m11*requested[1]-g2*requested[0])/detM;
  const achieved=velocity([xx*w1+yx*w2,xy*w1+yy*w2]);
  const determinant=xx*yy-xy*yx, maxSigma=Math.sqrt((g1+g3+Math.hypot(g1-g3,2*g2))/2);
  const minimum=Math.abs(determinant)/maxSigma;
  const ellipse=sample(64,u=>velocity([Math.cos(u*2*Math.PI),Math.sin(u*2*Math.PI)]));
  const handle=rail('elbow angle',1,qb,-180,180,-.73);
  return {lines:[L(joints.map(at),cyan,8),L(ellipse.map(screen),violet,2.7),
   ...arrow(center,screen(requested),gold),...arrow(center,screen(achieved),pink),L([handle.min,handle.max],slate)],
   dots:[...joints.map((point,i)=>D(...at(point),i===2?6:8,i===2?pink:pale)),
    D(-.81,.83,2,cyan,'Two-link arm'),D(.32,.83,2,violet,'Velocity ellipse'),
    D(.30,-.43,2,gold,'Requested'),D(.30,-.57,2,pink,'Achieved'),D(...handle.at,5,pale)],
   metrics:[M('Jacobian determinant',determinant),M('Smallest singular value',minimum),
    M('Velocity residual',Math.hypot(requested[0]-achieved[0],requested[1]-achieved[1]),'m/s')],
   data:[{label:'Velocity ellipse x and y (m/s)',points:ellipse}],handles:[handle]};
 }));

export const corridorMargin=(gap:number,radius:number)=>gap/2-radius;
lab(robotics,'Configuration-space obstacles',model([
 P('Disc radius',.10,.53,.01,.33,'m'),P('Passage width',.47,1.04,.01,.80,'m'),P('Robot along passage',-.65,.65,.01,-.25,'m')
],String.raw`\mathcal C_{\rm obs}=\mathcal O\oplus B_r,\quad c=w/2-r`,
 'Move the disc along a passage and increase its radius. The second plan inflates the walls by exactly that radius, including the rounded ends. Both plans show the same collisions: a disc crossing a physical wall is equivalent to its center touching an inflated wall.',
 ([radius,gap,x])=>{
  const low=.27,mid=-.47,half=.47, map=(cx:number,y:number):Point=>[cx+xScale*x,yScale*y];
  const xScale=.46,yScale=.42, left=-.84,right=.84, edge=.75;
  const physical=(sign:number)=>box(mid-half*xScale,sign*yScale*gap/2,mid+half*xScale,sign*yScale*edge,'#334463');
  const cspace=(sign:number)=>{
   const corner=(cx:number,from:number,to:number)=>sample(20,u=>{
    const angle=from+(to-from)*u;
    return [low+xScale*(cx+radius*Math.cos(angle)),sign*yScale*(gap/2-radius*Math.sin(angle))];
   });
   return polygon([...corner(-half,Math.PI,Math.PI/2),...corner(half,Math.PI/2,0),
    [low+(half+radius)*xScale,sign*yScale*edge],
    [low-(half+radius)*xScale,sign*yScale*edge]],'#534574',violet);
  };
  const position=map(mid,0),center=map(low,0);
  const distance=Math.hypot(Math.max(0,Math.abs(x)-half),gap/2);
  const blocked=distance<=radius, status=blocked?pink:green;
  const ring=sample(64,u=>[position[0]+radius*xScale*Math.cos(u*2*Math.PI),radius*yScale*Math.sin(u*2*Math.PI)]);
  const handle=rail('robot radius',0,radius,.1,.53,-.72);
  return {lines:[L([[left,0],[right,0]],slate,1),physical(1),physical(-1),cspace(1),cspace(-1),L(ring,status,2.8),
    L([position,center],slate,1),L([handle.min,handle.max],slate)],
   dots:[D(...position,4,status),D(...center,5,status),D(-.76,.69,2,cyan,'Physical passage'),
    D(.12,.69,2,violet,'Center-only passage'),D(...handle.at,4,status)],
   metrics:[M('Passage centerline clearance',corridorMargin(gap,radius),'m'),M('Current signed clearance',distance-radius,'m'),
    ['Contact at current pose',blocked?'Yes':'No']],
   data:[{label:'Current footprint (projected x, y)',points:ring}],handles:[handle]};
 }));

export function pinholeImage(x:number,y:number,z:number,f:number):Point{
 return [320+f*x/z,240+f*y/z];
}
lab(robotics,'Pinhole camera coordinates',model([
 P('Target depth',1.2,4.8,.05,2,'m'),P('Target horizontal offset',-.75,.75,.01,.5,'m'),
 P('Target vertical offset',-.54,.54,.01,.25,'m'),P('Focal length',250,720,5,400,'px')
],String.raw`u=c_x+f_xX/Z,\quad v=c_y+f_yY/Z`,
 'Slide the target down the depth rail and inspect the corresponding point in the sensor view. The oblique wireframe shows the common projection ray. Sensor coordinates use down-positive y, and the displayed plane is virtual so the drawn image is upright.',
 ([z,x,y,f])=>{
  const camera:Point=[-.81,.05], scene=(dx:number,dy:number,dz:number):Point=>[camera[0]+.13*dz+.16*dx,camera[1]+.03*dz-.43*dy+.048*dx];
  const sensorZ=f/400, u=x*sensorZ/z,v=y*sensorZ/z;
  const plane=(corner:Point)=>scene(corner[0],corner[1],sensorZ);
  const corners:Point[]=[[-.8,-.6],[.8,-.6],[.8,.6],[-.8,.6]];
  const [px,py]=pinholeImage(x,y,z,f);
  const view=(cx:number,cy:number):Point=>[.51+(cx-320)*.00084,.09-(cy-240)*.00105];
  const sensor=scene(u,v,sensorZ),target=scene(x,y,z),readout=view(px,py),inFrame=px>=0&&px<=640&&py>=0&&py<=480;
  const h=rail('target depth',0,z,1.2,4.8,-.72);
  const left=view(0,0)[0],right=view(640,480)[0],bottom=view(640,480)[1],top=view(0,0)[1];
  return {lines:[polygon(corners.map(plane),'#233653'),...corners.map(p=>L([camera,plane(p)],slate,1)),
   L([camera,target],gold,2),box(left,bottom,right,top,'#172642',cyan),
   L([[left,.09],[right,.09]],slate,1),L([[.51,bottom],[.51,top]],slate,1),L([h.min,h.max],slate)],
   dots:[D(...camera,6,cyan,'Pinhole'),D(...sensor,4,gold),D(...target,7,pink),
    D(...readout,6,inFrame?gold:pink),D(-.80,.72,2,cyan,'Camera ray'),D(.29,.72,2,cyan,'640 × 480 sensor'),D(...h.at,5,gold)],
   metrics:[M('Pixel u',px,'px'),M('Pixel v',py,'px'),['Within frame',inFrame?'Yes':'No']],
   data:[S('Pixel u by target depth',4.8,d=>pinholeImage(x,y,d,f)[0],1.2),S('Pixel v by target depth',4.8,d=>pinholeImage(x,y,d,f)[1],1.2)],handles:[h]};
 }));

export function bearingIntersection(baseline:number,first:number,second:number):Point|null{
 const a=first*rad,b=second*rad,divisor=Math.sin(b-a);
 if(Math.abs(divisor)<1e-6)return null;
 const range=baseline*Math.sin(b)/divisor;
 const point:Point=[range*Math.cos(a),range*Math.sin(a)];
 return range>=0&&point[1]>=0?point:null;
}
lab(robotics,'Bearing-only triangulation',model([
 P('First bearing',15,155,1,45,'°'),P('Second bearing',25,165,1,135,'°'),P('Station separation',.6,3.5,.05,2,'m'),
 P('Bearing tolerance',.5,12,.5,4,'°')
],String.raw`\mathbf p=\mathbf s_1+t_1\hat{\mathbf b}_1=\mathbf s_2+t_2\hat{\mathbf b}_2`,
 'Rotate two bearing rays and compare their shared crossing. Thin green and violet fans show the bearing tolerances, while the crossing-angle readout exposes nearly parallel observations. Only intersections in front of both stations are valid.',
 ([first,second,baseline,noise])=>{
  const maxY=4,maxX=4;
  const project=(x:number,y:number):Point=>[-.90+(x+2)*1.72/(maxX+2),-.57+1.22*y/maxY];
  const projectRay=(origin:number,deg:number)=>{
   const a=deg*rad,c=Math.cos(a),s=Math.sin(a);
   const distance=Math.min(maxY/s,c>0?(maxX-origin)/c:(-2-origin)/c);
   return project(origin+distance*c,distance*s);
  };
  const visible=(p:Point)=>p[0]>=-2&&p[0]<=maxX&&p[1]<=maxY;
  const fix=bearingIntersection(baseline,first,second);
  const samples=[-noise,noise].flatMap(a=>[-noise,noise].map(b=>bearingIntersection(baseline,first+a,second+b)));
  const handle=rail('first station bearing',0,first,15,155,-.75);
  const orient=(x:number,angle:number,color:string,fill:string)=>[
   polygon([project(x,0),projectRay(x,angle-noise),projectRay(x,angle+noise)],fill,color),
   L([project(x,0),projectRay(x,angle)],color,2.5)];
  return {lines:[L([project(-2,0),project(4,0)],slate),...orient(0,first,green,'#28534794'),...orient(baseline,second,violet,'#5c487a8c'),
    L([handle.min,handle.max],slate)],
   dots:[D(...project(0,0),6,green,'Station 1'),D(...project(baseline,0),6,violet,'Station 2'),
    ...(fix&&visible(fix)?[D(...project(...fix),7,gold,'Bearing intersection')]:[]),
    ...samples.flatMap(p=>p&&visible(p)?[D(...project(...p),3,pink)]:[]),
    D(...handle.at,5,gold)],
   metrics:[M('Crossing determinant magnitude',Math.abs(Math.sin((second-first)*rad))),
    ['Fix state',fix?(visible(fix)?'Within plotted survey':'Outside plotted survey'):'No forward crossing'],
    ...(fix?[M('Fix x',fix[0],'m'),M('Fix y',fix[1],'m')]:[])],
   data:[{label:'Bearing observations by station (degrees)',points:[[0,first],[baseline,second]]}],handles:[handle]};
 }));
