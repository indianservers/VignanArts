import { circle,curve } from '../../geometry-engine';
import { D,L,M,P,S,cyan,gold,graph,model,pink,violet,white,type Model,type Point } from '../phase2/tools';

type Structure={name:string;description:string;outline:Point[]};
const arc=(x:number,y:number,rx:number,ry:number)=>curve(80,u=>[x+rx*Math.cos(u*2*Math.PI),y+ry*Math.sin(u*2*Math.PI)]);
const shapes:Record<number,Structure[]>={
 41:[{name:'Cranium',description:'Protects the brain.',outline:arc(0,.64,.18,.17)},{name:'Vertebral column',description:'Supports the trunk and surrounds the spinal cord.',outline:[[0,.50],[0,-.18]]},{name:'Rib cage',description:'Protects structures in the thorax.',outline:arc(0,.27,.32,.23)},{name:'Pelvis',description:'Transfers load from the trunk to the lower limbs.',outline:arc(0,-.21,.30,.14)},{name:'Femora',description:'The two thigh bones connect the hip region to the knees.',outline:[[-.17,-.30],[-.23,-.71],[.23,-.71],[.17,-.30]]}],
 42:[{name:'Deltoid',description:'A shoulder muscle involved in arm elevation.',outline:arc(-.38,.35,.20,.14)},{name:'Biceps brachii',description:'Flexes the elbow and contributes to forearm supination.',outline:arc(-.46,.01,.09,.14)},{name:'Rectus abdominis',description:'Flexes the trunk and supports the abdominal wall.',outline:arc(0,.02,.17,.25)},{name:'Quadriceps',description:'The muscle group primarily extends the knee.',outline:arc(.19,-.47,.12,.23)}],
 43:[{name:'Right atrium',description:'Receives systemic venous return.',outline:arc(-.37,.37,.23,.23)},{name:'Right ventricle',description:'Pumps blood into the pulmonary circulation.',outline:arc(-.29,-.15,.27,.34)},{name:'Left atrium',description:'Receives blood from the pulmonary veins.',outline:arc(.33,.37,.23,.21)},{name:'Left ventricle',description:'Pumps blood into the aorta.',outline:arc(.28,-.16,.30,.39)}],
 44:[{name:'Trachea',description:'Conducts air to the main bronchi.',outline:[[0,.81],[0,.30]]},{name:'Main bronchi',description:'Branch toward each lung.',outline:[[-.45,.02],[0,.30],[.45,.02]]},{name:'Right lung',description:'Contains three lobes in typical anatomy.',outline:arc(-.39,-.09,.28,.48)},{name:'Left lung',description:'Contains two lobes in typical anatomy.',outline:arc(.39,-.09,.28,.43)},{name:'Diaphragm',description:'Contracts downward during a normal inspiration.',outline:curve(60,u=>[1.5*u-.75,-.59+.19*Math.sin(Math.PI*u)])}],
 45:[{name:'Esophagus',description:'Moves swallowed contents toward the stomach.',outline:[[.05,.74],[.06,.40],[.12,.20]]},{name:'Stomach',description:'Mixes ingested food and begins substantial protein digestion.',outline:arc(.24,.08,.29,.27)},{name:'Small intestine',description:'The main site of nutrient absorption.',outline:curve(90,u=>[.35*Math.sin(14*Math.PI*u),-.13-.48*u])},{name:'Large intestine',description:'Absorbs water and electrolytes and compacts contents.',outline:[[-.25,-.58],[-.54,-.55],[-.54,.00],[.54,.00],[.54,-.55],[.20,-.65],[.20,-.77]]}],
 46:[{name:'Cerebrum',description:'Involved in higher cognition, sensory processing and voluntary action.',outline:arc(-.05,.14,.63,.47)},{name:'Cerebellum',description:'Contributes to coordination and motor learning.',outline:arc(.46,-.31,.27,.18)},{name:'Brainstem',description:'Connects higher structures with the spinal cord and participates in vital functions.',outline:[[.18,-.18],[.18,-.54],[.08,-.77]]}],
 47:[{name:'Renal cortex',description:'Outer region containing renal corpuscles.',outline:arc(-.14,.0,.53,.67)},{name:'Renal medulla',description:'Inner region organized around renal pyramids.',outline:[[-.39,.46],[-.02,.17],[-.42,.0],[.05,-.12],[-.33,-.42]]},{name:'Renal pelvis and ureter',description:'Collect urine and conduct it toward the bladder.',outline:[[.02,.04],[.37,-.19],[.40,-.73]]}],
 48:[{name:'Cornea',description:'The clear anterior surface provides much of the eye’s refraction.',outline:arc(-.64,0,.14,.35)},{name:'Lens',description:'Focus changes with accommodation.',outline:arc(-.36,0,.10,.29)},{name:'Retina',description:'Photoreceptors transduce light into neural signals.',outline:curve(85,u=>[.58*Math.cos((u-.5)*2.5),.59*Math.sin((u-.5)*2.5)])},{name:'Optic nerve',description:'Carries retinal output to visual pathways.',outline:[[.56,.06],[.82,.30]]}],
 49:[{name:'External auditory canal',description:'Conducts sound toward the tympanic membrane.',outline:[[-.83,.10],[-.40,.10],[-.29,.09]]},{name:'Tympanic membrane',description:'Vibrates in response to sound.',outline:[[-.25,-.23],[-.36,.42]]},{name:'Ossicles',description:'Transmit vibration from the eardrum toward the inner ear.',outline:[[-.29,.11],[-.09,.29],[.08,.08],[.29,.29]]},{name:'Cochlea',description:'Converts mechanical vibration into auditory signals.',outline:curve(100,u=>[.51+.34*u*Math.cos(u*4.6*Math.PI),.07+.34*u*Math.sin(u*4.6*Math.PI)])}],
 50:[{name:'Epidermis',description:'The outer protective barrier.',outline:[[-.77,.57],[.77,.57],[.77,.38],[-.77,.38],[-.77,.57]]},{name:'Dermis',description:'Connective tissue containing vessels, glands and sensory structures.',outline:[[-.77,.38],[.77,.38],[.77,-.18],[-.77,-.18],[-.77,.38]]},{name:'Subcutaneous tissue',description:'Deeper connective and adipose tissue beneath the skin proper.',outline:[[-.77,-.18],[.77,-.18],[.77,-.64],[-.77,-.64],[-.77,-.18]]},{name:'Hair follicle',description:'An epidermal structure extending into the dermis.',outline:[[-.31,.72],[-.20,.40],[-.12,-.12],[-.29,-.20]]}]
};
function anatomyFrame(i:number,selected:number,separation:number){
 const parts=shapes[i];
 const dots=parts.map(({outline,name},j)=>{
   const point=outline[Math.floor(outline.length/3)];
   return D(point[0]*(1+separation*.13),point[1]*(1+separation*.18),selected===j?8:4,selected===j?gold:pink,name);
 });
 return {lines:parts.map(({outline},j)=>L(outline.map(([x,y]):Point=>[x*(1+separation*.13),y*(1+separation*.18)]),j===selected?cyan:violet,j===selected?4:2)),dots,metrics:[['Structure',parts[selected].name],['Function',parts[selected].description],['View','Schematic projection']] as [string,string][]};
}
const anatomyModel=(i:number)=>model([{...P('Anatomical structure',0,shapes[i].length-1,1,0),choices:shapes[i].map(x=>x.name)},P('Diagram spread',0,.9,.05,.2)],
 '\\text{Structure and function}',
 'A labeled anatomical teaching projection. Relative positions are simplified, and the schematic does not model individual anatomy or provide clinical guidance.',
 ([j,s])=>anatomyFrame(i,j,s));
export const anatomy:Record<string,Model>={};
for(let i=41;i<=50;i++)anatomy['BIO-0'+i]=anatomyModel(i);
export const body=model([{...P('System',0,9,1,2),choices:['Skeleton','Major muscles','Heart','Lungs','Digestive tract','Brain regions','Kidney','Eye','Ear','Skin']},P('Structure index',1,5,1,1),P('Diagram spread',0,.9,.05,.2)],
 '\\text{Anatomic structure and function}','The system chooser switches between ten conceptual labeled human-organ projections. Each view is schematic.',
 ([i,j,s])=>anatomyFrame(i+41,(j-1)%shapes[i+41].length,s));
anatomy['BIO-036']=model([{...P('Maternal alleles',0,2,1,1),choices:['XᴬXᴬ','XᴬXᵃ','XᵃXᵃ']},{...P('Paternal X allele',0,1,1,0),choices:['Xᴬ','Xᵃ']}],
 'P(ij)=P(i)P(j)','Illustrative X-linked recessive model. Equal X and Y gamete probabilities, no viability differences and a single locus are assumed.',
 ([maternal,paternal])=>{
  const alleles=[[0,0],[0,1],[1,1]][maternal],cells=alleles.flatMap(a=>[[a,paternal],[a,2]]);
  return {lines:[L([[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7],[-.7,-.7]],white),L([[-.7,0],[.7,0]],violet),L([[0,-.7],[0,.7]],violet)],
   dots:cells.map(([a,b],i)=>D(i%2?.36:-.36,i<2?.31:-.31,15,b===2?cyan:pink,'X'+(a?'ᵃ':'ᴬ')+(b===2?'Y':b?'Xᵃ':'Xᴬ'))),
   metrics:[M('Affected fraction across outcomes',cells.filter(([a,b])=>a===1&&b!==0).length/4),M('Affected fraction among XY outcomes',alleles.filter(a=>a===1).length/2)]};
 });
anatomy['BIO-056']=model([P('Intestinal segment count',2,14,1,8),P('Normalized uptake per segment',0,.5,.01,.18)],
 'C_j=C_0(1-f)^j','Illustrative segment mass balance for a generic absorbable nutrient. It omits motility, enzymes and actual human uptake rates.',
 ([n,f],t)=>{const at=(x:number)=>(1-f)**x,j=Math.min(n,Math.floor(t*3));return graph(S('Remaining fraction vs segment',n,at),[j,at(j)],[M('Fraction absorbed',1-at(j)),M('Remaining fraction',at(j))]);});
anatomy['BIO-064']=model([{...P('Particle class',0,1,1,0),choices:['Unenveloped sketch','Enveloped sketch']},P('Orientation',0,360,1,25,'°')],
 '\\text{Generalized particle components}','Conceptual structural comparison of an outer envelope, capsid and abstract interior. No specimen, host, sequence, or operational information is modeled.',
 ([envelope,a])=>{
  const points=Array.from({length:7},(_,i)=>[.53*Math.cos((i%6)*Math.PI/3+a*Math.PI/180),.53*Math.sin((i%6)*Math.PI/3+a*Math.PI/180)] as Point);
  return {lines:[L(points,cyan,3),...(envelope?[L(circle(0,0,.69),pink,4)]:[])],dots:[D(0,0,11,gold,'Abstract interior'),D(...points[2],5,white,'Capsid')],metrics:[['Envelope',envelope?'Shown':'Absent'],['Representation','Generalized schematic']]};
 });
anatomy['BIO-065']=model([{...P('Conceptual context',0,2,1,0),choices:['Outside a cell','Within a host context','Conceptual offspring']}],
 '\\text{Cell-dependent process}',
 'A conceptual illustration of why viral reproduction depends on a host cell. The symbols do not represent a particular virus, host, sequence, timing, or laboratory process.',
 ([stage])=>({lines:stage?[L(circle(0,0,.72),cyan,4)]:[],dots:stage===2?[D(-.32,0,9,pink),D(0,.27,9,pink),D(.32,0,9,pink)]:[D(0,0,12,pink)],metrics:[['Context',['Outside a cell','Within a host context','Conceptual offspring'][stage]],['Interpretation','The host context supplies cellular functions; the particles cannot reproduce autonomously.']]}));
anatomy['BIO-069']=model([P('Relative ligand concentration',.05,8,.05,.8),P('Relative dissociation constant',.1,4,.05,1)],
 '\\theta=L/(K_d+L)','Abstract one-site equilibrium binding. The model uses normalized inputs and does not describe a specific antigen, antibody, or experiment.',
 ([a,b])=>{const at=(x:number)=>x/(b+x);return graph(S('Ideal fractional occupancy',8,at),[a,at(a)],[M('Fractional occupancy',at(a)),M('Unoccupied fraction',1-at(a))]);});
