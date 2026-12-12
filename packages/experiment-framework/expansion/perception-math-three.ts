import {D,L,M,P,arrow as lineArrow,model,select,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPerceptionMathThree:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,...args:Parameters<typeof model>)=>{
 expansionPerceptionMathThree.push({studioId,name,category,objective,model:{...model(...args),...(studioId===11?{stimulus:true}:{})}});
};
const teal='#74e1cb',cream='#f7d784',lilac='#bcb0ff',rose='#f4a29d',ink='#131f35',slate='#263952',steel='#7894ae',paper='#e9eff7';
const tau=Math.PI*2;
const arrow=(a:Point,b:Point,color:string,width:number)=>lineArrow(a,b,color).map(line=>({...line,width}));
const seq=(n:number)=>Array.from({length:n},(_,i)=>i);
const trace=(n:number,f:(u:number)=>Point)=>seq(n+1).map(i=>f(i/n));
const polygon=(p:Point[],fill:string,edge=fill)=>({...L([...p,p[0]],edge,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const ring=(x:number,y:number,rx:number,ry=rx)=>trace(48,t=>[x+rx*Math.cos(t*tau),y+ry*Math.sin(t*tau)]);
const label=(x:number,y:number,s:string,color=paper)=>D(x,y,1,color,s);
const marker=(at:Point)=>D(...at,5,cream);
const handle=(label:string,parameter:number,at:Point,min:Point,max:Point)=>({label,parameter,at,min,max});
const slider=(label:string,parameter:number,value:number,min:number,max:number,y=-.81)=>{
 const x=(a:number)=>-.76+1.52*(a-min)/(max-min);
 return handle(label,parameter,[x(value),y],[x(min),y],[x(max),y]);
};
const rule=(h:ReturnType<typeof handle>)=>L([h.min,h.max],steel,1);

add(11,'Motion quartet direction competition','Apparent motion','Resize the quartet until the same diagonal sequence appears to switch its direction.',[
 P('Horizontal spacing',.24,1.4,.01,.85),P('Vertical spacing',.24,1.4,.01,.55),
 P('Frame hold',.15,.65,.01,.31,'s'),select('Display',['Motion sequence','Trace horizontal matches','Trace vertical matches'])
],String.raw`A=\{(-w/2,h/2),(w/2,-h/2)\},\quad B=\{(w/2,h/2),(-w/2,-h/2)\}`,
 'Play two alternating diagonal pairs. The identical frames permit either two horizontal jumps or two vertical jumps. Shorter spatial jumps often dominate the perceived motion. Resize the rectangle through a square, then compare the two possible matches using the trace views.',
 ([w,h,hold,mode],t)=>{
  const x=w/2,y=h/2,a:Point[]=[[-x,y],[x,-y]],b:Point[]=[[x,y],[-x,-y]];
  const frame=Math.floor(t/hold)%2,knob=handle('quartet width',0,[x,0],[.12,0],[.70,0]);
  const matches=mode===1?[[a[0],b[0]],[a[1],b[1]]]:[[a[0],b[1]],[a[1],b[0]]];
  return {lines:[rect(-.83,-.74,1.66,1.48,ink),...(mode?matches.flatMap(([p,q])=>arrow(p,q,lilac,2)):[]),
    ...(mode?[...a,...b]:frame===0?a:b).map(([x,y])=>polygon(ring(x,y,.06),teal)),
    L([[x,-.08],[x,.08]],cream,1)],dots:[label(-.83,.85,'Alternating diagonal pairs'),marker(knob.at)],
   handles:[knob],metrics:[M('Horizontal jump',w),M('Vertical jump',h),M('Width / height',w/h)],
   data:[{label:'Distance for horizontal (0) or vertical (1) correspondence',points:[[0,w],[1,h]]}]};
 });

add(11,'Thatcher face inversion','Faces and orientation','Turn both heads upright and compare the same locally inverted eyes and mouth.',[
 P('Head rotation',0,180,1,180,'°'),P('Feature rotation',0,180,1,180,'°'),
 select('Comparison',['Side by side','Outline modified patches'])
],String.raw`p=c+R_\theta(q-c),\qquad q=f+R_\phi(q_0-f)`,
 'Turn these two stylized portraits upright. The right portrait rotates its eyes and mouth around their own centers. Either head orientation keeps the physical edits identical. Those edits are typically more conspicuous upright, when we read the shapes and their relationships as parts of a face.',
 ([angle,feature,mode])=>{
  const plus=(a:Point,b:Point):Point=>[a[0]+b[0],a[1]+b[1]];
  const rotate=([x,y]:Point,deg:number):Point=>{const a=deg*Math.PI/180;return [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];};
  const face=(center:Point,edit:number)=>{
   const transform=(p:Point)=>plus(center,rotate(p,angle));
   const local=(p:Point[])=>p.map(transform);
   const fill=(p:Point[],color:string)=>polygon(local(p),color);
   const featureShape=(center:Point,p:Point[])=>p.map(q=>plus(center,rotate(q,edit)));
   const eye=(x:number)=>{
    const c:Point=[x,.095],shape=featureShape(c,[[-.10,0],[-.053,.040],[.047,.041],[.095,.006],[.044,-.022],[-.049,-.025]]);
    return [fill(shape,'#f8e6cb'),fill(featureShape(c,ring(.013,.010,.022)),ink),
     ...(mode&&edit?[L(local(ring(x,.095,.111,.069)),cream,1)]:[])];
   };
   const hair=trace(20,t=>[-.36*Math.cos(t*Math.PI),.03+.38*Math.sin(t*Math.PI)]);
   const lip:Point=[0,-.19];
   return [fill(ring(0,0,.355,.408),'#c38670'),fill(hair,'#292c48'),...eye(-.14),...eye(.14),
    L(local([[-.043,.025],[-.063,-.11],[.029,-.108]]),'#8c554f',2),
    fill(featureShape(lip,[[-.118,.024],[-.052,-.017],[0,-.024],[.052,-.017],[.118,.024],[.05,-.065],[-.05,-.065]]),'#72394c'),
    L(local(featureShape(lip,[[-.096,.011],[0,-.016],[.096,.011]])),'#321f3d',2),
    ...(mode&&edit?[L(local(ring(0,-.19,.13,.084)),cream,1)]:[])];
  };
  const h=slider('rotate both heads',0,angle,0,180);
  return {lines:[...face([-.46,.06],0),...face([.46,.06],feature),rule(h)],
   dots:[label(-.76,.72,'Reference'),label(.18,.72,'Locally rotated'),marker(h.at)],
   handles:[h],metrics:[M('Both heads rotated',angle,'°'),M('Right features rotated locally',feature,'°')],
   data:[{label:'Feature rotation by portrait (0 reference, 1 edited)',points:[[0,0],[1,feature]]}]};
 });

add(11,'Chubb contrast induction','Texture and contrast','Adjust an isolated comparison texture until it matches the center inside a high-contrast surround.',[
 P('Comparison contrast',0,.95,.01,.22),P('Target contrast',.08,.65,.01,.33),P('Surround contrast',0,1,.01,.89),
 select('Surround scale',['Matched texture scale','Coarser surround','Surround hidden'])
],String.raw`C=(L_{\max}-L_{\min})/(L_{\max}+L_{\min})`,
 'The two center textures use the same tile pattern. A high-contrast surround can make the target center look lower in contrast even while its pixel values stay fixed. Adjust the isolated comparison until the two centers look alike, then check their physical contrast. Compare with a surround at a different scale.',
 ([comparison,target,surround,mode])=>{
  const gray=(q:number)=>{const v=Math.round(127.5*q);return 'rgb('+v+','+v+','+v+')';};
  const noise=(row:number,col:number)=>((row*31+col*17+row*col*19+row*row*7+col*col*11)%37)<18?-1:1;
  const tile=(x:number,y:number,w:number,q:number,s:number)=>rect(x,y,w+.001,w+.001,gray(1+s*q));
  const tilePanel=(cx:number,center:number,outer:number)=>{
   const rows=18,cell=.041,left=cx-rows*cell/2,bottom=.07-rows*cell/2;
   return seq(rows*rows).map(i=>{
    const r=Math.floor(i/rows),c=i%rows,central=r>=5&&r<13&&c>=5&&c<13;
    const sign=central?noise(r-5,c-5):mode===1?noise(Math.floor(r/3),Math.floor(c/3)):noise(r+4,c+9);
    return tile(left+c*cell,bottom+r*cell,cell,central?center:outer,sign);
   });
  };
  const h=slider('match comparison contrast',0,comparison,0,.95);
  return {lines:[...tilePanel(-.46,target,mode===2?0:surround),...tilePanel(.46,comparison,0),rule(h)],
   dots:[label(-.83,.65,'Target center'),label(.11,.65,'Adjustable match'),marker(h.at)],
   handles:[h],metrics:[M('Target contrast',target*100,'%'),M('Physical comparison',comparison*100,'%'),
    M('Comparison minus target',(comparison-target)*100,'points')],
   data:[{label:'Physical contrast by patch (0 target, 1 comparison, 2 surround)',points:[[0,target],[1,comparison],[2,mode===2?0:surround]]}]};
 });

export function mirrorEcho(speed:number,distance:number,period:number){
 const bounce=distance/(1-speed),echo=2*bounce,stretch=(1+speed)/(1-speed);
 return {bounce,echo,stretch,returnPeriod:period*stretch};
}
add(12,'Relativistic Doppler mirror','Null rays and moving boundaries','Drag the mirror slope and read the emission and return spacings of successive light pulses.',[
 P('Mirror velocity',-.55,.68,.01,.35,'c'),P('Initial mirror distance',.5,2,.05,1.2,'light-s'),
 P('Emission period',.12,.75,.01,.4,'s'),select('Measurement',['Three pulses and timing brackets','Worldlines only'])
],String.raw`T_{\rm return}=T_{\rm send}\frac{1+\beta}{1-\beta}`,
 'A stationary sender emits equally spaced pulses toward a mirror moving at constant speed. The two light legs stretch the spacing when the mirror recedes and compress it when it approaches. Follow three individual null paths to measure the returned period. The result is the product of two one-way Doppler factors.',
 ([b,d,period,mode])=>{
  const result=mirrorEcho(b,d,period),tMax=result.echo+2*result.returnPeriod+.4;
  const spatialMax=Math.max(d,d+b*tMax)*1.12;
  const plot=(x:number,t:number):Point=>[-.66+1.35*x/spatialMax,-.68+1.38*t/tMax];
  const rays=seq(3).map(i=>{
   const start=i*period,bounce=(start+d)/(1-b),hit=bounce-start,end=2*bounce-start;
   return {start,bounce,hit,end,points:[plot(0,start),plot(hit,bounce),plot(0,end)]};
  });
  const h=slider('mirror velocity',0,b,-.55,.68);
  return {lines:[rect(-.84,-.71,1.67,1.44,ink),L([plot(0,0),plot(0,tMax)],teal,2.4),
    L([plot(d,0),plot(Math.max(0,d+b*tMax),b<0?Math.min(tMax,-d/b):tMax)],lilac,2.4),
    ...rays.map((r,i)=>L(r.points,[cream,'#ffab77',rose][i],2)),rule(h),
    ...(!mode?[L([plot(-.045*spatialMax,0),plot(-.045*spatialMax,period)],cream,3),
     L([plot(-.075*spatialMax,rays[0].end),plot(-.075*spatialMax,rays[1].end)],rose,3)]:[])],
   dots:[label(-.80,.86,'Station'),label(.25,.86,'Moving mirror rays'),marker(h.at),
    ...rays.map(r=>D(...plot(r.hit,r.bounce),3,paper))],
   handles:[h],metrics:[M('Sent period',period,'s'),M('Returned period',result.returnPeriod,'s'),
    M('Return / sent period',result.stretch),M('First round trip',result.echo,'s')],
   data:[{label:'Return time (s) by emission time (s)',points:rays.map(r=>[r.start,r.end])}]};
 });

// Equatorial Kerr geometry in units G=M=c=1, using the local nonrotating tetrad.
export function kerrDirection(spin:number,radius:number,angle:number){
 const delta=radius*radius-2*radius+spin*spin;
 const a=(radius*radius+spin*spin)**2-spin*spin*delta;
 const alpha=radius*Math.sqrt(delta/a),omega=2*spin*radius/a;
 const azimuthScale=omega*Math.sqrt(a)/radius;
 return {alpha,azimuthScale,energy:alpha+azimuthScale*Math.sin(angle)};
}
add(12,'Negative energy in the Kerr ergosphere','Rotating spacetime','Sweep a photon’s local direction across the negative-energy sector, then move outside the stationary limit.',[
 P('Local direction',-179,179,1,-88,'°'),P('Radius above horizon',.03,1.2,.01,.19,'GM/c²'),
 P('Dimensionless spin',.4,.99,.01,.94)
],String.raw`E_\infty/E_{\rm local}=\alpha+\omega\sqrt{g_{\phi\phi}}\,\sin\theta`,
 'For a locally nonrotating observer near a spinning black hole, a photon always has positive local energy. Inside the equatorial ergosphere, the conserved energy referenced to infinity can be negative for sufficiently retrograde directions. Sweep the angular dial or move beyond the stationary limit at radius 2. This is a local energy calculation. It leaves the subsequent photon trajectory unspecified.',
 ([direction,offset,spin])=>{
  const horizon=1+Math.sqrt(1-spin*spin),r=horizon+offset,toRad=Math.PI/180;
  const value=kerrDirection(spin,r,direction*toRad);
  const dial:Point=[-.49,.12],rim=(a:number):Point=>[dial[0]+.29*Math.sin(a),dial[1]+.39*Math.cos(a)];
  const azimuth=seq(73).map(i=>i/72),curve=(u:number):Point=>[.02+u*.78,-.02+.62*kerrDirection(spin,r,-Math.PI+u*tau).energy];
  const h=slider('local photon direction',0,direction,-179,179);
  return {lines:[rect(-.84,-.50,1.68,1.16,ink),L(ring(...dial,.29,.39),steel,1.5),
    ...azimuth.slice(1).map((u,i)=>L([rim(-Math.PI+azimuth[i]*tau),rim(-Math.PI+u*tau)],
     kerrDirection(spin,r,-Math.PI+(u+azimuth[i])/2*tau).energy<0?rose:teal,4)),
    ...arrow(dial,rim(direction*toRad),cream,2.5),L([[.02,-.02],[.80,-.02]],steel,1),
    L(trace(100,curve),lilac,2.2),rule(h)],
   dots:[label(-.82,.81,'Local direction dial'),label(.02,.81,'Conserved energy'),label(-.82,-.59,'Retrograde is left',teal),
    D(...curve((direction+180)/360),4,cream),marker(h.at)],
   handles:[h],metrics:[M('Energy at infinity / local energy',value.energy),M('Equatorial radius',r,'GM/c²'),
    ['Region',r<2?'Inside ergosphere':'Outside ergosphere']],
   data:[{label:'Conserved / local energy by direction (degrees)',points:trace(100,u=>[(u-.5)*360,kerrDirection(spin,r,(u-.5)*tau).energy])}]};
 });

export function deSitterDistance(initial:number,rate:number,time:number){
 const horizon=1/rate;
 return horizon+(initial-horizon)*Math.exp(rate*time);
}
add(12,'de Sitter event horizon','Expanding spacetime','Move an emission point across the horizon and compare the ray’s local direction with its changing proper distance.',[
 P('Emission distance',.04,2.6,.01,1.28,'light-time units'),P('Expansion rate',.40,1.2,.01,.76,'per unit time'),
 P('Elapsed time',0,3,.01,1.1,'time units')
],String.raw`\dot D=H D-c,\quad D(t)=c/H+(D_0-c/H)e^{Ht}`,
 'In this universe the expansion rate stays constant forever. An inward photon moves locally toward the observer at light speed, while the space between them expands. At initial proper distances below c divided by H it arrives. At the threshold it holds constant proper distance, and beyond the threshold that distance grows.',
 ([distance,rate,time])=>{
  const horizon=1/rate,arrives=distance<horizon,arrival=arrives?-Math.log(1-distance*rate)/rate:null;
  const sky=(d:number):Point=>[-.76+d/2.65*1.52,.45],h=handle('emission position',0,sky(distance),sky(.04),sky(2.6));
  const at=(t:number)=>Math.max(0,deSitterDistance(distance,rate,t)),maxD=Math.max(at(3),horizon,distance)*1.05;
  const plot=(t:number,d:number):Point=>[-.76+1.52*t/3,-.72+d/maxD*.89];
  const path=trace(80,u=>plot(3*u,at(3*u)));
  return {lines:[rect(-.83,-.77,1.66,.99,ink),L([sky(0),sky(2.65)],steel,2),
    ...arrow(sky(distance),sky(distance-.20),cream,2),
    L([plot(0,horizon),plot(3,horizon)],rose,1.5),L(path,teal,2.5),
    L([plot(time,0),plot(time,at(time))],lilac,1)],
   dots:[label(-.82,.86,'Emission on a cosmic time slice'),label(-.82,.66,'Observer'),D(...sky(0),5,teal),
    D(...sky(horizon),5,rose),marker(h.at),label(-.82,.25,'Photon proper distance vs time'),D(...plot(time,at(time)),4,lilac)],
   handles:[h],metrics:[M('Event horizon',horizon,'light-time units'),M('Photon proper distance',at(time),'light-time units'),
    arrival===null?['Arrival','No finite arrival']:M('Arrival time',arrival,'time units')],
   data:[{label:'Photon proper distance by time until arrival',points:trace(80,u=>[u*Math.min(3,arrival??3),at(u*Math.min(3,arrival??3))])}]};
 });

export function euclidTiles(width:number,height:number){
 const tiles:{x:number;y:number;side:number;level:number}[]=[],steps:{large:number;small:number;q:number;remainder:number}[]=[];
 let w=width,h=height,x=0,y=0;
 while(w&&h){
  const side=Math.min(w,h),large=Math.max(w,h),q=Math.floor(large/side),remainder=large%side,level=steps.length;
  steps.push({large,small:side,q,remainder});
  for(let i=0;i<q;i++){
   tiles.push({x,y,side,level});
   if(w>=h)x+=side;
   else y+=side;
  }
  if(w>=h)w=remainder;
  else h=remainder;
 }
 return {tiles,steps,gcd:steps[steps.length-1].small};
}
add(13,'Euclidean division tiling','Integer geometry','Resize the rectangle and watch the remainder strip rotate until the last square size gives the GCD.',[
 P('Rectangle width',6,24,1,18,'units'),P('Rectangle height',4,19,1,11,'units'),
 P('Reveal up to division',1,8,1,8)
],String.raw`a=qb+r,\qquad \gcd(a,b)=\gcd(b,r)`,
 'Pack the largest squares into the rectangle. The leftover strip is a smaller division problem with the previous short side and the remainder as its dimensions. Reveal each division and find the last nonzero square size, which is the greatest common divisor of the original sides.',
 ([w,h,reveal])=>{
  const {tiles,steps,gcd}=euclidTiles(w,h),unit=.048,left=-.85,bottom=-.53,right=left+w*unit,top=bottom+h*unit;
  const dyes=['#418b86','#5b69a6','#946b9c','#9a6266','#9b8652'];
  const topPoint=(n:number):Point=>[left+n*unit,top+.07];
  const drag=handle('rectangle width',0,topPoint(w),topPoint(6),topPoint(24));
  return {lines:[rect(left,bottom,w*unit,h*unit,slate),...tiles.filter(t=>t.level<reveal).map(t=>polygon([
    [left+t.x*unit,bottom+t.y*unit],[left+(t.x+t.side)*unit,bottom+t.y*unit],
    [left+(t.x+t.side)*unit,bottom+(t.y+t.side)*unit],[left+t.x*unit,bottom+(t.y+t.side)*unit]],
    dyes[t.level%dyes.length],ink)),L([[left,top+.07],[right,top+.07]],cream,1)],
   dots:[label(-.84,.78,'Rectangle division'),label(-.84,-.68,'Square color marks division order'),
    ...steps.slice(0,reveal).map(({large,small,q,remainder},i)=>label(.38,.48-i*.19,large+' = '+q+'×'+small+' + '+remainder,dyes[i%dyes.length])),
    marker(drag.at)],
   handles:[drag],metrics:[M('Completed divisions',Math.min(steps.length,reveal)),reveal>=steps.length?M('Greatest common divisor',gcd):['Greatest common divisor','Reveal remaining divisions']],
   data:[{label:'Remainder by division step',points:steps.map((s,i)=>[i+1,s.remainder])}]};
 });

const mixPoint=([x,y]:Point,[a,b]:Point,u:number):Point=>[x+(a-x)*u,y+(b-y)*u];
export function bezierLevels(points:Point[],t:number){
 const levels=[points];
 while(points.length>1){
  points=points.slice(1).map((p,i)=>mixPoint(points[i],p,t));
  levels.push(points);
 }
 return levels;
}
const bezier=(points:Point[],t:number)=>bezierLevels(points,t).at(-1)![0];
add(13,'Bézier subdivision by de Casteljau','Constructive curves','Drag a control point and scrub the split to rebuild two exact Bézier segments.',[
 P('Second control height',-.30,.68,.01,.60),P('Split parameter',.03,.97,.01,.40),
 P('Third control height',-.67,.60,.01,-.30),select('Construction',['Show interpolation levels','Show split curves only'])
],String.raw`P_i^{(k+1)}=(1-t)P_i^{(k)}+tP_{i+1}^{(k)}`,
 'Each interpolation level connects the points that are the same fraction along the edges of the previous level. The final point is on the curve. The first points of the levels are control points for the left piece, and the last points in reverse order control the right piece. Together, the pieces trace the original curve exactly.',
 ([a,t,b,mode])=>{
  const points:Point[]=[[-.77,-.33],[-.42,a],[.32,b],[.75,.34]],levels=bezierLevels(points,t);
  const left=levels.map(p=>p[0]),right=levels.map(p=>p.at(-1)!).reverse();
  const h=handle('second Bézier control height',0,points[1],[-.42,-.30],[-.42,.68]);
  return {lines:[rect(-.85,-.71,1.70,1.47,ink),L(points,steel,1),...(!mode?levels.slice(1,-1).map((p,i)=>L(p,[rose,lilac][i],2)):[]),
    L(trace(80,u=>bezier(left,u)),teal,3),L(trace(80,u=>bezier(right,u)),cream,3)],
   dots:[label(-.82,.86,'Cubic subdivision'),label(-.79,-.59,'First piece',teal),label(.45,-.59,'Second piece',cream),
    ...points.map(p=>D(...p,4,paper)),...(!mode?levels.slice(1,-1).flatMap((p,i)=>p.map(q=>D(...q,3,[rose,lilac][i]))):[]),
    D(...left[3],5,cream),marker(h.at)],
   handles:[h],metrics:[M('Split parameter',t),M('Split x',left[3][0]),M('Split y',left[3][1])],
   data:[{label:'Unsplit curve (x, y)',points:trace(100,u=>bezier(points,u))},
    {label:'First subdivided piece (x, y)',points:trace(60,u=>bezier(left,u))},
    {label:'Second subdivided piece (x, y)',points:trace(60,u=>bezier(right,u))}]};
 });

export const greenwood=(fractionFromApex:number)=>165.4*(10**(2.1*fractionFromApex)-.88);
const greenwoodInverse=(f:number)=>Math.log10(f/165.4+.88)/2.1;
add(14,'Cochlear frequency-place mapping','Auditory physiology','Sweep the tone along an uncoiled cochlea and compare where two tones reach peak response.',[
 P('Primary log-frequency',1.5,4.25,.01,3.4,'log₁₀ Hz'),P('Comparison log-frequency',1.5,4.25,.01,2.45,'log₁₀ Hz'),
 P('Envelope width',.035,.16,.005,.065,'fraction of length')
],String.raw`f(x)=165.4\left(10^{2.1x}-0.88\right)\ \mathrm{Hz}`,
 'Drag the primary tone on the lower log-frequency scale. Higher frequencies produce peak motion near the cochlear base, while lower frequencies peak toward the apex. The Greenwood map locates the peaks. The upper envelopes illustrate traveling-wave shape with a simplified width that you can adjust independently.',
 ([logF,logOther,width])=>{
  const f=10**logF,other=10**logOther,place=1-greenwoodInverse(f),placeOther=1-greenwoodInverse(other);
  const x=(u:number)=>-.79+1.58*u;
  const wave=(u:number,peak:number)=>Math.exp(-.5*((u-peak)/(width*(u>peak?.58:1.45)))**2);
  const envelope=(peak:number)=>trace(95,u=>[x(u),-.095+.56*wave(u,peak)]);
  const h=slider('primary tone frequency',0,logF,1.5,4.25,-.65);
  return {lines:[rect(-.83,-.30,1.66,.97,ink),
    polygon([[x(0),-.12],[x(1),-.23],[x(1),.01],[x(0),-.07]],slate),
    ...arrow([-.74,.58],[.74,.58],steel,1.3),L(envelope(placeOther),lilac,2.2),L(envelope(place),teal,2.5),
    L([[x(place),-.24],[x(place),.465]],teal,1),L([[x(placeOther),-.24],[x(placeOther),.465]],lilac,1),
    rule(h)],
   dots:[label(-.81,.85,'Uncoiled basilar membrane'),label(-.81,-.39,'Base · high'),label(.39,-.39,'Apex · low'),
    label(-.77,-.80,'31.6 Hz'),label(.48,-.80,'17.8 kHz'),D(x(place),.465,4,teal),D(x(placeOther),.465,4,lilac),marker(h.at)],
   handles:[h],metrics:[M('Primary tone',f,'Hz'),M('Primary peak from base',100*place,'%'),
    M('Comparison tone',other,'Hz'),M('Comparison peak from base',100*placeOther,'%')],
   data:[{label:'Characteristic frequency (Hz) by fraction from base',points:trace(100,u=>[u,greenwood(1-u)])}]};
 });

export function starlingStroke(filling:number,strength:number){
 return 110*strength*(1-Math.exp(-(filling-50)/80));
}
add(14,'Frank–Starling filling response','Cardiac pump physiology','Stretch the schematic pressure–volume loop at end diastole and watch its stroke-volume width respond.',[
 P('End-diastolic filling',72,180,1,126,'mL'),P('Relative contractile strength',.55,1.25,.01,1),
 P('Cycle phase',0,.999,.001,.19)
],String.raw`V_{\mathrm{stroke}}=V_{\mathrm{ED}}-V_{\mathrm{ES}}`,
 'At a fixed contractile setting and afterload, a ventricle that fills more generally ejects more on the next beat over the physiological range. The idealized loop’s horizontal width is the ejected volume. Drag the end-diastolic point and compare against the 95 mL reference. The saturating response is illustrative, with pressure shown schematically.',
 ([filling,strength,phase])=>{
  const cycle=(ed:number,t:number):Point=>{
   const es=ed-starlingStroke(ed,strength),u=(t%1)*4,base=.09,fillPressure=(v:number)=>base+.16*((v-35)/145)**2;
   if(u<1){const v=es+(ed-es)*u;return [v,fillPressure(v)];}
   if(u<2)return [ed,fillPressure(ed)+(.68-fillPressure(ed))*(u-1)];
   if(u<3)return [ed+(es-ed)*(u-2),.68+.18*Math.sin(Math.PI*(u-2))-.14*(u-2)];
   return [es,.54+(fillPressure(es)-.54)*(u-3)];
  };
  const px=(v:number)=>-.75+(v-35)/147*1.45,plot=([v,p]:Point):Point=>[px(v),-.56+p*1.30];
  const h=handle('end-diastolic filling',0,[px(filling),-.68],[px(72),-.68],[px(180),-.68]);
  const loop=trace(108,u=>plot(cycle(filling,u))),es=filling-starlingStroke(filling,strength);
  return {lines:[rect(-.82,-.58,1.59,1.26,ink),L(trace(92,u=>plot(cycle(95,u))),steel,1.5),
    polygon(loop,'#26485a',teal),L(loop,teal,2.4),...arrow([px(es),-.43],[px(filling),-.43],cream,1.5),
    L([[px(filling),-.54],h.at],cream,1),rule(h)],
   dots:[label(-.81,.85,'Pressure–volume loop'),label(-.79,.67,'Pressure (relative)'),label(-.79,-.80,'Volume increases to the right'),
    label(.02,.52,'Reference: 95 mL',steel),D(...plot(cycle(filling,phase)),5,lilac),marker(h.at)],
   handles:[h],metrics:[M('End-diastolic volume',filling,'mL'),M('End-systolic volume',es,'mL'),M('Stroke volume',filling-es,'mL')],
   data:[{label:'Schematic pressure by ventricular volume (mL)',points:trace(110,u=>cycle(filling,u))},
    {label:'Stroke volume (mL) by filling (mL)',points:trace(80,u=>[72+108*u,starlingStroke(72+108*u,strength)])}]};
 });

export function interactionFree(absorption:number,phase:number){
 const t=Math.sqrt(1-absorption),term=2*t*Math.cos(phase);
 return {bright:(1+t*t+term)/4,dark:(1+t*t-term)/4,absorbed:absorption/2};
}
add(15,'Interaction-free measurement','Single-photon interferometry','Insert an absorbing object into one arm and compare the formerly dark clicks with absorption events.',[
 P('Absorption in upper arm',0,1,.01,.79),P('Relative phase',-180,180,1,0,'°'),
 select('Playback',['Static odds','Illustrate amplitude transit'])
],String.raw`P_{\pm}=\left|1\pm\sqrt{1-A}e^{i\phi}\right|^2/4,\quad P_{\rm loss}=A/2`,
 'At zero relative phase, the lower output stays dark while both paths are clear. An absorbing object in one path breaks the balance. With a fully absorbing object, a click in the formerly dark output occurs on one quarter of trials and reveals the object even though that photon was detected at the exit. A phase offset can also produce dark-port clicks. Compare against the unobstructed baseline.',
 ([absorption,phase,play],t)=>{
  const odds=interactionFree(absorption,phase*Math.PI/180),first:Point=[-.63,.03],last:Point=[.20,.03];
  const upper:Point[]=[first,[-.35,.48],[-.07,.48],last],lower:Point[]=[first,[-.35,-.42],[-.07,-.42],last];
  const obY=.48+.15*(1-absorption);
  const h=handle('insert absorber',0,[-.21,obY],[-.21,.63],[-.21,.48]);
  const mirror=(x:number,y:number)=>L([[x-.065,y-.043],[x+.065,y+.043]],paper,3);
  const box=(-.42);
  const port=(p:number,y:number,color:string)=>[rect(.49,y,.30,.075,slate),rect(.49,y,.30*p,.075,color)];
  const transit=(points:Point[])=>{
   const f=(t*.85)%1,t3=f*3,i=Math.floor(t3),point=mixPoint(points[i],points[i+1],t3-i);
   return D(...point,4,cream);
  };
  return {lines:[rect(-.85,-.56,1.69,1.27,ink),...arrow([-.82,.03],first,steel,1.6),L(upper,lilac,2.3),L(lower,teal,2.3),
    L([last,[.44,.35]],teal,2),L([last,[.44,box+.24]],lilac,2),mirror(-.35,.48),mirror(-.35,-.42),
    rect(-.245,obY-.05,.07,.10,rose),...port(odds.bright,.35,teal),...port(odds.dark,-.18,lilac),
    ...port(odds.absorbed,-.43,rose)],
   dots:[label(-.83,.84,'Two-path interferometer'),label(.48,.55,'Bright port',teal),label(.48,.01,'Dark port',lilac),
    label(.48,-.34,'Absorbed',rose),D(...first,5,paper),D(...last,5,paper),marker(h.at),
    ...(play?[transit(lower),...(absorption<1?[transit(upper)]:[])]:[])],
   handles:[h],metrics:[M('Bright-port detection',odds.bright*100,'%'),M('Dark-port detection',odds.dark*100,'%'),
    M('Absorbed',odds.absorbed*100,'%'),M('Dark port with clear arm',100*interactionFree(0,phase*Math.PI/180).dark,'%')],
   data:[{label:'Trial outcome probability (0 bright, 1 dark, 2 absorbed)',points:[[0,odds.bright],[1,odds.dark],[2,odds.absorbed]]}]};
 });

export function echoPhase(offset:number,time:number,pulse:number,on:boolean){
 return tau*offset*(on&&time>=pulse?time-2*pulse:time);
}
add(15,'Hahn spin echo','Coherence and refocusing','Scrub through the reversal pulse and compare the spin fan with the freely dephasing ensemble.',[
 P('Elapsed time',0,1.8,.01,.68,'s'),P('Refocusing pulse time',.25,.85,.01,.49,'s'),
 P('Frequency spread',.12,3.2,.01,1.8,'Hz'),select('Refocusing',['Apply π pulse','Free dephasing'])
],String.raw`\phi_j(t)=2\pi\,\Delta f_j\left(t-2\tau\right),\quad t\ge\tau\text{ after }\pi_x`,
 'An ensemble starts with its transverse spins pointing together. Different static frequency offsets spread the directions. The π pulse reflects the fan about the preparation axis. Each spin keeps its own precession rate, so they align again one pulse delay later. Set Free dephasing to see what happens without the pulse. This ideal model omits irreversible relaxation.',
 ([time,pulse,spread,mode])=>{
  const on=mode===0,offsets=seq(11).map(i=>spread*(i-5)/5);
  const phasor=(t:number)=>offsets.map(f=>{const a=echoPhase(f,t,pulse,on);return [Math.cos(a),Math.sin(a)] as Point;});
  const mean=(vectors:Point[]):Point=>vectors.reduce(([x,y],[a,b])=>[x+a/vectors.length,y+b/vectors.length],[0,0]);
  const envelope=(t:number)=>Math.hypot(...mean(phasor(t)));
  const center:Point=[-.42,.11],dial=([x,y]:Point):Point=>[center[0]+.31*x,center[1]+.43*y];
  const graph=(t:number,value:number):Point=>[.03+.77*t/1.8,-.35+value*.80];
  const h=handle('elapsed time',0,graph(time,-.33),graph(0,-.33),graph(1.8,-.33)),vectors=phasor(time);
  return {lines:[rect(-.85,-.52,1.68,1.22,ink),L(ring(...center,.31,.43),steel,1.3),
    L([dial([-1,0]),dial([1,0])],steel,1),...vectors.flatMap((p,i)=>arrow(center,dial(p),i%2?teal:lilac,1.1)),
    ...arrow(center,dial(mean(vectors)),cream,3),L(trace(120,u=>graph(1.8*u,envelope(1.8*u))),teal,2.3),
    ...(on?[L([graph(pulse,0),graph(pulse,1)],rose,1),L([graph(2*pulse,0),graph(2*pulse,1)],lilac,1)]:[]),
    L([graph(time,0),h.at],cream,1),rule(h)],
   dots:[label(-.81,.85,'Transverse spins'),label(.03,.85,'Ensemble signal'),marker(h.at),
    D(...graph(time,envelope(time)),4,cream),...(on?[label(.05,.61,'Rose: π pulse',rose),label(.05,.48,'Lilac: echo time',lilac)]:[])],
   handles:[h],metrics:[M('Coherence magnitude',envelope(time)),M('Pulse time',pulse,'s'),
    on?M('Ideal echo time',2*pulse,'s'):['Refocusing','Disabled']],
   data:[{label:'Transverse coherence by elapsed time (s)',points:trace(130,u=>[1.8*u,envelope(1.8*u)])}]};
 });
