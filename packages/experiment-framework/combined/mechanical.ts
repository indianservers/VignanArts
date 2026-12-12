import { circle,curve,tau } from '../../geometry-engine';
import { D,L,M,P,S,cyan,gold,lab,model,pink,rad,response,select,violet,white,type Bank,type Point } from './tools';
export function gearRatio(a:number,b:number,internal=false){return (internal?1:-1)*a/b;}
export function slider(r:number,l:number,theta:number){
 const root=Math.sqrt(l*l-r*r*Math.sin(theta)**2);
 return {position:r*Math.cos(theta)+root,derivative:-r*Math.sin(theta)-r*r*Math.sin(theta)*Math.cos(theta)/root};
}
export function radialFinger(radius:number,pitch:number,theta:number){return radius+pitch*theta;}
const rpm=P('Input speed',10,240,1,60,'rpm');
const teeth=(label:string,value:number)=>P(label,10,42,1,value);
const gear=(x:number,y:number,r:number,n:number,a:number)=>curve(n*8,u=>{
 const tooth=(u*n)%1,k=tooth>.21&&tooth<.66?1.075:.925,q=tau*u+a;
 return [x+r*k*Math.cos(q),y+r*k*Math.sin(q)];
});
export const assembly=model([teeth('Driver teeth',18),teeth('Driven teeth',28),rpm,P('Ideal input torque',.1,20,.1,3,'N·m'),select('Assembly type',['External pair','External pair with idler'],0),P('Exploded separation',0,.28,.01,0)],
 '\\omega_2/\\omega_1=-N_1/N_2',
 'Pitch radii scale with tooth count. The exploded view separates display geometry. Torque assumes lossless transmission and tooth shapes are schematic, without stress or contact calculation.',
 ([a,b,s,t,idler,explode],time)=>{
  const ratio=gearRatio(a,b,Boolean(idler)),r1=.68*a/(a+b+(idler?24:0)),r2=.68*b/(a+b+(idler?24:0)),ri=idler?.68*12/(a+b+24):0,w=time*s*tau/60;
  const x1=-r2-ri-explode/2,x2=r1+ri+explode/2;
  return {lines:[L(gear(x1,0,r1,a,w),cyan),L(gear(x2,0,r2,b,w*ratio+Math.PI/b),pink),...(idler?[L(gear(x1+r1+ri,0,ri,12,w*gearRatio(a,12)),gold)]:[])],dots:[D(x1,0,5,gold,'Input'),D(x2,0,5,white,'Output')],metrics:[M('Signed speed ratio',ratio),M('Output speed',ratio*s,'rpm'),M('Ideal output torque magnitude',t/Math.abs(ratio),'N·m')],data:[S('Output rotation (degrees) vs time (s)',4,x=>6*s*ratio*x)]};
 });
export const gripper=model([P('Base slot radius',20,45,1,28,'mm'),P('Radial pitch',-5,10,.25,6,'mm/rad'),P('Disc travel',0,90,1,55,'°'),P('Disc speed',5,90,1,28,'rpm')],
 'r(\\theta)=r_0+k\\theta',
 'Four follower pins are constrained by radial guides. Archimedean slots rotating under the guides prescribe displacement. A sawtooth playback repeats the selected travel for inspection.',
 ([r,k,a,s],t,points)=>{
   const max=a*rad,theta=points.length?Math.max(0,Math.min(max,points.at(-1)![0]*max)):max?((t+.3)*s*tau/60)%max:0;
   const pos=radialFinger(r,k,theta),scale=.012;
   const lines=[L(circle(0,0,.79),violet,3)],dots=[];
   for(let i=0;i<4;i++){
     const q=i*Math.PI/2;
     lines.push(L([[.12*Math.cos(q),.12*Math.sin(q)],[.89*Math.cos(q),.89*Math.sin(q)]],white,2));
     lines.push(L(curve(85,u=>{const s=max*u,a=q+s-theta,d=radialFinger(r,k,s)*scale;return [d*Math.cos(a),d*Math.sin(a)];}),cyan,3));
     const x=pos*scale*Math.cos(q),y=pos*scale*Math.sin(q);
     dots.push(D(x,y,8,gold));
     lines.push(L([[x,y],[x+.15*Math.cos(q),y+.15*Math.sin(q)]],pink,8));
   }
   return {lines,dots,metrics:[M('Disc angle',theta/rad,'°'),M('Follower radius',pos,'mm'),M('Finger displacement',pos-r,'mm'),M('Opposed pin separation',2*pos,'mm')],data:[S('Follower radius (mm) vs rotation (°)',Math.max(a,.01),x=>radialFinger(r,k,x*rad))]};
 });
export const mechanical:Bank={};
const add=(name:string,m:Parameters<typeof lab>[2])=>lab(mechanical,name,m);
add('Four-finger radial cam gripper',gripper);
add('Planetary Gearbox',model([teeth('Sun teeth',18),teeth('Planet teeth',16),rpm],
 '\\omega_c=\\omega_sN_s/(N_s+N_r)',
 'Fixed ring planetary set. The ring tooth count equals the sun count plus twice the planet count. The train is ideal and lossless.',
 ([a,b,s],t)=>{
  const ring=a+2*b,c=s*a/(a+ring),r=.78*a/ring,pr=.78*b/ring,w=t*c*tau/60;
  const lines=[L(circle(0,0,.81),white,3),L(gear(0,0,r,a,t*s*tau/60),cyan,2.3)];
  for(let i=0;i<3;i++){const q=w+i*tau/3,px=(r+pr)*Math.cos(q),py=(r+pr)*Math.sin(q);lines.push(L(gear(px,py,pr,b,q-(s-c)*a/b*t*tau/60),pink,2));}
  return {lines,dots:[D(0,0,5,gold)],metrics:[M('Ring tooth count',ring),M('Carrier speed',c,'rpm'),M('Reduction',s/c)],data:[S('Carrier rotation (degrees)',5,x=>6*c*x)]};
 }));
for(const name of ['Compound gear ratio selection','Differential gear torque split','Belt Drive','Rack and pinion','Universal joint velocity ripple']){
 const kind=name.split(' ')[0];
 add(name,model([P('Primary dimension or tooth count',12,40,1,18),P('Secondary dimension or tooth count',12,48,1,30),rpm,P('Joint angle',0,50,1,30,'°')],
 kind==='Universal'?'\\omega_2/\\omega_1=\\cos\\beta/(1-\\sin^2\\beta\\sin^2\\theta)':kind==='Rack'?'v=r\\omega':'i=N_1/N_2',
 'An ideal transmission relation. The chart uses instantaneous kinematic measurements. Compliance, bearing friction and tooth contact are omitted.',
 ([a,b,s,h],t)=>{
   const angle=t*s*tau/60;
   const at=(x:number)=>kind==='Universal'?s*Math.cos(h*rad)/(1-Math.sin(h*rad)**2*Math.sin(x)**2):kind==='Rack'?a*.001*s*tau/60:kind==='Differential'?2*s-b:s*a/b*(kind==='Compound'?b/(b+8):1);
   const v=at(angle);
   const secondAngle=kind==='Universal'?Math.atan2(Math.cos(h*rad)*Math.sin(angle),Math.cos(angle)):kind==='Differential'?t*v*tau/60:kind==='Rack'?0:t*v*tau/60;
   const lines=[L(gear(-.31,0,.27,Math.round(a),angle),cyan,2),L(gear(.32,0,.30,Math.round(b),secondAngle),pink,2)];
   if(kind==='Rack'){lines.pop();const offset=(t*v)%.22;lines.push(L(Array.from({length:29},(_,i):Point=>[-.87+i*.057+offset,-.32+(i%4<2?.04:0)]),pink));}
   return {lines,dots:[D(-.31,0,5)],metrics:[M('Primary speed',s,'rpm'),M(kind==='Rack'?'Rack speed':'Output speed',v,kind==='Rack'?'m/s':'rpm')],data:[S('Output vs input phase',tau,at)]};
 }));
}
add('Cam and Follower',model([P('Base radius',15,60,1,25,'mm'),P('Lift',3,25,1,15,'mm'),rpm,select('Rise law',['Harmonic','Cycloidal'])],
 'y(\\theta)=h f(\\theta)',
 'An ideal radial cam drives an in-line follower with a smooth rise and return, interpreted as a displacement law rather than a validated contact profile.',
 ([base,lift,s,kind],t)=>{
  const phase=(t*s/60)%1,law=(u:number)=>{const f=u<.5?2*u:2*(1-u);return kind?f-Math.sin(tau*f)/tau:(1-Math.cos(Math.PI*f))/2;},value=lift*law(phase);
  const r=(base+value)/(base+lift)*.64;
  const lines=[L(curve(150,u=>{const a=tau*(u-phase)+Math.PI/2,d=.64*(base+lift*law(u))/(base+lift);return [d*Math.cos(a),d*Math.sin(a)];}),cyan,3),L([[0,r],[0,.91]],gold,6)];
  return {lines,dots:[D(0,r,8,pink,'Follower')],metrics:[M('Lift',value,'mm'),M('Cam phase',360*phase,'°')],data:[S('Follower lift (mm) vs cycle fraction',1,u=>lift*law(u))]};
 }));
add('Scotch yoke motion',model([P('Crank radius',10,80,1,33,'mm'),rpm],'x=r\\cos(\\omega t)','The slotted translating yoke imposes sinusoidal slider motion. The crank pin slides along the slot.',
 ([r,s],t)=>{const a=t*s*tau/60,x=.004*r*Math.cos(a),y=.004*r*Math.sin(a);return {lines:[L(circle(-.25,0,.004*r),violet),L([[-.25,0],[-.25+x,y]],cyan,3),L([[-.25+x,-.47],[-.25+x,.47]],pink,4),L([[-.25+x,0],[.66+x,0]],white,2)],dots:[D(-.25+x,y,8,gold)],metrics:[M('Slider position',r*Math.cos(a),'mm'),M('Slider velocity',-r*s*tau/60*Math.sin(a),'mm/s')],data:[S('Position vs input phase',tau,q=>r*Math.cos(q))]};}
));
export function linkIntersection(anchor:Point,end:Point,r:number,s:number):Point|null{
 const dx=end[0]-anchor[0],dy=end[1]-anchor[1],d=Math.hypot(dx,dy);
 if(d<=1e-9||d>r+s||d<Math.abs(r-s))return null;
 const x=(r*r-s*s+d*d)/(2*d),y=Math.sqrt(Math.max(0,r*r-x*x));
 return [anchor[0]+(x*dx-y*dy)/d,anchor[1]+(x*dy+y*dx)/d];
}
add('Four-Bar Linkage',model([P('Crank length',.12,.38,.01,.25),P('Coupler length',.45,.85,.01,.62),P('Rocker length',.4,.85,.01,.58),rpm],
 '\\|B-A\u005cprime\\|=L_c,\\quad\\|B-O_2\\|=L_r','The coupler point is the intersection of two circles. A missing intersection means the requested crank angle is unreachable.',
 ([a,b,c,s],t)=>{const q=t*s*tau/60,left:Point=[-.55,0],right:Point=[.55,0],p:Point=[left[0]+a*Math.cos(q),a*Math.sin(q)],j=linkIntersection(right,p,c,b);
 return {lines:[L([left,right],white),L([left,p],cyan,3),...(j?[L([p,j,right],pink,3)]:[])],dots:[D(...left),D(...right),D(...p),...(j?[D(...j)]:[])],metrics:[['Configuration',j?'Reachable':'Closure constraint not satisfied'],M('Crank phase',q/rad%360)]};}));
add('Flywheel Energy',response([P('Angular speed',0,30,.5,14,'rad/s'),P('Moment of inertia',.1,8,.1,1.5,'kg·m²')],'E=I\\omega^2/2','The disk is treated as a rigid flywheel with the prescribed moment of inertia.','rad/s','Rotational kinetic energy','J',([,i],w)=>i*w*w/2));
add('Compression spring rate',response([P('Wire diameter',1,12,.5,5,'mm'),P('Mean coil diameter',18,70,1,35,'mm'),P('Active turns',3,18,1,8),P('Shear modulus',15,90,1,79,'GPa')],'k=Gd^4/(8nD^3)','Linear close-coiled spring estimate in the elastic regime.','mm','Spring rate','N/mm',([,D,n,G],d)=>1000*G*d**4/(8*n*D**3)));
add('Torsion of a circular shaft',response([P('Torque',0,300,5,100,'N·m'),P('Shaft diameter',12,80,1,35,'mm'),P('Length',.1,3,.05,1,'m')],'\\theta=TL/(GJ)','Elastic, solid circular shaft with a fixed illustrative shear modulus of 79 GPa.','N·m','Twist angle','°',([,d,l],t)=>32*t*l/(79e9*Math.PI*(d*.001)**4)/rad));
add('Hydraulic jack mechanical advantage',response([P('Pump piston diameter',3,30,1,10,'mm'),P('Load piston diameter',35,110,1,65,'mm'),P('Input force',5,100,1,30,'N')],'F_2/F_1=A_2/A_1','Static ideal Pascal relation. Displacement is inversely proportional to the force ratio.','mm','Output force','N',([,d,f],x)=>f*(d/x)**2));
add('Rolling bearing L10 life',response([P('Equivalent load',.5,10,.1,3,'kN'),P('Dynamic capacity',10,50,.5,24,'kN')],'L_{10}=(C/P)^3','Ideal ball-bearing rating life in millions of revolutions. Manufacturer-specific correction and reliability factors are outside the model.','kN','Rating life','million rev',([,c],p)=>(c/p)**3));
add('Turning surface speed',response([P('Workpiece diameter',10,180,1,55,'mm'),P('Spindle speed',100,1500,10,520,'rpm')],'v=\\pi DN','Geometric surface speed at the selected diameter.','mm','Surface speed','m/min',([,n],d)=>Math.PI*d*n/1000));
add('Thread pitch measurement',response([P('Measured turns',1,20,1,8),P('Thread pitch',.4,4,.05,1.25,'mm')],'x=np','Linear advance of a single-start thread.','turns','Thread advance','mm',([,p],n)=>p*n));
add('Screw jack pitch',response([P('Pitch',.5,10,.1,2,'mm'),P('Handle radius',.04,.45,.01,.22,'m')],'F_{out}/F_{in}=2\\pi r/p','Ideal screw-jack force ratio based on work per revolution. This relation omits friction and thread capacity.','mm','Ideal force ratio','×',([,r],p)=>tau*r/(p*.001)));
add('Axial bar elongation',response([P('Axial load',0,60,1,12,'kN'),P('Length',.2,4,.1,1.3,'m'),P('Area',100,1800,10,420,'mm²')],'\\Delta L=FL/(EA)','Linear elastic prismatic steel bar with an illustrative modulus of 200 GPa.','kN','Axial extension','mm',([,l,a],f)=>f*l*1e6/(200e3*a)));
