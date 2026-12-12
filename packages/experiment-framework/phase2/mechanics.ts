import { curve, circle } from '../../geometry-engine';
import { collision, magnitude } from '../../physics-engine/phase2';
import { integrate } from '../../numerical-engine';
import { arrow, cyan,D, gold, graph,L,M,model,P,pink,rad,S,white,type Model,type Point } from './tools';

const speed=P('Initial speed',0,12,.1,3,'m/s');
const gravity=P('Gravity',1,20,.01,9.81,'m/s²');
const mass=P('Mass',.2,10,.1,2,'kg');
const force=P('Force',0,40,.1,12,'N');
const friction=P('Kinetic friction coefficient',0,1,.01,.25);
const angle=P('Slope angle',0,65,1,25,'°');
const drag=P('Quadratic drag constant',.05,2,.01,.2,'kg/m');
const motion=(parameters:Model['parameters'],formula:string,explanation:string,initial:(v:number[])=>[number,number,number],vertical=false)=>model(parameters,formula,explanation,(values,time)=>{
  const [x0,v,a]=initial(values);
  const end=vertical?Math.sqrt(2*x0/-a):4;
  const t=Math.min(time%4,end);
  const position=(s:number)=>x0+v*s+a*s*s/2;
  const velocity=(s:number)=>v+a*s;
  const reference=Math.max(1,Math.abs(x0),Math.abs(position(end)),Math.abs(v*end));
  const p=position(t);
  const rail:Point[]=vertical?[[0,-.72],[0,.72]]:[[-.85,-.3],[.85,-.3]];
  const dot=vertical?D(0,-.72+1.44*p/reference,10,cyan):D(Math.max(-.82,Math.min(.82,.76*p/reference)),-.2,10,cyan);
  const q=dot.point;
  const delta=.3*Math.tanh(velocity(t)/10);
  return {lines:[L(rail,white),...arrow(q,vertical?[q[0],q[1]+delta]:[q[0]+delta,q[1]],gold)],dots:[dot],
    metrics:[M('Time',t,'s'),M('Position',p,'m'),M('Velocity',velocity(t),'m/s'),M('Acceleration',a,'m/s²')],
    data:[S('Position (m) vs time (s)',end,position),S('Velocity (m/s) vs time (s)',end,velocity)]};
});

const collisionModel=(kind:'elastic'|'sticky'|'plane'|'momentum'|'cradle')=>model(
  [P('Mass one',.2,8,.1,2,'kg'),P('Mass two',.2,8,.1,1,'kg'),P('Approach speed',.25,8,.05,2,'m/s'),
    ...(kind==='plane'?[P('Impact angle',0,75,1,30,'°'),P('Restitution',0,1,.01,.8)]:kind==='momentum'?[P('Restitution',0,1,.01,.55)]:[])],
  kind==='sticky'?'v_f=(m_1u_1+m_2u_2)/(m_1+m_2)':'J=\u005cfrac{(1+e)(\u005cmathbf u_1-\u005cmathbf u_2)\u005ccdot\u005cmathbf n}{1/m_1+1/m_2}',
  kind==='cradle'?'Idealized transfer between the first and last bob via successive one-dimensional elastic impacts. Intermediate contact duration and simultaneous compression are omitted.':'An instantaneous, frictionless contact impulse preserves total momentum. Restitution sets the normal departure speed and determines how much kinetic energy is lost.',
  ([m1,m2,u,extra,restitution],clock)=>{
    const theta=kind==='plane'?extra*rad:0;
    const before:Point=[u*Math.cos(theta),u*Math.sin(theta)];
    const outcome=collision(before,[0,0],m1,m2,[1,0],kind==='sticky'?0:kind==='plane'?restitution:kind==='momentum'?extra:1);
    const t=clock%4,contact=t<1.25,elapsed=t-1.25;
    const projection=.46/(Math.max(u,magnitude(outcome.a),magnitude(outcome.b))*2.75);
    const a:Point=contact?[-.10+before[0]*elapsed*projection,before[1]*elapsed*projection]:[-.10+outcome.a[0]*elapsed*projection,outcome.a[1]*elapsed*projection];
    const b:Point=contact?[.10,0]:[.10+outcome.b[0]*elapsed*projection,0];
    const dots=[D(...a,15,cyan,'m₁'),D(...b,15,pink,'m₂')];
    const lines=[L([[-.9,-.13],[.9,-.13]],white,1)];
    if(kind==='cradle'){
      dots.push(...[-.06,0,.06].map(x=>D(x,.12,7,'#9273df')));
      for(const bob of dots)lines.push(L([[bob.point[0]*.38,.56],bob.point],white,1));
    }
    const totalX=m1*before[0];
    const initial=.5*m1*u*u,final=.5*(m1*magnitude(outcome.a)**2+m2*magnitude(outcome.b)**2);
    return {lines,dots,metrics:[M('Momentum x before',totalX,'kg·m/s'),M('Momentum x after',m1*outcome.a[0]+m2*outcome.b[0],'kg·m/s'),M('Momentum y',m1*before[1],'kg·m/s'),M('Energy before',initial,'J'),M('Energy after',final,'J'),M('Energy dissipated',Math.max(0,initial-final),'J')],
      data:[S('Kinetic energy (J) vs time (s)',4,s=>s<1.25?initial:final)]};
  }
);

const rotational=(variant:number)=>model(
  [P('Radius',.1,2,.05,.8,'m'),mass,P('Angular speed',.2,8,.1,2,'rad/s'),P(variant===23?'Angular acceleration':variant===26?'Lever force':variant===30?'Center-of-mass height':'Secondary radius or lever ratio',.1,2,.05,.55,variant===23?'rad/s²':variant===26?'N':'')],
  ({21:'s=r\u005ctheta',22:'F_c=mr\u005comega^2',23:'\u005ctheta=\u005comega_0t+\u005calpha t^2/2',24:'I=\u005cfrac12mr^2',25:'I_1\u005comega_1=I_2\u005comega_2',26:'\u005ctau=rF',27:'v=r\u005comega',28:'K_{rot}=I\u005comega^2/2',29:'\u005cOmega_p=mg\u005cell/(I\u005comega)',30:'\u005ctheta_c=\u005ctan^{-1}(r/h)'} as Record<number,string>)[variant],
  ({
    21:'Angular speed is fixed. The marker traces a circular path at constant distance from the axis.',
    22:'The inward arrow represents the net force that changes the velocity direction. Speed remains constant.',
    23:'A constant angular acceleration increases both angular speed and the growth rate of angular displacement.',
    24:'Compare a uniform disk and a thin hoop of equal mass and radius about their central axes.',
    25:'Changing the radius of an isolated disk changes its moment of inertia. The model adjusts speed to preserve angular momentum.',
    26:'A force acts perpendicular to the lever. The product of force and lever length is the torque about the pivot.',
    27:'An ideal disk rolls without slipping. Its center advances by the same distance as the arc swept at its rim.',
    28:'A uniform disk stores rotational energy. Changing its angular speed changes energy quadratically.',
    29:'The formula is a steady, slow-precession estimate for a spinning disk under a perpendicular gravity torque. Large predicted precession rates indicate a poor approximation.',
    30:'A rigid block on a slowly tilted plane begins tipping when gravity projects beyond the edge of its base. Sliding is excluded.'
  } as Record<number,string>)[variant],
  ([r,m,w,k],clock)=>{
    const t=clock%4,I=.5*m*r*r, w2=w/k**2,alpha=variant===23?k:0;
    const rate=variant===25?w2:variant===29?m*9.81*k/(I*w):w;
    const phi=rate*t+alpha*t*t/2;
    const a=variant===27?-.62+t*.32:0;
    const radius=variant===25?Math.min(.64,.28*k+.13):.43;
    const center:Point=[a,0],q:Point=[a+radius*Math.cos(phi),radius*Math.sin(phi)];
    const lines=[L(circle(a,0,radius),cyan,2.4),L([center,q],pink)];
    if(variant===22)lines.push(...arrow(q,[q[0]*.42,q[1]*.42]));
    if(variant===26)lines.push(...arrow(q,[q[0]-.32*Math.sin(phi),q[1]+.32*Math.cos(phi)]));
    if(variant===27)lines.push(L([[-.9,-radius],[.9,-radius]],white));
    if(variant===30){
      const theta=Math.atan(r/k);
      const plane:Point[]=[[-.76,-.42*Math.tan(theta/2)],[.76,.42*Math.tan(theta/2)]];
      return {lines:[L(plane,cyan),L([[-.20,-.12],[-.20,.35],[.20,.35],[.20,-.12],[-.20,-.12]],pink),...arrow([0,.32],[0,-.42])],dots:[D(0,.32)],metrics:[M('Critical tilt',theta/rad,'°'),M('Half-width',r,'m'),M('Center-of-mass height',k,'m')]};
    }
    const measure=variant===22?M('Inward force',m*r*w*w,'N'):variant===26?M('Applied torque',r*k,'N·m'):variant===29?M('Estimated precession rate',rate,'rad/s'):M('Rotational energy',.5*I*(w+alpha*t)**2,'J');
    const extra=variant===24?M('Thin hoop inertia',m*r*r,'kg·m²'):variant===25?M('Final angular momentum',I*k*k*w2,'kg·m²'):M('Rim speed',r*(rate+alpha*t),'m/s');
    return {lines,dots:[D(...q,8,gold),D(...center,3,white)],metrics:[M('Disk inertia',I,'kg·m²'),M('Initial angular momentum',I*w,'kg·m²'),measure,extra],data:[S('Angular displacement (rad) vs time (s)',4,s=>rate*s+alpha*s*s/2)]};
  }
);

function oscillator(kind:number){
  const parameters=[mass,P('Spring stiffness',.5,20,.1,5,'N/m'),P('Initial displacement',.05,.9,.01,.55,'m')];
  if(kind>=33)parameters.push(P('Damping',0,3,.05,.45,'kg/s'));
  if(kind>=34)parameters.push(P('Drive frequency',.15,5,.05,1.15,'rad/s'));
  return model(parameters,'m\u005cddot{x}+b\u005cdot{x}+kx=F_0\u005ccos(\u005comega t)',
    kind===35?'The steady-state amplitude is computed from the driven damped oscillator solution. A small positive damping floor avoids the ideal divergent resonance.':'A one-dimensional linear spring oscillator. The preview uses fixed-step fourth-order Runge–Kutta. Drive amplitude is zero for free oscillations.',
    ([m,k,a,b=0,w=0],t)=>{
      const c=kind===35?Math.max(.05,b):b;
      const response=(omega:number)=>1/Math.hypot(k-m*omega**2,c*omega);
      if(kind===35){const s=S('Steady amplitude (m) vs drive frequency (rad/s)',5,response,.15);return graph(s,[w,response(w)],[M('Steady amplitude',response(w),'m'),M('Natural angular frequency',Math.sqrt(k/m),'rad/s')]);}
      const at=(duration:number)=>integrate([a,0],duration,([x,v])=>[v,((kind===34?Math.cos(w*duration):0)-c*v-k*x)/m],1/100);
      // Integrate the driving phase as a state so all RK stages see their own time.
      const solve=(duration:number)=>kind===34?integrate([a,0,0],duration,([x,v,s])=>[v,(Math.cos(w*s)-c*v-k*x)/m,1],1/100):at(duration);
      const [x,v]=solve(t%5);
      const end=Math.max(-.7,Math.min(.7,x*.75));
      const spring=curve(32,u=>[-.86+(end+.86)*u,Math.sin(16*Math.PI*u)*.10]);
      return {lines:[L([[-.87,-.26],[-.87,.26]],white),L(spring,cyan,2.2)],dots:[D(end,0,16,pink)],metrics:[M('Displacement',x,'m'),M('Speed',v,'m/s'),M('Mechanical energy',.5*m*v*v+.5*k*x*x,'J'),M('Natural period',2*Math.PI*Math.sqrt(m/k),'s')],data:[S('Displacement (m) vs time (s)',5,s=>solve(s)[0])]};
    });
}
const wave=(kind:number)=>model([P('Wavelength',.25,4,.05,1.6,'m'),P('Frequency',.2,4,.05,1.2,'Hz'),P('Amplitude',.05,.5,.01,.27,'m')],kind===40?'y=2A\u005csin(kx)\u005ccos(\u005comega t)':'y=A\u005csin(kx-\u005comega t)',
  kind===39?'Particle displacement is parallel to propagation. Compressed regions form where nearby points move closer together.':kind===40?'Counterpropagating waves of equal amplitude sum to stationary nodes and oscillating antinodes.':'Particle displacement is perpendicular to the propagation direction.',
  ([lambda,f,a],t)=>{
    const value=(x:number)=>kind===40?2*a*Math.sin(2*Math.PI*x/lambda)*Math.cos(2*Math.PI*f*t):a*Math.sin(2*Math.PI*(x/lambda-f*t));
    const map=(x:number):Point=>kind===39?[x/3*1.7-.85+value(x)*.11,0]:[x/3*1.7-.85,value(x)*.63];
    return {lines:kind===39?[L([[-.9,0],[.9,0]],white,1)]:[L(curve(160,u=>map(3*u)),cyan)],dots:Array.from({length:23},(_,i)=>D(...map(i*3/22),kind===39?5:3,i%3?pink:gold)),metrics:[M('Wave speed',lambda*f,'m/s'),M('Period',1/f,'s')],data:[S('Displacement (m) vs position (m)',3,value)]};
  });

export const mechanics:Record<string,Model>={
  'PHY-003':motion([speed],'x=v_0t','With no acceleration the position graph has constant slope.',([v])=>[0,v,0]),
  'PHY-004':motion([speed,P('Acceleration',-4,8,.1,2,'m/s²')],'x=v_0t+at^2/2','Constant acceleration produces a quadratic position and linear velocity.',([v,a])=>[0,v,a]),
  'PHY-005':motion([P('Drop height',1,40,.5,12,'m'),gravity],'y=h-gt^2/2','A point mass dropped from rest in a uniform gravitational field. Air drag is ignored.',([h,g])=>[h,0,-g],true),
  'PHY-006':motion([angle,friction,gravity],'a=g(\u005csin\u005ctheta-\u005cmu_k\u005ccos\u005ctheta)','Downslope acceleration after release. Below the modeled friction threshold the block remains at rest.',([a,f,g])=>[0,0,g*Math.max(0,Math.sin(a*rad)-f*Math.cos(a*rad))]),
  'PHY-007':motion([speed],'\u005csum F=0\u005cimplies v=\u005cmathrm{constant}','In an inertial frame an object with zero net force retains its initial velocity.',([v])=>[0,v,0]),
  'PHY-008':motion([mass,force],'a=F/m','A constant net force produces an acceleration inversely proportional to mass.',([m,f])=>[0,0,f/m]),
  'PHY-009':model([mass,force],'\u005cmathbf F_{AB}=-\u005cmathbf F_{BA}','Equal and opposite contact forces act on distinct bodies. Different masses generally produce different accelerations.',([m,f])=>({lines:[...arrow([-.35,.08],[-.35-.4*Math.tanh(f/10),.08],cyan),...arrow([.35,.08],[.35+.4*Math.tanh(f/10),.08],pink)],dots:[D(-.35,0,16,cyan,'Body A'),D(.35,0,12,pink,'Body B')],metrics:[M('Force on A',-f,'N'),M('Force on B',f,'N'),M('Acceleration of A',-f/m,'m/s²')]})),
  'PHY-010':motion([speed,P('Observer speed',-10,10,.1,2,'m/s')],'v_{rel}=v-v_{obs}','A Galilean observer moving at constant speed measures the difference between the object and observer speeds.',([v,o])=>[0,v-o,0]),
  'PHY-011':model([mass,force,P('Static friction coefficient',.1,1,.01,.45),friction],'f_s\u005cle\u005cmu_smg','Static friction matches small applied forces up to its threshold. The kinetic coefficient is capped by the static coefficient.',([m,f,s,k],t)=>{
    const threshold=s*m*9.81,a=f>threshold?(f-Math.min(s,k)*m*9.81)/m:0;
    const p=-.55+1.05*Math.tanh(a*(t%3)**2/12);
    return {lines:[L([[-.9,-.2],[.9,-.2]],white),...arrow([p,0],[p+.26,0]),...arrow([p,0],[p-.26*Math.min(1,threshold/Math.max(f,.01)),0],pink)],dots:[D(p,-.11,12,cyan)],metrics:[M('Static threshold',threshold,'N'),M('Acceleration',a,'m/s²'),['Regime',a?'Sliding':'Static']]};
  }),
  'PHY-012':model([mass,gravity,drag],'v(t)=v_T\u005ctanh(gt/v_T),\u005cquad v_T=\u005csqrt{mg/b}','Quadratic opposing drag for a vertically falling object released from rest. The curve approaches terminal speed asymptotically.',([m,g,b],t)=>{const terminal=Math.sqrt(m*g/b),at=(u:number)=>terminal*Math.tanh(g*u/terminal);return graph(S('Downward speed (m/s) vs time (s)',8,at),[t%8,at(t%8)],[M('Terminal speed',terminal,'m/s'),M('Current speed',at(t%8),'m/s')]);}),
  'PHY-013':collisionModel('elastic'),'PHY-014':collisionModel('sticky'),'PHY-015':collisionModel('plane'),'PHY-016':collisionModel('momentum'),'PHY-017':collisionModel('cradle'),
  'PHY-018':model([force,P('Pulse duration',.1,4,.05,1.2,'s'),mass],'J=\u005cint F\u005c,dt=\u005ctfrac12F_{max}\u005cDelta t','A triangular force pulse transfers impulse equal to the area under its force–time curve.',([f,d,m],t)=>{const at=(s:number)=>f*Math.max(0,1-Math.abs(2*s/d-1));return graph(S('Force (N) vs time (s)',d,at),[t%d,at(t%d)],[M('Impulse',f*d/2,'N·s'),M('Velocity change',f*d/(2*m),'m/s')]);}),
  'PHY-019':model([mass,P('Second mass',.2,10,.1,3,'kg'),P('Separation',.2,4,.05,2,'m')],'x_{CM}=(m_1x_1+m_2x_2)/(m_1+m_2)','The center of mass divides the segment in the inverse ratio of the two masses.',([m,n,d])=>({lines:[L([[-.72,0],[.72,0]],white)],dots:[D(-.72,0,12,cyan),D(.72,0,12,pink),D(-.72+1.44*n/(m+n),0,7,gold,'Center of mass')],metrics:[M('Center from mass one',d*n/(m+n),'m'),M('Total mass',m+n,'kg')]})),
  'PHY-020':model([mass,P('Other mass',.2,10,.1,3,'kg'),gravity],'a=g(m_2-m_1)/(m_1+m_2)','A massless rope and frictionless ideal pulley constrain the two masses to opposite accelerations.',([m,n,g],t)=>{
    const a=g*(n-m)/(n+m),y=.48*Math.tanh(a*(t%3)**2/12);
    return {lines:[L(circle(0,.55,.24),cyan),L([[-.24,.55],[-.24,y-.14]],white),L([[.24,.55],[.24,-y-.14]],white)],dots:[D(-.24,y-.14,12,cyan),D(.24,-y-.14,12,pink)],metrics:[M('Acceleration on mass two',a,'m/s²'),M('Rope tension',2*m*n*g/(m+n),'N')]};
  }),
};
for(let n=21;n<=30;n++)mechanics['PHY-'+String(n).padStart(3,'0')]=rotational(n);
for(let n=31;n<=35;n++)mechanics['PHY-'+String(n).padStart(3,'0')]=oscillator(n);
for(let n=38;n<=40;n++)mechanics['PHY-'+String(n).padStart(3,'0')]=wave(n);
