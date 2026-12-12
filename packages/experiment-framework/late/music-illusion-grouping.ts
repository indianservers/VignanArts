import {D,L,M,P,S,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point} from '../combined/tools';
import {forcedPerspective,parallaxLandmarks,staircaseNodes,staircaseProject,viewAngle} from './music-illusion-spatial';

export const illusionStudioGrouping:Bank={};
const dim='#586585', pale='#efdfb9', dark='#1f2942', field='#121a2d';
const tau=2*Math.PI;
const add=(name:string,...args:Parameters<typeof model>)=>lab(illusionStudioGrouping,name,model(...args));
const wheel=(x:number,y:number,r:number,n=64):Point[]=>Array.from({length:n+1},(_,i)=>[x+r*Math.cos(tau*i/n),y+r*Math.sin(tau*i/n)]);
const path=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,2.5,color,label);
const polygon=(points:Point[],fill:string,line=fill,width=1)=>({...L([...points,points[0]],line,width),fill});
const rect=(x1:number,y1:number,x2:number,y2:number,fill:string)=>polygon([[x1,y1],[x2,y1],[x2,y2],[x1,y2]],fill);
const xRail=(value:number,min:number,max:number,y=-.86):Point=>[-.78+1.56*(value-min)/(max-min),y];
const handle=(label:string,parameter:number,value:number,min:number,max:number,y=-.86)=>({label,parameter,at:xRail(value,min,max,y),min:xRail(min,min,max,y),max:xRail(max,min,max,y)});
const smooth=(vertices:Point[],steps=9)=>{
 const output:Point[]=[];
 for(let i=0;i<vertices.length-1;i++){
  const p=vertices[Math.max(0,i-1)], q=vertices[i],r=vertices[i+1],s=vertices[Math.min(vertices.length-1,i+2)];
  for(let j=0;j<steps;j++){
   const t=j/steps,t2=t*t,t3=t2*t;
   const at=(axis:0|1)=>.5*((2*q[axis])+(-p[axis]+r[axis])*t+(2*p[axis]-5*q[axis]+4*r[axis]-s[axis])*t2+(-p[axis]+3*q[axis]-3*r[axis]+s[axis])*t3);
   output.push([at(0),at(1)]);
  }
 }
 return [...output,vertices.at(-1)!];
};

add('Motion parallax layers',[
 P('Observer position',-1.2,1.2,.01,.48,'m'),P('Reference position',-1.2,1.2,.01,-.48,'m'),select('Sightline to highlight',parallaxLandmarks.map(x=>x.name))
],String.raw`\theta=\arctan[(x-x_{\mathrm{eye}})/z]`,
 'Slide the observer sideways. Nearby landmarks sweep through a larger viewing angle than more distant landmarks. The top view shows sightlines and the strip compares the two viewpoints. The 3D diagram exposes the depth behind those different shifts.',
 ([eye,reference,selected])=>{
  const sight=(x:number,z:number):Point=>[.42*x,-.13+.10*z];
  const origin=sight(eye,0),other=sight(reference,0);
  const angleX=(a:number)=>a*1.28;
  const changes=parallaxLandmarks.map(({point:[x,,z]})=>(viewAngle(eye,x,z)-viewAngle(reference,x,z))/rad);
  return {lines:[L([sight(-1.28,0),sight(1.28,0)],dim,2),L([[-.82,-.42],[.82,-.42]],dim),L([[-.82,-.62],[.82,-.62]],dim),
   ...parallaxLandmarks.flatMap(({point:[x,,z],color},i)=>{
    const aim=sight(x,z),a=angleX(viewAngle(eye,x,z)),b=angleX(viewAngle(reference,x,z));
    return [L([other,aim],dim,1),L([origin,aim],color,i===selected?3:1.5),L([[b,-.62],[a,-.42]],color,i===selected?3:1)];
   })],
   dots:[D(...origin,6,gold),D(...other,4,dim),mark(-.83,.73,'Sightlines from above'),mark(-.84,-.35,'Observer view',gold),mark(-.84,-.71,'Reference view',pale),
    ...parallaxLandmarks.flatMap(({point:[x,,z],name,color})=>[D(...sight(x,z),5,color,name),D(angleX(viewAngle(eye,x,z)),-.42,5,color),D(angleX(viewAngle(reference,x,z)),-.62,4,color)])],
   handles:[{label:'the observer',parameter:0,at:origin,min:sight(-1.2,0),max:sight(1.2,0)}],
   metrics:parallaxLandmarks.map((p,i)=>M(p.name+' angular shift',changes[i],'°')),
   data:[{label:'Angular shift (degrees) by scene depth (m)',points:parallaxLandmarks.map((p,i)=>[p.point[2],changes[i]])}]};
 });

const faceWidth=[
 [.47,.76],[.40,.69],[.38,.55],[.39,.41],[.35,.34],[.33,.27],[.27,.20],
 [.22,.10],[.26,.05],[.30,.02],[.27,-.02],[.27,-.07],[.31,-.11],[.27,-.15],
 [.32,-.21],[.33,-.28],[.40,-.34],[.44,-.46],[.48,-.63],[.52,-.70]
] as Point[];
add('Rubin vase',[
 P('Profile spacing',.7,1.18,.01,1,'×'),select('Figure cue',['Ambiguous','Vase contour','Face contours']),select('Contrast polarity',['Light vase','Dark vase'])
],String.raw`x_{\mathrm{left}}(y)=-x_{\mathrm{right}}(y)`,
 'Look for a vase in the center and two profiles on its sides. Both interpretations use the same border. Swap its tonal polarity or add a cue showing which side owns the contour. The outline stays identical when the interpretation cue changes.',
 ([spacing,cue,polarity])=>{
  const left=smooth(faceWidth.map(([x,y])=>[-x*spacing,y])),right=left.map(([x,y]):Point=>[-x,y]);
  const sheet=polarity?pale:dark, ink=polarity?dark:pale;
  const base=polygon([...left,...right.slice().reverse()],ink);
  const motif=cue===1?[L([...left,...right.slice().reverse(),left[0]],gold,2.6)]:
   cue===2?[L(left,cyan,2.6),L(right,cyan,2.6)]:[];
  const probe=handle('the profile-spacing handle',0,spacing,.7,1.18,-.9);
  return {lines:[rect(-.85,-.72,.85,.78,sheet),base,...motif,L([probe.min,probe.max],dim)],
   dots:[D(...probe.at,4,gold)],handles:[probe],
   metrics:[['Contour cue',['Ambiguous','Vase','Two profiles'][cue]],M('Tip-to-tip gap',.44*spacing)],
   data:[{label:'Left contour x by y',points:left.map(([x,y])=>[y,x])},{label:'Right contour x by y',points:right.map(([x,y])=>[y,x])}]};
 });

add('Beta movement',[
 P('Position separation',.35,1.4,.01,.82),P('Blank between exposures',80,420,10,120,'ms'),P('Time probe',0,100,1,18,'%'),
 select('Evidence overlay',['Stimulus only','Both exposed positions'])
],String.raw`x(t)\in\{x_A,x_B\}\quad\text{during the two exposures}`,
 'Scrub a sequence of two short exposures separated by a blank frame. Each disk appears at a fixed location. The visual system can interpret the succession as one moving object. The evidence overlay shows the two positions without drawing a physical motion path.',
 ([distance,gap,at,reveal],time)=>{
  const ms=180+gap+180+230,clock=(at*ms/100+time*1000)%ms;
  const starts=[0,180+gap],left=-distance/2,right=distance/2;
  const live=clock<180?0:clock>=starts[1]&&clock<starts[1]+180?1:-1;
  const x=(t:number)=>-.78+1.56*t/ms,probe=handle('the exposure timeline',2,at,0,100,-.84);
  return {lines:[rect(-.85,-.35,.85,.66,'#222b43'),L([probe.min,probe.max],dim),
   ...starts.map((t,i)=>rect(x(t),-.64,x(t+180),-.53,i?cyan:violet)),
   ...(reveal?[L(wheel(left,.18,.092),violet),L(wheel(right,.18,.092),cyan)]:[])],
   dots:[...(live<0?[]:[D(live?right:left,.18,13,'#99abc6')]),D(...probe.at,5,gold),D(x(clock),-.585,4,white),
    mark(-.79,.81,'Two exposures, no intermediate disk'),mark(-.77,-.46,'A',violet),mark(x(starts[1]),-.46,'B',cyan)],
   handles:[probe],metrics:[['Visible frame',live<0?'Blank':live?'B':'A'],M('Blank interval',gap,'ms'),M('Exposure onset separation',180+gap,'ms')],
   data:[{label:'Exposed position by onset time (ms)',points:[[0,left],[starts[1],right]]}]};
 });

add('Gestalt similarity',[
 select('Grouping cues',['Color rows and shape columns','Color and shape rows','Color only','Shape only']),P('Color contrast',0,100,1,80,'%'),
 select('Trace a grouping',['No tracing','Trace rows','Trace columns'])
],String.raw`\mathcal{G}_{\rm color}\ \text{and}\ \mathcal{G}_{\rm shape}`,
 'Compare rows of matching color with columns of matching shape on an evenly spaced board. Align the cues and then reduce color contrast to isolate shape similarity. The optional trace shows the indicated grouping without moving any tile center.',
 ([mode,contrast,trace])=>{
  const color=(row:number)=>mode===3?'#9ca6c6':row%2?'hsl(315 '+contrast+'% 65%)':'hsl(185 '+contrast+'% 65%)';
  const pos=(row:number,column:number):Point=>[-.675+.27*column,.59-.27*row];
  const probe=handle('the color contrast',1,contrast,0,100,-.85);
  return {lines:[...Array.from({length:30},(_,i)=>{
   const row=Math.floor(i/6),col=i%6,[x,y]=pos(row,col);
   const size=.072,shape=mode===1?row%2:mode===2?0:col%2;
   return polygon(shape?[[x-size,y-size],[x+size,y-size],[x+size,y+size],[x-size,y+size]]:wheel(x,y,size,32),color(row));
  }),...Array.from({length:trace===1?5:trace===2?6:0},(_,i)=>trace===1?L([pos(i,0),pos(i,5)],'#ffffff69',1):L([pos(0,i),pos(4,i)],'#ffffff69',1)),L([probe.min,probe.max],dim)],
   dots:[D(...probe.at,5,gold),mark(-.77,-.69,'Color contrast',gold)],handles:[probe],
   metrics:[M('Tile spacing, both axes',.27),['Cue arrangement',['Competing rows and columns','Reinforcing rows','Color rows','Shape columns'][mode]]],
   data:[{label:'Tile positions, same for every cue preset',points:Array.from({length:30},(_,i)=>pos(Math.floor(i/6),i%6))}]};
 });

add('Penrose staircase model',[
 P('Turn from alignment',-32,32,.5,0,'°'),P('Treads per side',3,8,1,5),select('Endpoint marks',['Hide seam marks','Mark the ends'])
],String.raw`\mathcal P(\mathbf p_N)=\mathcal P(\mathbf p_0)\quad\text{at the privileged angle}`,
 'Turn a staircase away from its privileged viewpoint. At alignment the first and last ends project to the same place even though their measured heights differ. In 3D you can orbit around the same construction to see where the flight fails to close.',
 ([turn,count,show])=>{
  const vertices=staircaseNodes(count),projected=vertices.map(p=>staircaseProject(p,turn));
  const end=projected.at(-1)!;
  const gap=Math.hypot(end[0]-projected[0][0],end[1]-projected[0][1]);
  const probe=handle('the viewing-angle control',0,turn,-32,32);
  const lines=projected.slice(0,-1).flatMap((start,i)=>{
   const next=projected[i+1],flat=staircaseProject([vertices[i+1][0],vertices[i][1],vertices[i+1][2]],turn);
   const dx=flat[0]-start[0],dy=flat[1]-start[1],len=Math.hypot(dx,dy)||1;
   const sx=-dy/len*.055,sy=dx/len*.055;
   return [polygon([[start[0]+sx,start[1]+sy],[flat[0]+sx,flat[1]+sy],[flat[0]-sx,flat[1]-sy],[start[0]-sx,start[1]-sy]],i%2?'#847bbc':'#9da9d9','#2b3857'),
    L([flat,next],i%2?cyan:pale,2.4)];
  });
  return {lines:[...lines,L([probe.min,probe.max],dim),...(show?[L([projected[0],end],gold,2)]:[])],
   dots:[D(...probe.at,5,gold),mark(-.77,.77,'Viewing alignment'),...(show?[D(...end,6,gold),D(...projected[0],3,cyan)]:[])],
   handles:[probe],metrics:[M('Projected end gap',gap),M('Physical height gained',.84),M('Treads',4*count)],
   data:[{label:'World tread height by step',points:vertices.map((p,i)=>[i,p[1]])}]};
 });

add('Hering radial distortion',[
 P('Physical bow',-.22,.22,.005,0),P('Ray density',9,29,2,19),select('Alignment cues',['Radial field','Grid only','Radial field and straightedge'])
],String.raw`x_{\pm}(y)=\pm[d+b(1-(y/h)^2)]`,
 'Adjust the test lines until they appear straight against a radial fan. Then remove the fan or reveal the straightedges and compare the physical curve. When bow is zero the separation is constant. The readout measures the drawn curves rather than reporting how strongly an observer sees the effect.',
 ([bow,count,reveal])=>{
  const trace=(sign:number)=>path(72,u=>{
   const y=(2*u-1)*.66;
   return [sign*(.28+bow*(1-(y/.66)**2)),y];
  });
  const probe=handle('the bow control',0,bow,-.22,.22);
  return {lines:[rect(-.86,-.73,.86,.73,'#ebdfc8'),...(reveal===1?[]:Array.from({length:count},(_,i)=>{
   const a=Math.PI*i/(count-1),p:Point=[.83*Math.cos(a),.69*Math.sin(a)];
   return L([[-p[0],-p[1]],p],'#a59588',1);
  })),L(trace(-1),'#ad374a',3),L(trace(1),'#ad374a',3),
   ...(reveal===2?[-.28,.28].map(x=>L([[x,-.70],[x,.70]],'#2c5477',1)):[]),L([probe.min,probe.max],dim)],
   dots:[D(...probe.at,5,gold),mark(-.78,.83,'Tune the physical bow',pale)],handles:[probe],
   metrics:[M('Center separation',2*(.28+bow)),M('End separation',.56)],
   data:[S('Separation by vertical test position',.66,y=>2*(.28+bow*(1-(y/.66)**2)),-.66)]};
 });

add('White effect',[
 P('Striping cycles',5,12,1,8),P('Gray test tone',80,185,1,130,'sRGB'),P('Patch length',.16,.59,.01,.36),
 select('Compare test strips',['Embedded in grating','Isolated on middle gray'])
],String.raw`R_A=G_A=B_A=R_B=G_B=B_B=v`,
 'Compare two identical gray strips placed in opposite phases of a black-and-white grating. Then isolate the strips on the same ground. The test pixels stay identical while the surrounding stripe phase changes. The length control changes how much of the border touches each kind of stripe.',
 ([cycles,tone,length,isolate])=>{
  const start=-.82,span=1.64,count=2*cycles,w=span/count;
  const gray='rgb('+tone+' '+tone+' '+tone+')';
  const colA=Math.max(2,2*Math.floor(count*.17)),colB=Math.min(count-3,2*Math.floor(count*.33)+1);
  const a=start+colA*w,b=start+colB*w;
  const probe=handle('the patch-length control',2,length,.16,.59);
  return {lines:[rect(start,-.66,.82,.66,'#9b9ba2'),...(!isolate?Array.from({length:count},(_,i)=>rect(start+i*w,-.66,start+(i+1)*w,.66,i%2?'#f1efe8':'#252831')):[]),
   rect(a,.28-length/2,a+w,.28+length/2,gray),rect(b,-.28-length/2,b+w,-.28+length/2,gray),L([probe.min,probe.max],dim)],
   dots:[mark(a,.77,'Strip A',cyan),mark(b,-.75,'Strip B',gold),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Gray code, strip A',tone),M('Gray code, strip B',tone),M('Physical difference',0)],
   data:[{label:'Encoded gray value by test strip',points:[[1,tone],[2,tone]]}]};
 });

const bezoldFills=['#bd675b','#5c9b83','#7b92b7'];
const threadColors=[['#f2eacb','#352d42'],['#f6a066','#355f7a'],['#88c6bd','#673d5a']];
add('Bezold effect',[
 P('Thread density',4,12,1,8),select('Thread palette',['Ivory and plum','Amber and teal','Mint and wine']),select('Base yarn',bezoldFills),
 select('Base isolation',['Both weaves','Isolate base yarn'])
],String.raw`\mathrm{RGB}_{\rm base,A}=\mathrm{RGB}_{\rm base,B}`,
 'Compare two woven patterns made with the same base color and a swapped fine thread color. Change the weave density and then remove the accent threads to inspect the base. The scene demonstrates how interleaved details can shift the appearance of the whole pattern.',
 ([count,palette,base,isolate])=>{
  const fieldColor=bezoldFills[base],probe=handle('the weave density',0,count,4,12,-.85);
  const weave=(i:number)=>{
   const x=-.85+i*.89,y=-.57,w=.81,h=1.14;
   const color=threadColors[palette][i],wid=w/count;
   return [rect(x,y,x+w,y+h,fieldColor),...(!isolate?Array.from({length:count},(_,j)=>Array.from({length:count},(_,k)=>{
    const off=(k%2)*wid*.25,left=x+j*wid+wid*.08+off,bottom=y+(k+.34)*h/count;
    return rect(left,bottom,Math.min(x+w,left+wid*.49),bottom+h/count*.21,color);
   })).flat():[])];
  };
  return {lines:[...weave(0),...weave(1),L([probe.min,probe.max],dim)],dots:[mark(-.83,.71,'Weave A',pale),mark(.04,.71,'Weave B',pale),D(...probe.at,5,gold)],
   handles:[probe],metrics:[['Base color, both fields',fieldColor],M('Threads per row',count)],
   data:[{label:'Shared base RGB by channel',points:[0,1,2].map(c=>[c,parseInt(fieldColor.slice(1+2*c,3+2*c),16)])}]};
 });

add('Forced perspective room',[
 P('Far figure depth',3.3,7.5,.05,5.1,'m'),P('Far figure height',.75,3,.01,1.9,'m'),P('Viewing offset',-.82,.82,.01,0,'m')
],String.raw`h_{\rm image}=f h/z`,
 'Move the far figure deeper into the room and tune its height until both figures have the same projected height. The top view shows their real positions. Orbit the 3D room to see the figures from outside the forced viewpoint. This model uses a fixed pinhole projection axis.',
 ([depth,height,eye])=>{
  const {near,far,nearImage,farImage}=forcedPerspective(depth,height,eye);
  const at=(x:number,z:number):Point=>[-.46+x*.119,-.56+z*.15];
  const eyePoint=at(eye,0),room:Point[]=[at(-2.8,0),at(3.05,0),at(3.05,8),at(-2.8,8)];
  const screen=(x:number)=>.46+.48*x;
  const silhouette=(x:number,bottom:number,h:number,c:string)=>{
   const px=screen(x),py=.06+bottom*1.23, hScaled=h*1.23;
   const body=(u:number)=>py+hScaled*u;
   return [polygon(wheel(px,body(.87),.13*hScaled,28),c),
    L([[px,body(.76)],[px,body(.36)]],c,4),
    L([[px-.14*hScaled,body(.44)],[px,body(.69)],[px+.14*hScaled,body(.44)]],c,2),
    L([[px-.12*hScaled,py],[px,body(.38)],[px+.12*hScaled,py]],c,2),
    L([[px-.065,py],[px+.065,py]],c,1)];
  };
  const probe=handle('the far-depth control',0,depth,3.3,7.5);
  return {lines:[polygon(room,'#273048',dim),
   ...[2,4,6].map(z=>L([at(-2.8,z),at(3.05,z)],dim,1)),
   L([eyePoint,at(near.x,near.z)],cyan,2),L([eyePoint,at(far.x,far.z)],gold,2),
   rect(.06,-.53,.89,.68,field),L([[.11,.06],[.86,.06]],dim),
   ...silhouette(nearImage.x,nearImage.bottom,nearImage.height,cyan),...silhouette(farImage.x,farImage.bottom,farImage.height,gold),L([probe.min,probe.max],dim)],
   dots:[D(...eyePoint,5,pale),D(...at(near.x,near.z),6,cyan,'Near'),D(...at(far.x,far.z),7,gold,'Far'),
    mark(-.85,.78,'Room plan'),mark(.10,.79,'Pinhole image'),D(...probe.at,5,gold)],
   handles:[probe],metrics:[M('Far to near image height',farImage.height/nearImage.height,'×'),M('Far to near physical height',height/near.height,'×')],
   data:[S('Far projected image height at selected physical height',7.5,z=>height/z,3.3)]};
 });

const animalOutline:Point[]=[
 [-.75,.27],[-.56,.40],[-.24,.32],[.02,.36],[.30,.36],[.45,.27],[.46,.16],[.56,.07],
 [.59,-.01],[.53,-.06],[.49,-.08],[.56,-.13],[.49,-.20],[.47,-.29],[.52,-.39],
 [.36,-.43],[.10,-.38],[-.09,-.26],[-.22,-.07],[-.51,-.07],[-.76,.015],[-.82,.089],[-.55,.10],[-.34,.14],[-.74,.16],[-.80,.19],[-.75,.27]
];
add('Duck–rabbit contour',[
 P('Contour orientation',-35,35,.5,0,'°'),select('Reading cue',['No cue','Duck cue','Rabbit cue']),P('Contour contrast',30,100,1,93,'%')
],String.raw`\mathbf q=R(\theta)\,\mathbf p`,
 'Inspect the same animal outline as a duck looking left or a rabbit looking right. The long forms on the left can serve as a bill or as ears. Toggle a cue for where to look, then return to the plain outline. The cue leaves the animal’s contour and eye coordinates unchanged.',
 ([degrees,mode,contrast])=>{
  const a=degrees*rad,c=Math.cos(a),s=Math.sin(a),rotate=([x,y]:Point):Point=>[x*c-y*s,x*s+y*c];
  const outline=smooth(animalOutline).map(rotate);
  const eye=rotate([.11,.18]),color='hsl(34 23% '+(40-contrast*.33)+'%)';
  const probe=handle('the orientation control',0,degrees,-35,35);
  const eyebrow=mode===1?rotate([-.56,.24]):rotate([-.44,.33]);
  return {lines:[rect(-.87,-.68,.87,.68,'#e9dbb9'),polygon(outline,'#c5af89',color,2.7),L([probe.min,probe.max],dim),
   ...(mode?[L([eyebrow,[-.47,.72]],mode===1?'#a04b40':cyan,1.8)]:[])],
   dots:[D(...eye,6,color),D(...probe.at,5,gold),...(mode?[mark(-.49,.76,mode===1?'Bill cue':'Ear cue',pale)]:[])],
   handles:[probe],metrics:[['Cue',['None','Duck','Rabbit'][mode]],M('Contour rotation',degrees,'°')],
   data:[{label:'Animal silhouette coordinates with selected orientation',points:outline}]};
 });

const driftOrder=[['#282828','#686868','#e5e5e5','#acacac'],['#282828','#acacac','#e5e5e5','#686868'],['#282828','#888888','#e5e5e5','#888888']];
add('Peripheral drift',[
 P('Repeated sectors per disc',8,18,2,12),select('Luminance order',['Asymmetric forward','Asymmetric reversed','Symmetric control']),
 P('Disc spacing',.48,.70,.01,.55)
],String.raw`\Delta\theta_{\rm physical}=0`,
 'Look at the center dot, then inspect the discs to either side. The luminance order can create apparent peripheral motion in an entirely static image. Reverse the order or compare it with a symmetric sequence. The diagram measures the stimulus. The apparent direction and strength can differ among observers.',
 ([segments,order,gap])=>{
  const disks=[[-gap,.24],[gap,.24],[0,-.38]],r=.25;
  const probe=handle('the disc-spacing control',2,gap,.48,.70,-.89);
  const tiles=disks.flatMap(([x,y],index)=>Array.from({length:segments*4},(_,i)=>{
   const inner=.091, sign=index===1?-1:1;
   const a=sign*tau*i/(segments*4), b=sign*tau*(i+1.025)/(segments*4);
   const points=(radius:number)=>path(3,u=>[x+radius*Math.cos(a+(b-a)*u),y+radius*Math.sin(a+(b-a)*u)]);
   return polygon([...points(r),...points(inner).reverse()],driftOrder[order][i%4]);
  }));
  return {lines:[rect(-.91,-.72,.91,.73,'#767785'),...tiles,L([probe.min,probe.max],dim)],
   dots:[D(0,.26,5,gold),D(...probe.at,5,gold),mark(-.81,.81,'Look at the center dot first')],
   handles:[probe],metrics:[M('Physical angular speed',0,'°/s'),M('Tone sectors per disc',segments*4)],
   data:[{label:'Encoded luminance order, converted to gray code',
    points:driftOrder[order].map((hex,i)=>[i,parseInt(hex.slice(1,3),16)])}]};
 });

const rand=(i:number)=>{const x=Math.sin(i*127.1+17.31)*43758.5453;return x-Math.floor(x);};
const wrap=(x:number,range:number)=>x-range*Math.floor(x/range);
add('Common fate grouping',[
 P('Coherent dots',0,100,1,64,'%'),P('Coherent direction',-180,180,1,24,'°'),
 P('Time probe',0,3,.01,1,'s'),select('Vector evidence',['Hide vectors','Show motion directions'])
],String.raw`\mathbf v_i=v(\cos\theta_i,\sin\theta_i)`,
 'Advance the dot field and look for a group moving together without a boundary or shared color. Change how many dots share the same velocity, then reveal the arrows. The readout reports the assigned motion, while the visible grouping depends on the observer.',
 ([fraction,angle,clock,reveal],time)=>{
  const n=56,coherent=Math.round(n*fraction/100),t=clock+time*.36;
  const probe=handle('the motion probe',2,clock,0,3);
  const dots=Array.from({length:n},(_,i)=>{
   const a=i<coherent?angle*rad:tau*rand(i+970);
   const pos:Point=[-.83+wrap(rand(i+2)*1.66+t*.29*Math.cos(a),1.66),-.64+wrap(rand(i+800)*1.28+t*.29*Math.sin(a),1.28)];
   return {a,pos,same:i<coherent};
  });
  const mean=Math.hypot(dots.reduce((sum,d)=>sum+Math.cos(d.a),0),dots.reduce((sum,d)=>sum+Math.sin(d.a),0))/n;
  return {lines:[rect(-.86,-.67,.86,.67,field),L([probe.min,probe.max],dim),...(!reveal?[]:dots.flatMap(({a,pos,same})=>arrow(pos,[pos[0]+.085*Math.cos(a),pos[1]+.085*Math.sin(a)],same?gold:dim)))],
   dots:[...dots.map(({pos,same})=>D(...pos,3.5,reveal&&same?gold:'#c7d0e8')),D(...probe.at,5,gold),mark(-.82,.78,'Shared direction in a uniform dot field')],
   handles:[probe],metrics:[M('Dots assigned a common direction',coherent),M('Mean direction-vector length',mean)],
   data:[{label:'Assigned direction (degrees) by dot index',points:dots.map(({a},i)=>[i,a/rad])}]};
 });
