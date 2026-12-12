import {D,L,M,P,arrow,cyan,gold,model,rad,select,violet,white,type Point,type XYZ} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPerceptionMathTwo:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>)=>{
 const lab:ExpansionLab={studioId,name,category,objective,model:{...model(...args),...(studioId===11?{stimulus:true}:{})}};
 expansionPerceptionMathTwo.push(lab);return lab;
};
const tau=2*Math.PI, slate='#22354d', dim='#617591', mint='#72dbb7', coral='#f59b81';
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const path=(n:number,f:(u:number)=>Point):Point[]=>seq(n+1).map(i=>f(i/n));
const polygon=(p:Point[],fill:string,color=fill)=>({...L([...p,p[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const ring=(x:number,y:number,r:number)=>path(60,a=>[x+r*Math.cos(a*tau),y+r*Math.sin(a*tau)]);
const label=(x:number,y:number,s:string,color=white)=>D(x,y,1,color,s);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.80)=>{
 const x=(v:number)=>-.76+1.52*(v-min)/(max-min);
 return {label,parameter,at:[x(value),y] as Point,min:[x(min),y] as Point,max:[x(max),y] as Point};
};
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.3);
const gray=(n:number)=>{const q=Math.round(clamp(n,0,1)*255);return 'rgb('+q+','+q+','+q+')';};

add(11,'Café wall mortar tilt','Orientation and context','Shift alternating tile rows and use a straightedge to verify the mortar stays level.',[
 P('Alternating row shift',0,100,1,50,'% of tile'),P('Mortar width',.012,.072,.001,.023),
 P('Mortar lightness',.10,.90,.01,.48),select('Evidence',['Tiles and mortar','Isolate parallel mortar','Overlay straightedge'])
],String.raw`y_j=y_0+j(h+w)`,
 'Offset alternating rows of dark and light tiles. The narrow gray mortar can appear to tilt in alternating directions, especially when its lightness falls between the tiles. Isolate the mortar or draw the straightedge to compare each apparent tilt with a level reference.',
 ([offset,mortar,tone,mode])=>{
  const left=-.88,right=.88,top=.62,width=.265,h=.147,base=mode===1?'#212d43':gray(tone);
  const tiles=seq(6).flatMap(row=>seq(10).flatMap(i=>{
   const x=-1.22+width*i+(row%2)*width*offset/100,start=Math.max(x,left),end=Math.min(x+width,right);
   if(start>=end||mode===1)return [];
   const y=top-row*(h+mortar);
   return [rect(start,y-h,end-start,h,gray((i%2)? .89:.10))];
  }));
  const lines=seq(5).map(i=>top-i*(h+mortar)-h-mortar/2);
  const knob=rail('alternating row shift',0,offset,0,100);
  return {lines:[rect(left,top-6*(h+mortar)+mortar,right-left,6*(h+mortar)-mortar,base),...tiles,
    ...lines.flatMap(y=>mode===1?[rect(left,y-mortar/2,right-left,mortar,gray(tone))]:mode===2?[L([[left,y],[right,y]],gold,1.2)]:[]),track(knob)],
   dots:[label(-.87,.84,'Tile-and-mortar wall'),D(...knob.at,5,gold)],
   handles:[knob],metrics:[M('True mortar angle',0,'°'),M('Alternating shift',offset,'%'),M('Mortar lightness',tone)],
   data:[{label:'Mortar line height by row',points:lines.map((y,i)=>[i+1,y])}]};
 });

add(11,'Fraser twisted-cord spiral','Orientation and context','Reverse the tilt of strokes wrapped around concentric rings and reveal their circular centerlines.',[
 P('Cord tilt',-49,49,1,29,'°'),P('Marks around outer ring',28,68,1,52),
 select('Evidence',['Twisted cords','Add circular guides','Circular guides only'])
],String.raw`\|p_k\|=r,\quad \mathbf d_k=R_\alpha \widehat{\mathbf t}_k`,
 'Trace the pattern toward the center, then add the gold guides. Each chain of marks is centered on a circle. Tilting the local marks can make those circles seem to wind inward or outward. Change the sign of the tilt to compare the apparent directions.',
 ([tilt,marks,mode])=>{
  const radii=[.17,.28,.39,.50,.61,.72],center:Point=[0,.065];
  const segments=radii.flatMap((r,j)=>{
   const n=Math.max(10,Math.round(marks*r/.72));
   return seq(n).flatMap(i=>{
    const a=tau*(i+.5*j)/n,phase=a+Math.PI/2+tilt*rad;
    const x=center[0]+r*Math.cos(a),y=center[1]+r*Math.sin(a);
    const length=Math.PI*r/n*.76,dx=length*Math.cos(phase),dy=length*Math.sin(phase);
    return [L([[x-dx,y-dy],[x+dx,y+dy]],i%2?'#f0e2c3':'#79ada6',3.0)];
   });
  });
  const h=rail('cord tilt',0,tilt,-49,49);
  return {lines:[rect(-.80,-.70,1.60,1.47,'#213146'),...(mode===2?[]:segments),
    ...(mode?radii.map(r=>L(ring(...center,r),gold,1.25)):[]),track(h)],
   dots:[D(...center,2,gold),D(...h.at,5,gold),label(-.84,.87,'Concentric rings and tilted marks')],
   handles:[h],metrics:[M('Radial change per loop',0),M('Local tilt from tangent',tilt,'°'),M('Outer mark count',marks)],
   data:[{label:'Fixed radius by ring index',points:radii.map((r,i)=>[i+1,r])}]};
 });

add(11,'Ternus grouping intervals','Motion correspondence','Change the blank interval between frames and compare element-motion and group-motion correspondences.',[
 P('Blank interval',40,260,5,100,'ms'),P('Disc spacing',.21,.43,.01,.31),
 select('Compare',['Stimulus sequence','Still frames and element matches','Still frames and group matches'])
],String.raw`A=\{0,d,2d\},\quad B=\{d,2d,3d\}`,
 'Play two frames of three identical discs, separated by a brief blank. A short blank often makes the two shared locations appear fixed while the outer disc jumps. A longer blank can make the triplet appear to slide together. The still views show both possible correspondences.',
 ([delay,spacing,mode],t)=>{
  const x=(i:number)=>(i-1.5)*spacing,hold=.26,blank=delay/1000,phase=t%(2*(hold+blank));
  const active=phase<hold?0:phase<hold+blank?-1:phase<2*hold+blank?1:-1;
  const disc=(i:number,y:number)=>polygon(ring(x(i),y,.072),'#b1c8cf');
  const matches=mode===1?[[0,3],[1,1],[2,2]]:[[0,1],[1,2],[2,3]];
  const h=rail('blank interval',0,delay,40,260);
  return {lines:[rect(-.88,-.57,1.76,1.27,slate),
    ...(mode?[...matches.map(([a,b])=>L([[x(a),.26],[x(b),-.20]],a===b?mint:violet,2)),...seq(3).flatMap(i=>[disc(i,.30),disc(i+1,-.24)])]:
      active<0?[]:seq(3).map(i=>disc(i+active,.08))),track(h)],
   dots:[label(-.85,.85,mode?'Two-frame correspondence':'Three-disc motion sequence'),
    ...(mode?[label(-.80,.49,'Frame A'),label(-.80,-.36,'Frame B')]:[]),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Displayed blank duration',delay,'ms'),M('Shared locations',2),M('Frame shift',spacing)],
   data:[{label:'Disc centers in frame A',points:seq(3).map(i=>[i+1,x(i)])},{label:'Disc centers in frame B',points:seq(3).map(i=>[i+1,x(i+1)])}]};
 });

// Orthographic far-observer projection of a moving sphere at one arrival epoch.
export function terrellRotate([x,y,z]:XYZ,beta:number):XYZ{
 const a=Math.sqrt(1-beta*beta);
 return [a*x+beta*z,y,a*z-beta*x];
}
const sphere=(longitude:number,latitude:number):XYZ=>[Math.sin(longitude)*Math.cos(latitude),Math.sin(latitude),Math.cos(longitude)*Math.cos(latitude)];
const apparent=add(12,'Terrell–Penrose optical rotation','Relativistic appearance','Compare a simultaneous lab slice with the photographed sphere at one arrival time.',[
 P('Transverse speed',-.94,.94,.01,.72,'c'),P('Painted meridian',-70,70,1,22,'°'),
 select('Evidence',['Both appearances','Highlight painted meridian'],0)
],String.raw`x_{\rm image}=\sqrt{1-\beta^2}\,x'+\beta z',\qquad \theta=\arcsin\beta`,
 'A camera records light arriving together, even when it left different points at different times. Compare the lab’s simultaneous contracted slice with the far-camera image. In this side-on approximation a moving sphere keeps a circular outline, while the painted grid appears rotated.',
 ([beta,longitude,view])=>{
  const contraction=Math.sqrt(1-beta*beta),plot=([x,y]:XYZ,side:number):Point=>[side+x*.34,.085+y*.52];
  const slice=path(90,u=>plot([contraction*Math.cos(tau*u),Math.sin(tau*u),0],-.46));
  const image=path(90,u=>plot([Math.cos(tau*u),Math.sin(tau*u),0],.46));
  const surface=(draw:(u:number)=>XYZ,color:string,width:number)=>{
   const pts=seq(100).map(i=>terrellRotate(draw(i/99),beta));
   return pts.slice(1).flatMap((p,i)=>p[2]>=0&&pts[i][2]>=0?[L([plot(pts[i],.46),plot(p,.46)],color,width)]:[]);
  };
  const grids=view?[]:[...[-55,-25,0,25,55].flatMap(deg=>surface(u=>sphere((u-.5)*tau,deg*rad),dim,1.12)),
   ...[-135,-80,-35,0,35,80,135,180].flatMap(deg=>surface(u=>sphere(deg*rad,(u-.5)*Math.PI),dim,1.12))];
  const trace=surface(u=>sphere(longitude*rad,(u-.5)*Math.PI),gold,2.8);
  const h=rail('transverse speed',0,beta,-.94,.94);
  return {lines:[polygon(slice,'#273d56',cyan),polygon(image,'#293451',violet),
    L([plot([-contraction,0,0],-.46),plot([contraction,0,0],-.46)],dim),...grids,...trace,track(h)],
   dots:[label(-.85,.84,'Lab slice'),label(.10,.84,'Camera image'),label(-.84,-.59,'Simultaneous positions',cyan),
    label(.08,-.59,'Simultaneous arrivals',violet),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Lab width / rest width',contraction),M('Image width / rest width',1),M('Apparent grid rotation',Math.asin(beta)/rad,'°')],
   data:[{label:'Apparent rotation (degrees) by transverse speed (c)',points:path(94,u=>{const b=-.94+u*1.88;return [b,Math.asin(b)/rad];})}]};
 });
apparent.spatial=true;

export function coastSeparation(beta:number,separation:number){
 return separation/Math.sqrt(1-beta*beta);
}
add(12,'Bell spaceship separation','Acceleration and simultaneity','Switch time slices after matched boosts and compare the ships’ measured separation.',[
 P('Final coasting speed',0,.89,.01,.67,'c'),P('Lab separation',.3,2,.01,.95),
 P('Time after the boost',1,6,.05,3),select('Time slice',['Lab simultaneous','Coasting frame simultaneous'],1)
],String.raw`\Delta t=\beta\Delta x,\quad L'=\gamma L`,
 'Give both ships identical lab-frame acceleration histories. Their lab separation stays fixed. After they coast, tilt the time slice to the ships’ shared frame: simultaneous ship events in that frame happen at different lab times, and their measured separation increases.',
 ([beta,gap,probe,frame])=>{
  const gamma=1/Math.sqrt(1-beta*beta),boostTime=beta*gamma;
  const travel=(t:number)=>t<=boostTime?Math.hypot(1,t)-1:gamma-1+beta*(t-boostTime);
  const meet=boostTime+probe,deltaT=frame?beta*gap*gamma*gamma:0;
  const end=meet+deltaT+1,maxX=travel(end)+gap;
  const at=(x:number,t:number):Point=>[-.76+1.50*x/Math.max(1,maxX),-.59+1.24*t/end];
  const a=at(travel(meet),meet),b=at(travel(meet+deltaT)+gap,meet+deltaT);
  const h=rail('final coasting speed',0,beta,0,.89);
  return {lines:[rect(-.84,-.62,1.68,1.36,slate),
    ...[0,gap].map((offset,i)=>L(path(100,u=>at(travel(end*u)+offset,end*u)),i?cyan:violet,2.7)),
    L([a,b],gold,2.8),L([at(0,boostTime),at(maxX,boostTime)],dim),track(h)],
   dots:[D(...a,5,gold),D(...b,5,gold),D(...h.at,5,gold),label(-.81,.86,'Ship worldlines and time slice'),
    label(-.78,-.66,'Position →'),label(-.83,.71,'Time ↑')],
   handles:[h],metrics:[M('Lab spacing',gap),M('Coasting-frame spacing',coastSeparation(beta,gap)),M('Lab time between selected events',deltaT)],
   data:[{label:'Coasting-frame spacing by speed (c)',points:path(89,u=>[.89*u,coastSeparation(.89*u,gap)])}]};
 });

export function shapiroDelay(impact:number,startAU:number,endAU:number){
 const au=149597870.7,b=695700*impact,r1=Math.hypot(startAU*au,b),r2=Math.hypot(endAU*au,b),distance=(startAU+endAU)*au;
 return 9.8509819*Math.log((r1+r2+distance)/(r1+r2-distance));
}
add(12,'Shapiro radar time delay','Weak-field timing','Move a radar ray past the Sun and compare the excess travel time with the flat-space baseline.',[
 P('Closest ray offset',1.1,12,.1,2.1,'solar radii'),P('Transmitter distance',.3,2,.05,1,'AU'),
 P('Reflector distance',.35,3,.05,1.55,'AU'),select('Timing mode',['One way','Round trip'],1)
],String.raw`\Delta t=\frac{2GM}{c^3}\ln\frac{r_1+r_2+R}{r_1+r_2-R}`,
 'Sweep the ray closer to the Sun and compare the extra travel time. The observer and reflector stay on opposite sides, and the diagram exaggerates the ray offset. The calculation uses the leading weak-field correction along a straight path; a round trip doubles that correction.',
 ([impact,start,end,round])=>{
  const factor=round?2:1,dt=factor*shapiroDelay(impact,start,end),left=-.80,right=.80,ray=.27+.025*(impact-1);
  const sun=left+(right-left)*start/(start+end),knob=rail('closest ray offset',0,impact,1.1,12);
  const baseline=(start+end)*499.0048*factor;
  const graph=path(90,u=>{const b=1.1+u*10.9;return [-.74+1.48*u,-.66+factor*shapiroDelay(b,start,end)/700];});
  return {lines:[rect(-.87,-.19,1.74,.91,slate),polygon(ring(sun,.13,.075),'#c48755',gold),
    ...arrow([left,ray],[right,ray],cyan),...(round?arrow([right,ray+.075],[left,ray+.075],violet):[]),
    L([[sun,.13],[sun,ray]],gold,1.5),L([[-.74,-.66],[.74,-.66]],dim),L(graph,mint,2.6),track(knob)],
   dots:[D(left,ray,5,cyan),D(right,ray,5,cyan),D(-.74+1.48*(impact-1.1)/10.9,-.66+dt/700,5,gold),
    D(...knob.at,5,gold),label(-.84,.86,'Solar conjunction geometry'),label(-.80,-.26,'Excess delay versus ray offset')],
   handles:[knob],metrics:[M('Flat-space travel time',baseline,'s'),M('Weak-field excess',dt,'µs')],
   data:[{label:'Extra delay (µs) by closest offset (solar radii)',points:path(90,u=>{const b=1.1+10.9*u;return [b,factor*shapiroDelay(b,start,end)];})}]};
 });

type Disc={x:number;y:number;r:number;depth:number};
function intersection(a:Disc,b:Disc,r:number,side:number):Point{
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),p=((a.r+r)**2-(b.r+r)**2+d*d)/(2*d);
 const q=side*Math.sqrt(Math.max(0,(a.r+r)**2-p*p));
 return [a.x+(p*dx-q*dy)/d,a.y+(p*dy+q*dx)/d];
}
export function descartesPacking(left:number,right:number,top:number,depth:number){
 const a={x:0,y:0,r:left,depth:0},b={x:left+right,y:0,r:right,depth:0};
 const [x,y]=intersection(a,b,top,1),c={x,y,r:top,depth:0},discs=[a,b,c];
 const fill=(a:Disc,b:Disc,c:Disc,level:number)=>{
  const q=[1/a.r,1/b.r,1/c.r],r=1/(q[0]+q[1]+q[2]+2*Math.sqrt(q[0]*q[1]+q[1]*q[2]+q[2]*q[0]));
  const points=[intersection(a,b,r,1),intersection(a,b,r,-1)].sort(([x,y],[u,v])=>Math.abs(Math.hypot(x-c.x,y-c.y)-c.r-r)-Math.abs(Math.hypot(u-c.x,v-c.y)-c.r-r));
  const d={x:points[0][0],y:points[0][1],r,depth:level};
  discs.push(d);
  if(level<depth){fill(a,b,d,level+1);fill(a,d,c,level+1);fill(d,b,c,level+1);}
 };
 if(depth>0)fill(a,b,c,1);
 return discs;
}
add(13,'Descartes circle packing','Curvature and recursion','Change three tangent circles and fill their intervening gaps with smaller tangent circles.',[
 P('Right circle radius',.42,1.6,.01,.91),P('Upper circle radius',.36,1.38,.01,.69),
 P('Recursion levels',0,4,1,3),select('Evidence',['Packing','Highlight first inserted circle'])
],String.raw`k_4=k_1+k_2+k_3+2\sqrt{k_1k_2+k_2k_3+k_3k_1},\quad k_i=1/r_i`,
 'Change the three starting radii while preserving tangency. Descartes’ circle theorem finds the curvature of the next circle in the gap. Repeat the same construction inside each smaller gap. Highlight the first insert and check that it touches all three outer circles.',
 ([right,top,depth,show])=>{
  const discs=descartesPacking(1,right,top,depth),first=discs[3];
  const minX=Math.min(...discs.map(p=>p.x-p.r)),maxX=Math.max(...discs.map(p=>p.x+p.r));
  const minY=Math.min(...discs.map(p=>p.y-p.r)),maxY=Math.max(...discs.map(p=>p.y+p.r));
  const scale=1.45/Math.max(maxX-minX,maxY-minY),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
  const at=(x:number,y:number):Point=>[(x-cx)*scale,(y-cy)*scale+.065];
  const colors=['#3b6483','#4b9689','#7c7ea8','#c28d81','#536d86'];
  const h=rail('recursion levels',2,depth,0,4);
  return {lines:[...discs.map(d=>polygon(ring(...at(d.x,d.y),d.r*scale),d===first&&show?'#c09b57':colors[d.depth],d===first&&show?gold:dim)),
    ...(first&&show?discs.slice(0,3).map(p=>L([at(p.x,p.y),at(first.x,first.y)],gold,1.4)):[]),track(h)],
   dots:[label(-.84,.88,'Tangent circle packing'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Circle count',discs.length),M('First insert radius',first?.r??0),M('First insert curvature',first?1/first.r:0)],
   data:[{label:'Radius by inserted circle index',points:discs.map((d,i)=>[i+1,d.r])}]};
 });

export function probabilityMosaic(prior:number,sensitivity:number,falseAlarm:number){
 const hit=prior*sensitivity,miss=prior*(1-sensitivity),falsePositive=(1-prior)*falseAlarm;
 return {hit,miss,falsePositive,trueNegative:1-hit-miss-falsePositive,posterior:hit/(hit+falsePositive)};
}
add(13,'Bayes base-rate mosaic','Probability and inference','Resize the prior column and see how it changes the fraction of positive signals that are true.',[
 P('Event base rate',1,65,1,12,'%'),P('Detection when event is present',15,100,1,80,'%'),
 P('False alarm when event is absent',1,70,1,15,'%'),select('Focus',['Whole population','Positive signals only'],0)
],String.raw`P(H\mid +)=\frac{P(+\mid H)P(H)}{P(+\mid H)P(H)+P(+\mid\neg H)P(\neg H)}`,
 'Drag the base rate while holding detection and false alarms fixed. The left mosaic partitions the whole population. The isolated bar pools only the positive areas. Comparing the two shows how a rare event can yield mostly false alarms despite a high detection rate.',
 ([base,detect,alarm,focus])=>{
  const p=base/100,s=detect/100,f=alarm/100,q=probabilityMosaic(p,s,f),at=-.83,wide=1.12,floor=-.47,high=1.04;
  const left=wide*p,right=wide-left,middle=at+left;
  const h={label:'base-rate divider',parameter:0,at:[middle,.63] as Point,min:[at+wide*.01,.63] as Point,max:[at+wide*.65,.63] as Point};
  const width=.48,show=focus?1:.55;
  return {lines:[rect(at,floor,left,high*s,mint),rect(at,floor+high*s,left,high*(1-s),focus?'#25384c':'#4a677a'),
    rect(middle,floor,right,high*f,coral),rect(middle,floor+high*f,right,high*(1-f),focus?'#25384c':'#4a677a'),
    L([[middle,floor],[middle,.65]],gold,1.25),rect(.36,-.18,width,.23,'#352f43'),
    rect(.36,-.18,width*q.posterior,.23,mint),rect(.36+width*q.posterior,-.18,width*(1-q.posterior),.23,coral),
    L([[at,floor-.12],[at+wide,floor-.12]],dim,1+show)],
   dots:[D(...h.at,5,gold),label(-.86,.83,'Entire population'),label(.34,.83,'Positive signals'),label(-.85,-.68,'Mint · true positive',mint),label(.35,-.37,'Coral · false alarm',coral)],
   handles:[h],metrics:[M('True positives',100*q.hit,'% of population'),M('False positives',100*q.falsePositive,'% of population'),
    M('Event given a positive signal',100*q.posterior,'%')],
   data:[{label:'Joint probabilities (TP, FN, FP, TN)',points:[[1,q.hit],[2,q.miss],[3,q.falsePositive],[4,q.trueNegative]]}]};
 });

export function equalVolumeArea(count:number,radius:number,time:number,diffusivity:number){
 const r=radius/Math.cbrt(count),depth=Math.min(r,Math.sqrt(2*diffusivity*time));
 const volume=(4/3)*Math.PI*radius**3,area=count*4*Math.PI*r*r;
 return {r,depth,area,volume,accessible:1-(1-depth/r)**3};
}
add(14,'Surface area and oxygen diffusion limits','Exchange geometry','Divide a fixed volume into smaller spheres and compare how quickly their cores become accessible.',[
 P('Number of equal-volume units',1,27,1,8),P('Time allowed for diffusion',0,12,.1,2,'s'),
 P('Initial sphere radius',.08,.24,.005,.16,'mm'),P('Illustrative diffusivity',.0005,.004,.0001,.0011,'mm²/s')
],String.raw`A_{\rm total}=4\pi R^2n^{1/3},\quad \delta\sim\sqrt{2Dt}`,
 'Hold total volume fixed and divide it into equal spheres. The small spheres expose more area and put more of their interior near a surface. The colored shells show the volume within one characteristic diffusion length. This is a geometric comparison with no consumption or circulation.',
 ([count,time,radius,diff])=>{
  const g=equalVolumeArea(count,radius,time,diff),baseline=equalVolumeArea(1,radius,time,diff);
  const cell=(cx:number,cy:number,r:number,ratio:number)=>[polygon(ring(cx,cy,r),'#60afa3'),...(ratio<1?[polygon(ring(cx,cy,r*(1-ratio)),'#354765')]:[])];
  const cols=Math.ceil(Math.sqrt(count)),scale=Math.min(.115,.72/(2*cols)),xy=(i:number):Point=>[.17+(i%cols)*.71/cols,.48-Math.floor(i/cols)*1.02/cols];
  const h=rail('number of units',0,count,1,27);
  return {lines:[rect(-.86,-.53,.82,1.15,slate),rect(.04,-.53,.82,1.15,slate),...cell(-.45,.07,.31,baseline.depth/radius),
    ...seq(count).flatMap(i=>cell(...xy(i),scale,g.depth/g.r)),track(h)],
   dots:[D(...h.at,5,gold),label(-.83,.84,'One volume'),label(.07,.84,'Same volume, subdivided'),
    label(-.83,-.67,'Mint · within diffusion length',mint)],
   handles:[h],metrics:[M('Total surface area',g.area,'mm²'),M('Total volume',g.volume,'mm³'),M('Volume within diffusion length',g.accessible*100,'%')],
   data:[{label:'Accessible fraction by number of units',points:seq(27).map(i=>[i+1,equalVolumeArea(i+1,radius,time,diff).accessible])}]};
 });

export function recruitedMotorUnits(drive:number,spread:number,gain:number){
 return seq(10).map(i=>{
  const u=i/9,threshold=.10+spread*(.10+.78*u**1.22),strength=.21+1.08*u*u;
  const rate=drive>=threshold?6+Math.min(24,gain*(drive-threshold)):0;
  return {threshold,rate,strength,output:rate*strength/30};
 });
}
add(14,'Motor unit size principle','Neuromuscular physiology','Increase common drive and compare the firing order of small and large motor units.',[
 P('Common neural drive',0,1,.01,.56),P('Threshold spread',.45,1,.01,.85),
 P('Rate gain',15,58,1,36),select('Evidence',['Firing raster','Threshold and force bars'],0)
],String.raw`f_i(d)=\mathbf1[d\ge T_i]\,\min(30,6+g(d-T_i))`,
 'Increase a shared drive to an illustrative pool of motor units. Low-threshold units begin firing first. Increasing the drive can both recruit new units and raise the firing rates of units already active. The raster uses regular synthetic spikes and the force estimate simply adds unit contributions.',
 ([drive,spread,gain,mode])=>{
  const rows=recruitedMotorUnits(drive,spread,gain),y=(i:number)=>.58-i*.116,x=(v:number)=>-.73+v*1.50;
  const h=rail('common neural drive',0,drive,0,1);
  const glyphs=rows.flatMap((r,i)=>mode?[L([[x(0),y(i)],[x(r.threshold),y(i)]],dim,2),
   L([[x(r.threshold),y(i)],[x(r.threshold)+r.output*.28,y(i)]],r.rate?mint:dim,4)]:seq(Math.floor(r.rate*.47)).map((_,j)=>{
    const u=(j+.31*(i%3))/Math.max(1,r.rate*.47);
    return L([[x(u),y(i)-.035],[x(u),y(i)+.035]],i<4?mint:i<7?cyan:violet,2.1);
   }));
  return {lines:[rect(-.85,-.56,1.70,1.24,slate),...rows.map((_,i)=>L([[x(0),y(i)],[x(1),y(i)]],dim,.7)),
    ...glyphs,...(mode?[L([[x(drive),-.53],[x(drive),.65]],gold,1.5)]:[]),track(h)],
   dots:[...rows.map((r,i)=>D(-.79,y(i),r.rate?3.5:2,r.rate?mint:dim)),D(...h.at,5,gold),
    label(-.81,.85,mode?'Recruitment thresholds and force':'Motor-unit spike raster'),
    label(-.79,-.66,mode?'Gold · common drive':'Rows ordered by recruitment threshold')],
   handles:[h],metrics:[M('Recruited units',rows.filter(r=>r.rate>0).length),M('Total modeled activity',rows.reduce((s,r)=>s+r.output,0)),M('First unit firing rate',rows[0].rate,'Hz')],
   data:[{label:'Firing rate (Hz) by recruitment order',points:rows.map((r,i)=>[i+1,r.rate])}]};
 });

export function homCoincidence(delay:number,width:number,angle:number){
 const overlap=Math.exp(-delay*delay/(4*width*width))*Math.cos(angle*rad)**2;
 return {overlap,coincidence:(1-overlap)/2};
}
add(15,'Hong–Ou–Mandel coincidence dip','Two-photon interference','Match two photon arrivals and inspect the detector coincidence dip as distinguishability changes.',[
 P('Relative arrival delay',-6,6,.05,1.15,'ps'),P('Gaussian wave-packet width',.45,2,.01,1.05,'ps'),
 P('Polarization mismatch',0,90,1,18,'°')
],String.raw`P_{11}=\tfrac12[1-e^{-\Delta t^2/(4\sigma^2)}\cos^2\phi]`,
 'Bring two Gaussian single photons to the ports of an ideal balanced beam splitter. When their modes overlap, the two ways of sending one photon to each detector interfere destructively. Add a timing or polarization mismatch and the coincidence probability rises toward one half.',
 ([delay,width,angle])=>{
  const h=rail('relative delay',0,delay,-6,6),v=homCoincidence(delay,width,angle);
  const beams=[[[-.81,.51],[-.46,.24],[-.10,.56]],[[-.81,.02],[-.46,.24],[-.10,-.08]]] as Point[][];
  const curve=path(90,u=>{const t=-6+12*u;return [.13+u*.69,-.44+homCoincidence(t,width,angle).coincidence*1.66];});
  const x=.13+.69*(delay+6)/12;
  return {lines:[rect(-.86,-.54,.85,1.23,slate),rect(.06,-.54,.82,1.23,'#29354e'),
    ...beams.map((p,i)=>L(p,i?violet:cyan,2.5)),L([[-.55,.16],[-.37,.33]],white,4),
    ...[delay,0].map((d,i)=>L(path(60,u=>{const t=-7+14*u;return [-.80+.72*u,-.45+.27*Math.exp(-.5*((t-d)/width)**2)];}),i?violet:cyan,2.0)),
    L(curve,mint,2.8),L([[x,-.45],[x,.47]],dim,1),track(h)],
   dots:[D(-.10,.56,6,gold),D(-.10,-.08,6,gold),D(x,-.44+v.coincidence*1.66,5,gold),D(...h.at,5,gold),
    label(-.83,.83,'Two input photon packets'),label(.08,.83,'Coincidence versus delay')],
   handles:[h],metrics:[M('Squared mode overlap',v.overlap),M('Coincidence probability',v.coincidence),M('Same-port probability',1-v.coincidence)],
   data:[{label:'Coincidence probability by delay (ps)',points:path(90,u=>{const t=-6+12*u;return [t,homCoincidence(t,width,angle).coincidence];})}]};
 });

export function landauZener(coupling:number,sweep:number){
 return {gap:2*coupling,stay:Math.exp(-tau*coupling**2/sweep)};
}
add(15,'Landau–Zener avoided crossing','Driven quantum systems','Tune coupling and sweep speed and compare the avoided-crossing gap with asymptotic transition probability.',[
 P('Level coupling',0,.85,.01,.37),P('Detuning sweep rate',.12,2.4,.02,.62),
 P('Detuning probe',-3,3,.05,.45),select('Overlay',['Adiabatic eigenvalues','Also show uncoupled levels'],1)
],String.raw`H=\tfrac12 vt\,\sigma_z+g\,\sigma_x,\quad P_{\rm diabatic}=e^{-2\pi g^2/v}`,
 'Open a gap where two uncoupled energies cross. The solid curves are the instantaneous eigenvalues. Change the sweep rate while keeping the gap fixed and compare the predicted outcome after a long sweep. The bars show asymptotic probabilities, not populations at the cursor.',
 ([g,sweep,probe,overlay])=>{
  const {gap,stay}=landauZener(g,sweep),at=(x:number,y:number):Point=>[-.43+.117*x,.11+.295*y];
  const edge=(x:number)=>Math.hypot(x*.5,g);
  const branch=(sign:number)=>path(90,u=>{const t=-3+6*u;return at(t,sign*edge(t));});
  const h=rail('detuning probe',2,probe,-3,3);
  return {lines:[rect(-.86,-.51,.85,1.23,slate),L([at(-3,0),at(3,0)],dim),L([at(0,-1.8),at(0,1.8)],dim),
    ...(overlay?[-1,1].map(s=>L([at(-3,-s*1.5),at(3,s*1.5)],dim,1.1)):[]),
    L(branch(1),cyan,2.6),L(branch(-1),violet,2.6),L([at(probe,-1.88),at(probe,1.88)],gold,1.2),
    L([[.13,.37],[.13+.66*stay,.37]],coral,7),L([[.13,-.03],[.13+.66*(1-stay),-.03]],mint,7),track(h)],
   dots:[D(...at(probe,edge(probe)),5,gold),D(...at(probe,-edge(probe)),5,gold),D(...h.at,5,gold),
    label(-.83,.85,'Avoided crossing'),label(.12,.53,'Diabatic stay',coral),label(.12,.15,'Adiabatic transfer',mint)],
   handles:[h],metrics:[M('Minimum energy gap',gap),M('Diabatic survival',stay),M('Adiabatic transfer',1-stay)],
   data:[{label:'Diabatic survival by sweep rate',points:path(80,u=>{const v=.12+2.28*u;return [v,landauZener(g,v).stay];})}]};
 });
