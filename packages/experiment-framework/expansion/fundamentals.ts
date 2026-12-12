import {D,L,M,P,arrow,cyan,gold,model,rad,select,violet,white,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionFundamentals:ExpansionLab[]=[];
function add(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>){
 expansionFundamentals.push({studioId,name,category,objective,model:model(...args)});
}

const navy='#19334d', slate='#304562', dim='#66829b', coral='#f69a85', mint='#75dbba', paper='#d5bc9a', tau=2*Math.PI;
const clamp=(x:number,min=0,max=1)=>Math.min(max,Math.max(min,x));
const path=(n:number,fn:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>fn(i/n));
const loop=(cx:number,cy:number,r:number)=>path(60,u=>[cx+r*Math.cos(u*tau),cy+r*Math.sin(u*tau)]);
const solid=(points:Point[],fill:string,edge=fill)=>({...L([...points,points[0]],edge,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>solid([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,edge);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.77+1.54*(value-min)/(max-min),y] as Point,min:[-.77,y] as Point,max:[.77,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.2);
const shade=(t:number,a:number[],b:number[])=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*clamp(t))).join(',')+')';
const meters=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

add(1,'Hall Effect Polarity','Electricity and materials','Reverse the field or change the carrier sign and predict which contact gains electric potential.',[
 P('Magnetic field',-1.5,1.5,.025,.8,'T'),P('Conventional current',0,15,.25,8,'mA'),
 select('Majority carriers',['Electrons','Holes']),P('Strip thickness',.15,1.5,.025,.45,'mm')
],String.raw`V_{\rm lower}-V_{\rm upper}=IB/(nqt)`,
 'Send conventional current through a transverse magnetic field. Carriers build up on one edge until the electric and magnetic forces balance. Change the carrier sign while holding the current fixed to reverse the Hall voltage. The strip uses one fixed carrier density.',
 ([field,current,holes,thickness],time)=>{
  const voltage=1e6*(current*.001)*field/(5e21*(holes?1:-1)*1.602176634e-19*(thickness*.001));
  const sign=Math.sign(voltage),amount=clamp(Math.abs(voltage)/45),q=holes?1:-1;
  const h=rail('magnetic field',0,field,-1.5,1.5);
  const y=(voltage:number)=>.08+.47*clamp(voltage/80,-1,1);
  const flow=Array.from({length:13},(_,i)=>{
   const x=-.84+.082*((i+time*current*.4*q+1200)%13);
   return D(x,.01+.16*Math.sin(i*2.2),i%2?3:4,holes?coral:cyan);
  });
  const edge=(upper:number)=>shade(amount*(sign*upper>0?1:.53),[47,66,88],sign*upper>0?[240,130,104]:[56,177,209]);
  return {lines:[rect(-.87,-.30,1.02,.61,navy),rect(-.87,.24,1.02,.075,edge(-1)),rect(-.87,-.30,1.02,.075,edge(1)),
    L([[-.38,.315],[-.38,.52]],cyan,1.7),L([[-.38,-.30],[-.38,-.50]],cyan,1.7),
    ...(current?arrow([-.82,.45],[-.60,.45],gold):[]),L([[.32,.08],[.81,.08]],dim),L([[.56,-.44],[.56,.59]],dim),
    L([[.56,.08],[.56,y(voltage)]],voltage>0?coral:cyan,5),track(h)],
   dots:[...flow,D(-.38,.52,4,cyan),D(-.38,-.50,4,cyan),D(.56,y(voltage),5,gold),D(...h.at,5,gold),
    mark(-.86,.83,'Current-carrying strip'),mark(.32,.83,'Hall voltage'),mark(-.86,-.55,field>0?'Field out of plane':field<0?'Field into plane':'Zero magnetic field')],
   handles:[h],metrics:[M('Lower minus upper contact',voltage,'μV'),M('Conventional current',current,'mA')],
   data:[{label:'Hall voltage (μV) by magnetic field (T)',points:path(78,u=>{
    const b=3*u-1.5;return [b,1e6*current*.001*b/(5e21*q*1.602176634e-19*thickness*.001)];
   })}]};
 });

add(1,'Radiation Pressure on a Sail','Momentum and radiation','Compare the momentum transferred by absorbing and reflecting the same arriving light.',[
 P('Beam irradiance',100,2100,20,1300,'W/m²'),P('Reflectance',0,1,.01,.78),
 P('Sail collecting area',2,60,1,28,'m²'),P('Sail and payload mass',1,30,.25,6,'kg')
],String.raw`p=(1+R)I/c,\quad F=pA`,
 'Drag the reflectance marker and watch how much incoming light returns. Absorbed light transfers its incoming momentum. Reflected light reverses its direction and transfers twice that amount. The model uses a flat opaque sail facing the beam head-on.',
 ([irr,reflect,area,mass],time)=>{
  const force=1e6*(1+reflect)*irr*area/299792458,base=force/(1+reflect),h=rail('reflectance',1,reflect,0,1);
  const blue=Array.from({length:6},(_,i)=>arrow([-.84,.51-i*.15],[-.30,.51-i*.15],cyan)).flat();
  const bounce=Array.from({length:6},(_,i)=>arrow([-.28,.45-i*.15],[-.28-.53*reflect,.45-i*.15],violet)).flat();
  const graph=(x:number,f:number):Point=>[x,-.45+.76*f/Math.max(1,base*2)];
  const beam=Array.from({length:18},(_,i)=>D(-.84+.55*((i/18+time*.28)%1),.50-.14*(i%6),2,cyan));
  return {lines:[...blue,...(reflect>.08?bounce:[]),L([[-.27,-.49],[-.27,.60]],white,7),
    rect(.14,-.48,.70,.93,navy),L([graph(.24,0),graph(.24,base)],cyan,10),L([graph(.46,0),graph(.46,force)],gold,10),
    L([graph(.68,0),graph(.68,2*base)],violet,10),track(h)],
   dots:[...beam,D(...h.at,5,gold),mark(-.85,.80,'Incoming / reflected'),mark(.13,.79,'Force comparison'),
    mark(.13,-.57,'Absorb · sail · reflect')],
   handles:[h],metrics:[M('Sail force',force,'μN'),M('Sail acceleration',force/mass,'μm/s²'),M('Force relative to ideal absorber',1+reflect,'×')],
   data:[{label:'Sail force (μN) by reflectance',points:path(90,u=>[u,(1+u)*base])}]};
 });

add(1,'Adiabatic versus Isothermal Compression','Thermodynamics','Compress equal gas samples and compare the pressure, final temperature, and work for two boundary conditions.',[
 P('Final volume fraction',.38,1,.01,.61),P('Heat capacity ratio',1.18,1.66,.01,1.40),
 P('Starting temperature',250,430,5,300,'K')
],String.raw`P_{\rm iso}/P_0=V_0/V,\quad P_{\rm ad}/P_0=(V_0/V)^\gamma`,
 'Push both pistons to the same final volume. The insulated sample heats during reversible compression, so its pressure and required work rise faster. The isothermal sample releases heat to stay at the starting temperature.',
 ([fraction,gamma,start])=>{
  const heat=start*fraction**(1-gamma),normWork=(fraction**(1-gamma)-1)/(gamma-1),iso=-Math.log(fraction);
  const piston=(x:number,T:number,insulated:boolean)=>{
   const pistonY=-.49+.96*fraction;
   return [rect(x,-.50,.39,1.10,insulated?'#5b4e63':slate),rect(x+.045,-.49,.30,pistonY+.49,shade((T-start)/160,[38,114,153],[244,120,81])),
    L([[x+.01,pistonY],[x+.38,pistonY]],white,5),L([[x+.20,pistonY],[x+.20,.69]],dim,2)];
  };
  const plot=(u:number,p:number):Point=>[.27+.54*(u-.38)/.62,-.48+.96*(p-1)/( .38**-1.66-1)];
  const curve=(isothermal:boolean)=>path(80,u=>{const v=.38+.62*u;return plot(v,v**(isothermal?-1:-gamma));});
  const h=rail('final volume fraction',0,fraction,.38,1);
  return {lines:[...piston(-.84,start,false),...piston(-.37,heat,true),L([plot(.38,1),plot(1,1)],dim),L(curve(true),cyan,2.3),L(curve(false),coral,2.5),track(h)],
   dots:[D(...plot(fraction,1/fraction),4,cyan),D(...plot(fraction,fraction**-gamma),4,coral),D(...h.at,5,gold),
    mark(-.84,.85,'Isothermal',cyan),mark(-.37,.85,'Insulated',coral),mark(.28,.85,'Pressure–volume')],
   handles:[h],metrics:[M('Insulated final temperature',heat,'K'),M('Isothermal work per mole',iso*8.314462618*start,'J/mol'),
    M('Adiabatic work per mole',normWork*8.314462618*start,'J/mol')],
   data:[{label:'Isothermal normalized pressure by volume fraction',points:path(76,u=>{const v=.38+.62*u;return [v,1/v];})},
    {label:'Adiabatic normalized pressure by volume fraction',points:path(76,u=>{const v=.38+.62*u;return [v,v**-gamma];})}]};
 });

add(2,'Chromatography Retention Lanes','Analytical chemistry','Separate a synthetic dye mixture by comparing how each component partitions between the moving and stationary phases.',[
 P('Solvent development',.12,1,.01,.71),P('Stationary phase fraction',.05,.65,.01,.31),
 P('Solvent affinity shift',-.55,.55,.01,.11)
],String.raw`R_f=\frac{1}{1+K V_s/V_m}`,
 'Move the solvent front up the plate and compare three dye spots with different partition coefficients. Greater affinity for the stationary phase leaves a spot farther behind the front. Spot spreading is illustrative.',
 ([front,phase,shift])=>{
  const colors=[coral,cyan,violet],k=[.38,1.2,3.5].map((x,i)=>x*Math.exp((i-1)*shift*1.7));
  const fraction=k.map(k=>1/(1+k*phase/(1-phase))),y=(u:number)=>-.53+1.14*u;
  const h={label:'solvent front',parameter:0,at:[-.85,y(front)] as Point,min:[-.85,y(.12)] as Point,max:[-.85,y(1)] as Point};
  const traces=fraction.map((f,i)=>path(90,u=>{const v=u,s=.022+front*.026;return [.29+.53*v,.25-i*.28+.165*Math.exp(-((v-f)**2)/(2*s*s))];}));
  return {lines:[rect(-.79,-.56,.86,1.22,'#5d6277'),L([[-.76,y(0)],[.04,y(0)]],white,1),L([[-.85,y(front)],[.04,y(front)]],gold,1.6),
    ...traces.map((p,i)=>L(p,colors[i],2)),L([h.min,h.max],dim)],
   dots:[...fraction.map((f,i)=>D(-.57+i*.22,y(front*f),7+front*2,colors[i])),
    ...fraction.map((f,i)=>D(.29+.53*f,.415-i*.28,3,colors[i])),D(...h.at,5,gold),
    mark(-.78,.84,'Developing plate'),mark(.28,.84,'Relative migration')],
   handles:[h],metrics:fraction.map((f,i)=>M('Dye '+(i+1)+' retention factor',f)),
   data:[{label:'Retention factor by dye index',points:fraction.map((f,i)=>[i+1,f])}]};
 });

export function precipitateEquilibrium(a:number,b:number,k:number){
 const root=Math.hypot(a-b,2*Math.sqrt(k));
 return a*b<=k?0:(2*(a*b-k))/(a+b+root);
}
add(2,'Common-Ion Precipitation Threshold','Solution equilibrium','Adjust a common ion and compare the initial ion product with the saturation product and the precipitated amount.',[
 P('Initial cation after mixing',.2,6,.05,2.3,'mM'), P('Initial common anion after mixing',.2,9,.05,4.7,'mM'),
 P('Solubility product',.8,18,.1,4.6,'mM²')
],String.raw`(a-x)(b-x)=K_{\rm sp},\quad x\ge0`,
 'Raise the common anion in an ideal 1:1 salt mixture. Once the ion product exceeds the solubility product, the equilibrium model removes equal concentrations of cations and anions into solid. Activity corrections and precipitation kinetics are omitted.',
 ([a,b,k])=>{
  const ppt=precipitateEquilibrium(a,b,k),limit=k/a,h=rail('common anion',1,b,.2,9);
  const left=-.80,y=(u:number)=>-.47+u*.88;
  const plot=(u:number,v:number):Point=>[.16+(u-.2)/8.8*.67,-.45+v*.16];
  const count=Math.round(ppt*7);
  return {lines:[rect(left,-.51,.80,1.02,navy),rect(left+.02,-.49,.76,.73,'#33617b'),
    L([[left,-.51],[left,.51]],white,2),L([[0,-.51],[0,.51]],white,2),L([[left,-.51],[0,-.51]],white,2),
    L([plot(.2,0),plot(9,0)],dim),L(path(90,u=>{const x=.2+8.8*u;return plot(x,precipitateEquilibrium(a,x,k));}),mint,2.6),
    ...(limit>.2&&limit<9?[L([plot(limit,0),plot(limit,4.3)],gold,1)]:[]),track(h)],
   dots:[...Array.from({length:count},(_,i)=>D(left+.06+.074*(i%10),y(.05+.035*Math.floor(i/10)),4,paper)),
    D(...plot(b,ppt),5,gold),D(...h.at,5,gold),mark(-.80,.80,'Saturated mixture'),mark(.15,.80,'Solid versus common ion')],
   handles:[h],metrics:[M('Initial ion product',a*b,'mM²'),M('Dissolved cation',a-ppt,'mM'),M('Solid per mixed volume',ppt,'mM')],
   data:[{label:'Solid amount (mM) versus initial common ion (mM)',points:path(80,u=>{const c=.2+8.8*u;return [c,precipitateEquilibrium(a,c,k)];})}]};
 });

export function jobComplex(fraction:number,n:number,k:number){
 const m=1-fraction,l=fraction;
 let lo=0,hi=Math.min(m,l/n);
 for(let i=0;i<48;i++){
  const mid=(lo+hi)*.5;
  if(k*(m-mid)*(l-n*mid)**n<mid)hi=mid;else lo=mid;
 }
 return (lo+hi)*.5;
}
add(2,'Job Plot for Complex Formation','Analytical chemistry','Change the mixing ratio at constant total concentration and infer the modeled binding ratio from peak complex concentration.',[
 P('Ligand mole fraction',0,1,.005,.57),select('Ligands bound',['One','Two','Three'],1),
 P('Scaled association constant',4,400,1,260)
],String.raw`[ML_n]=K[M]_{\rm free}[L]_{\rm free}^n`,
 'Keep the total analytical concentration fixed while trading metal for ligand. The plotted signal is proportional to the calculated complex concentration. This ideal single-complex case peaks at the stoichiometric ligand fraction.',
 ([f,count,k])=>{
  const n=count+1,maxX=n/(n+1),c=jobComplex(f,n,k);
  const x=(u:number)=>-.82+1.64*u,y=(v:number)=>-.50+2.05*v;
  const h=rail('ligand fraction',0,f,0,1);
  return {lines:[rect(-.82,.57,1.64,.15,navy),rect(-.82,.57,1.64*(1-f),.15,cyan),rect(x(1-f),.57,1.64*f,.15,coral),
    L([[x(0),y(0)],[x(1),y(0)]],dim),L(path(112,u=>[x(u),y(jobComplex(u,n,k))]),violet,2.8),
    L([[x(maxX),-.50],[x(maxX),.44]],dim,1),track(h)],
   dots:[D(x(f),y(c),5,gold),D(...h.at,5,gold),mark(-.82,.91,'Mixing ribbon: metal and ligand'),mark(-.82,-.59,'Ligand fraction →')],
   handles:[h],metrics:[M('Complex fraction',c),M('Peak ligand fraction',maxX),M('Free ligand fraction',f-n*c)],
   data:[{label:'Complex fraction by ligand fraction',points:path(100,u=>[u,jobComplex(u,n,k)])}]};
 });

const jawNormals:Point[]=[[1,0],[-.5,Math.sqrt(3)/2],[-.5,-Math.sqrt(3)/2]];
export function chuckCenter(values:number[]):Point{
 return [0,1].map(j=>2/3*jawNormals.reduce((sum,n,i)=>sum+n[j]*values[i],0)) as Point;
}
add(3,'Three-Jaw Chuck Centering','Workholding and metrology','Move one jaw and infer the displaced center from the rotating dial-indicator trace.',[
 P('Right jaw radial error',-.8,.8,.025,.55,'mm'),P('Upper jaw radial error',-.8,.8,.025,-.20,'mm'),
 P('Lower jaw radial error',-.8,.8,.025,.10,'mm'),P('Spindle angle',0,360,1,26,'°')
],String.raw`c=\frac23\sum_i e_i n_i,\quad d(\theta)=c_x\cos\theta+c_y\sin\theta`,
 'Offset the three jaws independently. An equal offset on every jaw changes the fitted radius without shifting its center. Unequal offsets move the center and create a once-per-revolution dial signal. The contact model uses frictionless tangent planes.',
 ([a,b,c,angle],time)=>{
  const center=chuckCenter([a,b,c]),origin:Point=[-.40,.09],offset:Point=[origin[0]+center[0]*.26,origin[1]+center[1]*.30];
  const theta=(angle+time*28)%360,read=(deg:number)=>center[0]*Math.cos(deg*rad)+center[1]*Math.sin(deg*rad);
  const h=rail('right jaw radial error',0,a,-.8,.8);
  const plot=(deg:number):Point=>[.19+.66*deg/360,.05+.41*read(deg)/1.1];
  const jaws=[a,b,c].flatMap((e,i)=>{
   const [nx,ny]=jawNormals[i],r=.34+e*.045;
   const p:Point=[origin[0]+r*nx,origin[1]+r*ny];
   return [L([[p[0]-.093*ny,p[1]+.093*nx],[p[0]+.093*ny,p[1]-.093*nx]],i?mint:coral,9)];
  });
  return {lines:[L(loop(...origin,.35),dim,1.1),solid(loop(...offset,.27+((a+b+c)/3)*.025),navy,cyan),...jaws,
    L([origin,offset],gold,2),L([[.19,.05],[.85,.05]],dim),L(path(120,u=>plot(u*360)),violet,2.4),track(h)],
   dots:[D(...offset,5,gold),D(...origin,3,white),D(...plot(theta),5,gold),D(...h.at,5,gold),
    mark(-.83,.80,'Amplified center offset'),mark(.18,.80,'Dial versus angle')],
   handles:[h],metrics:[M('Center offset',Math.hypot(...center),'mm'),M('Total indicated runout',2*Math.hypot(...center),'mm'),M('Instantaneous dial reading',read(theta),'mm')],
   data:[{label:'Dial reading (mm) by angle (deg)',points:path(120,u=>[u*360,read(u*360)])}]};
 });

add(3,'Compliant Parallelogram Flexure','Compliant mechanisms','Load a flexure and separate intended lateral travel from the smaller parasitic axial travel.',[
 P('Transverse force',0,7.5,.05,3.15,'N'),P('Leaf length',24,60,1,50,'mm'),P('Leaf thickness',.58,.88,.01,.66,'mm')
],String.raw`k=24EI/L^3,\quad \delta_x\approx 3\delta_y^2/(5L)`,
 'Load two fixed-guided leaves and compare the carriage with its undeflected reference. A long, thin leaf lowers stiffness. The model reports the small-slope axial shortening implied by the bent centerline and limits drawing exaggeration. Large-deflection effects are omitted.',
 ([force,len,thickness])=>{
  const l=len/1000,e=69e9,b=.014,i=b*(thickness/1000)**3/12,k=24*e*i/l**3,travel=force/k;
  const axial=.6*travel*travel/l,maxTravel=7.5/k,h=rail('transverse force',0,force,0,7.5);
  const drawn=.40*clamp(travel/Math.max(.002,maxTravel)),shortening=.16*clamp(axial/Math.max(1e-6,.6*maxTravel*maxTravel/l));
  const leaf=(y:number)=>path(66,u=>[-.79+(1.19-shortening)*u,y+drawn*u*u*(3-2*u)]);
  const carriageX=.40-shortening,graph=(f:number):Point=>[.59+.26*f/7.5,-.64+.17*(f/7.5)**2];
  return {lines:[rect(-.87,-.49,.09,.96,slate),rect(.40,-.40,.24,.56,navy,dim),
    ...[-.31,.075].map(y=>L([[-.79,y],[.40,y]],dim)),...[-.31,.075].map(y=>L(leaf(y),mint,4)),
    rect(carriageX,-.40+drawn,.24,.56,'#4d6991',cyan),...(force?arrow([carriageX+.12,.20+drawn],[carriageX+.12,.39+drawn],gold):[]),
    L(path(48,u=>graph(u*7.5)),coral,2),track(h)],
   dots:[D(...h.at,5,gold),D(...graph(force),4,coral),mark(-.84,.82,'Parallel leaves and carriage'),mark(.28,-.67,'Axial error')],
   handles:[h],metrics:[M('Effective lateral stiffness',k,'N/m'),M('Lateral travel',travel*1000,'mm'),
    M('Small-slope axial error',axial*1000,'mm'),M('Travel-to-length ratio',travel/l)],
   data:[{label:'Axial travel approximation (mm) by applied force (N)',points:path(90,u=>[u*7.5,.6*(u*7.5/k)**2/l*1000])}]};
 });

export function whiffletreeForces(load:number,root:number,left:number,right:number){
 return [load*(1-root)*(1-left),load*(1-root)*left,load*root*(1-right),load*root*right];
}
add(3,'Whiffletree Load Sharing','Mechanism statics','Reposition lever pivots to distribute a hanging load across four contact points.',[
 P('Central pivot fraction',.16,.84,.01,.45),P('Left branch pivot fraction',.16,.84,.01,.62),
 P('Right branch pivot fraction',.16,.84,.01,.48),P('Total applied load',4,120,1,48,'N')
],String.raw`F_L=(1-u)F,\quad F_R=uF`,
 'Move the load along the central lever and adjust the two branch pivots. Each beam transmits a fixed total force to its supports; the lever-arm ratio sets the split. The four load columns show how the changes propagate through the linkage.',
 ([root,left,right,load])=>{
  const f=whiffletreeForces(load,root,left,right),tips=[-.79,-.30,.25,.75];
  const pivot=(a:number,b:number,u:number)=>a+(b-a)*u;
  const a=pivot(tips[0],tips[1],left),b=pivot(tips[2],tips[3],right),c=pivot(a,b,root);
  const h={label:'central pivot',parameter:0,at:[c,.51] as Point,min:[pivot(a,b,.16),.51] as Point,max:[pivot(a,b,.84),.51] as Point};
  return {lines:[L([[a,.50],[b,.50]],white,6),L([[tips[0],.13],[tips[1],.13]],cyan,5),L([[tips[2],.13],[tips[3],.13]],violet,5),
    L([[a,.50],[a,.13]],dim,3),L([[b,.50],[b,.13]],dim,3),...arrow([c,.79],[c,.53],gold),
    ...tips.flatMap((x,i)=>[L([[x,.13],[x,-.11]],dim,2),rect(x-.11,-.62,.22,.40,navy),rect(x-.095,-.62,.19,.40*f[i]/load,i<2?cyan:violet)])],
   dots:[D(c,.51,6,gold),D(a,.13,5,white),D(b,.13,5,white),mark(-.84,.89,'Two-stage lever tree'),
    mark(-.85,-.75,'Four fractions of total load')],
   handles:[h],metrics:[...f.map((value,i)=>M('Contact '+(i+1),value,'N')),M('Total contact force',f.reduce((s,v)=>s+v,0),'N')],
   data:[{label:'Reaction (N) by contact number',points:f.map((v,i)=>[i+1,v])}]};
 });

add(4,'Marangoni Surface Shear','Interface-driven flow','Reverse a surface-tension gradient and trace the surface flow and the compensating return current.',[
 P('Surface tension gradient',-.42,.42,.01,.24,'mN/m²'),P('Liquid viscosity',.7,7,.05,2.1,'mPa·s'),
 P('Film thickness',.4,4,.05,1.9,'mm')
],String.raw`u=\frac{h(\partial_x\gamma)}{\mu}\left(\frac34\zeta^2-\frac12\zeta\right)`,
 'Change the surface tension from left to right. The surface moves toward higher tension. A compensating pressure gradient creates a return current below it in this idealized thin film with zero net through-flow.',
 ([gradient,viscosity,depth])=>{
  const velocity=(y:number)=>gradient*depth/viscosity*(.75*y*y-.5*y);
  const y=(u:number)=>-.40+.92*u, h=rail('surface tension gradient',0,gradient,-.42,.42);
  const vectors=Array.from({length:30},(_,i)=>{
   const x=-.76+.143*(i%6),d=.19+.193*Math.floor(i/6),dx=clamp(velocity(d)*4,-.145,.145);
   return Math.abs(dx)>.022?arrow([x,y(d)],[x+dx,y(d)],dx>0?mint:coral):[L([[x,y(d)],[x+dx,y(d)]],dim,2)];
  }).flat();
  const plot=(u:number):Point=>[.60+.25*clamp(velocity(u)*7,-1,1),y(u)];
  return {lines:[rect(-.84,-.40,.99,.92,navy),L([[-.84,-.40],[.15,-.40]],dim,4),
    ...Array.from({length:40},(_,j)=>L([[-.84+.99*j/40,.52],[-.84+.99*(j+1)/40,.52]],shade(.5+gradient*(j/40-.5)*2,[42,100,155],[248,171,118]),5)),
    ...vectors,L([[.60,y(0)],[.60,y(1)]],dim),L(path(80,u=>plot(u)),violet,2.8),track(h)],
   dots:[D(...plot(1),5,gold),D(...h.at,5,gold),mark(-.84,.82,'Surface stress and return'),mark(.31,.82,'Velocity profile'),
    mark(.31,-.58,'Depth-resolved flow')],
   handles:[h],metrics:[M('Surface velocity',velocity(1),'mm/s'),M('Mid-depth velocity',velocity(.5),'mm/s'),M('Zero crossing above bed',2*depth/3,'mm')],
   data:[{label:'Velocity (mm/s) by height above bed (mm)',points:path(90,u=>[u*depth,velocity(u)])}]};
 });

export function cavityVelocity(x:number,y:number,speed:number):Point{
 const a=16*x*x*(1-x)**2,dx=32*x*(1-x)*(1-2*x);
 const b=y*y*(y-1),dy=3*y*y-2*y;
 return [speed*a*dy,-speed*dx*b];
}
add(4,'Lid-Driven Cavity Circulation','Bounded flows','Reverse a moving lid and follow a tracer through the cavity’s recirculating cell.',[
 P('Lid speed',-.85,.85,.01,.42,'units/s'),P('Tracer horizontal release',.13,.87,.005,.32),
 P('Tracer release height',.14,.86,.005,.57),P('Trace time',0,10,.1,3.8,'s')
],String.raw`\psi=16Ux^2(1-x)^2y^2(y-1),\quad (u,v)=(\psi_y,-\psi_x)`,
 'Release a tracer and change the lid direction. The displayed analytical streamfunction has a moving lid, stationary walls, and zero divergence. It is a simplified flow with one recirculating cell, without solving for Reynolds-dependent vortex structure.',
 ([speed,startX,startY,trace])=>{
  const screen=(x:number,y:number):Point=>[-.73+1.45*x,-.56+1.23*y],trail:Point[]=[[startX,startY]];
  for(let i=0;i<180;i++){
   const [x,y]=trail[i],dt=trace/180,[u,v]=cavityVelocity(x,y,speed),[a,b]=cavityVelocity(x+dt*u/2,y+dt*v/2,speed);
   trail.push([clamp(x+dt*a),clamp(y+dt*b)]);
  }
  const heat=Array.from({length:19*15},(_,i)=>{
   const x=i%19/19,y=Math.floor(i/19)/15,v=cavityVelocity(x+.027,y+.033,speed);
   return rect(...screen(x,y),1.45/19+.002,1.23/15+.002,shade(Math.hypot(...v)*2,[23,44,70],[54,124,146]));
  });
  const arrows=Array.from({length:42},(_,i)=>{
   const x=.11+.13*(i%7),y=.12+.15*Math.floor(i/7),[u,v]=cavityVelocity(x,y,speed);
   return Math.hypot(u,v)>.037?arrow(screen(x,y),screen(x+u*.27,y+v*.27),mint):[];
  }).flat();
  const h={label:'tracer horizontal release',parameter:1,at:screen(startX,startY),min:screen(.13,startY),max:screen(.87,startY)};
  const [u,v]=cavityVelocity(startX,startY,speed);
  return {lines:[...heat,...arrows,L([screen(0,1),screen(0,0),screen(1,0),screen(1,1)],white,2.6),
    L([screen(0,1),screen(1,1)],violet,4),...(speed?arrow(screen(.50,1.06),screen(.50+.31*Math.sign(speed),1.06),violet):[]),
    L(trail.map(([x,y])=>screen(x,y)),gold,2.8)],
   dots:[D(...h.at,5,gold),D(...screen(...trail.at(-1)!),4,coral),mark(-.73,.91,'Moving lid'),mark(-.72,-.69,'Gold · tracer path')],
   handles:[h],metrics:[M('Release horizontal velocity',u),M('Release vertical velocity',v),M('Integrated tracer length',trail.slice(1).reduce((s,p,i)=>s+meters(p,trail[i]),0))],
   data:[{label:'Tracer trajectory in cavity coordinates',points:trail}]};
 });

add(4,'Interfacial Waves in a Two-Layer Tank','Stratified flow','Change the layer depths and density contrast and compare the propagation of a marked internal crest.',[
 P('Lower minus upper density',.5,18,.25,5.5,'kg/m³'),P('Upper layer depth',.15,1.65,.025,.68,'m'),
 P('Lower layer depth',.15,1.65,.025,.94,'m'),P('Elapsed time',0,28,.25,8,'s')
],String.raw`c=\sqrt{g'\frac{h_1h_2}{h_1+h_2}},\quad g'=g\Delta\rho/\rho_0`,
 'Track a wave crest on the density interface while keeping the surface level. Stronger density contrast produces faster propagation. In this long-wave, rigid-lid approximation both layers determine the speed, especially the thinner one.',
 ([density,upper,lower,elapsed],time)=>{
  const length=18,speed=Math.sqrt(9.81*density/1000*upper*lower/(upper+lower));
  const center=.30-.94*upper/(upper+lower),t=elapsed+time,crest=((speed*t)%length+length)%length;
  const x=(s:number)=>-.84+1.68*s/length,wave=(s:number)=>center+.062*Math.cos(tau*(s-crest)/length);
  const profile=path(110,u=>[x(length*u),wave(length*u)]),h=rail('elapsed time',3,elapsed,0,28);
  return {lines:[rect(-.85,-.63,1.70,.96,'#4d728f'),solid([[-.85,-.63],...profile,[.85,-.63]],'#263d65'),
    L(profile,mint,2.8),L([[-.85,.33],[.85,.33]],white,3),L([[-.85,.33],[-.85,-.63],[.85,-.63],[.85,.33]],dim,2),
    ...arrow([x(crest),.43],[x(crest)+.13,.43],gold),track(h)],
   dots:[D(x(crest),wave(crest),6,gold),D(...h.at,5,gold),mark(-.84,.84,'Rigid lid / moving interface'),mark(-.82,-.63,'Dense lower layer')],
   handles:[h],metrics:[M('Internal wave speed',speed,'m/s'),M('Crest progress without wrap',speed*t,'m'),M('Tank traversal time',length/speed,'s')],
   data:[{label:'Unwrapped crest displacement (m) by time (s)',points:path(90,u=>[u*28,u*28*speed])}]};
 });

export function zoneIntensity(wavelength:number,z:number,n:number,reverse:number){
 const phase=Math.PI*.32*.54/(z*wavelength),sinc=Math.sin(phase*.5)/(phase*.5);
 let real=0,imag=0,k=0;
 for(let i=0;i<n;i++){
  if(i%2!==reverse)continue;
  const q=phase*(i+.5);real+=Math.cos(q);imag+=Math.sin(q);k++;
 }
 return (real*real+imag*imag)*sinc*sinc/(k*k);
}
add(5,'Fresnel Zone Plate Focus','Wavefront engineering','Scan the detector through the focus and compare how its position changes with wavelength.',[
 P('Wavelength',.42,.69,.002,.54,'μm'),P('Detector distance',.11,.52,.002,.30,'m'),
 P('Fabricated zones',6,18,1,11),select('Transmission pattern',['Center open','Center blocked'])
],String.raw`r_j\approx\sqrt{j\lambda_0f_0},\quad f_1=f_0\lambda_0/\lambda`,
 'Scan along a zone plate’s axis. Alternating rings transmit paths whose phases add near the first-order focus. The same plate focuses shorter wavelengths farther away. The scalar model sums on-axis fields over the open rings.',
 ([wave,z,n,reverse])=>{
  const focus=.32*.54/wave,ax=(u:number,v:number):Point=>[.02+(u-.11)/.41*.81,-.44+1.42*v];
  const amplitude=zoneIntensity(wave,z,n,reverse),center:Point=[-.47,.045],h=rail('detector distance',1,z,.11,.52);
  const plate=Array.from({length:n},(_,j)=>{
   const i=n-1-j,r=.33*Math.sqrt((i+1)/n);
   return solid(loop(...center,r),i%2===reverse?'#bac7bd':'#253751',i%2===reverse?mint:navy);
  });
  const values=path(130,u=>{const d=.11+.41*u;return ax(d,zoneIntensity(wave,d,n,reverse));});
  return {lines:[...plate,L([ax(.11,0),ax(.52,0)],dim),L([ax(focus,0),ax(focus,.61)],dim),L(values,cyan,2.7),track(h)],
   dots:[D(...ax(z,amplitude),5,gold),D(...h.at,5,gold),mark(-.79,.83,'Transmitting rings'),mark(.01,.83,'On-axis intensity')],
   handles:[h],metrics:[M('First-order focal prediction',focus,'m'),M('Relative detector intensity',amplitude)],
   data:[{label:'Normalized on-axis intensity by detector distance (m)',points:path(130,u=>{const d=.11+.41*u;return [d,zoneIntensity(wave,d,n,reverse)];})}]};
 });

const plumes: [number,number,number,number,number][]=[[-.27,-.23,.28,.50,1],[.03,.10,.24,.49,.72],[.26,.39,.33,.43,.55]];
export function schlierenSlope(x:number,y:number,strength:number,vertical:number){
 return strength*plumes.reduce((sum,[cx,cy,sx,sy,w])=>{
  const a=x-cx,b=y-cy,field=w*Math.exp(-.5*((a/sx)**2+(b/sy)**2));
  return sum+field*(vertical?-b/(sy*sy):-a/(sx*sx));
 },0);
}
add(5,'Schlieren Knife-Edge Imaging','Imaging gradients','Rotate a knife edge and find which parts of a synthetic plume brighten or darken.',[
 P('Knife-edge offset',-.46,.46,.005,-.11),P('Gradient strength',0,1.2,.02,.61),
 select('Gradient direction',['Horizontal gradients','Vertical gradients']),P('Image row probe',-.67,.67,.01,.10)
],String.raw`\Delta s\propto \nabla_\perp n,\quad I/I_0\approx\operatorname{clip}(1/2+s_{\rm cut}+\Delta s)`,
 'Move the knife edge at the focal plane. It blocks more of the spot when a refractive-index gradient deflects light toward it. Rotate the edge by 90 degrees to compare horizontal and vertical gradients. The plume and clipped spot response are idealized.',
 ([offset,strength,vertical,probe])=>{
  const level=(x:number,y:number)=>clamp(.50+offset+.21*schlierenSlope(x,y,strength,vertical));
  const map=(x:number,y:number):Point=>[-.84+.56*(x+1),.69*y+.09];
  const dims=[43,33],tiles=Array.from({length:dims[0]*dims[1]},(_,i)=>{
   const dx=2/dims[0],dy=1.53/dims[1],x=-1+(i%dims[0])*dx,y=-.765+Math.floor(i/dims[0])*dy;
   return rect(...map(x,y),.56*dx+.002,.69*dy+.001,shade(level(x+dx/2,y+dy/2),[19,27,52],[241,222,176]));
  });
  const at=(x:number)=>map(x,probe),position=.60+offset*.38,h={label:'image row probe',parameter:3,at:at(1),min:map(1,-.67),max:map(1,.67)};
  const pupil=.39+.21*level(.12,probe);
  return {lines:[...tiles,L([at(-1),at(1)],mint,1.4),L([h.min,h.max],dim),
    L([[.40,.36],[.81,.36]],dim),L([[.40,-.17],[.81,-.17]],dim),L([[position,-.17],[position,.36]],gold,3),
    ...arrow([.40,-.38],[pupil,-.38],cyan)],
   dots:[D(...h.at,5,gold),D(pupil,.095,8,paper),mark(-.83,.86,'Knife-edge image'),mark(.38,.74,'Focal stop'),
    mark(.38,-.55,'Spot displacement')],
   handles:[h],metrics:[M('Unperturbed transmission',clamp(.5+offset)*100,'%'),M('Probe intensity',level(.12,probe)*100,'%'),
    M('Probe directional gradient',schlierenSlope(.12,probe,strength,vertical))],
   data:[{label:'Relative intensity across selected row',points:path(110,u=>[2*u-1,level(2*u-1,probe)])}]};
 });

export function darkFieldFraction(inner:number,outer:number,objective:number){
 return clamp((Math.min(outer,objective)**2-inner*inner)/(outer*outer-inner*inner));
}
add(5,'Dark-Field Illumination','Microscope illumination','Raise the inner condenser angle until direct illumination misses the objective while scattered light remains.',[
 P('Annulus inner numerical aperture',.04,.67,.01,.42),P('Objective numerical aperture',.10,.70,.01,.36),
 P('Scatter strength',0,1,.01,.68),select('Specimen',['Two curved fibers','Sparse beads'])
],String.raw`f_{\rm direct}=\frac{[\min(\mathrm{NA}_o,\mathrm{NA}_{\rm out})^2-\mathrm{NA}_{\rm in}^2]_+}{\mathrm{NA}_{\rm out}^2-\mathrm{NA}_{\rm in}^2}`,
 'Move the annular stop until the direct beam misses the objective. Scattered light can still enter the lens, leaving specimen detail bright against the dark field. The model uses a uniform illumination annulus and schematic scattered detail.',
 ([inner,obj,scatter,kind])=>{
  const outer=.79,background=darkFieldFraction(inner,outer,obj),signal=scatter*(obj/outer)**2;
  const h=rail('annulus inner numerical aperture',0,inner,.04,.67),c:Point=[-.46,.025],r=(na:number)=>.43*na/outer;
  const texture=(x:number,y:number)=>{
   if(kind)return [[-.56,.2],[.08,-.23],[.54,.42],[.38,-.52],[-.19,.54]].reduce((s,[a,b])=>s+Math.exp(-((x-a)**2+(y-b)**2)/.012),0);
   const g=(v:number)=>Math.exp(-(v*v)/.0035);
   return g(y-.46*Math.sin(3*x)-.09)+g(y+.39*Math.sin(x*4+.4)+.25);
  };
  const tiles=Array.from({length:35*30},(_,i)=>{
   const u=(i%35+.5)/35,v=(Math.floor(i/35)+.5)/30,shadeAt=clamp(background*.78+signal*texture(2*u-1,2*v-1));
   return rect(.04+u*.80-.80/70,-.45+v*.93-.93/60,.80/35+.002,.93/30+.002,shade(shadeAt,[15,23,42],[244,226,177]));
  });
  return {lines:[solid(loop(...c,r(outer)),slate,mint),solid(loop(...c,r(inner)),navy),L(loop(...c,r(obj)),gold,2.1),...tiles,track(h)],
   dots:[D(...h.at,5,gold),mark(-.87,.83,'Angular pupil'),mark(.04,.83,'Specimen image'),mark(-.85,-.51,'Gold · objective')],
   handles:[h],metrics:[M('Direct-beam fraction',background*100,'%'),M('Scattering strength at objective',signal),
    ['Illumination regime',background<1e-8?'Dark field':'Direct beam enters']],
   data:[{label:'Direct-beam fraction by stop inner numerical aperture',points:path(90,u=>{const na=.04+.63*u;return [na,darkFieldFraction(na,outer,obj)];})}]};
 });
