import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from '../combined/tools';

export const illusionNextPerception:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(illusionNextPerception,name,model(...args));
const slate='#242f46', muted='#70809c', paper='#e6ddce', ink='#192031', coral='#fda68d';
const polygon=(points:Point[],fill:string,color=fill,width=1)=>({...L([...points,points[0]],color,width),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,2,color,label);
const ring=(x:number,y:number,r:number)=>Array.from({length:49},(_,i):Point=>[x+r*Math.cos(i*Math.PI/24),y+r*Math.sin(i*Math.PI/24)]);
const clamp=(n:number,min=0,max=1)=>Math.min(max,Math.max(min,n));
const gray=(n:number)=>{const b=Math.round(clamp(n)*255);return `rgb(${b},${b},${b})`;};

const pose:XYZ[]=[[0,.49,0],[0,.34,0],[.07,.09,.02],[-.03,-.14,0],[-.04,-.69,0],[-.08,-.71,.13],
 [.08,-.24,.34],[.02,-.45,.51],[-.04,-.47,.62],[.23,.32,.14],[.40,.49,.24],[.54,.47,.33],[-.20,.31,-.07],[-.40,.38,-.15],[-.49,.57,-.19]];
const limbs:[number,number,number][]=[[1,2,22],[2,3,24],[3,4,14],[4,5,10],[3,6,17],[6,7,13],[7,8,9],[1,9,13],[9,10,10],[10,11,8],[1,12,13],[12,13,10],[13,14,8]];
add('Spinning dancer cue study',[
 P('Turntable angle',0,360,1,32,'°'),select('Depth cue',['Silhouette','Front-limb highlights','Floor and shadow']),select('Rotation hypothesis',['Clockwise','Counterclockwise'])
],String.raw`x'=x\cos\theta+z\sin\theta,\qquad z'=-x\sin\theta+z\cos\theta`,
 'Press Play or scrub the turntable angle. With the flat silhouette, the same image sequence can represent either rotation if foreground and background depth are exchanged. Reveal a front-limb highlight or the floor cue to test your interpretation. This dancer is a procedural joint model.',
 ([degrees,cue,hypothesis],time)=>{
  const angle=(degrees+time*120)%360;
  const a=angle*rad, direction=hypothesis?-1:1;
  const turned=pose.map(([x,y,z]):XYZ=>[x*Math.cos(a)+z*Math.sin(a),y,direction*(-x*Math.sin(a)+z*Math.cos(a))]);
  const project=([x,y]:XYZ):Point=>[x,y+.09];
  const shadow=(p:XYZ):Point=>[p[0]+.30*p[2]+.08,-.62+.16*p[2]];
  const ordered=cue===1?limbs.slice().sort(([i,j],[k,l])=>turned[i][2]+turned[j][2]-turned[k][2]-turned[l][2]):limbs;
  const rail={label:'turntable angle',parameter:0,at:[-.60+degrees/300,-.83] as Point,min:[-.60,-.83] as Point,max:[.60,-.83] as Point};
  return {lines:[rect(-.86,-.69,1.72,1.52,paper),
    ...(cue===2?[L(ring(0,-.61,.53).map(([x,y]):Point=>[x,-.61+(y+.61)*.25]),muted,1),
      ...limbs.map(([i,j])=>L([shadow(turned[i]),shadow(turned[j])],'#9f97a1',8))]:[]),
    ...ordered.map(([i,j,w])=>L([project(turned[i]),project(turned[j])],cue===1&&(turned[i][2]+turned[j][2])>0?'#5a5572':ink,w)),
    L([rail.min,rail.max],muted,1.5)],
   dots:[D(...project(turned[0]),14,ink),D(...rail.at,5,gold),mark(-.82,.91,'Turntable study')],
   handles:[rail],metrics:[M('Turntable angle',angle,'°'),['Depth assignment',hypothesis?'Counterclockwise':'Clockwise'],M('Extended foot depth',turned[8][2])],
   data:[{label:'Joint depth by index',points:turned.map((p,i)=>[i,p[2]])}]};
 });

add('Reverse-phi sequence',[
 select('Step through sequence',['Frame A','Frame B','Pair + motion readout'],2),P('Displacement',.04,.72,.01,.31),select('Contrast transition',['Polarity reversal','Same polarity'])
],String.raw`E(\delta)=\sum_x C_A(x)C_B(x+\delta)`,
 'Step from frame A to B and compare the contrast marks. In reverse phi, a contrast reversal between nearby positions can make apparent motion point opposite the displacement. The paired display labels the stimulus step and the usual direction bias. Visibility depends on timing and spacing, so this lab uses a manually stepped pair.',
 ([frame,step,same])=>{
  const sign=same?1:-1;
  const band=(x:number,y:number,s:number)=>[
    rect(x-.135,y-.16,.135,.32,gray(.5+.37*s)),rect(x,y-.16,.135,.32,gray(.5-.37*s))
  ];
  const paired=frame===2, yA=paired?.40:.03, yB=paired?-.07:.03;
  const rail={label:'stimulus displacement',parameter:1,at:[step,-.73] as Point,min:[.04,-.73] as Point,max:[.72,-.73] as Point};
  return {lines:[rect(-.86,-.60,1.72,1.29,gray(.5)),...(frame!==1?band(-step/2,yA,1):[]),...(frame!==0?band(step/2,yB,sign):[]),
    ...(paired?[...arrow([.24,-.34],[.59,-.34],gold),...arrow([.41-.175*sign,-.51],[.41+.175*sign,-.51],cyan)]:[]),
    L([rail.min,rail.max],muted)],
   dots:[mark(-.83,.58,paired?'A above · B below':frame?'Frame B':'Frame A',ink),D(...rail.at,5,gold),
    ...(paired?[mark(-.77,-.34,'Physical step',ink),mark(-.77,-.51,'Direction bias',ink)]:[])],
   handles:[rail],metrics:[M('Physical step',step),['Typical apparent direction',same?'Rightward':'Leftward'],M('Matched contrast product',sign)],
   data:[{label:'Signed contrast energy by alignment lag',points:Array.from({length:65},(_,i):Point=>{
    const lag=-.8+i/40;
    const contrast=(x:number)=>x<-.135||x>=.135?0:x<0?1:-1;
    return [lag,Array.from({length:100},(_,j)=>-.55+j*.011).reduce((sum,x)=>sum+contrast(x+step/2)*contrast(x+lag-step/2)*sign*.011,0)];
   })}]};
 });

const searchItems=Array.from({length:42},(_,i)=>({
 x:-.73+(i%7)*.244,y:.48-Math.floor(i/7)*.227,
 amber:(i*13+Math.floor(i/7)*3)%9<4, tilted:(i*5+Math.floor(i/7))%8<3
}));
add('Inattentional search',[
 select('Search task',['Count amber bars','Count tilted bars']),P('Your count',0,42,1,0),select('Display',['Search first','Reveal counted bars and unexpected item']),select('Target location',['Upper right','Lower left','Upper left'])
],String.raw`N_{\mathrm{attended}}=\sum_i\mathbf 1[\mathrm{item}_i\ \mathrm{matches\ task}]`,
 'Pick a task and enter the count before opening the reveal. The first display also contains a shape unrelated to the task. Concentrating on counted objects can make an unexpected object go unnoticed. Switch the shape location for another observer.',
 ([task,guess,reveal,location])=>{
  const picks=searchItems.map(s=>task?s.tilted:s.amber);
  const count=picks.filter(Boolean).length;
  const target:Point[]= [[.82,.72],[-.81,-.78],[-.82,.73]];
  const [x,y]=target[location];
  const star=Array.from({length:10},(_,i):Point=>{const theta=i*Math.PI/5+Math.PI/2,r=i%2?.040:.083;return [x+r*Math.cos(theta),y+r*Math.sin(theta)];});
  return {lines:[rect(-.92,-.90,1.84,1.77,slate),...searchItems.flatMap((s,i)=>[
    ...(reveal&&picks[i]?[L(ring(s.x,s.y,.085),white,1.1)]:[]),
    L([[s.x-(s.tilted?.044:0),s.y-.063],[s.x+(s.tilted?.044:0),s.y+.063]],s.amber?gold:'#78bfc0',7)
   ]),polygon(star,coral),...(reveal?[L(ring(x,y,.11),coral,2)]:[])],
   dots:[mark(-.62,.72,task?'Count the tilted bars':'Count the amber bars')],
   metrics:[M('Your count',guess),...(reveal?[M('Counted bars',count),M('Count difference',guess-count),['Unexpected item','Coral star'] as [string,string]]:[])],
   data:[{label:'Item index and task match (1 = match)',points:picks.map((match,i)=>[i+1,Number(match)])}]};
 });

export function miniatureRoom(depth:number):XYZ[][]{
 return [[[-1,-.65,2],[1,-.65,2],[1,.75,2],[-1,.75,2]],
  [[-.69,-.65,depth],[.69,-.65,depth],[.69,.63,depth],[-.69,.63,depth]]];
}
export const miniatureProject=([x,y,z]:XYZ,eye:number):Point=>[(x-eye)*1.63/z,y*1.63/z];
add('Perspective room miniature',[
 P('Peephole position',-.72,.72,.01,0),P('Rear wall distance',2.8,6,.05,4.75),select('Evidence',['Peephole','Floor grid and size outlines'])
],String.raw`u=f(X-X_e)/Z,\quad v=fY/Z`,
 'Slide the peephole along the cabinet and move the far wall. Looking through the opening, watch floor tiles and two equal-height posts shrink with distance. The floor grid and rotatable cutaway expose the miniature geometry that creates the apparent room.',
 ([eye,depth,evidence])=>{
  const [front,rear]=miniatureRoom(depth).map(v=>v.map(p=>miniatureProject(p,eye)));
  const floorTile=(u:number,v:number):Point=>{
   const z=2+(depth-2)*v, w=1-.31*v;
   return miniatureProject([w*u,-.65,z],eye);
  };
  const rails={label:'peephole position',parameter:0,at:[eye,-.83] as Point,min:[-.72,-.83] as Point,max:[.72,-.83] as Point};
  const posts=[{x:-.16,z:2.3,color:coral},{x:.33,z:depth-.15,color:cyan}];
  return {lines:[polygon(front,'#171e31',muted),polygon([front[2],front[3],rear[3],rear[2]],'#232c47'),
    polygon([front[1],front[2],rear[2],rear[1]],'#354269'),polygon([front[3],front[0],rear[0],rear[3]],'#50607c'),
    polygon(rear,'#7c6ba0'),
    ...Array.from({length:30},(_,i)=>{
      const u=(i%6)/3-1,v=Math.floor(i/6)/5;
      return polygon([floorTile(u,v),floorTile(u+1/3,v),floorTile(u+1/3,v+.2),floorTile(u,v+.2)],(i+Math.floor(i/6))%2?'#6c505d':'#c09488',evidence?paper:undefined);
    }),
    ...posts.map(p=>L([miniatureProject([p.x,-.65,p.z],eye),miniatureProject([p.x,-.19,p.z],eye)],p.color,evidence?6:10)),
    L([rails.min,rails.max],muted)],
   dots:[D(...rails.at,6,gold),mark(-.78,.84,'Cabinet peephole')],
   handles:[rails],metrics:[M('Rear wall distance',depth),M('Both posts',.46),M('Near-to-far image height ratio',(depth-.15)/2.3,'×')],
   data:[{label:'Projected height by post distance',points:posts.map(p=>[p.z,.46*1.63/p.z])}]};
 });

add('Orbison grid warping',[
 P('Background strength',0,1,.01,.73),P('Square rotation',-32,32,1,0,'°'),select('Evidence',['Grid context','Square alone','Corner rulers'])
],String.raw`\lVert R_\theta(p_i-p_{i+1})\rVert=2a`,
 'Rotate the square over a field of concentric circles and adjust the field strength. The circles can make straight edges appear bowed. Hide the circles or reveal the diagonals to test the impression against the same rigid square.',
 ([contrast,degrees,evidence])=>{
  const a=degrees*rad;
  const corners:Point[]=[[-.405,-.405],[.405,-.405],[.405,.405],[-.405,.405]].map(([x,y]):Point=>[
   x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]);
  return {lines:[rect(-.89,-.84,1.78,1.68,paper),
    ...(evidence===1?[]:Array.from({length:12},(_,i)=>L(ring(-.08,.05,.055+i*.064),gray(.86-.62*contrast),1.3))),
    ...(evidence===2?[L([corners[0],corners[2]],muted),L([corners[1],corners[3]],muted)]:[]),
    L([...corners,corners[0]],'#922e34',3.6)],
   dots:evidence===2?corners.map(p=>D(...p,4,'#812434')):[],
   metrics:[M('Each edge length',.81),M('All corner angles',90,'°'),M('Square rotation',degrees,'°')],
   data:[{label:'Square corner coordinates',points:[...corners,corners[0]]}]};
 });

add('Adelson snake illusion',[
 select('Context',['Snake','Anti-snake','Isolated targets']),P('Equal diamond level',.3,.7,.01,.49),select('Matching probe',['Off','Join equal diamonds'])
],String.raw`V_{\mathrm{upper}}-V_{\mathrm{lower}}=0`,
 'Compare the two gray diamonds. In the snake context the staggered bands suggest a lighting or transparency boundary and can make the identical diamonds appear different. Rearrange the bands in the anti-snake, keeping the immediate target surrounds, or join the equal targets to compare their values.',
 ([mode,level,bridge])=>{
  const centers=[.27,-.27],target=gray(level);
  const diamonds=centers.map(y=>polygon([[-.69,y],[-.49,y+.15],[-.29,y],[-.49,y-.15]],target));
  const bands=centers.flatMap((y,i)=>{
   const left=i?.76:.28, right=i?.28:.76;
   const shift=mode===1?(i?.19:-.19):(i?-.19:.19);
   const outer:Point[]=[[-.14,y+.23],[.14,y+.23],[.51,y+shift+.23],[.84,y+shift+.23],
    [.84,y+shift-.23],[.51,y+shift-.23],[.14,y-.23],[-.14,y-.23]];
   return [rect(-.84,y-.23,.7,.46,gray(left)),polygon(outer,gray(right)),
     L([[-.14,y+.23],[.14,y+.23],[.51,y+shift+.23],[.84,y+shift+.23]],gray(left),7),
     L([[-.14,y-.23],[.14,y-.23],[.51,y+shift-.23],[.84,y+shift-.23]],gray(left),7)];
  });
  return {lines:[rect(-.91,-.83,1.82,1.66,gray(.48)),...(mode===2?[]:bands),...diamonds,
    ...(bridge?[L([[-.49,centers[0]],[-.49,centers[1]]],target,16)]:[])],
   dots:[mark(-.84,.72,['Snake context','Rearranged bands','Isolated targets'][mode])],
   metrics:[M('Upper diamond channel',Math.round(level*255)),M('Lower diamond channel',Math.round(level*255)),M('Target difference',0)],
   data:[{label:'Target luminance code by center position',points:centers.map(y=>[y,Math.round(level*255)])}]};
 });

const encode=(n:number)=>Math.round(255*(n<=.0031308?12.92*n:1.055*n**(1/2.4)-.055));
function opponentColor(a:number,b:number){
 const r=clamp(.5+a+b/2),g=clamp(.5-a+b/2),blue=clamp(.5-b);
 return `rgb(${encode(r)},${encode(g)},${encode(blue)})`;
}
add('Color opponent axes',[
 P('Red–green coordinate',-.30,.30,.01,.16),P('Blue–yellow coordinate',-.38,.38,.01,-.12),select('Sampling',['One swatch','Opposite pair'])
],String.raw`(R,G,B)=(.5+a+b/2,\ .5-a+b/2,\ .5-b)`,
 'Move along two signed color axes and compare a swatch with its opposite. Opponent coding represents a balance between paired responses. The color field is an illustrative display-RGB model. It clips values at the screen gamut and does not model an individual observer’s cone responses.',
 ([a,b,pair])=>{
  const x=(value:number)=>-.37+value*1.66, y=(value:number)=>value*1.54;
  const handle={label:'red–green coordinate',parameter:0,at:[x(a),-.70] as Point,min:[x(-.3),-.70] as Point,max:[x(.3),-.70] as Point};
  const vertical={label:'blue–yellow coordinate',parameter:1,at:[.21,y(b)] as Point,min:[.21,y(-.38)] as Point,max:[.21,y(.38)] as Point};
  return {lines:[...Array.from({length:225},(_,i)=>{
    const col=i%15,row=Math.floor(i/15),u=-.3+.6*col/15,v=-.38+.76*row/15;
    return rect(x(u),y(v),.6*1.66/15+.002,.76*1.54/15+.002,opponentColor(u+.02,v+.025));
   }),L([[x(-.30),0],[x(.30),0]],ink,1),L([[x(0),y(-.38)],[x(0),y(.38)]],ink,1),
    L(ring(x(a),y(b),.045),white,2.4),rect(.37,.04,.46,.49,opponentColor(a,b)),
    ...(pair?[rect(.37,-.55,.46,.49,opponentColor(-a,-b))]:[]),
    L([handle.min,handle.max],muted),L([vertical.min,vertical.max],muted)],
   dots:[D(...handle.at,5,gold),D(...vertical.at,5,cyan),mark(-.86,.71,'Opponent color field'),mark(.39,.65,'Selected')],
   handles:[handle,vertical],metrics:[M('Red–green coordinate',a),M('Blue–yellow coordinate',b),['Display color',opponentColor(a,b)]],
   data:[{label:'Opponent coordinates (red–green, blue–yellow)',points:pair?[[a,b],[-a,-b]]:[[a,b]]}]};
 });

add('Binocular rivalry concept',[
 P('Left-eye contrast',.05,.95,.01,.66),P('Right-eye contrast',.05,.95,.01,.66),
 select('Right-eye input',['Crossed gratings','Matching gratings']),select('Percept preview',['Show eye inputs','Left dominates','Mixed patches','Right dominates'],2)
],String.raw`C=(L_{\max}-L_{\min})/(L_{\max}+L_{\min})`,
 'Compare the two eye inputs and their contrast. Matching images can fuse. With different images presented separately to the eyes at the same location, perception can alternate or mix in patches. Select a possible percept to preview it. The side-by-side display is a schematic and requires separate-eye presentation to test actual rivalry.',
 ([left,right,matching,preview])=>{
  const leftAngle=Math.PI/4, rightAngle=matching?leftAngle:-leftAngle;
  const patch=(x:number,y:number,r:number,sample:(u:number,v:number)=>[number,number])=>{
   const n=24, cell=2*r/n;
   return Array.from({length:n*n},(_,i)=>{
    const col=i%n,row=Math.floor(i/n),u=(col+.5)/n*2-1,v=(row+.5)/n*2-1;
    if(u*u+v*v>1)return null;
    const [c,angle]=sample(u,v),carrier=u*Math.cos(angle)+v*Math.sin(angle);
    const b=encode(.5+.5*c*Math.sin(carrier*3.6*Math.PI));
    return rect(x-r+col*cell,y-r+row*cell,cell+.001,cell+.001,`rgb(${b},${b},${b})`);
   }).filter(p=>p!==null);
  };
  const possiblePercept=(u:number,v:number):[number,number]=>{
   if(matching)return [(left+right)/2,leftAngle];
   const useLeft=preview===1||(preview===2&&u+.34*Math.sin(v*5)<0);
   return useLeft?[left,leftAngle]:[right,rightAngle];
  };
  return {lines:[rect(-.90,-.85,1.80,1.68,slate),
    ...patch(-.49,.34,.24,()=>[left,leftAngle]),...patch(.49,.34,.24,()=>[right,rightAngle]),
    L([[-.49,.08],[0,-.26],[.49,.08]],muted,1.5),
    ...(preview===0?[]:patch(0,-.49,.22,possiblePercept))],
   dots:[mark(-.73,.66,'Left eye',cyan),mark(.25,.66,'Right eye',violet),mark(-.43,-.92,'Percept preview',gold)],
   metrics:[M('Left contrast',left),M('Right contrast',right),M('Orientation difference',matching?0:90,'°')],
   data:[{label:'Eye (0 = left, 1 = right) and contrast',points:[[0,left],[1,right]]}]};
 });
