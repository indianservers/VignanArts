import { circle,curve } from '../../geometry-engine';
import { codingRNA,complement,drift,exchange,hardyWeinberg,punnett,selection,toySequences,translate } from '../../numerical-engine/biology';
import { D,L,M,P,S,cyan,gold,graph,model,pink,rad,violet,white,type Model,type Point } from '../phase2/tools';
const green='#5ee1ac';
const models:Record<string,Model>={};
const set=(i:number,m:Model)=>{models['BIO-'+String(i).padStart(3,'0')]=m;};
export const cellKinds=['Animal cell','Plant cell','Prokaryotic cell','Fungal cell'];
const organelles=[
 [['Nucleus','Stores most of the cell’s DNA'],['Mitochondrion','Supports aerobic ATP production'],['Endoplasmic reticulum','Synthesizes and processes membrane and secretory products'],['Golgi apparatus','Modifies and sorts cellular products'],['Lysosome','Breaks down cellular material'],['Ribosomes','Translate messenger RNA']],
 [['Nucleus','Stores most of the cell’s DNA'],['Chloroplast','Converts light energy to chemical energy'],['Vacuole','Contributes to storage and turgor'],['Cell wall','Supports and protects the cell'],['Mitochondrion','Supports aerobic ATP production']],
 [['Nucleoid','Region containing the chromosome'],['Plasma membrane','Controls exchange across the cell boundary'],['Cell wall','Supports the cell envelope'],['Ribosomes','Translate messenger RNA']],
 [['Nucleus','Stores most of the cell’s DNA'],['Cell wall','Supports the cell, typically with chitin and glucans'],['Vacuole','Supports storage and cellular homeostasis'],['Mitochondrion','Supports aerobic ATP production']]
] as const;
export function cellProjection(kind:number,index:number,rotation:number,layers:number){
 const a=rotation*rad;
 const features=organelles[kind],pts:Point[]=[[-.12,.10],[.43,.31],[.32,-.33],[-.42,-.15],[-.29,-.40],[.12,.42]];
 const outer=kind===1?L([[-.78,-.64],[-.78,.64],[.78,.64],[.78,-.64],[-.78,-.64]],green,5):L(curve(120,u=>[.81*Math.cos(2*Math.PI*u),(.66-.26*(kind===2?1:0))*Math.sin(2*Math.PI*u)]),green,4);
 return {lines:layers===2?[]:[outer],dots:layers===1?[]:features.map(([label],i)=>{
   const [x,y]=pts[i],j=i===index%features.length;return D(x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a),j?21:i===0?17:10,[pink,green,violet,cyan,gold][i%5],label);
 }),metrics:[['Cell type',cellKinds[kind]],['Selected structure',features[index%features.length][0]],['Function',features[index%features.length][1]],M('Illustrated structures',features.length)] as [string,string][]};
}
export const cellExplorer=model([{...P('Cell type',0,3,1,0),choices:cellKinds},P('Structure index',1,6,1,1),P('Rotate projection',0,360,1,20,'°'),{...P('Layer view',0,2,1,0),choices:['All layers','Boundary only','Interior only']}],
 '\\text{Cell structure and function}','Conceptual anatomy. Geometry and organelle numbers are illustrative and are not universal scale measurements.',
 ([k,i,a,l])=>cellProjection(k,i-1,a,l));
for(const [i,k,j] of [[2,1,1],[3,2,0],[4,0,0],[5,0,0],[6,0,1],[7,1,1],[8,0,5],[9,0,2],[10,0,3],[61,2,0],[66,3,1]]){
 set(i,model(cellExplorer.parameters.slice(2),cellExplorer.formula,cellExplorer.explanation,([a,l])=>cellProjection(k,j,a,l)));
}
export const microscope=model([{...P('Virtual specimen',0,3,1,1),choices:cellKinds},P('Magnification factor',1,4,.1,1.3),P('Focus offset',-1,1,.05,0),P('Illumination',.3,1,.05,.9)],
 '\\text{Magnification}=\\text{image size}/\\text{object size}','Procedural specimens illustrate structure and focus. These are simulated views without empirical cell sizes or microscopy images.',
 ([k,z,f,i])=>{
 const frame=cellProjection(k,0,0,0);const factor=Math.max(.24,1-Math.abs(f)*.8);
 return {lines:frame.lines.map(l=>({...l,points:l.points.map(([x,y]):Point=>[x*z,y*z]),color:`rgba(89,224,175,${factor*i})`})),dots:frame.dots.map(d=>({...d,point:[d.point[0]*z,d.point[1]*z] as Point,radius:d.radius*(1+.7*Math.abs(f)),color:`rgba(205,128,255,${factor*i})`})),metrics:[...frame.metrics,M('Display magnification',z,'×'),M('Focus offset',f)]};
 });
for(const i of [11,12,13,14]){
 set(i,model([P(i===12?'Initial left water fraction':'Initial left concentration',.05,1,.01,.86),P(i===12?'Initial right water fraction':'Initial right concentration',.05,1,.01,.22),P('Exchange coefficient',.01,.9,.01,.18),...(i===14?[P('Pump transfer rate',.01,.3,.01,.12)]:[])],
 i===14?'dC_L/dt=k(C_R-C_L)+J_p':'dC_L/dt=k(C_R-C_L)',
 i===12?'Two equal-volume states relax toward equal water potential in this analogy. Actual osmotic volume change and pressure are outside the model.':i===14?'Two compartments share a fixed amount. The pump adds directional exchange. If the source empties the model caps the transfer at the available amount.':'Two equal, well-mixed compartments exchange a conserved quantity. The transfer coefficient represents effective permeability.',
 ([l,r,k,pump=0],t)=>{
  const at=(s:number)=>Math.max(0,Math.min(l+r,exchange(l,r,k,s)[0]+pump*(1-Math.exp(-2*k*s))/(2*k)));
  const now=t%10,a=at(now),b=l+r-a;
  const lines=[L([[0,-.74],[0,.74]],white,3),L([[-.85,-.74],[.85,-.74]],violet)];
  const dots=Array.from({length:60},(_,j)=>{const first=j<60*a/(l+r);return D((first?-0.81:.07)+.73*((j*.378+t*.055)%1),-.63+1.25*((j*.683+t*.03)%1),3,j%4?cyan:pink);});
  return {lines,dots,metrics:[M('Left amount',a),M('Right amount',b),M('Conserved total',a+b)],data:[S('Left compartment',10,at),S('Right compartment',10,s=>l+r-at(s))]};
 }));
}
const stages:Record<number,string[]>={
 15:['Cargo approaches membrane','Membrane bends','Vesicle forms','Vesicle fuses','Cargo is released'],
 16:['Glycolysis','Pyruvate oxidation','Citric acid cycle','Electron transport','ATP synthesis'],
 17:['Light absorption','Electron transport','ATP and NADPH','Carbon fixation','Carbohydrate precursors'],
 18:['G1','S phase','G2','M phase','Cytokinesis'],
 19:['Prophase','Metaphase','Anaphase','Telophase','Cytokinesis'],
 20:['Homolog pairing','Meiosis I alignment','Homolog separation','Meiosis II separation','Four haploid products'],
 63:['Cell enlarges','Chromosome duplicated','Chromosome segregation','Septum develops','Daughter cells'],
 67:['Barrier','Recognition','Local signaling','Recruitment','Resolution'],
 68:['Recognition','Lymphocyte activation','Clonal expansion','Effector response','Memory'],
 70:['First exposure','Primary response','Memory cells','Later exposure','Recall response'],
 71:['Dry seed','Water uptake','Radicle emerges','Shoot emerges','First leaves'],
 78:['Germination','Vegetative growth','Flowering','Fertilization','Seed formation'],
 79:['Pollen released','Pollen transfer','Pollen reaches stigma','Fertilization','Seed development']
};
for(const [key,names] of Object.entries(stages)){
 const i=Number(key);
 set(i,model([{...P('Process stage',0,names.length-1,1,0),choices:names}], '\\text{Qualitative process stages}',
  'This diagram shows the sequence and grouping of an educational process. The spacing and timing are schematic and do not estimate biological rates.',
  ([stage],t)=>{
   const x=(n:number)=>-.74+n*1.48/(names.length-1);
   const dots=names.map((_,j)=>D(x(j),0,j===stage?17:8,j===stage?green:violet,String(j+1)));
   const lines=[L([[x(0),0],[x(names.length-1),0]],white,2)];
   const count=(i===20&&stage===4)?4:(i===19||i===63)&&stage>=3?2:1;
   for(let k=0;k<count;k++){
     const x=(k-(count-1)/2)*.34;
     lines.push(L(circle(x,.48,.15),green,1.5));
     dots.push(D(x+.045*Math.cos(t*2+k),.48+.045*Math.sin(t*2+k),5,cyan));
   }
   return {lines,dots,metrics:[['Current stage',names[stage]],['Next stage',names[stage+1]??'Sequence complete'],['Model scale','Qualitative'],...(i===19||i===20||i===63?[M('Schematic compartments',count)]:[])]};
 }));
}
const sequenceChoice={...P('Classroom sequence',0,4,1,0),choices:['Alanine example','Proline example','Lysine example','Glycine example','Tyrosine example']};
const nucleotideColor:Record<string,string>={A:'#f7bd64',T:'#8870ed',C:'#62e5b2',G:'#45b6ff',U:'#cc88fc'};
for(const i of [22,23,24,25,26,27,28,29,30]){
 set(i,model([sequenceChoice,P('Reading frame offset',0,2,1,0),P('View rotation',0,360,1,20,'°')],
 '\\mathrm{A\\leftrightarrow T,\\;G\\leftrightarrow C}',
 'Short synthetic classroom motifs illustrate the standard genetic code, base pairing and reading frames. The letters are not an organism or a folded protein. Translation stops at the first stop codon encountered in the chosen reading frame.',
 ([sequence,frame,rotation],t)=>{
   const original=toySequences[sequence],rna=codingRNA(original),alt=i===29?rna.slice(0,4)+(rna[4]==='A'?'C':'A')+rna.slice(5):rna;
   const letters=i>=24&&i<=29?alt:original,other=complement(original),codons=translate(alt,frame);
   const double=i===22||i===23||i===30;
   const p=(s:number,side:number):Point=>[(s/(letters.length-1)-.5)*1.5,.35*Math.sin(s*.78+rotation*rad+side*Math.PI)];
   const lines=[L(curve(90,u=>p(u*(letters.length-1),0)),cyan,3),...(double?[L(curve(90,u=>p(u*(letters.length-1),1)),pink,3)]:[])];
   const dots=[...letters].flatMap((base,k)=>{
     const here=p(k,0),next=p(k,1);
     if(double)lines.push(L([here,next],nucleotideColor[base],k<=Math.floor(t*3)%letters.length&&i===23?3:1));
     return [D(...here,6,nucleotideColor[base],base),...(double?[D(...next,6,nucleotideColor[other[k]],other[k])]:[])];
   });
   return {lines,dots,metrics:[['Classroom DNA coding strand (5′ → 3′)',original],['Complement (3′ → 5′)',other],['Coding RNA (5′ → 3′)',alt],['Codons',codons.map(c=>c.codon).join(' ')||'No complete codon'],['Residues',codons.map(c=>c.aminoAcid).join(' ')||'No complete codon']]};
 }));
}
const parent={...P('First parent',0,2,1,1),choices:['AA','Aa','aa']};
const partner={...P('Second parent',0,2,1,1),choices:['AA','Aa','aa']};
const alleles=['AA','Aa','aa'];
export const crosses=model([parent,partner,{...P('Phenotype convention',0,2,1,0),choices:['Complete dominance','Incomplete dominance','Codominance']}],
 'P(ij)=P(i)P(j)','An ideal single locus with independent gamete contributions and no viability differences. Phenotype labels are abstract, not examples of complex human traits.',
 ([a,b,mode])=>{
  const result=punnett(alleles[a],alleles[b]),lines=[L([[-.72,-.65],[.72,-.65],[.72,.65],[-.72,.65],[-.72,-.65]],white),L([[0,-.65],[0,.65]],violet),L([[-.72,0],[.72,0]],violet)];
  const dots=result.cells.map((g,i)=>D(i%2?.37:-.38,i<2?.32:-.32,18,g==='Aa'?cyan:g==='AA'?pink:gold,g));
  const hetero=result.frequencies.get('Aa')??0;
  return {lines,dots,metrics:[...alleles.map(g=>M('P('+g+')',result.frequencies.get(g)??0)),['Heterozygote phenotype',mode===0?'Dominant phenotype':mode===1?'Intermediate phenotype':'Both traits expressed'],M('P(heterozygote)',hetero)]};
 });
for(const i of [31,33,34,35])set(i,model(crosses.parameters.slice(0,2),crosses.formula,crosses.explanation,(v,t,p)=>crosses.frame([...v,i===34?1:i===35?2:0],t,p)));
set(32,model([parent,partner,{...P('First parent at B locus',0,2,1,1),choices:['BB','Bb','bb']},{...P('Second parent at B locus',0,2,1,1),choices:['BB','Bb','bb']}],
 'P(A_i,B_j)=P(A_i)P(B_j)','Two freely assorting loci. Multiply their independent Punnett frequencies. This model omits linkage and epistasis.',
 ([a,b,c,d])=>{
  const left=punnett(alleles[a],alleles[b]).frequencies,right=punnett(alleles[c],alleles[d]).frequencies;
  const values=[...left].flatMap(([ga,p])=>[...right].map(([gb,q])=>[ga+gb.replaceAll('A','B').replaceAll('a','b'),p*q] as const));
  return {lines:values.map(([,p],i)=>L([[-.72+i*.17,-.58],[-.72+i*.17,-.58+1.20*p]],cyan,11)),dots:values.map(([name],i)=>D(-.72+i*.17,-.71,2,white,name)),metrics:values.map(([g,p])=>M('P('+g+')',p))};
 }));
for(const i of [37,38,39,40]){
 const p=P('Initial allele frequency',0,1,.01,.55);
 set(i,model(i===37?[p]:i===38?[p,P('Diploid population',10,300,5,70),P('Seed',1,250,1,27)]:i===39?[p,P('Heterozygote fitness',.1,1,.01,.85),P('aa fitness',.1,1,.01,.63)]:[p,P('Forward mutation probability',0,.16,.005,.025),P('Reverse mutation probability',0,.16,.005,.015)],
 i===37?'p^2+2p(1-p)+(1-p)^2=1':i===39?'p\u005cprime=(p^2w_{AA}+p(1-p)w_{Aa})/\\overline w':'p_{t+1}=p_t(1-u)+(1-p_t)v',
 i===38?'A seeded Wright–Fisher sample of allele copies in an abstract diploid population. Different seeds yield different histories.':'A single-locus educational population model. Mating is idealized and the model makes no claim about complex traits.',
 ([p,a=0,b=0],t)=>{
   const values=i===38?drift(p,a,35,b):[p];
   while(values.length<36){
     const current=values.at(-1)!;
     values.push(i===39?selection(current,[1,a,b]):i===40?current*(1-a)+(1-current)*b:current);
   }
   const generation=Math.min(35,Math.floor(t*4)),current=values[generation];
   const frame=graph({label:'Allele frequency vs generation',points:values.map((v,j)=>[j,v])},[generation,current],[M('Generation',generation),M('Allele frequency',current),...hardyWeinberg(current).map((v,k)=>M('Random-mating '+alleles[k]+' expectation',v))]);
   return frame;
 }));
}
set(62,model([P('Initial abstract cell count',1,100,1,9),P('Normalized growth coefficient',.02,.8,.01,.35),P('Model carrying capacity',120,1000,10,400)],
 'N(t)=K/[1+(K/N_0-1)e^{-rt}]',
 'Abstract logistic population curve with normalized time and freely selected teaching values. This does not specify growth conditions for any organism.',
 ([n,r,k],t)=>{const at=(x:number)=>k/(1+(k/n-1)*Math.exp(-r*x));return graph(S('Illustrative population vs normalized time',12,at),[t%12,at(t%12)],[M('Population',at(t%12)),M('Carrying capacity',k)]);}));
set(53,model([P('Vessel radius',.2,1.8,.02,.7,'relative units'),P('Pressure gradient',.1,4,.1,1,'relative units'),P('Viscosity',.5,3,.05,1,'relative units')],
 'Q=\\pi r^4\\Delta P/(8\\eta L)','Ideal steady flow in a rigid tube with a Newtonian fluid. Real blood vessels and blood flow are more complex.',
 ([r,p,v])=>{const at=(x:number)=>Math.PI*x**4*p/(8*v);return graph(S('Relative flow vs vessel radius',1.8,at,.2),[r,at(r)],[M('Relative flow',at(r)),M('Radius',r)]);}));
for(const i of [51,52,54,55,57,58,59,60]){
 const name:Record<number,string>={51:'Normalized ventricular volume',52:'Normalized blood-flow pulse',54:'Normalized lung volume',55:'Normalized gas transfer fraction',57:'Normalized filtrate fraction',58:'Illustrative membrane voltage',59:'Normalized synaptic response',60:'Normalized muscle tension'};
 set(i,model([P('Process interval',.5,6,.1,2,'normalized time'),P('Response amplitude',.15,1,.05,.6)],i===55||i===57||i===59||i===60?'y=A(1-e^{-t/T})':'y=A(1+\\cos(2\\pi t/T))/2',
 'Illustrative response over normalized time. The signal is a teaching curve, not empirical physiological data or a clinical measurement.',
 ([period,a],t)=>{
  const at=(x:number)=>i===58?a*(Math.exp(-((x-period*.23)**2)/(period*.12)**2)-.25*Math.exp(-((x-period*.55)**2)/(period*.19)**2)):i===55||i===57||i===59||i===60?a*(1-Math.exp(-x/period)):.5*a*(1+Math.cos(2*Math.PI*x/period));
  return graph(S(name[i]+' vs normalized time',12,at),[t%12,at(t%12)],[M(name[i],at(t%12)),M('Process interval',period)]);
 }));
}
for(const i of [72,73,74,75,76,77,80]){
 set(i,model([P('Relative development',.1,1,.01,.6),P('Environment input',0,1,.01,.5)],
 i===75||i===76||i===80?'J=g\\Delta C':'\\text{Conceptual plant structure}',
 'A pedagogical plant diagram. Root branches, leaves and transport colors are schematic. In the transport view the reported flux is a normalized linear analogy, not a plant-specific prediction.',
 ([a,b],t)=>{
  const height=.27+a*.56,lean=i===77?(b-.5)*.8:0;
  const lines=[L([[0,-.37],[lean,height]],green,5),...Array.from({length:7},(_,k)=>L([[0,-.37],[(k-3)*.16,-.44-a*.24]],gold,1.8))];
  for(const direction of [-1,1])for(let k=0;k<4;k++){
    const center=.06+k*.14,dx=direction*(.22+a*.16);
    lines.push(L(curve(45,u=>[lean*.48+dx*Math.sin(Math.PI*u),center+(.14*b+.065)*Math.sin(2*Math.PI*u)]),cyan,2));
  }
  const p=(t%3)/3;
  return {lines,dots:[D(lean*p,-.37+(height+.37)*p,7,pink)],metrics:[M('Relative development',a),M('Environment input',b),...(i===73||i===75||i===76||i===80?[M('Normalized flux',a*b)]:[])]};
 }));
}
export const biology=models;
