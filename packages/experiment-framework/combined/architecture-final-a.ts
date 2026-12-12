import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from './tools';

export const architectureFinalA:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(architectureFinalA,name,model(...args));
const dim='#48617d', muted='#83a0b8', navy='#20334d', mint='#78e2bc', coral='#ff9b88';
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1.2),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,1,color,label);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.82)=>({
 label,parameter,at:[-.77+1.54*(value-min)/(max-min),y] as Point,min:[-.77,y] as Point,max:[.77,y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.4);
const distance=(a:Point,b:Point)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

const unitRooms=['Entry','Studio','Gallery','Library','Workshop','Court','Archive','Loft'];
const roomAt:Point[]=[[-.73,.00],[-.49,.00],[-.49,.40],[-.49,-.40],[-.25,.40],[-.25,.00],[-.01,-.40],[-.01,.40]];
const permanentDoors:[number,number][]=[[0,1],[1,2],[1,3],[2,4],[4,5],[5,6],[4,7]];
const extraDoors:[number,number][]=[[1,5],[3,6],[5,7]];
export function syntaxDepths(root:number,opening:number){
 const edges=[...permanentDoors,...(opening?[extraDoors[opening-1]]:[])];
 const depth=unitRooms.map(()=>-1);depth[root]=0;
 const queue=[root];
 for(let i=0;i<queue.length;i++)for(const [a,b] of edges){
  const from=queue[i],next=from===a?b:from===b?a:-1;
  if(next>=0&&depth[next]<0){depth[next]=depth[from]+1;queue.push(next);}
 }
 return {depth,edges};
}
add('Space syntax connectivity',[
 select('Start room',unitRooms),select('Punch one door',['No new door','Studio–Court','Library–Archive','Court–Loft'],1),P('Highlight step layer',0,5,1,2)
],String.raw`d(v)=\min_{u\sim v}(d(u)+1)`,
 'Cut a shortcut in the plan and count doors from the start room. Room tones follow step depth while the paired bars compare the baseline and edited plan. Graph distance counts openings, independently of corridor length.',
 ([root,opening,layer])=>{
  const {depth,edges}=syntaxDepths(root,opening),base=syntaxDepths(root,0).depth;
  const colors=['#c88854','#569e91','#457c91','#4f5f89','#5b5480','#60466d','#65516b'];
  const hist=(v:number[],i:number)=>v.filter(d=>d===i).length;
  const h=rail('step layer',2,layer,0,5);
  return {lines:[...edges.map(([a,b],i)=>L([roomAt[a],roomAt[b]],i>=permanentDoors.length?gold:muted,4)),
    ...roomAt.map(([x,y],i)=>rect(x-.104,y-.116,.208,.232,colors[depth[i]],depth[i]===layer?gold:dim)),
    L([[.10,-.53],[.84,-.53]],dim),...Array.from({length:7},(_,i)=>{
     const x=.15+i*.103;return [L([[x,-.53],[x,-.53+.24*hist(base,i)]],violet,4),L([[x+.035,-.53],[x+.035,-.53+.24*hist(depth,i)]],mint,4)];
    }).flat(),track(h)],
   dots:[...roomAt.map(([x,y],i)=>D(x-.07,y-.014,2,depth[i]===layer?gold:white,String(depth[i]))),
    mark(-.83,.73,'Room plan · door steps'),mark(.11,.73,'Depth histogram'),mark(.12,.56,'Violet · before'),mark(.12,.44,'Mint · after'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Mean depth before',base.reduce((a,b)=>a+b,0)/7),M('Mean depth after',depth.reduce((a,b)=>a+b,0)/7),
    M('Rooms in highlighted layer',hist(depth,layer))],
   data:[{label:'Before: room index and door steps',points:base.map((v,i)=>[i+1,v])},{label:'After: room index and door steps',points:depth.map((v,i)=>[i+1,v])}]};
 });

export function shadowMaskGeometry([height,probe,azimuth,altitude]:number[]){
 const observer:XYZ=[probe,3,0],bounds={minX:-3.3,maxX:3.3,minZ:7.4,maxZ:11.9,height};
 const horizon=(bearing:number)=>{
  const x=Math.sin(bearing*rad),z=Math.cos(bearing*rad);
  if(z<=0||height<=observer[1])return 0;
  const near=bounds.minZ/z,far=bounds.maxZ/z;
  if(Math.abs(x)<1e-8)return probe>=bounds.minX&&probe<=bounds.maxX?Math.atan2(height-3,near)/rad:0;
  const a=(bounds.minX-probe)/x,b=(bounds.maxX-probe)/x,hit=Math.max(near,Math.min(a,b));
  return hit<=Math.min(far,Math.max(a,b))?Math.atan2(height-3,hit)/rad:0;
 };
 return {observer,bounds,horizon,blocked:altitude<horizon(azimuth),azimuth,altitude};
}
add('Facade shadow mask',[
 P('Neighbor height',0,22,.25,13,'m'),P('Facade probe position',-6,6,.1,1.5,'m'),P('Sun azimuth off normal',-75,75,1,8,'°'),
 P('Sun altitude',1,75,1,34,'°')
],String.raw`h(\alpha)=\arctan\!\left((z_\mathrm{roof}-z_\mathrm{eye})/r_\mathrm{hit}\right)`,
 'Slide the facade probe sideways and grow the opposite building. The angular mask traces the skyline from the probe. Move the sun above or below that skyline to compare visible and obstructed directions. The analysis uses one opaque rectangular obstruction.',
 (values)=>{
  const {horizon,observer,bounds,blocked,azimuth,altitude}=shadowMaskGeometry(values),map=(x:number,z:number):Point=>[-.53+x*.048,.02+z*.041];
  const chart=(bearing:number,height:number):Point=>[.07+(bearing+80)*.00465,-.38+height*.0125];
  const skyline=path(170,u=>{const angle=mix(-80,80,u);return chart(angle,horizon(angle));});
  const h={label:'sun azimuth',parameter:2,at:chart(azimuth,altitude),min:chart(-75,altitude),max:chart(75,altitude)};
  const base=map(observer[0],0),street=map(bounds.minX,bounds.minZ);
  return {lines:[rect(-.85,-.11,.63,.68,navy),L([map(-6,0),map(6,0)],cyan,3),
    rect(...street,(bounds.maxX-bounds.minX)*.048,(bounds.maxZ-bounds.minZ)*.041,'#725266',coral),
    L([base,map(observer[0]+11*Math.sin(azimuth*rad),11*Math.cos(azimuth*rad))],gold,2),
    rect(.07,-.38,.744,1,navy),...Array.from({length:4},(_,i)=>L([chart(-80,15*(i+1)),chart(80,15*(i+1))],dim,1)),
    polygon([chart(-80,0),...skyline,chart(80,0)],'#62475f'),L(skyline,coral,2.2),
    L([chart(azimuth,0),h.at],muted,1)],
   dots:[D(...base,5,cyan),D(...h.at,5,blocked?coral:gold),mark(-.83,.74,'Facade plan'),mark(.09,.74,'Azimuth × altitude'),
    mark(.12,-.54,blocked?'Sun behind neighbor':'Direct sun visible',blocked?coral:mint)],
   handles:[h],metrics:[M('Skyline altitude here',horizon(azimuth),'°'),M('Altitude above skyline',altitude-horizon(azimuth),'°'),
    ['Direct ray',blocked?'Blocked':'Visible']],
   data:[{label:'Obstruction altitude by azimuth (degrees)',points:path(160,u=>{const a=mix(-80,80,u);return [a,horizon(a)];})}]};
 });

export function origamiGeometry([angle,assignment,panels]:number[]){
 const vertices:XYZ[]=[[0,0,-.72]],half=angle*rad;
 for(let i=0;i<panels;i++){
  const [x,y]=vertices[i],s=(i+assignment)%2?-1:1;
  vertices.push([x+.5*Math.cos(half),y+s*.5*Math.sin(half),-.72]);
 }
 const midpoint=vertices[panels][0]/2;
 for(const v of vertices)v[0]-=midpoint;
 const upper=(p:XYZ):XYZ=>[p[0],p[1],.72];
 return {panels:vertices.slice(0,-1).map((p,i)=>[p,vertices[i+1],upper(vertices[i+1]),upper(p)]),
  creases:vertices.slice(1,-1).map(p=>[p,upper(p)])};
}
add('Origami crease pattern',[
 P('Panel elevation',0,78,1,36,'°'),select('Alternating assignments',['Start with mountain','Start with valley']),P('Rigid panels',2,8,1,6)
],String.raw`\ell_\mathrm{panel}=0.50,\qquad W=N\ell_\mathrm{panel}\cos\theta`,
 'Fold a parallel accordion and reverse the first mountain and valley assignment. The flat crease map keeps its spacing while the folded strip narrows in plan. Each panel remains rigid and this model supports the two alternating assignments.',
 ([angle,pattern,count])=>{
  const geom=origamiGeometry([angle,pattern,count]),n=count,topX=(i:number)=>-.76+1.52*i/n;
  const project=([x,y,z]:XYZ):Point=>[x*.35+z*.28,-.23+y*.88-z*.24];
  const h=rail('panel elevation',0,angle,0,78);
  return {lines:[...Array.from({length:n},(_,i)=>rect(topX(i),.38,1.52/n,.30,i%2?'#2a3c57':'#294b60')),
    ...geom.creases.map((_,i)=>L([[topX(i+1),.38],[topX(i+1),.68]],(i+pattern)%2?violet:coral,2.4)),
    ...geom.panels.map((p,i)=>polygon(p.map(project),i%2?'#405b84':'#284d68',cyan)),
    ...geom.creases.map((p,i)=>L(p.map(project),(i+pattern)%2?violet:coral,2.3)),track(h)],
   dots:[mark(-.79,.84,'Flat crease assignments'),mark(-.78,.24,'Rigid folded panels'),D(...h.at,5,gold)],
   handles:[h],metrics:[M('Flat width',n*.5,'m'),M('Projected folded width',n*.5*Math.cos(angle*rad),'m'),M('Rigid panel edge',.5,'m')],
   data:[{label:'Panel count and folded width at the chosen angle',points:Array.from({length:7},(_,i)=>[i+2,(i+2)*.5*Math.cos(angle*rad)])}]};
 });

export function slopeGeometry([heading,grade,elevation]:number[]){
 const a=heading*rad,terrain=(x:number,_z:number)=>grade*x/100;
 const corners=[[-4,-2],[4,-2],[4,2],[-4,2]].map(([u,v]):XYZ=>{
  const x=u*Math.cos(a)-v*Math.sin(a),z=u*Math.sin(a)+v*Math.cos(a);
  return [x,terrain(x,z),z];
 });
 return {terrain,corners,platform:elevation};
}
add('Building orientation on a slope',[
 P('Footprint rotation',0,180,1,38,'°'),P('Eastward ground grade',0,42,1,19,'%'),P('Platform level above datum',-.8,1.6,.05,.4,'m'),
 P('Footprint corner to inspect',1,4,1,3)
],String.raw`z_\mathrm{ground}=sx,\qquad \Delta z=z_\mathrm{platform}-z_\mathrm{ground}`,
 'Turn the rectangular footprint across contour lines. The corner stems show how far the proposed flat platform is above or below grade. Its footprint and ground slope are held fixed while you change the orientation. The site is a single planar grade.',
 ([heading,grade,elevation,probe])=>{
  const {corners,platform,terrain}=slopeGeometry([heading,grade,elevation]),at=([x,,z]:XYZ):Point=>[-.29+x*.107,z*.116+.12];
  const c=corners.map(at),delta=corners.map(p=>platform-p[1]),h=rail('footprint rotation',0,heading,0,180);
  return {lines:[rect(-.85,-.50,1.11,1.23,navy),...(grade?[-4,-2,0,2,4].map(x=>L([at([x,terrain(x,-5),-5]),at([x,terrain(x,5),5])],muted,1.2)):[]),
    polygon(c,'#2c6265',mint),L([[.53,-.39],[.53,.65]],dim),...delta.map((d,i)=>L([[.53,.52-i*.23],[.53+d*.087,.52-i*.23]],d>=0?cyan:coral,i===probe-1?7:4)),track(h)],
   dots:[...c.map(([x,y],i)=>D(x,y,i===probe-1?7:3,i===probe-1?gold:white,String(i+1))),D(...h.at,5,gold),
    mark(-.82,.86,'Contour plan'),mark(.31,.84,'Corner offsets'),mark(.34,-.54,'Cyan · above grade')],
   handles:[h],metrics:[M('Ground elevation range',Math.max(...delta)-Math.min(...delta),'m'),M('Selected platform offset',delta[probe-1],'m')],
   data:[{label:'Platform minus grade by corner (m)',points:delta.map((d,i)=>[i+1,d])}]};
 });

export function cableGeometry([span,load,tension,anchor,probe]:number[]){
 const y=(u:number)=>anchor*u-load*span*span/(2*tension)*u*(1-u);
 const p=(u:number):XYZ=>[span*(u-.5),y(u),0];
 const minimum=clamp(.5-anchor*tension/(load*span*span),0,1);
 return {points:Array.from({length:97},(_,i)=>p(i/96)),supportA:p(0),supportB:p(1),selected:p(probe),minimum:p(minimum),
  sag:load*span*span/(8*tension),left:load*span/2-tension*anchor/span,right:load*span/2+tension*anchor/span};
}
add('Suspension cable sag',[
 P('Horizontal span',8,30,.25,18,'m'),P('Load per horizontal metre',.5,6,.1,2.8,'kN/m'),
 P('Horizontal tension',20,180,1,70,'kN'),P('Right anchor rise',-3,3,.05,.25,'m'),P('Sag probe',0,1,.01,.48)
],String.raw`y(u)=h u-\frac{wL^2}{2H}u(1-u),\quad d_\mathrm{chord}=\frac{wL^2}{8H}`,
 'Raise one anchor and move a probe along the cable. The cable follows a parabola under load uniform per horizontal metre. The amber chord distinguishes sag from the elevation of the lowest point. Horizontal tension is prescribed.',
 (v)=>{
  const [span,,,anchor,probe]=v,g=cableGeometry(v),scale=.79/Math.max(1,Math.abs(anchor)+g.sag);
  const at=([x,y]:XYZ):Point=>[x*1.6/span,.42+y*scale*.68];
  const a=at(g.supportA),b=at(g.supportB),p=at(g.selected),h=rail('sag probe',4,probe,0,1);
  return {lines:[L([a,b],gold,1.4),L(g.points.map(at),cyan,4),L([p,at([g.selected[0],anchor*probe,0])],gold,2.0),
    ...[a,b].flatMap(([x,y])=>[L([[x,-.50],[x,y]],dim,3),L([[x-.08,-.50],[x+.08,-.50]],muted,2)]),
    ...Array.from({length:7},(_,i)=>{const u=(i+1)/8,[x,y]=at(g.points[Math.round(u*96)]);return L([[x,y+.12],[x,y+.027]],violet,1.7);}),track(h)],
   dots:[D(...a,6,white),D(...b,6,white),D(...p,6,gold),D(...at(g.minimum),4,mint),D(...h.at,5,gold),
    mark(-.80,.88,'Cable and support chord'),mark(-.76,-.67,'Mint · lowest point')],
   handles:[h],metrics:[M('Chord-relative midspan sag',g.sag,'m'),M('Left vertical reaction',g.left,'kN'),M('Right vertical reaction',g.right,'kN'),
    M('Lowest point from left anchor',g.minimum[0]+span*.5,'m')],
   data:[{label:'Cable elevation by position (m)',points:g.points.map(([x,y])=>[x+span*.5,y])}]};
 });

export function isolationTrace(period:number,damping:number,shake:number,bypass:number){
 const mass=1.28,omega=2*Math.PI/.54,ks=omega*omega,cs=2*.045*omega;
 const baseOmega=2*Math.PI/period,ki=mass*baseOmega**2,ci=2*damping*mass*baseOmega,mb=mass-1;
 const ground=(t:number)=>shake*(1-Math.exp(-t*6))*Math.exp(-t*.49)*(.78*Math.sin(10.3*t)+.35*Math.sin(17.2*t));
 const fixed=(t:number,[x,v]:number[])=>[v,-ks*x-cs*v-ground(t)];
 const isolated=(t:number,[x,v,b,w]:number[])=>{
  const force=ks*(x-b)+cs*(v-w),ag=ground(t);
  return [v,-force-ag,w,(force-ki*b-ci*w)/mb-ag];
 };
 const step=(t:number,state:number[],f:(t:number,q:number[])=>number[],dt:number)=>{
  const advance=(derivative:number[],h:number)=>state.map((q,i)=>q+h*derivative[i]);
  const a=f(t,state),b=f(t+dt/2,advance(a,dt/2)),c=f(t+dt/2,advance(b,dt/2)),d=f(t+dt,advance(c,dt));
  return state.map((q,i)=>q+dt*(a[i]+2*b[i]+2*c[i]+d[i])/6);
 };
 const dt=.00625,rows:{time:number,ground:number,fixed:number,isolated:number,base:number,fixedX:number,roofX:number}[]=[];
 let f=[0,0],s=[0,0,0,0];
 for(let i=0;i<=1120;i++){
  const t=i*dt;
  if(i%4===0)rows.push({time:t,ground:ground(t),fixed:-ks*f[0]-cs*f[1],
   isolated:bypass?-ks*f[0]-cs*f[1]:-ks*(s[0]-s[2])-cs*(s[1]-s[3]),base:bypass?0:s[2],fixedX:f[0],roofX:bypass?f[0]:s[0]});
  f=step(t,f,fixed,dt);s=step(t,s,isolated,dt);
 }
 return rows;
}
add('Seismic base isolation',[
 P('Isolation period',.75,3.8,.05,2.1,'s'),P('Isolation damping',.04,.32,.01,.13),
 P('Ground pulse scale',.2,5,.1,2.8,'m/s²'),P('Time cursor',0,7,.025,2.15,'s'),select('Second building support',['Isolated','Rigid comparison'])
],String.raw`M\ddot x+C\dot x+Kx=-M\mathbf1 a_g(t)`,
 'Send the same synthetic ground pulse into two buildings. Scrub time to compare the absolute roof accelerations and the relative base travel. The model uses one elastic story above a linear isolator and omits nonlinear response and design checks.',
 ([period,damping,pulse,probe,bypass])=>{
  const rows=isolationTrace(period,damping,pulse,bypass),r=rows[Math.round(probe/.025)],fixed=Math.max(...rows.map(s=>Math.abs(s.fixed))),
   iso=Math.max(...rows.map(s=>Math.abs(s.isolated))),base=Math.max(...rows.map(s=>Math.abs(s.base))),scale=Math.max(.2,fixed,iso);
  const x=(s:number)=>-.79+s*1.58/7,y=(a:number)=>-.33+.28*a/scale;
  const h=rail('time cursor',3,probe,0,7);
  const building=(c:number,shift:number,roof:number,col:string)=>[
   L([[c-.26,.20],[c+.26,.20]],muted,2.1),L([[c-.17+shift,.25],[c+.17+shift,.25]],gold,2.4),
   polygon([[c-.17+shift,.26],[c+.17+shift,.26],[c+.17+roof,.59],[c-.17+roof,.59]],'#364f72',col)
  ];
  return {lines:[...building(-.43,0,clamp(r.fixedX*1.9,-.19,.19),violet),
    ...building(.36,clamp(r.base*1.9,-.19,.19),clamp(r.roofX*1.9,-.19,.19),mint),
    L([[-.79,-.33],[.79,-.33]],dim),L(rows.map(p=>[x(p.time),y(p.fixed)]),violet,2.1),
    L(rows.map(p=>[x(p.time),y(p.isolated)]),mint,2.3),L([[x(probe),-.64],[x(probe),.02]],gold,1.1),track(h)],
   dots:[D(...h.at,5,gold),D(x(probe),y(r.fixed),4,violet),D(x(probe),y(r.isolated),4,mint),
    mark(-.67,.79,'Fixed base'),mark(.16,.79,bypass?'Rigid comparison':'Isolation bearings'),mark(-.80,.06,'Absolute roof acceleration')],
   handles:[h],metrics:[M('Fixed peak acceleration',fixed,'m/s²'),M('Second peak acceleration',iso,'m/s²'),M('Peak base travel',base*1000,'mm')],
   data:[{label:'Fixed roof acceleration by time',points:rows.map(s=>[s.time,s.fixed])},
    {label:'Isolated roof acceleration by time',points:rows.map(s=>[s.time,s.isolated])},{label:'Base travel by time (m)',points:rows.map(s=>[s.time,s.base])}]};
 });

function seriesArea(a:number,b:number){return a>0&&b>0?a*b/Math.hypot(a,b):0;}
export function stackFlow(deltaT:number,height:number,low:number,high:number){
 const density=1.2,gravity=9.81,pressure=density*gravity*height*deltaT/293;
 const flow=.64*seriesArea(low,high)*Math.sign(pressure)*Math.sqrt(2*Math.abs(pressure)/density);
 return {pressure,flow,neutral:height*high**2/(low**2+high**2||1)};
}
add('Stack ventilation',[
 P('Indoor minus outdoor temperature',-18,24,.5,9,'K'),P('Vertical opening separation',1.5,9,.1,5.9,'m'),
 P('Low opening area',0,2,.025,.65,'m²'),P('High opening area',0,2,.025,.95,'m²')
],String.raw`\Delta p=\rho gH\Delta T/T,\qquad Q=C_d A_\mathrm{eff}\sqrt{2|\Delta p|/\rho}\,\mathrm{sgn}(\Delta p)`,
 'Raise the upper vent and warm or cool the indoor air. Follow the balanced inflow and outflow and locate the neutral pressure height. This two-opening model uses a constant discharge coefficient and excludes wind and background leaks.',
 ([delta,height,low,high])=>{
  const {pressure,flow,neutral}=stackFlow(delta,height,low,high),y=(z:number)=>-.53+z*.130,yl=y(0),yh=y(height);
  const door=(x:number,q:number,a:number)=>L([[x,q-.055-.035*a],[x,q+.055+.035*a]],a?cyan:muted,a?4:2);
  const section:Point[]=[[-.53,-.69],[-.53,.68],[-.18,.79],[.15,.68],[.15,-.69]];
  const h={label:'upper vent height',parameter:1,at:[.15,yh] as Point,min:[.15,y(1.5)] as Point,max:[.15,y(9)] as Point};
  const p0=height>0?-pressure*neutral/height:0,p1=p0+pressure,den=Math.max(.15,Math.abs(p0),Math.abs(p1));
  const meter=(z:number):Point=>[.54+(p0+z/height*pressure)/den*.28,y(z)];
  const direction=(a:Point,b:Point)=>flow>0?arrow(a,b,mint):flow<0?arrow(b,a,coral):[];
  return {lines:[polygon(section,navy,muted),door(-.53,yl,low),door(.15,yh,high),
    ...(flow?[L([[-.51,yl],[-.22,yl],[-.22,yh],[.13,yh]],dim,2)]:[]),
    ...direction([-.79,yl],[-.39,yl]),...direction([.01,yh],[.34,yh]),
    L([[.54,yl],[.54,yh]],muted),...(flow?[L([meter(0),meter(height)],gold,2.6)]:[]),
    ...(flow?[L([[-.51,y(neutral)],[.53,y(neutral)]],violet,1.3)]:[])],
   dots:[D(...h.at,5,gold),mark(-.83,.89,'Two-vent section'),mark(.37,.85,'Indoor minus outdoor pressure')],
   handles:[h],metrics:[M('Signed low-to-high flow',flow,'m³/s'),M('Driving pressure',pressure,'Pa'),
    ['Neutral level above low vent',flow?neutral.toFixed(2)+' m':'No through-flow']],
   data:[{label:'Pressure difference by height above low vent',points:path(70,u=>[u*height,p0+u*pressure])}]};
 });

add('Circulation area allocation',[
 P('Corridor clear width',.9,4.7,.05,2.2,'m'),select('Walker destination',['West room','East room'],1),
 select('Middle partition',['Door open','Door blocked']),P('Walker progress',0,1,.01,.42)
],String.raw`A_\mathrm{gross}=A_\mathrm{program}+A_\mathrm{circulation}+A_\mathrm{service}`,
 'Widen the corridor and see the room area it takes away. Follow the walking route from reception to a room door. Lock the middle opening and compare destinations on either side. The diagram is a rectangular teaching plan.',
 ([width,dest,locked,progress])=>{
  const hLevel=width*.064,spaceStart=-.88,wing=.528,service=20,gross=200,circulation=18*width,program=gross-service-circulation;
  const tx=dest?.55:-.51,reachable=!dest||!locked,travel=.85+tx;
  const route:Point[]=[[-.85,0],[tx,0],[tx,hLevel+.12]];
  const person:Point=[-.85+travel*Math.min(1,progress/.84),progress>.84?(progress-.84)/.16*(hLevel+.12):0];
  const h={label:'corridor top boundary',parameter:0,at:[-.82,hLevel] as Point,min:[-.82,.9*.064] as Point,max:[-.82,4.7*.064] as Point};
  const barX=(v:number)=>-.80+v/gross*1.6;
  return {lines:[...Array.from({length:3},(_,i)=>[-1,1].map(sign=>rect(spaceStart+i*wing,sign<0?-.64:hLevel,wing,.64-hLevel,i%2?'#36517e':'#31486c',dim))).flat(),
    rect(.704,-.64,.176,1.28,'#725365'),rect(-.88,-hLevel,1.584,2*hLevel,'#397166'),
    ...[-.51,.03,.55].map(x=>L([[x-.04,hLevel],[x+.04,hLevel]],white,2.9)),
    ...(locked?[L([[.28,-hLevel],[.28,hLevel]],coral,5)]:[]),
    ...(reachable?[L(route,gold,2.8)]:[L([route[0],[.27,0]],coral,2.8)]),
    ...[[0,program,cyan],[program,circulation,mint],[program+circulation,service,violet]].map(([offset,length,col])=>rect(barX(Number(offset)),-.87,Number(length)/gross*1.6,.059,String(col)))],
   dots:[D(...h.at,5,gold),D(...(reachable?person:[.24,0] as Point),5,reachable?gold:coral),
    mark(-.84,.85,'Program rooms and shared passage'),mark(-.78,-.71,'Program · circulation · service')],
   handles:[h],metrics:[M('Net program area',program,'m²'),M('Corridor area',circulation,'m²'),M('Service area',service,'m²'),
    M('Gross area check',program+circulation+service,'m²'),['Destination',reachable?'Connected':'Blocked']],
   data:[{label:'Area by category (program, circulation, service)',points:[[1,program],[2,circulation],[3,service]]}]};
 });

export function crossFlow(wind:number,bearing:number,west:number,east:number,porosity:number){
 const cosine=Math.cos(bearing*rad),c=Math.abs(cosine)<1e-12?0:cosine,delta=1.2*wind*wind*.5*1.08*c*Math.abs(c);
 const area=seriesArea(west,east)*porosity;
 return {delta,area,flow:.63*area*Math.sign(delta)*Math.sqrt(2*Math.abs(delta)/1.2)};
}
add('Cross ventilation openings',[
 P('Wind bearing from west',-180,180,1,27,'°'),P('Reference wind speed',0,12,.1,4.2,'m/s'),
 P('West open area',0,2,.025,.82,'m²'),P('East open area',0,2,.025,1.22,'m²'),
 select('Internal passage',['Clear','Partly screened'],0)
],String.raw`\Delta p=\tfrac12\rho U^2(C_{p,W}-C_{p,E}),\quad A_\mathrm{eff}^{-2}=A_W^{-2}+A_E^{-2}`,
 'Turn the wind across the two openings and resize either one. The pressure bars can reverse sign while the arrows reverse through the plan. The simple facade coefficients are illustrative and the model has no buoyancy or independent room leakage.',
 ([bearing,wind,west,east,passage],t)=>{
  const {delta,flow,area}=crossFlow(wind,bearing,west,east,passage?.47:1),h=rail('wind bearing',0,bearing,-180,180);
  const direction=[Math.cos(bearing*rad),Math.sin(bearing*rad)],vane:Point=[-.55,.62],end:Point=[vane[0]+.17*direction[0],vane[1]+.15*direction[1]];
  const opening=(x:number,q:number)=>L([[x,-.01-.091*q],[x,-.01+.091*q]],q?gold:dim,6);
  const u=Math.sign(flow),speed=Math.min(.62,Math.abs(flow)*.44),guide=.28*delta/Math.max(15,Math.abs(delta));
  return {lines:[rect(-.79,-.48,1.10,.91,navy,muted),opening(-.79,west),opening(.31,east),
    ...(passage?[L([[-.24,-.46],[-.24,-.12]],violet,3),L([[-.24,.12],[-.24,.43]],violet,3)]:[]),
    ...arrow(vane,end,cyan),...(u?[-.18,-.01,.16].flatMap(y=>arrow([-.24-.30*u,y],[-.24+.31*u,y],mint)):[]),
    L([[.62,-.43],[.62,.45]],dim),L([[.62,.21],[.62+guide,.21]],coral,5),
    L([[.62,-.20],[.62-guide,-.20]],violet,5),track(h)],
   dots:[D(...vane,6,muted),...(u?Array.from({length:5},(_,i)=>D(-.79+1.10*((i/5+t*speed*u%1+1)%1),-.015,3,mint)):[]),
    D(...h.at,5,gold),mark(-.83,.86,'Wind and opening plan'),mark(.44,.69,'Paired pressure'),
    mark(.46,.36,'West'),mark(.46,-.07,'East')],
   handles:[h],metrics:[M('Signed west-to-east pressure',delta,'Pa'),M('Effective open area',area,'m²'),M('Signed west-to-east flow',flow,'m³/s')],
   data:[{label:'Cross-flow versus wind bearing',points:path(120,u=>{const a=mix(-180,180,u);return [a,crossFlow(wind,a,west,east,passage?.47:1).flow];})}]};
 });

const desks:Point[]=[[-.80,.49],[-.80,-.49],[.80,.49],[.80,-.49],[0,.64],[0,-.64]];
const deskLabels=['Northwest','Southwest','Northeast','Southeast','North center','South center'];
const routeDistance=(p:Point[])=>p.slice(1).reduce((s,q,i)=>s+distance(p[i],q),0);
export function walkingRoute(core:number,side:number,desk:number){
 const l=core-.23,r=core+.23,b=-.25,t=.25;
 const corners:Point[]=[[l,b],[r,b],[r,t],[l,t]],start:Point=[side?r:l,0],target=desks[desk];
 const points=[start,target,...corners];
 const intersects=(p:Point,q:Point)=>{
  let near=0,far=1;
  for(const [i,lo,hi] of [[0,l+1e-8,r-1e-8],[1,b+1e-8,t-1e-8]]){
   const d=q[i]-p[i];
   if(Math.abs(d)<1e-9){if(p[i]<=lo||p[i]>=hi)return false;continue;}
   const a=(lo-p[i])/d,c=(hi-p[i])/d;near=Math.max(near,Math.min(a,c));far=Math.min(far,Math.max(a,c));
  }
  return near<far;
 };
 const costs=points.map(()=>Infinity),parent=points.map(()=>-1),seen=new Set<number>();
 costs[0]=0;
 for(let i=0;i<points.length;i++){
  const j=points.map((_,k)=>k).filter(k=>!seen.has(k)).sort((a,b)=>costs[a]-costs[b])[0];seen.add(j);
  for(let k=0;k<points.length;k++){
   if(seen.has(k)||intersects(points[j],points[k]))continue;
   const candidate=costs[j]+distance(points[j],points[k]);
   if(candidate<costs[k]){costs[k]=candidate;parent[k]=j;}
  }
 }
 const route:Point[]=[target];
 for(let j=parent[1];j>=0;j=parent[j])route.unshift(points[j]);
 return {start,target,corners,route,straight:distance(start,target)*12,walking:routeDistance(route)*12};
}
add('Core-to-perimeter distance',[
 P('Core center offset',-.36,.36,.01,.13),select('Open lobby side',['West','East']),select('Perimeter desk',deskLabels,2)
],String.raw`d_\mathrm{walk}=\min_{\gamma\cap\mathrm{core}=\varnothing}\mathrm{length}(\gamma)`,
 'Slide the elevator core and compare a straight line with the shortest route that goes around its walls. Select the exit side and destination desk. The plan is an open floor with a rectangular core. It omits furniture and egress clearances.',
 ([core,side,desk])=>{
  const g=walkingRoute(core,side,desk),h=rail('core center offset',0,core,-.36,.36);
  return {lines:[rect(-.88,-.69,1.76,1.39,navy,muted),...desks.map(([x,y])=>rect(x-.047,y-.037,.094,.074,dim)),
    polygon(g.corners,'#454466','#8796ad'),L([g.start,g.target],violet,2.1),L(g.route,gold,3.1),track(h)],
   dots:[D(...g.target,5,gold),D(...g.start,5,mint),D(...h.at,5,gold),mark(-.86,.86,'Open floor around the core'),
    mark(-.86,-.72,'Gold · walk'),mark(.28,-.72,'Violet · straight line')],
   handles:[h],metrics:[M('Straight distance',g.straight,'m'),M('Walking distance',g.walking,'m'),M('Detour',g.walking-g.straight,'m')],
   data:[{label:'Walking distance by perimeter desk',points:desks.map((_,i)=>[i+1,walkingRoute(core,side,i).walking])}]};
 });
