import { circle,curve } from '../../geometry-engine';
import { magnitude,pointField,scale,unit,verlet } from '../../physics-engine/phase2';
import { arrow,cyan,D,gold,graph,L,M,model,P,pink,S,violet,white,type Model,type Point } from './tools';
const mass=P('Mass',.2,10,.1,2,'kg');
const mu=P('Gravitational parameter',.2,8,.05,1.2,'m³/s²');
const radius=P('Reference radius',.5,6,.05,2,'m');
const q=P('Charge',-8,8,.1,3,'µC');
const q2=P('Second charge',-8,8,.1,-3,'µC');
const fieldStrength=P('Magnetic field',.05,2,.01,.4,'T');
const speed=P('Transverse speed',.1,5,.05,1.5,'m/s');
const field:Record<string,Model>={};
function orbit(kind:number){
 return model([mu,radius,P('Eccentricity',0,.8,.01,.42)],'r=a(1-e\u005ccos E),\u005cquad E-e\u005csin E=nt','A Newtonian bound orbit in the plane. Kepler’s equation is solved for eccentric anomaly with Newton iteration. Distance uses the focus as origin.',
   ([gm,a,selected],t)=>{
    const e=kind===45?0:selected,n=Math.sqrt(gm/a**3),period=2*Math.PI/n;
    const anomaly=(s:number)=>{const mean=(s*n)%(2*Math.PI);let E=mean;for(let i=0;i<16;i++)E-=(E-e*Math.sin(E)-mean)/(1-e*Math.cos(E));return E;};
    const orbitAt=(E:number):Point=>[.65*(Math.cos(E)-e),.65*Math.sqrt(1-e*e)*Math.sin(E)];
    const E=anomaly(t),position=orbitAt(E),r=a*(1-e*Math.cos(E));
    const ring=L(curve(160,u=>orbitAt(u*2*Math.PI)),cyan);
    const lines=[ring];
    if(kind===48)for(let i=0;i<4;i++){const start=i*period/4;lines.push(L([[0,0],...curve(16,u=>orbitAt(anomaly(start+u*period/12))),[0,0]],i%2?pink:gold,1));}
    const data=kind===49?S('Period (s) vs semimajor axis (m)',8,u=>2*Math.PI*Math.sqrt(u**3/gm),.3):S('Radius (m) vs time (s)',period,s=>a*(1-e*Math.cos(anomaly(s))));
    return {lines,dots:[D(0,0,9,gold,'Focus'),D(...position,7,pink)],metrics:[M('Radius',r,'m'),M('Period',period,'s'),M('Orbital speed',Math.sqrt(gm*(2/r-1/a)),'m/s'),M('Specific angular momentum',Math.sqrt(gm*a*(1-e*e)),'m²/s'),M('Specific energy',-gm/(2*a),'J/kg')],data:[data]};
 });
}
for(let i=45;i<=49;i++)field['PHY-0'+i]=orbit(i);
for(const kind of [41,43,44]){
 field['PHY-0'+kind]=model([mu,radius,mass],kind===41?'F=mGM/r^2':kind===43?'\u005cPhi=-GM/r':'v_{esc}=\u005csqrt{2GM/r}',
   'Newtonian point-mass gravity outside a spherical body. Escape speed assumes zero speed at infinite distance and neglects further forces.',
   ([gm,r,m])=>{
     const at=(x:number)=>kind===41?m*gm/x**2:kind===43?-gm/x:Math.sqrt(2*gm/x);
     const units=kind===41?'N':kind===43?'J/kg':'m/s';
     return graph(S('Magnitude or signed value ('+units+') vs radius (m)',7,at,.5),[r,at(r)],[M('Value at radius',at(r),units),M('Radius',r,'m')]);
   });
}
field['PHY-050']=model([mass,P('Second mass',.2,10,.1,1,'kg'),P('Initial separation',1,5,.05,2,'m')],
 'a=-G(m_1+m_2)x/|x|^3','Normalized Newtonian problem with G=1 and circular initial relative motion. Velocity Verlet integrates the relative position; the barycenter stays fixed.',
 ([m,n,r],t)=>{
  const total=m+n,acc=(p:Point)=>scale(p,-total/magnitude(p)**3);
  let state={position:[r,0] as Point,velocity:[0,Math.sqrt(total/r)] as Point};
  for(let i=0;i<Math.floor(t*120);i++)state=verlet(state.position,state.velocity,acc,1/120);
  const a=scale(state.position,-.78*n/(r*total)),b=scale(state.position,.78*m/(r*total));
  const energy=magnitude(state.velocity)**2/2-total/magnitude(state.position);
  return {lines:[L(circle(0,0,.78*n/total),violet),L(circle(0,0,.78*m/total),cyan)],dots:[D(...a,10,pink),D(...b,12,gold)],metrics:[M('Separation',magnitude(state.position),'normalized units'),M('Specific energy',energy),M('Energy drift',energy+total/(2*r))]};
 });

function sourceLab(kind:number){
 const gravity=kind===42,one=kind===52||gravity,potential=kind===55;
 return model(gravity?[mu,radius]:[q,...(one?[]:[q2]),P('Source separation',.15,1.2,.01,.76,'m')],potential?'V=k\u005csum_i q_i/r_i':'\u005cmathbf E=k\u005csum_i q_i\u005cmathbf r_i/r_i^3',
  gravity?'The Newtonian field points inward. The point mass is softened within 4 cm to keep the numerical preview finite.':'Superposition of softened Coulomb point sources. Effective radius is 4 cm; measurements inside that radius represent the softened model. Select the canvas to move the probe.',
  (values,t,points)=>{
    const position=points.length?[(points.at(-1)![0]-.5)*2.2,(.5-points.at(-1)![1])*2.2] as Point:[.32,.32] as Point;
    const k=gravity?1:8987.55179;
    const sep=one?0:values[2];
    const sources=[{position:[-sep/2,0] as Point,strength:gravity?-values[0]:values[0]}];
    if(!one)sources.push({position:[sep/2,0],strength:kind===53?-values[0]:values[1]});
    const at=(p:Point)=>pointField(p,sources,.04);
    const lines=[];
    for(let ix=-4;ix<=4;ix++)for(let iy=-3;iy<=3;iy++){
      const point:Point=[ix*.19,iy*.21],f=at(point).field;
      if(!magnitude(f))continue;
      const d=scale(unit(f),.085);
      lines.push(...arrow(point,[point[0]+d[0],point[1]+d[1]],magnitude(f)>15?pink:cyan));
    }
    for(const source of sources)for(let i=0;i<10;i++){
      const theta=i*2*Math.PI/10;
      const trail:Point[]=[[source.position[0]+.064*Math.cos(theta),source.position[1]+.064*Math.sin(theta)]];
      for(let j=0;j<105;j++){
        const p=trail.at(-1)!,f=scale(unit(at(p).field),.018*Math.sign(source.strength));
        if(Math.abs(p[0])>.94||Math.abs(p[1])>.86||!magnitude(f))break;
        trail.push([p[0]+f[0],p[1]+f[1]]);
      }
      lines.push(L(trail,source.strength<0?'#a882ff72':'#ed78f589',1));
      if(trail.length>4)lines.push(L(trail.slice(Math.floor(t*11)%trail.length,Math.floor(t*11)%trail.length+8),gold,1.7));
    }
    const dots=sources.map(s=>D(...s.position,10,s.strength<0?cyan:pink,s.strength<0?'−':'+'));
    dots.push(D(...position,6,gold,'Probe'));
    const probe=at(position);
    return {lines,dots,metrics:[M(gravity?'Gravitational field':'Electric field',k*magnitude(probe.field),gravity?'m/s²':'N/C'),M('Potential',k*probe.potential,gravity?'J/kg':'V'),M('Probe x',position[0],'m'),M('Probe y',position[1],'m')]};
  });
}
for(const i of [42,52,53,54,55])field['PHY-0'+i]=sourceLab(i);
field['PHY-051']=model([q,q2,radius],'F=k|q_1q_2|/r^2','The sign of the charge product determines attraction or repulsion. Charges are in microcoulombs.',([a,b,r])=>{
 const f=8.9875517923e-3*a*b/r**2;
 return {lines:[L([[-.7,0],[.7,0]],white,1),...arrow([-.48,0],[-.48-.25*Math.sign(f),0],pink),...arrow([.48,0],[.48+.25*Math.sign(f),0],cyan)],dots:[D(-.48,0,11,pink),D(.48,0,11,cyan)],metrics:[M('Force magnitude',Math.abs(f),'N'),['Interaction',f>0?'Repulsive':f<0?'Attractive':'No force']]};
});
field['PHY-056']=model([P('Field strength',-12,12,.1,3,'N/C'),P('Charge',-4,4,.1,1,'C'),mass,speed],'\u005cmathbf a=q\u005cmathbf E/m','A uniform transverse electric field accelerates the test particle. Motion is nonrelativistic.',([e,q,m,v],t)=>{
 const a=q*e/m,at=(s:number):Point=>[s/2-.8,Math.max(-.88,Math.min(.88,a*s*s/(3+Math.abs(a)*9)))];
 return {lines:[L(curve(100,u=>at(3*u)),cyan)],dots:[D(...at(t%3),9,pink)],metrics:[M('Transverse acceleration',a,'m/s²'),M('Longitudinal speed',v,'m/s'),M('Transverse velocity',a*(t%3),'m/s')],data:[S('Transverse displacement (m) vs time (s)',3,u=>a*u*u/2)]};
});
for(const kind of [57,58])field['PHY-0'+kind]=model([P('Plate area',.01,1,.01,.1,'m²'),P('Plate gap',.001,.02,.001,.004,'m'),P('Voltage',1,25,.5,9,'V'),P('Relative permittivity',1,8,.1,kind===58?3:1)],'C=\u005cepsilon_0\u005cepsilon_rA/d','Ideal parallel plates. Fringing fields are ignored; the dielectric uniformly fills the plate gap.',([a,d,v,e])=>{
 const c=8.8541878128e-12*e*a/d,y=.14+16*d;
 return {lines:[L([[-.8,y],[.8,y]],pink,4),L([[-.8,-y],[.8,-y]],cyan,4),...Array.from({length:9},(_,i)=>arrow([i*.17-.68,y-.03],[i*.17-.68,-y+.03],gold)).flat()],dots:[],metrics:[M('Capacitance',c*1e12,'pF'),M('Stored energy',.5*c*v*v,'J'),M('Plate field',v/d,'V/m')]};
});

for(const kind of [65,66,67])field['PHY-0'+kind]=model([fieldStrength,speed,mass,P('Charge magnitude',.2,5,.1,1,'C'),...(kind===67?[P('Transverse electric field',-2,2,.1,.4,'V/m')]:[])],
 'r=mv_\u005cperp/(|q|B),\u005cquad \u005comega=|q|B/m','Nonrelativistic uniform fields. The path is an analytic gyro-orbit in the electric drift frame, with E cross B drift added in the combined-field case.',
 ([b,v,m,q,e=0],t)=>{
  const w=q*b/m,r=v/w,drift=e/b;
  const at=(s:number):Point=>[.44*Math.cos(s*w)+.25*Math.tanh(drift*s/Math.max(1,r)),.44*Math.sin(s*w)];
  return {lines:[L(curve(180,u=>at(u*2*Math.PI/w)),cyan,2.5),...arrow(at(t),at(t+.45),gold)],dots:[D(...at(t),9,pink)],metrics:[M('Gyro-radius',r,'m'),M('Gyro-frequency',w,'rad/s'),M('Drift speed',drift,'m/s'),M('Magnetic force magnitude',q*v*b,'N')],data:[S('Gyro-radius (m) vs magnetic field (T)',2,x=>m*v/(q*x),.05)]};
 });
for(const i of [62,63,64])field['PHY-0'+i]=model([P('Current',.1,12,.1,3,'A'),radius,P('Turns or turn density',1,200,1,28)],i===62?'B=\u005cmu_0 I/(2\u005cpi r)':i===63?'B_z=\u005cmu_0IR^2/[2(R^2+z^2)^{3/2}]':'B=\u005cmu_0nI',
 i===62?'Long straight wire in vacuum, with circular field lines. End effects are ignored.':i===63?'On-axis field of a circular coil. The chart samples the symmetry axis.':'Long-solenoid approximation. The winding density is turns per meter and the plotted field inside is uniform.',
 ([current,r,n],t)=>{
   const k=4*Math.PI*1e-7;
   const at=(d:number)=>i===62?k*current/(2*Math.PI*d):i===63?k*current*n*r*r/(2*(r*r+d*d)**1.5):k*n*current;
   const d=i===63?r:r;
   const lines=i===62?[.17,.31,.47,.66,.81].map(x=>L(circle(0,0,x),cyan)):i===63?[L(curve(90,u=>[.18*Math.sin(u*2*Math.PI),.66*Math.cos(u*2*Math.PI)]),pink),...arrow([-.84,0],[.84,0],cyan)]:Array.from({length:7},(_,j)=>arrow([-.76,j*.13-.39],[.76,j*.13-.39],cyan)).flat();
   const dots=i===62?[D(0,0,10,pink,'Wire'),D(.64*Math.cos(t),.64*Math.sin(t),7,gold)]:[D(.35,0,7,gold,'Probe')];
   return {lines,dots,metrics:[M('Field strength at probe',at(d)*1e6,'µT'),M('Current',current,'A')],data:[S('Magnetic field (µT) vs distance (m)',6,s=>at(s)*1e6,.1)]};
 });
for(const kind of [68,69])field['PHY-0'+kind]=model([P('Field amplitude',.05,1,.01,.35,'T'),P('Coil area',.01,.5,.01,.1,'m²'),P('Turns',1,100,1,30),P('Rotation rate',.1,8,.1,2,'rad/s')],
 '\u005cPhi=NBA\u005ccos(\u005comega t),\u005cqquad\u005cmathcal E=-d\u005cPhi/dt','A rotating coil in a uniform field. Voltage is the negative rate of change of its flux linkage. Coil resistance and self-inductance are omitted.',
 ([b,a,n,w],t)=>{const flux=n*b*a,volts=(s:number)=>flux*w*Math.sin(w*s);return graph(S('Induced EMF (V) vs time (s)',6,volts),[t%6,volts(t%6)],[M('Flux linkage',flux*Math.cos(w*t),'Wb·turn'),M('Induced EMF',volts(t),'V')]);});
field['PHY-070']=model([P('Wavelength',.5,5,.05,1.5,'m'),P('Field amplitude',.1,3,.1,1,'V/m')],'c=f\u005clambda,\u005cquad B_0=E_0/c','An ideal vacuum plane wave. The electric and magnetic field components are transverse to the propagation axis and in phase. Magnetic display amplitude is normalized.',([lambda,a],t)=>{
 const f=299792458/lambda,at=(x:number)=>Math.sin(2*Math.PI*x/lambda-t*2);
 return {lines:[L(curve(180,u=>[1.8*u-.9,.44*at(5*u)]),cyan),L(curve(180,u=>[1.8*u-.9+.18*at(5*u),.22*at(5*u)]),pink)],dots:[],metrics:[M('Physical frequency',f,'Hz'),M('Electric amplitude',a,'V/m'),M('Magnetic amplitude',a/299792458,'T')]};
});

function circuit(kind:number){
 const supply=P('Supply voltage',.1,24,.1,9,'V'),R=P('Resistance',1,100,1,20,'Ω'),R2=P('Second resistance',1,100,1,35,'Ω');
 const ps=kind===71?[supply,R]:kind<=75?[supply,R,R2]:kind===76?[supply,R,P('Capacitance',.01,.25,.01,.08,'F')]:kind===77?[supply,R,P('Inductance',.1,10,.1,2,'H')]:kind===78?[supply,R,P('Inductance',.1,10,.1,2,'H'),P('Capacitance',.01,.25,.01,.08,'F'),P('Drive frequency',.1,8,.1,1.2,'Hz')]:kind===79?[supply,R,P('Frequency',.2,8,.1,2,'Hz')]:[supply,P('Primary turns',10,500,5,100),P('Secondary turns',10,500,5,150)];
 const equations:Record<number,string>={71:'I=V/R',72:'R_s=R_1+R_2',73:'1/R_p=1/R_1+1/R_2',74:'I=I_1+I_2',75:'V-I R_1-I R_2=0',76:'V_C=V(1-e^{-t/(RC)})',77:'I=V/R(1-e^{-Rt/L})',78:'|Z|=\u005csqrt{R^2+(\u005comega L-1/(\u005comega C))^2}',79:'v=V_0\u005csin(\u005comega t)',80:'V_s/V_p=N_s/N_p'};
 return model(ps,equations[kind],kind>=76?'Analytical ideal-circuit model. The oscilloscope reports the simulated response. Flow markers indicate conventional current.':'Ideal DC resistors and source. Series branches share current; parallel branches share voltage. Flow markers follow conventional current.',
 ([v,r,s=0,c=1,f=1],t)=>{
   let response=(u:number)=>v/r+0*u,label='Current (A)',secondary=v,frequency=f;
   if(kind===72||kind===75)response=()=>v/(r+s);
   if(kind===73||kind===74)response=()=>v/r+v/s;
   if(kind===76){response=u=>v*(1-Math.exp(-u/(r*s)));label='Capacitor voltage (V)';}
   if(kind===77)response=u=>v/r*(1-Math.exp(-r*u/s));
   if(kind===78){const w=2*Math.PI*f,reactance=w*s-1/(w*c);response=u=>v/Math.hypot(r,reactance)*Math.sin(w*u-Math.atan2(reactance,r));}
   if(kind===79){frequency=s;response=u=>v/r*Math.sin(2*Math.PI*s*u);}
   if(kind===80){secondary=v*s/r;response=u=>secondary*Math.sin(2*Math.PI*u);label='Secondary voltage (V)';}
   const lines=[L([[-.8,-.50],[-.8,.52],[-.22,.52]],cyan),L([[.22,.52],[.8,.52],[.8,-.5],[-.8,-.5]],cyan),L(curve(20,u=>[-.22+.44*u,.52+.1*Math.sin(8*Math.PI*u)]),gold,2.5)];
   if(kind===73||kind===74)lines.push(L([[-.8,.1],[.8,.1]],pink,2));
   const dots=[D(-.8,0,9,pink,'Source'),D(-.76+((t*.5)%1)*1.52,-.5,6,white)];
   const metrics=[M('Supply',v,'V'),M(label,response(t%4))];
   if(kind===74)metrics.push(M('Branch one',v/r,'A'),M('Branch two',v/s,'A'));
   if(kind===75)metrics.push(M('Loop residual',v-response(0)*(r+s),'V'));
   if(kind===78)metrics.push(M('Resonance frequency',1/(2*Math.PI*Math.sqrt(s*c)),'Hz'));
   if(kind===79)metrics.push(M('Drive frequency',frequency,'Hz'));
   if(kind===80)metrics.push(M('Secondary peak voltage',secondary,'V'));
   return {lines,dots,metrics,data:[S(label+' vs time (s)',4,response)]};
 });
}
for(let i=71;i<=80;i++)field['PHY-0'+i]=circuit(i);
field['PHY-059']=circuit(76);
export const fields=field;
