import {D,L,M,P,cyan,gold,lab,lerp,model,select,violet,white,type Bank,type Point,type XYZ} from '../combined/tools';

export const illusionNextViewpoints:Bank={};
const paper='#121a30', dim='#55698a', ink='#121526', pale='#d9e6ff', coral='#fc957d';
const tau=2*Math.PI;
const add=(name:string,...args:Parameters<typeof model>)=>lab(illusionNextViewpoints,name,model(...args));
const path=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const outline=(points:Point[],stroke:string,width=1)=>L([...points,points[0]],stroke,width);
const face=(points:Point[],fill:string,stroke=fill,width=1)=>({...outline(points,stroke,width),fill});
const box=(x:number,y:number,r:number,t:number,fill:string,stroke=fill)=>face([[x,y],[r,y],[r,t],[x,t]],fill,stroke);
const disk=(x:number,y:number,r:number,fill:string,stroke=fill)=>face(path(64,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]),fill,stroke);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,2,color,label);
const gray=(value:number)=>{const v=Math.round(value).toString(16).padStart(2,'0');return '#'+v.repeat(3);};
const handle=(label:string,parameter:number,at:Point,min:Point,max:Point)=>({label,parameter,at,min,max});
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>handle(label,parameter,[-.74+1.48*(value-min)/(max-min),y],[-.74,y],[.74,y]);
const track=(probe:ReturnType<typeof handle>)=>L([probe.min,probe.max],dim);
const dot=(probe:ReturnType<typeof handle>)=>D(...probe.at,4,gold);
const pct=(n:number)=>n/100;
const rgb=(channels:number[])=>'#'+channels.map(l=>Math.round(255*(l<=.0031308?12.92*l:1.055*l**(1/2.4)-.055)).toString(16).padStart(2,'0')).join('');
const mix=(p:Point,q:Point,t:number):Point=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t)];
const mix3=(p:XYZ,q:XYZ,t:number):XYZ=>[lerp(p[0],q[0],t),lerp(p[1],q[1],t),lerp(p[2],q[2],t)];

add('Dungeon illusion',[
  P('Right target gray',32,223,1,128), P('Surround contrast',0,100,1,100,'%'),
  select('Flanking discs',['Opposite background','Removed']),select('Target reveal',['In context','Neutral surround'])
],String.raw`I_A=128,quad I_B=s_B`,
 'Compare the two targets yourself, then adjust the right target until both appear equally light. The flanking discs usually make the gray on white look lighter than the identical gray on black. Hide those discs to test ordinary simultaneous contrast, or choose the neutral surround to inspect your match. The readout gives physical grayscale levels.',
 ([right,contrast,flank,reveal])=>{
  const centers=[-.46,.46], backgrounds=[lerp(128,248,pct(contrast)),lerp(128,10,pct(contrast))], neutral=174;
  const probe=rail('the right target gray',0,right,32,223,-.84);
  return {lines:[...centers.flatMap((x,i)=>[
    box(x-.41,-.43,x+.41,.55,gray(reveal?neutral:backgrounds[i])),
    ...(!flank&&!reveal?[[0,.255],[0,-.255],[-.255,0],[.255,0]].map(([dx,dy])=>disk(x+dx,.06+dy,.123,gray(backgrounds[1-i]))):[]),
    disk(x,.06,.119,gray(i?right:128))
   ]),track(probe)],
   dots:[mark(-.71,.72,'A · reference'),mark(.22,.72,'B · your match'),dot(probe)],handles:[probe],
   metrics:[M('A encoded gray',128),M('B encoded gray',right),M('Match offset',right-128)],
   data:[{label:'Encoded target gray by target index',points:[[0,128],[1,right]]},
     {label:'Encoded background gray by target index',points:backgrounds.map((value,i)=>[i,reveal?neutral:value])}]};
 });

add('Shadow color mixing',[
 P('Light separation',0,100,1,64,'%'),P('Warm lamp output',0,100,1,90,'%'),P('Cool lamp output',0,100,1,92,'%'),
 select('Evidence',['Screen','Screen and ray paths'])
],String.raw`E=V_{\rm warm}E_{\rm warm}+V_{\rm cool}E_{\rm cool}`,
 'Move two lamps apart and find the three shadow regions. The shadow of the warm lamp still receives cool light, and the shadow of the cool lamp still receives warm light. Only their overlapping shadow blocks both. The two colors combine additively where both lamps reach the screen.',
 ([spacing,warm,cool,evidence])=>{
  const s=pct(spacing)*.30, radius=.36, z=.68-(.68+.055)/2.25;
  const warmLight=[.82,.15,.04].map(x=>x*pct(warm)), coolLight=[.025,.29,.78].map(x=>x*pct(cool));
  const contribution=(x:number)=>{
   const w=Number(Math.abs(x-s)>radius),c=Number(Math.abs(x+s)>radius);
   return {w,c,channels:warmLight.map((v,i)=>.012+v*w+coolLight[i]*c)};
  };
  const boundaries=[-.87,-s-radius,s-radius,-s+radius,s+radius,.87], lampX=(distance:number)=>distance*.80;
  const probe=handle('the cool lamp separation',0,[lampX(s),.68],[0,.68],[lampX(.30),.68]);
  return {lines:[box(-.9,-.61,.9,-.03,'#070c19',dim),
    ...boundaries.slice(0,-1).map((a,i)=>box(a,-.56,boundaries[i+1],-.075,rgb(contribution((a+boundaries[i+1])/2).channels))),
    ...(evidence?[-1,1].flatMap(sign=>[-1,1].map(edge=>L([[lampX(sign*s),.68],[edge*.16,z],[edge*radius-sign*s,-.055]],sign<0?coral:cyan,1.5))):[]),
    box(-.16,z-.028,.16,z+.028,ink,pale)],dots:[
    D(lampX(-s),.68,7,coral),D(lampX(s),.68,7,cyan),mark(-.82,.71,'Warm lamp',coral),mark(.39,.71,'Cool lamp',cyan),
    ...(s?[mark(-.68,-.72,'Warm only',coral),mark(.42,-.72,'Cool only',cyan)]:[]),mark(-.14,-.72,'Overlap')],
    handles:[probe],metrics:[M('Both lamps blocked',2*(radius-s)*100,'screen units'),M('Only one lamp blocked',4*s*100,'screen units')],
    data:[{label:'Warm lamp visibility by screen position',points:path(160,u=>{const x=lerp(-.87,.87,u);return [x,contribution(x).w];})},
     {label:'Cool lamp visibility by screen position',points:path(160,u=>{const x=lerp(-.87,.87,u);return [x,contribution(x).c];})}]};
 });

export function reverspectiveGeometry(protrusion:number){
 const panel=(x:number,y:number,z:number):XYZ[]=>[[-x,-y,z],[x,-y,z],[x,y,z],[-x,y,z]];
 const near=panel(.235,.20,3-protrusion),outer=panel(1.34,.90,3);
 const faces=outer.map((p,i)=>[p,outer[(i+1)%4],near[(i+1)%4],near[i]]);
 const seams=[...outer.map((p,i)=>[p,near[i]]),...Array.from({length:3},(_,i)=>[mix3(outer[0],outer[1],(i+1)/4),mix3(near[0],near[1],(i+1)/4)])];
 return {near,outer,faces,seams};
}

add('Reverspective projection',[
 P('Sideways eye position',-.9,.9,.01,0),P('Physical protrusion',.25,1.55,.01,1.15),
 select('Drawing',['Painted corridor','Corridor and profile'])
],String.raw`x_{\rm image}=(X-x_{\rm eye})/Z,quad \partial x_{\rm image}/\partial x_{\rm eye}=-1/Z`,
 'Slide sideways through the painted corridor. Its narrow center reads as the far wall, yet that panel is physically nearest and shifts fastest as the eye moves. Reveal the profile to compare the apparent corridor with the real protruding face. Rotating the solid shows the geometry carrying the painted perspective.',
 ([eye,protrusion,reveal])=>{
  const {near,outer,faces,seams}=reverspectiveGeometry(protrusion);
  const project=([x,y,z]:XYZ):Point=>[1.14*(x-eye)/z,.34+1.14*y/z];
  const probe=rail('the sideways viewing position',0,eye,-.9,.9,-.81);
  const bands=[.15,.32,.52,.72,.87];
  const colors=['#88634a','#375775','#263652','#4b7883'];
  const side=([x,,z]:XYZ):Point=>[.49*x,-.31+(z-3)*.19];
  return {lines:[box(-.91,-.13,.91,.81,paper),
    ...faces.map((f,i)=>face(f.map(project),colors[i],ink)),
    face(near.map(project),'#253d50','#f3c994'),
    ...seams.map(seam=>L(seam.map(project),'#a6b0a6',1)),
    ...bands.flatMap(t=>[0,1,3].map(i=>L([project(mix3(outer[i],near[i],t)),project(mix3(outer[(i+1)%4],near[(i+1)%4],t))],'#b4afa1',.8))),
    ...(reveal?[L([side(outer[0]),side(near[0]),side(near[1]),side(outer[1])],coral,2.8),L([side(outer[0]),side(outer[1])],dim,1)]:[]),
    track(probe)],dots:[mark(-.83,.89,'Projected corridor'),...(reveal?[mark(-.79,-.23,'Physical plan',coral),mark(-.13,-.62,'Closest face',gold)]:[]),dot(probe)],
    handles:[probe],metrics:[M('Outer frame depth',3),M('Central face depth',3-protrusion),M('Center / frame motion',3/(3-protrusion),'×')],
    data:[{label:'Center x by sideways eye position',points:path(60,u=>{const e=lerp(-.9,.9,u);return [e,-e/(3-protrusion)];})},
      {label:'Outer frame center x by sideways eye position',points:path(60,u=>{const e=lerp(-.9,.9,u);return [e,-e/3];})}]};
 });

add('Silhouette rotation ambiguity',[
 P('Rotation phase',0,360,1,38,'°'),P('Turn rate',10,90,1,35,'°/s'),
 select('Depth reading',['Silhouette only','A · one depth assignment','B · reversed depths'])
],String.raw`x_A(\theta)=x_B(-\theta)=r\cos\theta,\quad z_A(\theta)=-z_B(-\theta)`,
 'Play the turning pennant and choose which direction it seems to turn. Give it one depth reading and then the other. The orthographic shadow stays the same when the rotation direction and the hidden depth ordering are both reversed. The colored edge and plan view provide the cue that the plain silhouette leaves out.',
 ([phase,rate,reading],time)=>{
  const angle=(phase+time*rate)*Math.PI/180;
  const banner:Point[]=[[-.49,-.29],[-.43,.51],[.48,.43],[.58,.15],[.41,-.12],[.17,-.23]];
  const project=([x,y]:Point):Point=>[x*Math.cos(angle),y+.13*x+.14];
  const depth=(reading===2?-1:1)*Math.sin(angle);
  const probe=rail('the rotation phase',0,phase,0,360,-.83);
  return {lines:[box(-.84,-.39,.84,.79,paper),L([[0,-.37],[0,.76]],dim),face(banner.map(project),pale),
   ...(reading?[L(banner.slice(2,5).map(project),depth<0?cyan:coral,3),L([[-.52*Math.cos(angle),-.59-.14*depth],[.52*Math.cos(angle),-.59+.14*depth]],depth<0?cyan:coral,3)]:[]),
   track(probe)],dots:[mark(-.79,.89,'Front view'),...(reading?[mark(-.78,-.5,'From above')]:[]),dot(probe)],handles:[probe],
   metrics:[M('Projected tip x',.58*Math.cos(angle)),['Depth assignment',reading===0?'Hidden':reading===1?'A':'B']],
   data:[{label:'Identical projected tip x by rotation phase',points:path(90,u=>[360*u,.58*Math.cos(tau*u)])},
    {label:'Interpretation A tip depth by rotation phase',points:path(90,u=>[360*u,.58*Math.sin(tau*u)])},
    {label:'Interpretation B tip depth by rotation phase',points:path(90,u=>[360*u,-.58*Math.sin(tau*u)])}]};
 });

function clipSlit(points:Point[],limit:number,side:number){
 return points.flatMap((p,i)=>{
  const q=points[(i+1)%points.length], inside=(p[0]-limit)*side>=0, other=(q[0]-limit)*side>=0;
  const boundary:Point=[limit,inside!==other?lerp(p[1],q[1],(limit-p[0])/(q[0]-p[0])):p[1]];
  return [...(inside?[p]:[]),...(inside!==other?[boundary]:[])];
 });
}
const fish:Point[]=[[-.59,.25],[-.35,.13],[-.24,.31],[.04,.37],[.3,.31],[.43,.21],[.57,.04],[.47,-.10],[.22,-.23],[-.04,-.25],[-.27,-.15],[-.36,-.06],[-.6,-.26],[-.52,.01]];

add('Anorthoscopic viewing',[
 P('Passage position',0,100,1,44,'%'),P('Slit width',.045,.55,.005,.125),
 select('View',['Slit only','Full shape reveal'])
],String.raw`I_{\rm visible}(x,y,t)=I(x-vt,y)\,\mathbf 1(|x|\le w/2)`,
 'Play or scrub the specimen across the narrow slit. Each instant contains only a fragment. After seeing the succession you may recognize the full shape, even though the narrow opening never shows it all at once. Widen the slit, then reveal the whole shape for comparison.',
 ([position,width,reveal],time)=>{
  const phase=(pct(position)+time*.30)%1, x=lerp(-1.47,1.47,phase), half=width/2;
  const shifted=fish.map(([fx,fy]):Point=>[fx+x,fy]);
  const visible=clipSlit(clipSlit(shifted,-half,1),half,-1);
  const probe=rail('the specimen position',0,position,0,100,-.81);
  return {lines:[box(-.84,-.42,.84,.53,'#151f35'),box(-half,-.42,half,.53,'#263952',dim),
   ...(visible.length>=3?[face(visible,cyan)]:[]),
   ...(reveal?[L(fish.map(([fx,fy]):Point=>[fx*.54,fy*.54+.73]).concat([[-.59*.54,.25*.54+.73]]),gold,2)]:[]),
   L([[-half,-.44],[-half,.55]],pale,2),L([[half,-.44],[half,.55]],pale,2),track(probe)],
   dots:[mark(-.8,-.57,'Scrub the passage'),dot(probe)],handles:[probe],
   metrics:[M('Passage',phase*100,'%'),M('Slit / specimen width',width/1.17*100,'%'),M('Exposed horizontal span',Math.max(0,Math.min(half,x+.57)-Math.max(-half,x-.60)))],
   data:[{label:'Visible horizontal span by specimen center',points:path(96,u=>{const c=lerp(-1.47,1.47,u);return [c,Math.max(0,Math.min(half,c+.57)-Math.max(-half,c-.60))];})}]};
 });

// The scene changes one feature independently of the blank-frame timing.
add('Change blindness with a blank',[
 P('Sequence position',0,100,1,8,'%'),P('Blank between scenes',0,650,10,250,'ms'),
 select('Search cue',['None','Circle the changed area']),select('Scene change',['Sail color','Beacon removed','Window lit'])
],'A\\longrightarrow\\varnothing\\longrightarrow B\\longrightarrow\\varnothing',
 'Play the harbor sequence and find the single change. The blank interrupts the local transient that normally draws the eye to the change. Reduce the blank to zero to compare direct alternation, then reveal the changed area. Try each of the three changes.',
 ([phase,blank,cue,change],time)=>{
  const hold=850,cycle=2*(hold+blank),t=(pct(phase)*cycle+time*1000)%cycle;
  const current=t<hold?0:t<hold+blank?-1:t<2*hold+blank?1:-1;
  const altered=current===1, targets:Point[]=[[.24,-.11],[-.63,.29],[.63,.03]];
  const probe=rail('the sequence position',0,phase,0,100,-.85);
  const spanX=(ms:number)=>-.74+1.48*ms/cycle;
  const harbor=[
    box(-.83,-.51,.83,-.22,'#236477'),
    face([[-.83,-.23],[-.73,-.08],[-.54,-.08],[-.38,-.22]],'#425d64'),
    box(-.70,-.09,-.58,.28,'#e0d3ad'),box(-.71,.25,-.57,.32,altered&&change===1?'#304a60':'#f4b768'),
    ...[.31,.47,.57].flatMap((x,i)=>[
      box(x,-.22,x+.15,.22-i*.055,['#88657f','#6b7189','#785662'][i]),
      face([[x-.02,.22-i*.055],[x+.07,.34-i*.055],[x+.16,.22-i*.055]],'#354760'),
      box(x+.05,.012,x+.093,.09,i===2&&altered&&change===2?'#ffe39c':'#34445e')
    ]),
    ...[-.49,-.14,.16].flatMap((x,i)=>{
      const y=-.40+i*.06;
      return [face([[x-.10,y],[x+.10,y],[x+.075,y-.045],[x-.073,y-.045]],'#0e2d46'),
       face([[x+.03,y+.023],[x+.03,y+.18],[x+.12,y+.022]],i===2&&altered&&change===0?'#f189c7':['#f3c789','#84d6ce','#ea8c7e'][i])];
    }),
    ...[-.67,-.28,.04,.49,.64].map((x,i)=>L([[x,-.41+.04*(i%2)],[x+.12,-.41+.04*(i%2)]],'#5498a8',1)),
    ...(cue?[outline(path(64,u=>[targets[change][0]+.151*Math.cos(tau*u),targets[change][1]+.143*Math.sin(tau*u)]),gold,2.3)]:[])
  ];
  return {lines:[box(-.83,-.51,.83,.65,current<0?'#62707d':'#243955'),...(current<0?[]:harbor),
    box(spanX(0),-.70,spanX(hold),-.65,cyan),box(spanX(hold+blank),-.70,spanX(2*hold+blank),-.65,violet),track(probe)],
    dots:[mark(-.80,.79,'Find the single change'),D(spanX(t),-.675,3,gold),dot(probe)],handles:[probe],
    metrics:[['Current exposure',current<0?'Blank':current?'B':'A'],M('Blank duration',blank,'ms'),M('Cycle duration',cycle,'ms')],
    data:[{label:'Exposure A (0), blank (-1), B (1) by time (ms)',points:blank?[[0,0],[hold,-1],[hold+blank,1],[2*hold+blank,-1],[cycle,0]]:[[0,0],[hold,1],[cycle,0]]}]};
 });

const forkLevels=[.42,.252,.084,-.084,-.252,-.42];

add('Impossible fork depth layer',[
 P('Trace progress',0,100,1,53,'%'),P('Perspective slant',.15,.50,.01,.35),
 select('Trace from',['Round ends','Block ends','Raw drawing'])
],'N_{\\rm left}=3,\\qquad N_{\\rm right}=2',
 'Trace the impossible fork from either end. The three round tips and the two squared prongs are individually plausible. In the middle, the line that separates one surface from another becomes part of a different surface. The moving trace shows where the local depth reading fails to continue as one solid.',
 ([progress,slant,side])=>{
  const edge=(x:number,index:number):Point=>[x,forkLevels[index]+slant*(x+.71)*.43];
  const strip=(left:number,right:number,upper:number,lower:number,color:string)=>face(
    [edge(left,upper),edge(right,upper),edge(right,lower),edge(left,lower)],color
  );
  const end=.66, transition=.19;
  const physicalEdge=[edge(-.71,2),edge(end,2)];
  const trace=side===1?physicalEdge.slice().reverse():physicalEdge;
  const p=mix(trace[0],trace[1],pct(progress));
  const probe=rail('the depth trace',0,progress,0,100,-.88);
  return {lines:[box(-.88,-.66,.87,.73,paper),
   ...[0,2,4].map(i=>strip(-.71,transition,i,i+1,'#52768e')),
   ...[1,3].map(i=>strip(transition,end,i,i+1,'#52768e')),
   // The same contour lines bound opposite figure/ground regions at each end.
   ...forkLevels.map((_,i)=>L([edge(-.71,i),edge(i===0||i===5?transition:end,i)],pale,1.35)),
   ...[0,2,4].map(i=>face(path(46,u=>[-.71+.062*Math.cos(tau*u),(forkLevels[i]+forkLevels[i+1])/2+.084*Math.sin(tau*u)]),dim,pale,1.25)),
   ...[1,3].flatMap(i=>{
     const a=edge(end,i),b=edge(end,i+1);
     return [face([a,[a[0]+.11,a[1]+.064],[b[0]+.11,b[1]+.064],b],'#273d55',pale,1.35),
      face([edge(transition,i),[transition+.11,edge(transition,i)[1]+.064],[a[0]+.11,a[1]+.064],a],'#86abc3',pale,1.35)];
   }),
   ...(side===2?[]:[L([trace[0],p],side?cyan:gold,3)]),track(probe)],
   dots:[mark(-.84,.81,'Three round tips'),mark(.25,.81,'Two block ends'),...(side===2?[]:[D(...p,4,side?cyan:gold)]),dot(probe)],
   handles:[probe],metrics:[M('Round tips',3),M('Block tips',2),M('Trace position',progress,'%')],
   data:[{label:'Visible tip count by end (0 round, 1 block)',points:[[0,3],[1,2]]},
   {label:'Selected trace y by x',points:trace}]};
 });


add('Sander parallelogram',[
 P('Frame distortion',0,100,1,84,'%'),P('Right diagonal match',.65,1.35,.005,1,'×'),
 select('Evidence',['In frames','Lift out the diagonals','Measure both'])
],'d=\\sqrt{(\\Delta x)^2+(\\Delta y)^2}',
 'Judge the two gold diagonals inside their parallelograms. Adjust the right line if one looks longer, then lift the diagonals from their frames to compare directly. At the equal-length setting the enclosing frames can lead to different apparent lengths even though the measurements agree.',
 ([distortion,match,evidence])=>{
  const u=pct(distortion), length=.65;
  const joint:Point=[-.055,.32], left:Point=[joint[0]-length*.85,joint[1]-length*Math.sqrt(1-.85**2)];
  const right:Point=[joint[0]+length*.85*match,joint[1]-length*Math.sqrt(1-.85**2)*match];
  const wings=(tip:Point,dx:number,dy:number):Point[]=>{
   const midpoint=mix(joint,tip,.5);
   return [joint,[midpoint[0]+dx,midpoint[1]+dy],tip,[midpoint[0]-dx,midpoint[1]-dy]];
  };
  const blue=wings(left,.14+.095*u,-.24-.18*u),plum=wings(right,.10-.085*u,.27-.145*u);
  const probe=rail('the right diagonal length',1,match,.65,1.35,-.84);
  return {lines:[box(-.89,-.60,.89,.72,paper),
   ...(evidence===1?[L([[-.55,.23],[-.55+length,.23]],gold,4),L([[-.55,-.08],[-.55+length*match,-.08]],gold,4),L([[-.55,-.18],[-.55,.33]],dim)]:
    [face(blue,'#354d70','#7aa5c7',2),face(plum,'#654465','#a77fa2',2),L([left,joint,right],gold,4)]),
   ...(evidence===2?[L([[-.55,-.44],[-.55+length,-.44]],cyan,2),L([[-.55,-.54],[-.55+length*match,-.54]],violet,2)]:[]),track(probe)],
   dots:[mark(-.81,.84,'Compare the gold diagonals'),dot(probe)],handles:[probe],
   metrics:evidence===0?[M('Right match setting',match,'×')]:[M('Left diagonal length',length),M('Right diagonal length',length*match),M('Length difference',length*(match-1))],
   data:[{label:'True length by diagonal index',points:[[0,length],[1,length*match]]}]};
 });

add('Craik–O’Brien gradient ramp',[
 P('Sample location',-.85,.85,.005,-.56),P('Edge amplitude',0,95,1,74),P('Gradient half-width',.05,.44,.005,.24),
 select('Evidence',['Gradient card','Two far-field samples','Intensity trace'])
],'I(x)=128-A\\,\\operatorname{sgn}(x)\\max(0,1-|x|/w)',
 'The two ends of the card can look like different grays. Slide the sampling point to either end and compare their readouts. Only the gradient immediately around the central edge differs. The matched swatches and intensity trace reveal the equal far-field levels.',
 ([sample,amplitude,width,reveal])=>{
  const intensity=(x:number)=>128-amplitude*Math.sign(x)*Math.max(0,1-Math.abs(x)/width);
  const probe=handle('the intensity sampler',0,[sample,.035],[-.85,.035],[.85,.035]);
  const bounds=[-.86,...Array.from({length:161},(_,i)=>lerp(-width,width,i/160)),.86];
  const tracePoints:Point[]=bounds.flatMap(x=>x===0?[[0,128+amplitude],[0,128-amplitude]]:[[x,intensity(x)]]);
  return {lines:[...bounds.slice(0,-1).map((x,i)=>box(x,.135,bounds[i+1],.68,gray(intensity((x+bounds[i+1])/2)))),
   L([[sample,.08],[sample,.69]],gold,1.4),track(probe),
   ...(reveal===1?[box(-.56,-.52,-.105,-.21,'#808080'),box(.105,-.52,.56,-.21,'#808080')]:[]),
   ...(reveal===2?[L([[-.86,-.36],[.86,-.36]],dim),L(tracePoints.map(([x,y])=>[x,-.36+(y-128)*.003]),cyan,2)]:[])],
   dots:[mark(-.83,.82,'Same baseline, different edge'),...(reveal===1?[mark(-.54,-.62,'Left sample'),mark(.12,-.62,'Right sample')]:[]),dot(probe)],handles:[probe],
   metrics:[M('Gray at sample',intensity(sample)),M('Far left gray',128),M('Far right gray',128)],
   data:[{label:'Encoded gray by x',points:tracePoints}]};
 });

const bandColor=['#ff3447','#3668ff'];
add('Chromostereopsis',[
 select('Background',['Dark','Light','Neutral gray']),select('Color order',['Red then blue','Blue then red']),
 P('Illustrative pupil offset',-1,1,.01,.47),select('Evidence',['Color stimulus','Stimulus and binocular sketch'],1)
],'\\Delta d_{\\rm sketch}=2k\\,p,\\qquad k>0',
 'Look at the coplanar red and blue shapes with both eyes. Does one color sit in front? Try a different surround and reverse the colors. Transverse chromatic aberration can shift the two colors differently between eyes. The lower diagram is an illustrative signed-disparity model. The strength and direction of the observed illusion vary by viewer and display.',
 ([background,order,offset,reveal])=>{
  const fill=['#0c0c16','#f3ecdb','#60636b'][background], [a,b]=order?[bandColor[1],bandColor[0]]:bandColor;
  const gridX=[-.66,-.22,.22,.66], probe=rail('the illustrative pupil offset',2,offset,-1,1,-.85);
  return {lines:[box(-.85,-.10,.85,.69,fill),
    ...gridX.flatMap((x,i)=>[disk(x,.286,.146,i%2?b:a),disk(x,.286,.093,fill)]),
    ...(reveal?[-.42,.42].flatMap((x,i)=>[L([[x-.24,-.49],[x+.24,-.49]],dim,1),L([[x,-.60],[x,-.41]],dim,1),
     L([[x+offset*.19*(i?1:-1),-.565],[x+offset*.19*(i?1:-1),-.44]],bandColor[0],3),L([[x-offset*.19*(i?1:-1),-.565],[x-offset*.19*(i?1:-1),-.44]],bandColor[1],3)]):[]),
    ...(reveal?[track(probe)]:[])],dots:[mark(-.81,.82,'One display plane'),
    ...(reveal?[mark(-.72,-.28,'Left-eye sketch'),mark(.17,-.28,'Right-eye sketch'),dot(probe)]:[])],handles:reveal?[probe]:[],
    metrics:[M('Physical depth difference',0),...(reveal?[M('Signed red–blue disparity (sketch)',.76*offset)]:[])],
    data:[{label:'Illustrative red-blue disparity by signed pupil offset',points:path(60,u=>{const m=lerp(-1,1,u);return [m,.76*m];})}]};
 });


export function corridorGeometry(depth:number,farHeight:number){
 return {roomWidth:2.9,roomHeight:2.9,depthNear:2,depthFar:11,
   targets:[{x:-.53,z:2.975,height:.85},{x:1.12,z:depth,height:farHeight}]};
}

add('Size constancy corridor',[
 P('Far target distance',4,10,.01,7,'m'),P('Far target height',.35,2.85,.01,2,'m'),
 select('Evidence',['Corridor','Isolated screen sizes','Corridor with height rulers'])
],'h_{\\mathrm{image}}=fH/Z,\\qquad H_{\\rm far}=H_{\\rm near}Z_{\\rm far}/Z_{\\rm near}',
 'Both markers can be made the same height on the screen, yet the one farther down the corridor often looks taller. Drag the far target toward or away from you and adjust its height. Isolate the projected markers to compare their image heights, or turn on the rulers to compare the physical heights.',
 ([depth,farHeight,evidence])=>{
  const {roomWidth,roomHeight,depthNear,depthFar,targets}=corridorGeometry(depth,farHeight);
  const focalLength=1.04;
  const project=([x,y,z]:XYZ):Point=>[focalLength*x/z,.04+focalLength*(y-1.45)/z];
  const wall=(z:number):XYZ[]=>[[-roomWidth/2,0,z],[roomWidth/2,0,z],[roomWidth/2,roomHeight,z],[-roomWidth/2,roomHeight,z]];
  const front=wall(depthNear),far=wall(depthFar);
  const colors=['#3d5163','#292f51','#203549','#303950'];
  const heights=targets.map(({z,height})=>focalLength*height/z);
  const probe=rail('the far target distance',0,depth,4,10,-.83);
  const shapes=targets.flatMap(({x,z,height},i)=>{
   const position=evidence===1?[-.33,.33][i]:project([x,0,z])[0], base=evidence===1?-.32:project([x,0,z])[1];
   const h=heights[i], half=.045, fill=i?coral:cyan;
   return [box(position-half,base,position+half,base+h,fill),L([[position-.08,base],[position+.08,base]],fill,1),
    ...(evidence===2?[L([[position+half+.05,base],[position+half+.05,base+h]],gold,1),
      ...Array.from({length:Math.floor(height/.25)+1},(_,j)=>L([[position+half+.05,base+h*j*.25/height],[position+half+.072,base+h*j*.25/height]],gold,1))]:[])];
  });
  return {lines:[box(-.84,-.68,.84,.80,paper),
   ...(evidence!==1?[face(far.map(project),'#17263b'),
    ...front.map((a,i)=>face([a,front[(i+1)%4],far[(i+1)%4],far[i]].map(project),colors[i],dim)),
    ...[2.5,3,3.5,4.5,5.75,7,8.5,10.2].map(z=>outline(wall(z).map(project),dim)),
    ...[-.9,-.45,0,.45,.9].map(x=>L([project([x,0,depthNear]),project([x,0,depthFar])],dim,1))]:[]),
    ...shapes,track(probe)],
   dots:[mark(-.81,.91,evidence===1?'Projected height comparison':'Screen height and physical depth'),dot(probe)],
   handles:[probe],metrics:[M('Near target height',targets[0].height,'m'),M('Far target height',farHeight,'m'),M('Far / near projected height',heights[1]/heights[0],'×')],
   data:[{label:'Far to near projected height ratio by far target distance (m)',points:path(60,u=>{const z=lerp(4,10,u);return [z,(farHeight/z)/(targets[0].height/targets[0].z)];})}]};
 });

