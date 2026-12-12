import {architecture} from './architecture';
import {D,L,M,P,S,arrow,cyan,gold,lab,model,rad,select,violet,white,type Point} from './tools';

const add=(name:string,...args:Parameters<typeof model>)=>lab(architecture,name,model(...args));
const ink='#506283',steel='#243751',paper='#ddd5c5',red='#e28e83';
const tag=(x:number,y:number,label:string,color=white)=>D(x,y,2.5,color,label);
const fill=(points:Point[],color:string,edge=color)=>({...L([...points,points[0]],edge,1.1),fill:color});
const rectangle=(x:number,y:number,w:number,h:number,color:string,edge=color)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color,edge);
const line=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const mapped=(u:number)=>-.82+1.64*u;

export function influence(position:number,span:number,section:number){
 const left=1-position/span;
 return {left,right:position/span,moment:left*section-Math.max(0,section-position)};
}
add('Influence line for a moving load',[
 P('Unit load location',0,100,1,37,'% span'),P('Section location',8,92,1,61,'% span'),
 P('Beam span',4,20,.5,9,'m'),select('Read out',['Left reaction','Right reaction','Section moment'],2)
],String.raw`R_A=1-x/L,\quad M_s=R_A s-\max(0,s-x)`,
 'Roll a unit load along the beam. The lower curve records how the chosen response changes with load location. Move the section to relocate the moment peak. The beam is simply supported, with positive sagging moment and a vertical downward load.',
 ([position,section,span,mode])=>{
  const result=(u:number)=>influence(u*span,span,section*span/100);
  const read=(u:number)=>{const v=result(u);return [v.left,v.right,v.moment][mode];};
  const here=position/100,cut=section/100,p=read(here),norm=mode===2?span/4:1;
  const outlined=line(100,u=>[mapped(u),-.63+.68*read(u)/norm]);
  const knob:Point=[mapped(here),.46];
  return {lines:[L([[-.82,.28],[.82,.28]],paper,5),L([[-.82,-.65],[.82,-.65]],ink),
   L(outlined,cyan,3),L([[mapped(cut),-.66],[mapped(cut),.39]],violet,1),
   ...arrow(knob,[mapped(here),.31],gold),
   fill([[-.82,.25],[-.90,.12],[-.74,.12]],steel,paper),fill([[.82,.25],[.74,.12],[.90,.12]],steel,paper)],
   dots:[D(...knob,5,gold),D(mapped(here),-.63+.68*p/norm,6,gold),tag(-.81,.75,'Traveling unit load'),tag(-.81,-.79,'Influence line'),tag(mapped(cut),.55,'Section',violet)],
   handles:[{label:'the rolling load',parameter:0,at:knob,min:[-.82,.46],max:[.82,.46]}],
   metrics:[M('Left reaction per unit load',result(here).left),M('Right reaction per unit load',result(here).right),M('Section moment per unit load',result(here).moment,'m')],
   data:[S(['Left reaction','Right reaction','Section moment (m)'][mode]+' by load location (m)',span,pos=>read(pos/span))]};
 });

export function rectangleInertia(width:number,height:number,angle:number){
 return width*height**3/12*Math.cos(angle)**2+height*width**3/12*Math.sin(angle)**2;
}
add('Timber beam orientation and stiffness',[
 P('Section width',8,28,.5,12,'cm'),P('Section depth',12,45,.5,26,'cm'),P('Cross-section roll',0,90,1,64,'°'),
 P('Midspan point load',1,10,.25,4,'kN')
],String.raw`I_\theta=I_x\cos^2\theta+I_y\sin^2\theta`,
 'Roll the same rectangular timber section away from its strong axis and compare its geometric moment of inertia with the unrolled case. The fiber diagram shows the section’s spread about the fixed reference axis. It reports directional section inertia and leaves off-axis bending coupling outside the model.',
 ([width,height,roll,load])=>{
  const w=width/100,d=height/100,first=rectangleInertia(w,d,0),inertia=rectangleInertia(w,d,roll*rad);
  const E=11e9,span=3;
  const strong=load*1000*span**3/(48*E*first)*1000;
  const estimate=load*1000*span**3/(48*E*inertia)*1000;
  const a=roll*rad,b=-.47,c=.16;
  const rotated=([x,y]:Point):Point=>[b+(Math.cos(a)*x-Math.sin(a)*y)*2.1,c+(Math.sin(a)*x+Math.cos(a)*y)*2.1];
  const points=([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]] as Point[]).map(rotated);
  const h:Point=[mapped(roll/90),-.81];
  const ratio=inertia/first,maximum=Math.max(estimate,strong,.001);
  const curve=(scale:number)=>line(78,u=>[.03+.80*u,.32-.64*scale*4*u*(1-u)]);
  return {lines:[fill(points,'#af855d',paper),L([[-.87,c],[-.06,c]],violet,1),L([[-.82,-.81],[.82,-.81]],ink),
   L([[.03,.32],[.83,.32]],ink),L(curve(strong/maximum),cyan,2),L(curve(estimate/maximum),gold,3),...arrow([.43,.72],[.43,.37],red)],
   dots:[D(...h,5,gold),tag(-.82,.70,'Rolled section'),tag(.05,-.57,'Unrolled',cyan),tag(.42,-.57,'Rolled proxy',gold)],
   handles:[{label:'the section roll',parameter:2,at:h,min:[-.82,-.81],max:[.82,-.81]}],
   metrics:[M('Inertia relative to unrolled',ratio,'×'),M('Unrolled midspan deflection',strong,'mm'),M('Constrained-axis deflection proxy',estimate,'mm')],
   data:[S('Directional inertia (m⁴) by roll (degrees)',90,u=>rectangleInertia(w,d,u*rad))]};
 });

function polygonArea(poly:Point[]){
 return Math.abs(poly.reduce((sum,p,i)=>{const q=poly[(i+1)%poly.length];return sum+p[0]*q[1]-p[1]*q[0];},0))/2;
}
export function voronoiPanel(seeds:Point[],i:number){
 const a=seeds[i];
 let polygon:Point[]=[[-.84,-.65],[.84,-.65],[.84,.65],[-.84,.65]];
 for(const [j,b] of seeds.entries()){
  if(i===j||Math.hypot(b[0]-a[0],b[1]-a[1])<1e-8)continue;
  const distance=([x,y]:Point)=>(x-(a[0]+b[0])/2)*(b[0]-a[0])+(y-(a[1]+b[1])/2)*(b[1]-a[1]);
  const result:Point[]=[];
  for(let k=0;k<polygon.length;k++){
   const p=polygon[k],q=polygon[(k+1)%polygon.length],u=distance(p),v=distance(q);
   if(u<=0)result.push(p);
   if((u<0&&v>0)||(u>0&&v<0)){
    const f=u/(u-v);
    result.push([p[0]+f*(q[0]-p[0]),p[1]+f*(q[1]-p[1])]);
   }
  }
  polygon=result;
 }
 return polygon;
}
add('Voronoi facade panelization',[
 P('Seed horizontal station',-.55,.59,.01,-.15),P('Seed elevation',-.30,.35,.01,.10),
 select('Show evidence',['Panel area','Edge comparison'])
],String.raw`C_i=\{p:\lVert p-s_i\rVert\leq\lVert p-s_j\rVert\}`,
 'Move the gold seed across the facade. Each panel contains positions closest to its seed. On edge comparison, test a shared edge point against all of the seeds. This is a planar pattern exercise with no panel buildability or support calculation.',
 ([x,y,evidence])=>{
  const seeds:Point[]=[[x,y],[-.66,.42],[-.61,-.49],[.14,-.51],[.36,.44],[.69,-.19]];
  const cells=seeds.map((_,i)=>voronoiPanel(seeds,i));
  const colors=['#685648','#25415e','#36436b','#264f60','#344f60','#3a486c'];
  const cell=cells[0];
  const shared=cell.map((p,i)=>{
   const q=cell[(i+1)%cell.length],mid:Point=[(p[0]+q[0])/2,(p[1]+q[1])/2];
   const distances=seeds.map(([a,b])=>Math.hypot(a-mid[0],b-mid[1]));
   return {mid,distances,neighbors:distances.filter(d=>d<=Math.min(...distances)+1e-6).length};
  }).find(edge=>edge.neighbors>=2);
  const hx:Point=[mapped((x+.55)/1.14),-.81];
  return {lines:[...cells.map((polygon,i)=>fill(polygon,colors[i],i===0?gold:ink)),L([[-.82,-.81],[.82,-.81]],ink),
    ...(evidence&&shared?shared.distances.flatMap((d,i)=>d<=Math.min(...shared.distances)+1e-6?[L([shared.mid,seeds[i]],cyan,2)]:[]):[])],
   dots:[...seeds.map((p,i)=>D(...p,i?4:6,i?cyan:gold)),D(...hx,4,gold),tag(-.82,.78,'Nearest-seed cells'),...(evidence&&shared?[D(...shared.mid,5,cyan)]:[])],
   handles:[{label:'the seed’s horizontal station',parameter:0,at:hx,min:[-.82,-.81],max:[.82,-.81]}],
   metrics:[M('Selected panel area',polygonArea(cell),'normalized units²'),M('Total area',cells.reduce((s,p)=>s+polygonArea(p),0),'normalized units²'),M('Selected edges',cell.length)],
   data:[{label:'Clipped panel area by seed index',points:cells.map((p,i)=>[i+1,polygonArea(p)])}]};
 });

export const remainingJointGap=(initial:number,width:number,coefficient:number,temperature:number)=>initial-2*width*coefficient*temperature/1000;
add('Panel expansion joints',[
 P('Temperature change',-35,75,1,46,'K'),P('Panel width from anchor',.9,7,.1,3.6,'m'),
 P('Nominal joint width',2,30,.5,8,'mm'),P('Expansion coefficient',5,28,.5,17,'µm/(m K)')
],String.raw`g=g_0-2L\alpha\Delta T`,
 'Heat two panels fixed at their far edges. Watch both near edges move into the joint, and compare the original width with remaining clearance. Once the free edges would meet, the display marks contact and reports the incompatible free movement. It does not compute contact force.',
 ([temp,length,initial,coefficient])=>{
  const gap=remainingJointGap(initial,length,coefficient,temp),shift=(initial-gap)/2;
  const size=.007*Math.max(0,gap),former=.007*initial;
  const probe:Point=[mapped((temp+35)/110),-.79];
  const viewWidth=.68;
  return {lines:[rectangle(-viewWidth,-.26,viewWidth-size,.52,'#405576',paper),rectangle(size,-.26,viewWidth-size,.52,'#38536a',paper),
   L([[-former,-.36],[-former,.40]],violet,1.4),L([[former,-.36],[former,.40]],violet,1.4),
   L([[-.82,-.79],[.82,-.79]],ink),...arrow([-viewWidth,.47],[-size,.47],gold),...arrow([viewWidth,.47],[size,.47],gold),
   ...(gap<=0?[L([[0,-.32],[0,.33]],red,4)]:[])],
   dots:[D(...probe,5,gold),D(-viewWidth,0,6,cyan),D(viewWidth,0,6,cyan),tag(-.78,.72,'Fixed anchor'),tag(.28,.72,'Fixed anchor'),
    tag(-.75,-.55,'Violet · original edges',violet)],handles:[{label:'the heating control',at:probe,min:[-.82,-.79],max:[.82,-.79],parameter:0}],
   metrics:[M('Free movement per edge',shift,'mm'),M('Remaining clearance',Math.max(0,gap),'mm'),['State',gap<=0?'Contact limit reached':'Free gap']],
   data:[S('Free-expansion gap prediction (mm) by temperature change (K)',75,t=>remainingJointGap(initial,length,coefficient,t),-35)]};
 });
