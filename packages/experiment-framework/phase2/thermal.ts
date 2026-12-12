import { curve,circle } from '../../geometry-engine';
import { cyan,D,gold,graph,L,M,model,P,pink,rad,S,violet,white,type Model,type Point } from './tools';
const R=8.314462618;
const k=1.380649e-23;
const c=299792458;
const h=6.62607015e-34;
const electron=1.602176634e-19;
const temperature=P('Temperature',100,850,5,300,'K');
const volume=P('Volume',1,100,.5,24,'L');
const moles=P('Amount of gas',.1,5,.1,1,'mol');
const thermal:Record<string,Model>={};

for(const kind of [81,82,83,84,85]){
 thermal['PHY-0'+kind]=model([temperature,volume,moles],'PV=nRT','The ideal-gas equation uses liters converted to cubic meters. The moving dots are normalized tracers, not a molecular-scale count. Charts hold the other state quantities fixed.',
 ([t,v,n],clock)=>{
   const pressure=n*R*t/v;
   const width=.18+.59*Math.sqrt(v/100);
   const points=Array.from({length:30},(_,i)=>{
     const bounce=(s:number)=>1-2*Math.abs((s%1+1)%1-.5);
     return D(2*width*(bounce(i*.376+clock*(.07+i%5*.018)*Math.sqrt(t/300))-.5),1.28*(bounce(i*.613-clock*(.09+i%7*.014)*Math.sqrt(t/300))-.5),i%4?3:5,i%3?cyan:pink);
   });
   const box:Point[]=[[-width,-.64],[width,-.64],[width,.64],[-width,.64],[-width,-.64]];
   const plot=kind===83?S('Volume (L) vs temperature (K), fixed pressure',850,s=>v*s/t,100):kind===84?S('Pressure (kPa) vs temperature (K), fixed volume',850,s=>n*R*s/v,100):S('Pressure (kPa) vs volume (L), fixed temperature',100,s=>n*R*t/s,1);
   return {lines:[L(box,white,2.5)],dots:points,metrics:[M('Pressure',pressure,'kPa'),M('Temperature',t,'K'),M('Volume',v,'L'),M('Monatomic internal energy',1.5*n*R*t,'J')],data:[plot]};
 });
}
thermal['PHY-086']=model([temperature,P('Molar mass',2,50,1,28,'g/mol')],
 'f(v)=4\u005cpi(m/2\u005cpi kT)^{3/2}v^2e^{-mv^2/(2kT)}','Maxwell speed density for an ideal gas at equilibrium. This density describes speeds rather than signed velocity components.',
 ([t,m])=>{
  const factor=m*.001/(2*R*t),at=(v:number)=>4*Math.PI*(factor/Math.PI)**1.5*v*v*Math.exp(-factor*v*v),mode=1/Math.sqrt(factor);
  return graph(S('Probability density vs speed (m/s)',mode*3.8,at),[mode,at(mode)],[M('Most probable speed',mode,'m/s'),M('Mean speed',2/Math.sqrt(Math.PI*factor),'m/s'),M('RMS speed',Math.sqrt(1.5/factor),'m/s')]);
 });
thermal['PHY-087']=model([P('Hot edge',320,950,5,500,'K'),temperature,P('Conductivity',.1,100,.1,10,'W/(m·K)'),P('Slab length',.1,2,.05,.8,'m')],
 'J=-k\u005cfrac{dT}{dx}','Steady one-dimensional conduction through a uniform slab of constant conductivity. The edge temperatures are fixed and contact resistance is neglected.',
 ([hot,cold,k,d])=>{
  const at=(x:number)=>hot+(cold-hot)*x/d;
  const s=S('Temperature (K) vs distance (m)',d,at);
  return graph(s,[d/2,at(d/2)],[M('Heat flux along +x',k*(hot-cold)/d,'W/m²'),M('Midpoint temperature',at(d/2),'K')]);
 });
thermal['PHY-089']=model([P('Blackbody temperature',800,9500,25,3500,'K')],
 'B_\u005clambda=\u005cfrac{2hc^2}{\u005clambda^5(e^{hc/(\u005clambda kT)}-1)}','Ideal Planck spectral radiance per unit wavelength. The marked peak follows Wien’s displacement relation.',
 ([t])=>{
  const at=(nm:number)=>{const l=nm*1e-9;return 2*h*c*c/(l**5*Math.expm1(h*c/(l*k*t)))*1e-9;};
  const peak=2.897771955e6/t;
  return graph(S('Radiance per nanometer vs wavelength (nm)',Math.max(4500,2*peak),at,80),[peak,at(peak)],[M('Peak wavelength',peak,'nm'),M('Peak radiance',at(peak),'W·sr⁻¹·m⁻²·nm⁻¹')]);
 });
thermal['PHY-090']=model([P('Hot reservoir',350,1000,5,600,'K'),P('Cold-to-hot temperature ratio',.15,.92,.01,.5),P('Isothermal expansion ratio',1.1,3,.05,1.8)],
 '\u005ceta=1-T_c/T_h','An ideal reversible Carnot cycle for a monatomic ideal gas. Two isotherms connect two adiabats. Volumes are normalized to the start state.',
 ([hot,ratio,expansion],t)=>{
  const cold=hot*ratio,g=5/3,stretch=(1/ratio)**(1/(g-1));
  const a=1,b=expansion,c=b*stretch,d=stretch;
  const corner=[a,b,c,d,a],temp=[hot,hot,cold,cold,hot];
  const branches=corner.slice(0,4).map((start,i)=>curve(40,u=>{const v=start+(corner[i+1]-start)*u;return [v,i%2?temp[i]*start**(g-1)/v**g:temp[i]/v] as Point;}));
  const points=branches.flat();
  const s={label:'Normalized pressure vs volume ratio',points};
  return graph(s,points[Math.floor(t*24)%points.length],[M('Carnot efficiency',100*(1-ratio),'%'),M('Cold reservoir',cold,'K'),M('Net work per mole',R*(hot-cold)*Math.log(expansion),'J/mol')]);
 });

thermal['PHY-091']=model([P('Photon wavelength',100,750,1,265,'nm'),P('Work function',1.2,6,.05,2.3,'eV')],
 'K_{max}=hf-\u005cphi','Single-photon photoemission model. Photons below the work-function threshold produce no emitted electrons.',
 ([nm,work])=>{
  const at=(x:number)=>Math.max(0,1239.841984/x-work);
  return graph(S('Maximum kinetic energy (eV) vs wavelength (nm)',750,at,100),[nm,at(nm)],[M('Photon energy',1239.841984/nm,'eV'),M('Threshold wavelength',1239.841984/work,'nm'),['Emission',at(nm)>0?'Above threshold':'Below or at threshold']]);
 });
thermal['PHY-092']=model([P('Electron kinetic energy',1,5000,1,150,'eV')],
 '\u005clambda=h/\u005csqrt{2m_eK}','Uses the nonrelativistic electron momentum approximation. The maximum input is far below the electron rest energy.',
 ([e])=>{const at=(x:number)=>h/Math.sqrt(2*9.1093837139e-31*electron*x)*1e9;return graph(S('de Broglie wavelength (nm) vs energy (eV)',5000,at,1),[e,at(e)],[M('Wavelength',at(e),'nm'),M('Kinetic energy',e,'eV')]);});
thermal['PHY-093']=model([P('Electron kinetic energy',100,5000,10,500,'eV'),P('Plane spacing',.15,.7,.01,.28,'nm'),P('Diffraction order',1,4,1,1)],
 '2d\u005csin\u005ctheta=n\u005clambda','Bragg peak geometry for a crystal with nonrelativistic electron wavelength. Angles are measured relative to the lattice planes. Intensities are not modeled.',
 ([e,d,n])=>{
  const l=h/Math.sqrt(2*9.1093837139e-31*electron*e)*1e9,s=n*l/(2*d);
  const theta=s<=1?Math.asin(s):null;
  const lines=Array.from({length:6},(_,i)=>L([[-.8,-.6+i*.15],[.8,-.6+i*.15]],violet,1));
  if(theta!==null){lines.push(L([[-.8,.15+.8*Math.tan(theta)],[0,.15],[.8,.15+.8*Math.tan(theta)]],cyan,3));}
  return {lines,dots:[D(0,.15,6,gold)],metrics:[M('Electron wavelength',l,'nm'),['Bragg angle',theta===null?'Order absent':M('',theta/rad,'°')[1]]]};
 });
for(const kind of [94,95])thermal['PHY-0'+kind]=model([P('Initial principal level',2,12,1,4),P('Final principal level',1,11,1,2)],
 'E_n=-13.6057/n^2\u005c;\u005cmathrm{eV}','Historical hydrogen energy model. The shells indicate energy levels and do not describe literal classical electron trajectories. The photon energy is the absolute energy difference.',
 ([a,b])=>{
  const energy=(n:number)=>-13.6057/n**2,difference=energy(a)-energy(b);
  const levels=Array.from({length:7},(_,i)=>i+1);
  const lines=kind===94?levels.map(n=>L(circle(0,0,.105*n),n===a?cyan:n===b?pink:violet,1.6)):levels.map(n=>L([[-.66,.64+energy(n)/10],[.66,.64+energy(n)/10]],n===a?cyan:n===b?pink:violet,1.6));
  return {lines,dots:[],metrics:[M('Initial level energy',energy(a),'eV'),M('Final level energy',energy(b),'eV'),M('Photon energy',Math.abs(difference),'eV'),['Transition',difference>0?'Emission':difference<0?'Absorption':'No energy difference']]};
 });
for(const kind of [96,97])thermal['PHY-0'+kind]=model([P('Initial population',20,1000,10,120),P('Half-life',.5,9,.1,2,'s')],
 'N(t)=N_0\u005c,2^{-t/T_{1/2}}','An educational statistical model. The curve is the ensemble expectation. The dots use deterministic pseudo-random lifetimes to show one reproducible sample.',
 ([n,half],t)=>{
   const at=(s:number)=>n*2**(-s/half),clock=t%10;
   const sample=Array.from({length:n},(_,i)=>{const u=((Math.imul(i+1,0x9e3779b1)>>>0)+.5)/4294967296;return -half*Math.log2(u);});
   const alive=sample.filter(l=>l>clock).length;
   if(kind===96)return graph(S('Expected population vs time (s)',10,at),[clock,at(clock)],[M('Expected survivors',at(clock)),M('Sample survivors',alive)]);
   return {lines:[L([[-.8,-.7],[.8,-.7],[.8,.7],[-.8,.7],[-.8,-.7]],white)],dots:sample.slice(0,120).map((l,i)=>D(-.72+i%15*.103,.6-Math.floor(i/15)*.166,3,l>clock?cyan:'#352c54')),metrics:[M('Expected survivors',at(clock)),M('Sample survivors',alive),M('Elapsed half-lives',clock/half)],data:[S('Expected population vs time (s)',10,at)]};
 });
thermal['PHY-098']=model([P('Mass equivalent',.01,10,.01,1,'g')],'E=mc^2','Rest-energy conversion in SI units. This measures the energy equivalent of mass and does not describe a practical conversion mechanism.',
 ([m])=>{const at=(v:number)=>v*.001*c*c;return graph(S('Rest energy (J) vs mass (g)',10,at),[m,at(m)],[M('Rest energy',at(m),'J'),M('Mass',m,'g')]);});
thermal['PHY-099']=model([P('Particle energy',.1,3,.05,1,'eV'),P('Barrier energy',3.2,8,.1,4,'eV'),P('Barrier width',.04,1,.01,.22,'nm')],
 'T=[1+V_0^2\u005csinh^2(\u005ckappa a)/(4E(V_0-E))]^{-1}','Exact stationary transmission probability for a one-dimensional rectangular barrier and an electron below the barrier energy. The diagram represents a potential, not a classical path.',
 ([e,v,w])=>{
  const kap=Math.sqrt(2*9.1093837139e-31*(v-e)*electron)/(h/(2*Math.PI));
  const at=(a:number)=>1/(1+v*v*Math.sinh(kap*a*1e-9)**2/(4*e*(v-e)));
  return graph(S('Transmission probability vs barrier width (nm)',1,at),[w,at(w)],[M('Transmission probability',at(w)),M('Inverse decay length',kap*1e-9,'nm⁻¹')]);
 });
thermal['PHY-100']=model([P('Spin preparation angle',0,180,1,60,'°')],
 'P(+)=\u005ccos^2(\u005ctheta/2),\u005cquad P(-)=\u005csin^2(\u005ctheta/2)','Spin-½ projection probabilities onto the analyzer axis. The branches show probability channels rather than classical spin orientations.',
 ([a])=>{
  const p=Math.cos(a*rad/2)**2;
  return {lines:[L([[-.91,0],[-.22,0],[.65,.49]],cyan,1+p*5),L([[-.22,0],[.65,-.49]],pink,1+(1-p)*5)],dots:[D(.65,.49,8,cyan,'Spin +'),D(.65,-.49,8,pink,'Spin −')],metrics:[M('Spin + probability',p),M('Spin − probability',1-p)],data:[S('Spin + probability vs angle (°)',180,d=>Math.cos(d*rad/2)**2)]};
 });
export { thermal };
