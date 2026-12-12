import {D,L,M,P,arrow,cyan,gold,model,rad,select,violet,white,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPerceptionMath:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>)=>{
 const lab:ExpansionLab={studioId,name,category,objective,model:{...model(...args),...(studioId===11?{stimulus:true}:{})}};
 expansionPerceptionMath.push(lab);
 return lab;
};
const tau=2*Math.PI, field='#19263f';
const muted='#617893', mint='#76ddbc', coral='#ffa48d';
const clamp=(x:number,a:number,b:number)=>Math.min(b,Math.max(a,x));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const shape=(points:Point[],fill:string,edge=fill)=>({...L([...points,points[0]],edge,1),fill});
const box=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,edge);
const ring=(x:number,y:number,r:number)=>path(62,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const rail=(name:string,parameter:number,value:number,min:number,max:number,y=-.81)=>{
 const x=(v:number)=>-.76+1.52*(v-min)/(max-min);
 return {label:name,parameter,at:[x(value),y] as Point,min:[x(min),y] as Point,max:[x(max),y] as Point};
};
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],muted,1.4);
const polygonArea=(points:Point[])=>Math.abs(points.reduce((s,[x,y],i)=>{
 const [u,v]=points[(i+1)%points.length];return s+x*v-y*u;
},0))/2;
const rotation=([x,y]:Point,a:number):Point=>[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];

const tabletop:Point[]=[[-.28,-.04],[-.02,-.30],[.28,.04],[.02,.30]];
export const tabletopCorners=(angle:number,center:Point)=>tabletop.map(p=>{
 const [x,y]=rotation(p,angle*rad);return [x+center[0],y+center[1]] as Point;
});
add(11,'Shepard tabletop rigid match','Context and shape','Remove the legs and rotate a copied tabletop to test whether the two outlines are congruent.',[
 P('Tracing rotation',0,180,1,46,'°'),select('Perspective context',['Draw table legs','Bare outlines']),select('Tracing overlay',['Hidden','Copy left top to right'],1)
],String.raw`\|R_\theta(p_i-p_j)\|=\|p_i-p_j\|`,
 'Compare the two tabletops before turning off the legs. One surface can look much narrower even though its outline is an exact quarter-turn of the other. Rotate the gold tracing over the right top to verify the physical match.',
 ([angle,context,overlay])=>{
  const left=tabletopCorners(0,[-.44,.16]),right=tabletopCorners(90,[.44,.16]),copy=tabletopCorners(angle,[.44,.16]);
  const h=rail('tracing rotation',0,angle,0,180);
  const legs=(points:Point[])=>points.flatMap(([x,y],i)=>i===3?[]:[shape([[x-.023,y],[x+.023,y],[x+.015,y-.32],[x-.015,y-.32]],'#706483')]);
  return {lines:[box(-.87,-.58,1.74,1.27,'#333b52'),...(context?[]:[...legs(left),...legs(right)]),
    shape(left,'#77a8ba',cyan),shape(right,'#ad8eb9',violet),...(overlay?[L([...copy,copy[0]],gold,2.7)]:[]),track(h)],
   dots:[label(-.80,.83,'Two congruent outlines'),label(.39,-.67,'Gold · tracing',gold),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Left tabletop area',polygonArea(left)),M('Right tabletop area',polygonArea(right)),M('Tracing error from match',Math.abs(angle-90),'°')],
   data:[{label:'Left tabletop coordinates',points:left},{label:'Right tabletop coordinates',points:right},{label:'Tracing coordinates',points:copy}]};
 });

const gcd=(a:number,b:number):number=>b?gcd(b,a%b):a;
export function latticeCounts(width:number,height:number,cut:number){
 const vertices:Point[]=[[0,0],[width,0],[width,height-1],[width-cut,height],[0,height]];
 const boundary:Point[]=[],interior:Point[]=[];
 for(let x=0;x<=width;x++)for(let y=0;y<=height;y++){
  const sides=vertices.map(([a,b],i)=>{
   const [c,d]=vertices[(i+1)%vertices.length];return (c-a)*(y-b)-(d-b)*(x-a);
  });
  if(sides.every(n=>n>=0))(sides.includes(0)?boundary:interior).push([x,y]);
 }
 const edgeCriteria=vertices.map(([a,b],i)=>{const [x,y]=vertices[(i+1)%vertices.length];return gcd(Math.abs(x-a),Math.abs(y-b));});
 return {vertices,boundary,interior,edgeCriteria,area:polygonArea(vertices)};
}
add(13,'Pick lattice polygon area','Discrete geometry','Crop a corner on a lattice and compare its geometric area with interior and boundary point counts.',[
 P('Lattice width',4,11,1,8),P('Lattice height',3,8,1,6),P('Corner setback',1,3,1,2),
 select('Point groups',['Both groups','Interior points','Boundary points'])
],String.raw`A=I+\frac B2-1`,
 'Change a lattice polygon and count the mint interior points and the amber boundary points. The shoelace area and Pick’s point-count formula give the same value. Boundary membership includes points along a side as well as its endpoints.',
 ([width,height,cut,view])=>{
  const g=latticeCounts(width,height,cut),step=Math.min(1.35/width,1.15/height),at=([x,y]:Point):Point=>[-.72+x*step,-.54+y*step];
  const h=rail('lattice width',0,width,4,11);
  return {lines:[box(-.83,-.62,1.65,1.32,field),shape(g.vertices.map(at),'#355661',cyan),
    ...Array.from({length:width+1},(_,i)=>L([at([i,0]),at([i,height])],muted,.65)),
    ...Array.from({length:height+1},(_,i)=>L([at([0,i]),at([width,i])],muted,.65)),track(h)],
   dots:[...(view!==2?g.interior.map(p=>D(...at(p),3,mint)):[]),...(view!==1?g.boundary.map(p=>D(...at(p),3.2,gold)):[]),
    D(...h.at,5,gold),label(-.81,.87,'Interior + half boundary − 1')],
   handles:[h],metrics:[M('Interior points',g.interior.length),M('Boundary points',g.boundary.length),M('Area from Pick',g.interior.length+g.boundary.length/2-1),
    M('Shoelace area',g.area)],
   data:[{label:'Interior lattice coordinates',points:g.interior},{label:'Boundary lattice coordinates',points:g.boundary},
    {label:'Boundary intervals by side',points:g.edgeCriteria.map((n,i)=>[i+1,n])}]};
 });

const samples:Point[]=[[-.72,-.24],[-.60,.33],[-.25,.58],[-.12,.08],[-.36,-.48],[.12,-.47],[.49,-.28],[.62,.33],[.31,.43],
 [.21,.06],[.11,-.17],[-.27,.27],[-.32,-.22],[.04,.32]];
export function convexEnvelope(points:Point[]){
 const ordered=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=(rows:Point[])=>{
  const h:Point[]=[];
  for(const p of rows){
   while(h.length>=2){
    const a=h[h.length-2],b=h[h.length-1];
    if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
    h.pop();
   }
   h.push(p);
  }
  return h.slice(0,-1);
 };
 return [...half(ordered),...half(ordered.reverse())];
}
add(13,'Convex hull support-line sweep','Computational geometry','Sweep a tangent support line around a point cloud and make an interior point become extreme.',[
 P('Support direction',-180,180,1,46,'°'),P('Movable point x',-.85,.85,.01,.26),P('Movable point y',-.64,.65,.01,.49),
 select('Overlay',['Hull and support line','Support line only'])
],String.raw`h(\theta)=\max_i p_i\cdot(\cos\theta,\sin\theta)`,
 'Rotate the normal of a support line. It moves just far enough to leave every point on one side. Move the coral point from inside the hull to outside it and watch it join the boundary when it becomes extreme.',
 ([angle,x,y,overlay])=>{
  const movable:Point=[x,y],pts=[...samples,movable],hull=convexEnvelope(pts),a=angle*rad,n:Point=[Math.cos(a),Math.sin(a)];
  const product=(p:Point)=>p[0]*n[0]+p[1]*n[1];
  const height=Math.max(...pts.map(product)),first=pts.find(p=>Math.abs(product(p)-height)<1e-9)!;
  const line=(d:number):Point=>[height*n[0]-d*n[1],height*n[1]+d*n[0]];
  const h=rail('support direction',0,angle,-180,180);
  return {lines:[box(-.89,-.67,1.78,1.37,field),...(overlay?[]:[shape(hull,'#35565f',mint)]),
    L([line(-.72),line(.72)],gold,2.7),...arrow(line(0),[line(0)[0]+.15*n[0],line(0)[1]+.15*n[1]],gold),track(h)],
   dots:[...samples.map(p=>D(...p,4,cyan)),D(...movable,6,coral),D(...first,7,gold),D(...h.at,5,gold),label(-.81,.86,'Tangent line and extreme point')],
   handles:[h],metrics:[M('Support value',height),M('Hull corners',hull.length),M('Hull area',polygonArea(hull)),
    ['Coral probe',hull.includes(movable)?'On the hull':'Inside the hull']],
   data:[{label:'Hull vertex coordinates',points:hull},{label:'Signed margin from support line by point',points:pts.map((p,i)=>[i+1,height-product(p)])}]};
 });

export function exchangerProfile(ntu:number,counter:number,x:number){
 const effectiveness=counter?ntu/(1+ntu):(1-Math.exp(-2*ntu))/2;
 return counter?{warm:1-effectiveness*x,cool:effectiveness*(1-x),effectiveness}:
  {warm:(1+Math.exp(-2*ntu*x))/2,cool:(1-Math.exp(-2*ntu*x))/2,effectiveness};
}
add(14,'Countercurrent heat exchange in limbs','Comparative physiology','Reverse one vessel, trace both temperatures, and compare equal-flow heat recovery.',[
 P('Thermal coupling over length',0,6,.05,2.3),select('Blood flow arrangement',['Countercurrent','Parallel flow']),
 P('Warm inlet temperature',24,38,.25,35,'°C'),P('Cold inlet temperature',0,22,.25,8,'°C'),
 P('Section probe',0,100,1,61,'%')
],String.raw`\varepsilon_{\rm counter}=\frac{N}{1+N},\qquad\varepsilon_{\rm parallel}=\frac{1-e^{-2N}}{2}`,
 'Trace temperatures in paired vessels as an idealized warm limb exchanges heat with returning cooler blood. Reverse one flow direction. Countercurrent exchange can maintain a temperature difference along the full contact length. The model uses equal heat-capacity flow rates and no exchange with the air.',
 ([ntu,mode,warm,cold,probe])=>{
  const counter=mode?0:1,t=(v:number)=>cold+(warm-cold)*v,x=(u:number)=>-.81+1.62*u,y=(v:number)=>-.55+1.10*v;
  const point=exchangerProfile(ntu,counter,probe/100),hot=path(90,u=>[x(u),y(exchangerProfile(ntu,counter,u).warm)]),
   cool=path(90,u=>[x(u),y(exchangerProfile(ntu,counter,u).cool)]),h=rail('section probe',4,probe,0,100);
  const levels=Array.from({length:11},(_,i)=>{
   const u=i/10,p=exchangerProfile(ntu,counter,u),color=u%2?'#4d6071':'#536575';
   return L([[x(u),y(p.cool)],[x(u),y(p.warm)]],color,1.35);
  });
  return {lines:[box(-.86,-.58,1.72,1.17,field),...levels,L(hot,coral,2.9),L(cool,cyan,2.9),
    ...arrow([-.35,.67],[.18,.67],coral),...arrow(counter?[.26,-.67]:[-.33,-.67],counter?[-.23,-.67]:[.20,-.67],cyan),
    L([[x(probe/100),-.56],[x(probe/100),.55]],gold,1.15),track(h)],
   dots:[D(x(probe/100),y(point.warm),5,coral),D(x(probe/100),y(point.cool),5,cyan),D(...h.at,5,gold),label(-.82,.91,'Temperatures along paired vessels')],
   handles:[h],metrics:[M('Heat recovery effectiveness',point.effectiveness*100,'%'),M('Warm vessel at probe',t(point.warm),'°C'),M('Cool vessel at probe',t(point.cool),'°C')],
   data:[{label:'Warm vessel temperature by fractional position',points:path(90,u=>[u,t(exchangerProfile(ntu,counter,u).warm)])},
    {label:'Cool vessel temperature by fractional position',points:path(90,u=>[u,t(exchangerProfile(ntu,counter,u).cool)])}]};
 });

export function tendonState(angle:number,insertion:number){
 const a=angle*rad,r:Point=[insertion*Math.cos(a),insertion*Math.sin(a)];
 const anchors:Point[]=[[-.14,.15],[.15,-.11]];
 const moments=anchors.map(p=>{
  const dx=p[0]-r[0],dy=p[1]-r[1],d=Math.max(1e-9,Math.hypot(dx,dy));
  const direction:Point=[dx/d,dy/d],arm=r[0]*direction[1]-r[1]*direction[0];
  const along=-(r[0]*direction[0]+r[1]*direction[1]),foot:Point=[r[0]+along*direction[0],r[1]+along*direction[1]];
  return {direction,arm,foot};
 });
 return {r,anchors,moments};
}
add(14,'Antagonistic tendon moment arms','Musculoskeletal physiology','Bend a limb and inspect how tendon line of action changes joint torque at the same pull.',[
 P('Limb angle',-24,70,1,24,'°'),P('Tendon insertion radius',.028,.12,.001,.070,'m'),
 P('Upper tendon pull',0,125,1,65,'N'),P('Lower tendon pull',0,125,1,42,'N')
],String.raw`\tau=\sum_i F_i(r_x\hat d_{iy}-r_y\hat d_{ix})`,
 'Bend a simplified hinge limb, move the tendon insertion, and apply opposing pulls. A perpendicular segment marks the lever arm from the pivot to each line of action. This geometric model omits elasticity and muscle activation.',
 ([angle,insertion,upper,lower])=>{
  const {r,anchors,moments}=tendonState(angle,insertion),at=([x,y]:Point):Point=>[-.15+3.4*x,-.03+3.4*y];
  const origin=at([0,0]),colors=[coral,cyan],a=angle*rad,tip=at([.23*Math.cos(a),.23*Math.sin(a)]);
  const h=rail('limb angle',0,angle,-24,70);
  return {lines:[L([[-.76,-.05],origin,tip],white,7),...anchors.flatMap((p,i)=>{
   const {foot}=moments[i];
   return [L([at(p),at(r)],colors[i],2.5),L([origin,at(foot)],colors[i],1.3)];
  }),track(h)],
   dots:[D(...origin,8,gold),D(...at(r),5,violet),...anchors.map((p,i)=>D(...at(p),5,colors[i])),D(...h.at,5,gold),
    label(-.82,.87,'Lines of pull and joint moment arms')],
   handles:[h],metrics:[M('Upper signed lever arm',100*moments[0].arm,'cm'),M('Lower signed lever arm',100*moments[1].arm,'cm'),
    M('Net joint torque',upper*moments[0].arm+lower*moments[1].arm,'N·m')],
   data:[{label:'Net torque (N·m) by limb angle (deg)',points:path(95,u=>{
    const degrees=-24+94*u,m=tendonState(degrees,insertion).moments;
    return [degrees,upper*m[0].arm+lower*m[1].arm];
   })}]};
 });

export function zenoProjection(fullAngle:number,count:number){
 const unobserved=(1+Math.cos(fullAngle))/2,step=Math.cos(fullAngle/count);
 return {unobserved,survival:((1+step)/2)**count,unread:(1+step**count)/2};
}
add(15,'Quantum Zeno projection train','Measurement and dynamics','Increase the number of observations while holding total rotation fixed and compare three outcome probabilities.',[
 P('Projection count',1,32,1,8),P('Total drive rotation',0,180,1,159,'°'),
 select('Readout',['Every measurement gives 0','Last measurement gives 0']),
 P('Projection to inspect',1,32,1,5)
],String.raw`P(\mathrm{all\ 0})=\cos^{2N}(\theta/2N),\quad P(\mathrm{last\ 0})=[1+\cos^N(\theta/N)]/2`,
 'Hold total drive rotation fixed and split it into shorter intervals separated by ideal projective measurements. Frequent measurements suppress departure from the initial state. Distinguish the probability of always getting zero from the probability of only the last reading being zero.',
 ([count,angle,view,probe])=>{
  const total=angle*rad,result=zenoProjection(total,count),j=Math.min(probe,count),x=(u:number)=>-.80+1.60*u,y=(p:number)=>-.40+.86*p;
  const measured=(i:number)=>view?(1+Math.cos(total/count)**i)/2:Math.cos(total/(2*count))**(2*i);
  const steps=Array.from({length:count+1},(_,i):Point=>[x(i/count),y(measured(i))]);
  const h=rail('projection count',0,count,1,32),free=path(90,u=>[x(u),y((1+Math.cos(total*u))/2)]);
  return {lines:[box(-.85,-.46,1.70,.97,field),L(free,violet,2.4),L(steps,cyan,2.7),
    ...steps.slice(1).map(([p])=>L([[p,.54],[p,.64]],muted,1.3)),track(h)],
   dots:[D(...steps[j],6,gold),D(...h.at,5,gold),label(-.83,.86,'Projective checkpoints'),
    label(-.78,-.63,'Violet · coherent only',violet),label(-.01,-.63,'Cyan · measured',cyan)],
   handles:[h],metrics:[M('Coherent zero outcome',result.unobserved),M('All zero outcomes',result.survival),M('Final zero outcome',result.unread),M('Selected checkpoint value',measured(j))],
   data:[{label:'Measured zero probability by checkpoint',points:steps.map((_,i)=>[i,measured(i)])}]};
 });

export const ramseyPopulation=(detuning:number,time:number,phase:number,contrast:number)=>
 (1+contrast*Math.cos(tau*detuning*time+phase*rad))/2;
add(15,'Ramsey detuning fringes','Interference and spectroscopy','Change the gap between two ideal pulses and read the interference from phase-sensitive excitation fringes.',[
 P('Free evolution time',.08,1.8,.01,.76,'µs'),P('Detuning probe',-4,4,.01,.48,'MHz'),P('Second pulse phase',-180,180,1,38,'°'),
 P('Fringe contrast',0,1,.01,.85)
],String.raw`P_e=\tfrac12[1+C\cos(2\pi\Delta f\,T+\phi)]`,
 'Change the wait between two ideal quarter-turn pulses. Detuning accumulates phase during the gap. The second pulse turns that phase into an excitation probability. Longer waits crowd the fringes in frequency, and shifting the second pulse phase translates them.',
 ([time,freq,phase,contrast])=>{
  const value=(f:number)=>ramseyPopulation(f,time,phase,contrast),at=(f:number,p:number):Point=>[f*.20,-.53+.94*p];
  const h=rail('detuning probe',1,freq,-4,4),last=-.55+1.26*time/1.8;
  return {lines:[box(-.84,-.55,1.68,1.00,field),L(path(170,u=>at(8*u-4,value(8*u-4))),cyan,2.5),
    L([at(freq,0),at(freq,value(freq))],gold,1.35),
    L([[-.77,.61],[.76,.61]],muted,1.2),box(-.76,.58,.10,.16,violet),box(last,.58,.10,.16,mint),track(h)],
   dots:[D(...at(freq,value(freq)),6,gold),D(...h.at,5,gold),label(-.81,.89,'Pulse · wait · readout'),label(.27,.49,'Excitation fringe',cyan)],
   handles:[h],metrics:[M('Excited-state probability',value(freq)),M('Fringe spacing',1/time,'MHz'),
    M('Accumulated detuning phase',tau*freq*time,'rad')],
   data:[{label:'Excitation probability by detuning (MHz)',points:path(170,u=>[8*u-4,value(8*u-4)])}]};
 });

add(11,'Flash-lag timing comparison','Time and perceived position','Compare a brief marker with a passing disk, then freeze the event and measure the physical offset.',[
 P('Disk speed',.20,1.10,.01,.68),P('Marker displacement',-.35,.35,.01,0),P('Time probe',0,3,.01,1.4,'s'),
 select('View',['Passing disk and brief marker','Freeze at marker onset'],0)
],String.raw`\Delta x(t_f)=x_\mathrm{disk}(t_f)-x_\mathrm{marker}`,
 'Press Play to watch a disk pass a small, brief marker. Some observers judge the moving disk farther ahead than its physical position at that moment. Freeze the frame at onset and move the marker to test that judgment. The readout measures coordinates only.',
 ([speed,offset,probe,reveal],t)=>{
  const period=3,onset=1.4,now=reveal?onset:(probe+t)%period;
  const position=clamp(speed*(now-onset),-.83,.83),event=reveal||(now>=onset&&now<onset+.085);
  const h=rail('marker displacement',1,offset,-.35,.35);
  return {lines:[box(-.88,-.51,1.76,1.16,field),L([[-.84,.25],[.84,.25]],muted,1.4),
    L([[-.84,-.11],[.84,-.11]],muted,1.1),...(reveal?[L([[0,.41],[0,-.30]],cyan),L([[offset,.41],[offset,-.30]],gold),
     L([[0,-.34],[offset,-.34]],gold,2)]:[]),track(h)],
   dots:[D(position,.25,10,cyan),...(event?[D(offset,-.11,7,'#baaa87')]:[]),D(...h.at,5,gold),
    label(-.82,.84,reveal?'Freeze at marker onset':'A brief marker on the lower rail')],
   handles:[h],metrics:[M('Time in trial',now,'s'),M('Physical offset at marker onset',-offset),['Brief marker',event?'Visible':'Off']],
   data:[{label:'Disk position by seconds from flash',points:path(80,u=>[3*u-onset,clamp(speed*(3*u-onset),-.83,.83)])}]};
 });

add(11,'Ouchi striped-texture slip','Relative motion judgments','Move two orthogonal checker textures together and compare with a parallel-stripe control.',[
 P('Plate translation',-.13,.13,.001,.035),P('Texture elongation',2,5,1,4),
 select('Texture control',['Orthogonal center','Same texture throughout']),select('Registration marks',['Hidden','Visible'])
],String.raw`(x_i',y_i')=(x_i+\Delta,y_i+0.55\Delta)`,
 'Scrub the plate or press Play. The center and surrounding pattern receive exactly the same translation. Their elongated tiles point in different directions, which can make the center appear to slip. Compare the uniform control and reveal the two markers that move together.',
 ([offset,elongation,control,marks],t)=>{
  const shift=offset+.055*Math.sin(t*2.1),dx=.041,dy=.043;
  const look=(x:number,y:number,turned:boolean)=>{
   const a=Math.floor((turned?y:x)/.068),b=Math.floor((turned?x:y)/(.068*elongation));
   return Math.abs(a+b)%2?'#c5c3b4':'#424758';
  };
  const pixels=Array.from({length:36*27},(_,i)=>{
   const x=-.74+(i%36)*dx,y=-.57+Math.floor(i/36)*dy,center=Math.hypot(x+.02,y+.02)<.41;
   return box(x+shift,y+.55*shift,dx+.001,dy+.001,look(x,y,center&&!control));
  });
  const h=rail('plate translation',0,offset,-.13,.13);
  return {lines:[...pixels,...(marks?[L([[shift,.55*shift],[.53+shift,.55*shift]],coral,1.5)]:[]),track(h)],
   dots:[D(...h.at,5,gold),...(marks?[D(shift,.55*shift,5,coral),D(.53+shift,.55*shift,5,coral)]:[]),
    label(-.82,.86,control?'Uniform texture control':'Orthogonal textures on one plate')],
   handles:[h],metrics:[M('Plate horizontal shift',shift),M('Center–surround slip',0),M('Tile aspect ratio',elongation)],
   data:[{label:'Horizontal shift for center and surround',points:[[0,shift],[1,shift]]}]};
 });

export function wignerAngle(betaA:number,betaB:number,angle:number){
 const g=Math.tanh(Math.atanh(betaA)/2)*Math.tanh(Math.atanh(betaB)/2),q=angle*rad;
 return 2*Math.atan2(g*Math.sin(q),1+g*Math.cos(q));
}
add(12,'Thomas–Wigner boost rotation','Relativistic frames','Arrange two boosts and read the spatial rotation that remains after comparison with a single canonical boost.',[
 P('First boost speed',0,.95,.01,.78,'c'),P('Second boost speed',0,.95,.01,.71,'c'),
 P('Angle between boosts',0,180,1,94,'°'),select('Comparison',['Second boost above first axis','Second boost below first axis'])
],String.raw`\tan(\Omega/2)=\frac{\tanh(a/2)\tanh(b/2)\sin\theta}{1+\tanh(a/2)\tanh(b/2)\cos\theta}`,
 'Change the angle between two Lorentz boosts. Their combined motion differs from a single canonical boost by a spatial rotation. The badge compares the unrotated axes with the residual axes. Mirroring the boost angle reverses the chosen sign convention.',
 ([a,b,angle,flip])=>{
  const sense=flip?-1:1,theta=angle*rad*sense,omega=wignerAngle(a,b,angle)*sense,origin:Point=[-.49,.19],center:Point=[.44,.19];
  const vector=(p:Point,r:number,w:number):Point=>[p[0]+r*Math.cos(w),p[1]+r*Math.sin(w)];
  const axis=(w:number,color:string)=>[...arrow(center,vector(center,.30,w),color),...arrow(center,vector(center,.30,w+Math.PI/2),color)];
  const h=rail('angle between boosts',2,angle,0,180);
  return {lines:[L(ring(...origin,.32),muted),L(ring(...center,.32),muted),
    ...arrow(origin,vector(origin,.31*a/.95,0),cyan),...arrow(origin,vector(origin,.31*b/.95,theta),violet),
    ...axis(0,muted),...axis(omega,gold),L(path(35,u=>vector(center,.23,omega*u)),coral,2.2),track(h)],
   dots:[D(...origin,4,cyan),D(...center,4,gold),D(...h.at,5,gold),label(-.82,.85,'Boost directions'),
    label(.12,.85,'Residual rotation'),label(-.82,-.57,'Cyan · first boost',cyan),label(.14,-.57,'Gold · rotated axes',gold)],
   handles:[h],metrics:[M('Relative boost direction',angle*sense,'°'),M('Residual signed rotation',omega/rad,'°')],
   data:[{label:'Signed Wigner angle by boost direction',points:path(91,u=>[sense*u*180,sense*wignerAngle(a,b,u*180)/rad])}]};
 });

export function radarEcho(acceleration:number,distance:number){
 const a=acceleration,delay=a?Math.log1p(2*a*distance)/a:2*distance;
 const travel=(tau:number):Point=>a?[(Math.cosh(a*tau)-1)/a,Math.sinh(a*tau)/a]:[0,tau];
 return {delay,travel};
}
add(12,'Accelerated radar ranging','Spacetime and signals','Compare inertial reflection coordinates with the accelerating sender’s proper-time range.',[
 P('Proper acceleration',0,.58,.01,.26),P('Fixed mirror position',.40,3.20,.02,1.76),P('Round-trip readout',0,100,1,62,'%')
],String.raw`\tau_r=a^{-1}\log(1+2aD),\quad R_\mathrm{radar}=\tau_r/2\quad(c=1)`,
 'Send a pulse to a fixed mirror and follow its return to an observer accelerating toward it. The light path has equal space and time steps in inertial coordinates. The accelerating observer assigns radar range from half the elapsed proper time on their own clock.',
 ([accel,distance,probe],t)=>{
  const {delay,travel}=radarEcho(accel,distance),receiver=travel(delay);
  const now=Math.min(1,probe/100+t*.048)*delay,cursor=travel(now);
  const scale=Math.min(.65/distance,1.20/receiver[1]),at=([x,y]:Point):Point=>[-.61+scale*x,-.54+scale*y];
  const signal:Point=cursor[1]<=distance?[cursor[1],cursor[1]]:[2*distance-cursor[1],cursor[1]];
  const h=rail('round-trip readout',2,probe,0,100);
  return {lines:[box(-.84,-.60,1.68,1.35,field),L([at([distance,0]),at([distance,receiver[1]])],muted,1.5),
    L(path(90,u=>at(travel(delay*u))),cyan,3),L([[0,0],[distance,distance],receiver].map(p=>at(p as Point)),gold,2.4),track(h)],
   dots:[D(...at([distance,distance]),5,coral),D(...at(cursor),5,cyan),D(...at(signal),5,gold),D(...h.at,5,gold),
    label(-.82,.89,'Echo in inertial coordinates'),label(.18,-.60,'Gold · light signal',gold)],
   handles:[h],metrics:[M('Return proper time',delay),M('One-way radar range',delay/2),M('Mirror inertial coordinate',distance)],
   data:[{label:'Observer x and inertial time',points:path(90,u=>travel(delay*u))}]};
 });

export function sagnacState(beta:number,radius:number,time:number){
 const co=tau*radius/(1-beta),counter=tau*radius/(1+beta);
 return {receiver:beta*time/radius,clockwise:time<=co?time/radius:beta*time/radius,
  counterclockwise:time<=counter?-time/radius:beta*time/radius,co,counter};
}
add(12,'Sagnac ring timing','Rotation and signals','Launch light pulses around a rotating ring and compare their arrival times at one moving detector.',[
 P('Detector rim speed',-.62,.62,.01,.32,'c'),P('Ring radius',.52,2,.01,1.1),P('Timeline',0,100,1,32,'%')
],String.raw`T_\pm=2\pi R/(1\mp\beta),\qquad \Delta\tau=(T_+-T_-)\sqrt{1-\beta^2}`,
 'Follow light pulses traveling in opposite directions around an ideal circular guide. The detector rotates while both pulses move at unit speed in the inertial diagram. One pulse returns first. The signed proper-time difference is the detector’s lab-time gap multiplied by its clock factor.',
 ([beta,radius,probe],t)=>{
  const finishes=sagnacState(beta,radius,0),end=Math.max(finishes.co,finishes.counter);
  const time=Math.min(1,probe/100+t*.049)*end,state=sagnacState(beta,radius,time);
  const at=(a:number,r=.34):Point=>[-.43+r*Math.cos(a),.14+r*Math.sin(a)];
  const x=(v:number)=>.12+.68*v/end;
  const h=rail('timeline',2,probe,0,100);
  return {lines:[shape(ring(-.43,.14,.34),field,muted),L(path(54,u=>at(state.receiver*u,.30)),muted,1.2),
    L([[x(0),.35],[x(finishes.co),.35]],cyan,4),L([[x(0),-.06],[x(finishes.counter),-.06]],violet,4),
    L([[x(time),-.30],[x(time),.52]],gold,1.2),track(h)],
   dots:[D(...at(state.receiver),8,gold),...(time>=finishes.co?[]:[D(...at(state.clockwise),5,cyan)]),
    ...(time>=finishes.counter?[]:[D(...at(state.counterclockwise),5,violet)]),D(...h.at,5,gold),
    label(-.80,.86,'Rotating detector'),label(.11,.86,'Inertial arrival times'),
    label(.11,.53,'Positive pulse',cyan),label(.11,.12,'Negative pulse',violet)],
   handles:[h],metrics:[M('Positive pulse arrival',state.co),M('Negative pulse arrival',state.counter),
    M('Signed detector time difference',(state.co-state.counter)*Math.sqrt(1-beta*beta))],
   data:[{label:'Inertial arrival time by direction',points:[[-1,state.counter],[1,state.co]]}]};
 }).spatial=true;
