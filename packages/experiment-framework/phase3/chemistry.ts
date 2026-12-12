import { circle } from '../../geometry-engine';
import { angle,balance,distance,elements,excessPH,molarMass,weakAcid,type Vec3 } from '../../numerical-engine/chemistry';
import { D,L,M,P,S,cyan,gold,graph,model,pink,rad,violet,white,type Model,type Point } from '../phase2/tools';

export const experiments:Record<string,Model>={};
const set=(n:number,m:Model)=>{experiments['CHEM-'+String(n).padStart(3,'0')]=m;};
const element=P('Atomic number',1,118,1,8);
const shellOrder=[[1,0],[2,0],[2,1],[3,0],[3,1],[4,0],[3,2],[4,1],[5,0],[4,2],[5,1],[6,0],[4,3],[5,2],[6,1],[7,0],[5,3],[6,2],[7,1]];
export const configuration=(n:number)=>{
 let left=n;
 return shellOrder.flatMap(([shell,l])=>{
   const used=Math.min(left,2*(2*l+1));left-=used;
   return used?[{shell,l,count:used,label:shell+'spdf'[l]+String(used)}]:[];
 });
};
for(const i of [2,3,4,5,6,7,8,10]){
 const params=i===3||i===4?[element,P('Neutron count',0,180,1,8)]:i===10?[element,P('Net positive charge',-2,5,1,1)]:[element];
 set(i,model(params,i===4?'A=Z+N':'N_e=Z-q',
 'Shell occupancy is a bookkeeping diagram. Aufbau filling uses an idealized ordering and does not encode observed configuration exceptions. Mass number counts nucleons; standard atomic weight is a different quantity.',
 ([z,v=0])=>{
  const e=elements[z-1],electrons=Math.max(0,z-(i===10?v:0)),levels=configuration(electrons);
  const rings=Array.from({length:Math.max(1,...levels.map(x=>x.shell))},(_,j)=>.13+(j+1)*.085);
  const dots=[D(0,0,15,pink,e.symbol)];
  for(const [j,r] of rings.entries()){
    const n=levels.filter(s=>s.shell===j+1).reduce((sum,s)=>sum+s.count,0);
    for(let x=0;x<n;x++){const w=2*Math.PI*x/n;dots.push(D(r*Math.cos(w),r*Math.sin(w),3,j%2?pink:cyan));}
  }
  if(i===7||i===8){
    const current=levels.at(-1),boxes=current?2*current.l+1:1,occupied=current?.count??0;
    return {lines:Array.from({length:boxes},(_,k)=>{const x=-.79+k*1.58/boxes;return L([[x,-.25],[x+.18,-.25],[x+.18,.25],[x,.25],[x,-.25]],violet);}),dots:Array.from({length:occupied},(_,k)=>D(-.75+(k%boxes)*1.58/boxes+.075*Math.floor(k/boxes),0,4,k<boxes?cyan:pink,k<boxes?'↑':'↓')),metrics:[['Subshell',current?.label??'Empty'],M('Occupied electron slots',occupied),M('Orbitals in subshell',boxes),M('Paired orbitals',Math.max(0,occupied-boxes))]};
  }
  return {lines:rings.map(r=>L(circle(0,0,r),violet,1)),dots,metrics:[['Element',e.name],M('Protons',z),M('Electrons',electrons),...(i===4||i===3?[M('Neutrons',v),M('Mass number',z+v)]:[]),...(i===10?[M('Net charge',z-electrons,'e')]:[]),['Idealized configuration',levels.map(l=>l.label).join(' ')||'Bare nucleus']]};
 }));
}
set(9,model([P('Maximum atomic number',5,118,1,30)],'A_r\\;\\text{versus}\\;Z','Plots the bundled CIAAW abridged standard atomic weights. Elements without a standard value are omitted.',([max])=>{
 const rows=elements.slice(0,max).filter(e=>e.weight!=null),p=rows.at(-1)!;
 return graph({label:'Standard atomic weight vs atomic number',points:rows.map(e=>[e.number,e.weight!])},[p.number,p.weight!],[M('Elements plotted',rows.length),['Last plotted element',p.name]]);
}));

export type Atom={symbol:string;point:Vec3};
export type Bond={a:number;b:number;order:number};
export const examples:Record<string,{atoms:Atom[];bonds:Bond[]}>={};
function shape(name:string,symbol:string,ends:Vec3[],outer='H',order=1){
 examples[name]={atoms:[{symbol,point:[0,0,0]},...ends.map(point=>({symbol:outer,point}))],bonds:ends.map((_,i)=>({a:0,b:i+1,order}))};
}
shape('Water','O',[[.757,.586,0],[-.757,.586,0]]);
shape('Methane','C',[[.629,.629,.629],[-.629,-.629,.629],[-.629,.629,-.629],[.629,-.629,-.629]]);
shape('Ammonia','N',Array.from({length:3},(_,i)=>[.94*Math.cos(i*2*Math.PI/3),.38,.94*Math.sin(i*2*Math.PI/3)]));
shape('Carbon dioxide','C',[[-1.16,0,0],[1.16,0,0]],'O',2);
shape('Hydrogen','H',[[.741,0,0]]);
shape('Nitrogen','N',[[1.10,0,0]],'N',3);
shape('Oxygen','O',[[1.21,0,0]],'O',2);
shape('Hydrogen fluoride','F',[[.917,0,0]]);
export const atomColor:Record<string,string>={H:'#e5e8ff',C:'#8e92b8',O:'#ff616e',N:'#5d9eff',F:'#62df95'};
const moleculeNames=Object.keys(examples);
export function moleculeFrame(name:string,rotation:number,mode=0):ReturnType<Model['frame']>{
 const {atoms,bonds}=examples[name];
 const q=rotation*rad;
 const coords=atoms.map(({point:[x,y,z]}):Point=>[.54*(x*Math.cos(q)+z*Math.sin(q)),.54*(y*.92+.35*(-x*Math.sin(q)+z*Math.cos(q)))]);
 const chemical=new Map<string,number>();
 for(const a of atoms)chemical.set(a.symbol,(chemical.get(a.symbol)??0)+1);
 const mass=molarMass(chemical);
 const alpha=atoms.length>=3?angle(atoms[1].point,atoms[0].point,atoms[2].point):null;
 return {lines:mode===1?[]:bonds.map(b=>L([coords[b.a],coords[b.b]],white,mode===2?1:2+2*b.order)),dots:atoms.map((a,i)=>D(...coords[i],mode===1?27:mode===2?5:a.symbol==='H'?10:17,atomColor[a.symbol]??pink,a.symbol)),metrics:[
 ['Molecule',name],['Formula',[...chemical].map(([s,n])=>s+(n===1?'':n)).join('')],M('Atoms',atoms.length),M('Bond count',bonds.length),M('First bond length',distance(atoms[0].point,atoms[1].point),'Å'),...(mass===null?[]:[M('Molar mass',mass,'g/mol')]),...(alpha===null?[]:[M('First bond angle',alpha,'°')])
 ]};
}
const molecularSelection={...P('Molecule',0,moleculeNames.length-1,1,0),choices:moleculeNames};
export const moleculeModel=model([molecularSelection,P('View angle',0,360,1,35,'°'),{...P('Display',0,2,1,0),choices:['Ball and stick','Space filling','Wireframe']}],
 'm=\\sum_i n_i A_{r,i}','Procedural approximate textbook geometries. Distances are illustrative ångströms, not optimized or database coordinates.',([i,rotation,mode])=>moleculeFrame(moleculeNames[i],rotation,mode));
for(const i of [12,16,19,23,24,25]){
 if(i===19)continue;
 set(i,model([molecularSelection,P('View angle',0,360,1,35,'°')],
  i===25?'\\cos\\theta=\\mathbf{u}\\cdot\\mathbf{v}/(|\\mathbf u||\\mathbf v|)':'\\text{Molecular geometry from atomic positions}',
  i===16?'Compare standard molecular shapes: bent water, tetrahedral methane, pyramidal ammonia and linear carbon dioxide.':i===12?'The bond graph identifies ordinary shared-electron bonds. It does not calculate quantum electron density.':'Geometry uses idealized textbook coordinates. The space-filling display suggests relative occupied volume.',
  ([m,r])=>moleculeFrame(moleculeNames[m],r,i===24?1:0)));
}
for(const i of [17,18,20]){
 set(i,model([P(i===18?'Angle between bond dipoles':'Dipole angle',0,180,1,104,'°'),P('First dipole magnitude',.1,4,.1,1.4,'D'),P('Second dipole magnitude',.1,4,.1,1.4,'D')],
 '\\mathbf{p}=\\sum_i\\mathbf{p}_i',
 'Ideal point dipoles. The geometry and vector strengths are input assumptions, not molecular calculations. The interaction view compares aligned point-dipole scaling as distance changes.',
 ([a,b,c])=>{
  const q=a*rad,x=b+c*Math.cos(q),y=c*Math.sin(q),total=Math.hypot(x,y);
  if(i===20){const at=(r:number)=>-b*c*Math.cos(q)/r**3;return graph(S('Normalized dipolar orientation term vs separation',4,at,.5),[1,at(1)],[M('Relative energy at unit separation',at(1))]);}
  return {lines:[L([[0,0],[b/6,0]],cyan,3),L([[0,0],[c*Math.cos(q)/6,c*Math.sin(q)/6]],pink,3),L([[0,0],[x/10,y/10]],gold,4)],dots:[D(0,0,7,white)],metrics:[M('Bond angle',a,'°'),M('Resultant dipole',total,'D')]};
 }));
}
export function hydrogen(n:number,l:number,r:number){
  if(n===1)return 2*Math.exp(-r);
  if(n===2&&l===0)return (2-r)*Math.exp(-r/2)/(2*Math.sqrt(2));
  if(n===2)return r*Math.exp(-r/2)/(2*Math.sqrt(6));
  return 4*r*r*Math.exp(-r/3)/(81*Math.sqrt(30));
}
const orbitalOptions=[[1,0],[2,0],[2,1],[3,2]];
export const orbital=(fixed?:number)=>model([...(fixed===undefined?[{...P('Orbital',0,3,1,2),choices:['1s','2s','2p','3d']}]:[]),P('Contour threshold',.05,.88,.01,.30),P('Slice view angle',0,180,1,32,'°')],
 '\\rho=|\\psi|^2,\\qquad P(r)=r^2|R_{nl}(r)|^2',
 'Analytic hydrogenic radial functions and real angular factors. The visualization is a two-dimensional phase-colored probability cross-section. The contour threshold suppresses dim points. Orbitals are not particle paths.',
 (values)=>{
  const [orb,threshold,rotation]=fixed===undefined?values:[fixed,...values],[n,l]=orbitalOptions[orb];
  const bound=n===1?5:n===2?14:23;
  const nodes:{x:number;y:number;amplitude:number}[]=[];
  for(let iy=-22;iy<=22;iy++)for(let ix=-22;ix<=22;ix++){
    const x=ix/23,y=iy/23,r=Math.hypot(x,y)*bound,phi=Math.atan2(y,x)+rotation*rad;
    const angular=l===0?1:l===1?Math.cos(phi):Math.sin(2*phi);
    nodes.push({x:x*.77,y:y*.77,amplitude:hydrogen(n,l,r)*angular});
  }
  const peak=Math.max(...nodes.map(p=>Math.abs(p.amplitude)));
  return {lines:[L([[-.82,0],[.82,0]],white,1),L([[0,-.82],[0,.82]],white,1)],
    dots:nodes.filter(p=>Math.abs(p.amplitude)>peak*threshold).map(p=>D(p.x,p.y,2.5+2*Math.abs(p.amplitude)/peak,p.amplitude>0?cyan:pink)),
    metrics:[['Orbital',n+'spd'[l]],M('Radial nodes',n-l-1),M('Angular nodes',l),M('Relative amplitude cutoff',threshold)],
    data:[S('Radial probability density per Bohr radius',bound,r=>r*r*hydrogen(n,l,r)**2)]};
 });
for(const [i,k] of [[31,0],[32,1],[33,2],[34,3],[35,undefined],[36,undefined]] as const)set(i,orbital(k));

export const reactions=[
 {name:'Water formation',left:['H2','O2'],right:['H2O']},
 {name:'Carbonate decomposition',left:['CaCO3'],right:['CaO','CO2']},
 {name:'Photosynthesis net equation',left:['CO2','H2O'],right:['C6H12O6','O2']},
 {name:'Magnesium oxide formation',left:['Mg','O2'],right:['MgO']},
 {name:'Salt and water neutralization',left:['HCl','NaOH'],right:['NaCl','H2O']}
];
for(let i=42;i<=50;i++){
 set(i,model([{...P('Reaction',0,4,1,0),choices:reactions.map(r=>r.name)},P('First reactant',.1,12,.1,3,'mol'),P('Second reactant',.1,12,.1,2,'mol'),...(i===49?[P('Actual yield',0,400,1,20,'g')]:[])],
 '\\xi_{max}=\\min_i(n_i/\\nu_i)',
 'The reaction is a symbolic conservation exercise. Integer coefficients come from the elemental composition matrix. Product yield assumes complete conversion of the limiting reactant.',
 ([r,a,b,y=0],t)=>{
   const reaction=reactions[r],result=balance(reaction.left,reaction.right),inputs=[a,b],out=result.coefficients.slice(reaction.left.length);
   const extent=Math.min(...reaction.left.map((_,j)=>inputs[j]/result.coefficients[j]));
   const product=out[0]*extent*(molarMass(result.atoms[reaction.left.length])??0);
   const charts=result.symbols.map(s=>[s,result.atoms.slice(0,reaction.left.length).reduce((acc,k,j)=>acc+(k.get(s)??0)*result.coefficients[j],0)] as const);
   const lines=charts.map(([,n],j)=>L([[-.72+j*.32,-.56],[-.72+j*.32,-.56+1.2*n/Math.max(...charts.map(([,n])=>n))]],j%2?pink:cyan,14));
   return {lines,dots:[D(-.73+(t%3)*.46,.68,7,gold),...charts.map(([s],j)=>D(-.72+j*.32,-.71,2,white,s))],
    metrics:[['Balanced equation',reaction.left.map((s,j)=>result.coefficients[j]+s).join(' + ')+' → '+reaction.right.map((s,j)=>out[j]+s).join(' + ')],M('Reaction extent',extent,'mol'),M('First product yield',product,'g'),...reaction.left.map((s,j)=>M('Excess '+s,Math.max(0,inputs[j]-extent*result.coefficients[j]),'mol')),...(i===49?[M('Percent yield',100*y/product,'%')]:[])]};
 }));
}
const concentration=P('Initial concentration',.01,2,.01,.9,'mol/L');
const rate=P('Rate coefficient',.03,1.5,.01,.25);
for(let i=51;i<=60;i++){
 const reversible=i>=58,temp=i>=54&&i<=57;
 set(i,model(reversible?[concentration,rate,P('Reverse rate coefficient',.03,1.5,.01,.15),P('Initial product concentration',0,2,.01,.2,'mol/L')]:temp?[concentration,P('Temperature',260,380,1,298,'K'),P('Activation energy',8,45,.5,24,'kJ/mol')]:[concentration,rate],
 reversible?'[B](t)=[B]_{eq}+([B]_0-[B]_{eq})e^{-(k_f+k_r)t}':i===53?'[A]=[A]_0/(1+k[A]_0t)':temp?'k=Ae^{-E_a/(RT)}':'[A]=[A]_0e^{-kt}',
 reversible?'Ideal reversible first-order A ⇌ B starting from independently adjustable concentrations. Equilibrium follows equal opposing fluxes.':'Ideal homogeneous reaction model with a fixed temperature and simple rate law. Rate constants are illustrative inputs.',
 ([start,k,z=.15,initialB=.2],t)=>{
   const total=start+initialB,kf=temp?1000*Math.exp(-z*1000/(8.314462618*k)):k,kr=z,equilibrium=reversible?total*kf/(kf+kr):0;
   const at=(s:number)=>reversible?equilibrium+(start-equilibrium)*Math.exp(-(kf+kr)*s):i===53?start/(1+kf*start*s):start*Math.exp(-kf*s);
   const clock=t%12,y=at(clock);
   const frame=graph(S('Reactant A concentration (mol/L) vs time (s)',12,at),[clock,y],[M('Reactant A',y,'mol/L'),M('Rate constant',kf),...(reversible?[M('Product B',total-y,'mol/L'),M('Equilibrium B/A ratio',kf/kr)]:[])]);
   if(reversible)frame.data?.push(S('Product B concentration (mol/L)',12,s=>total-at(s)));
   return frame;
 }));
}
for(const i of [61,62,63,64,65]){
 set(i,model([P('Amount of solute',.01,3,.01,.5,'mol'),P('Solution volume',.1,4,.05,1,'L'),...(i===63?[P('Added solvent volume',.1,4,.05,1,'L')]:i===64?[P('Saturation limit',.1,3,.05,.6,'mol/L')]:i===65?[P('Fraction dissociated',0,1,.01,.75)]:[])],
 i===63?'C_1V_1=C_2V_2':'C=n/V',
 'Idealized concentration model. Dissolved amount and water volume determine the concentration. Particle marks show a normalized sample, not individual molecules.',
 ([n,v,z=0],t)=>{
   const liquid=i===63?v+z:v,actual=i===64?Math.min(n,v*z):n,c=actual/liquid,fill=.18+.56*Math.min(1,liquid/5);
   const frame=graph(S('Concentration (mol/L) vs volume (L)',8,x=>actual/x,.1),[liquid,c],[M('Dissolved amount',actual,'mol'),M('Volume',liquid,'L'),M('Molar concentration',c,'mol/L'),...(i===64?[M('Undissolved solute',n-actual,'mol')]:i===65?[M('Cation concentration',z*c,'mol/L'),M('Anion concentration',z*c,'mol/L')]:[])]);
   frame.lines=[L([[-.54,.66],[-.54,-.67],[.54,-.67],[.54,.66]],white,3),L([[-.54,fill-.5],[.54,fill-.5]],cyan,2)];
   frame.dots=Array.from({length:Math.min(90,Math.round(15*c+4))},(_,j)=>D(((j*.819+t*.03)%1-.5)*.96,-.61+((j*.618+t*.018)%1)*fill,3,j%2?pink:cyan));
   return frame;
 }));
}
for(let i=66;i<=70;i++){
 set(i,model(i===68?[concentration,P('pKₐ',2,8,.05,4.75)]:i===69?[P('pKₐ',2,8,.05,4.75),P('Base to acid ratio',.1,8,.05,1)]:[P('Acid concentration',.01,.5,.01,.10,'mol/L'),P('Base concentration',.01,.5,.01,.10,'mol/L'),P('Base volume added',0,80,.5,24,'mL')],
 i===68?'K_a=x^2/(C-x)':i===69?'\\mathrm{pH}=pK_a+\\log_{10}([A^-]/[HA])':'\\mathrm{pH}=-\\log_{10}[H^+]',
 'Ideal aqueous teaching model at 25 °C. Strong acid and base fully dissociate, the weak-acid calculation neglects water ionization, and the buffer is valid when both components are present.',
 ([a,b,v])=>{
   if(i===68){const at=(s:number)=>-Math.log10(weakAcid(s,10**-b));return graph(S('pH vs initial concentration',2,at,.001),[a,at(a)],[M('pH',at(a)),M('Dissociated fraction',weakAcid(a,10**-b)/a)]);}
   if(i===69){const at=(s:number)=>a+Math.log10(s);return graph(S('pH vs conjugate-base to acid ratio',8,at,.1),[b,at(b)],[M('pH',at(b))]);}
   const at=(s:number)=>excessPH((a*25-b*s)/(25+s));
   return graph(S('pH vs base volume (mL)',80,at),[v,at(v)],[M('pH',at(v)),M('Equivalence volume',25*a/b,'mL')]);
 }));
}
export const latticeCoordinates=(structure:number):Vec3[]=>{
 const corners=Array.from({length:8},(_,i)=>[i&1,(i>>1)&1,(i>>2)&1] as Vec3);
 if(structure===0)return corners;
 if(structure===1)return [...corners,[.5,.5,.5]];
 return [...corners,[.5,.5,0],[.5,.5,1],[.5,0,.5],[.5,1,.5],[0,.5,.5],[1,.5,.5]];
};
export const packing=(n:number)=>[Math.PI/6,Math.PI*Math.sqrt(3)/8,Math.PI/(3*Math.sqrt(2))][n];
export const crystal=model([{...P('Lattice',0,2,1,2),choices:['Simple cubic','Body centered cubic','Face centered cubic']},P('Cell edge length',2,8,.1,4,'Å'),P('View angle',0,360,1,30,'°')],
 '\\eta=NV_{sphere}/a^3','Ideal hard-sphere cubic unit cells. Corner atoms are shared among eight cells and face atoms among two cells. Projected markers are illustrative.',
 ([kind,a,rotation])=>{
  const cube=latticeCoordinates(kind),q=rotation*rad,proj=([x,y,z]:Vec3):Point=>[.94*((x-.5)*Math.cos(q)+(z-.5)*Math.sin(q)),.92*(y-.5)+.33*(-(x-.5)*Math.sin(q)+(z-.5)*Math.cos(q))];
  const lines=cube.slice(0,8).flatMap((v,i)=>cube.slice(0,8).flatMap((w,j)=>j>i&&distance(v,w)===1?[L([proj(v),proj(w)],violet,1.6)]:[]));
  return {lines,dots:cube.map((p,i)=>D(...proj(p),i<8?11:14,i<8?cyan:pink)),metrics:[M('Atoms per conventional cell',[1,2,4][kind]),M('Packing fraction',packing(kind)),M('Cell volume',a**3,'Å³')]};
 });
for(const [i,n] of [[71,0],[72,1],[73,2]])set(i,model(crystal.parameters.slice(1),crystal.formula,crystal.explanation,(v,t,p)=>crystal.frame([n,...v],t,p)));
set(77,crystal);
for(let i=78;i<=80;i++){
 set(i,model([P('Reactant enthalpy',-30,60,1,10,'kJ/mol'),P('Product enthalpy',-70,40,1,-25,'kJ/mol'),P('Intermediate or barrier enthalpy',65,150,1,90,'kJ/mol')],
 i===79?'\\Delta H=\\Delta H_1+\\Delta H_2':'\\Delta H=H_P-H_R',
 'Hypothetical energy diagram. Levels are controlled numerical scenarios, not measured data or a reaction pathway calculation.',
 ([a,b,c])=>{
   const curveAt=(u:number)=>a*(1-u)+b*u+(c-(a+b)/2)*Math.sin(Math.PI*u)**2;
   const m=graph(S('Illustrative energy (kJ/mol)',1,curveAt),[.5,c],[M('Net enthalpy change',b-a,'kJ/mol'),M('First step',c-a,'kJ/mol'),M('Second step',b-c,'kJ/mol')]);
   return m;
 }));
}
