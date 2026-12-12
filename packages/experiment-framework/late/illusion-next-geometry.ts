import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from '../combined/tools';

export const illusionNextGeometry:Bank={};

const ink='#182136', dim='#536382', paper='#efe0c1', coral='#f68d7d';
const add=(name:string,...args:Parameters<typeof model>)=>lab(illusionNextGeometry,name,model(...args));
const point=(x:number,y:number):Point=>[x,y];
const label=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const path=(count:number,fn:(u:number)=>Point):Point[]=>Array.from({length:count+1},(_,i)=>fn(i/count));
const ellipse=(x:number,y:number,rx:number,ry=rx)=>path(48,t=>[x+rx*Math.cos(2*Math.PI*t),y+ry*Math.sin(2*Math.PI*t)]);
const fill=(points:Point[],color:string,edge=color,width=1)=>({...L([...points,points[0]],edge,width),fill:color});
const rect=(a:number,b:number,c:number,d:number,color:string)=>fill([[a,b],[c,b],[c,d],[a,d]],color);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.83)=>{
 const left=point(-.74,y),right=point(.74,y);
 return {label,parameter,at:point(left[0]+(right[0]-left[0])*(value-min)/(max-min),y),min:left,max:right};
};
const gray=(v:number)=>`rgb(${v},${v},${v})`;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;

export function cubeSegments():[XYZ,XYZ][]{
 const a:XYZ=[-.54,.44,.64],b:XYZ=[.20,.44,.64],c:XYZ=[.20,-.31,.64],d:XYZ=[-.54,-.31,.64];
 const e:XYZ=[-.20,.69,-.60],f:XYZ=[.54,.69,-.60],g:XYZ=[.54,-.06,-.60],h:XYZ=[-.20,-.06,-.60];
 const displaced:XYZ=[.20,.44,-.61];
 return [[a,b],[b,c],[c,d],[d,a],[a,e],[displaced,f],[c,g],[d,h],[e,f],[f,g],[g,h],[h,e]];
}
export function cubeProjection([x,y,z]:XYZ,angleDegrees:number):Point{
 const angle=angleDegrees*rad;
 return [x*Math.cos(angle)-z*Math.sin(angle),y-.13];
}
add('Impossible cube alignment',[
 P('View angle',-42,42,.5,0,'°'),select('Disconnected corner',['Hide seam markers','Trace both endpoints'])
],String.raw`g_{\rm image}=|\Delta z\sin\theta|`,
 'Start at the aligned view and find the apparent cubical joint. Swing sideways to split it into two visibly separate beam ends. The distance between those ends in depth is constant even when their projected positions coincide.',
 ([angle,reveal])=>{
  const beams=cubeSegments(),a=cubeProjection(beams[0][1],angle),b=cubeProjection(beams[5][0],angle);
  const drag=rail('the view-angle rail',0,angle,-42,42);
  return {lines:[...beams.flatMap(([a,b],i)=>{const p=[cubeProjection(a,angle),cubeProjection(b,angle)];return [L(p,ink,13),L(p,i===5?coral:i>7?violet:cyan,8)];}),
   L([drag.min,drag.max],dim,2),...(reveal?[L([a,b],gold,2),L([[a[0],a[1]-.22],a],cyan),L([b,[b[0],b[1]+.22]],coral)]:[])],
   dots:[label(-.75,.82,'A joint built by a viewpoint'),D(...drag.at,5,gold),...(reveal?[D(...a,5,cyan),D(...b,5,coral)]:[])],handles:[drag],
   metrics:[M('Actual depth gap',1.25,'units'),M('Projected endpoint gap',Math.abs(a[0]-b[0]),'units')],
   data:[{label:'Beam ends by depth and screen x',points:[[beams[0][1][2],a[0]],[beams[5][0][2],b[0]]]}]};
 });

add('Wundt bending lines',[
 P('Radial fan strength',0,1,.01,.86),select('Evidence',['Context only','Width gauges','Isolate targets'])
],String.raw`x_{\rm L}(y)=-a,\quad x_{\rm R}(y)=a`,
 'The colored rails are parallel. Adjust the opposing fans of slanted lines and see whether the space between them looks bowed. Add width gauges at three heights to test the impression.',
 ([strength,reveal])=>{
  const spread=.28,levels=[-.51,0,.51];
  const fan=Array.from({length:13},(_,i)=>-.69+i*.115).flatMap(edge=>[-1,1].map(sign=>L([[sign*.78,edge*(1-strength)],[0,edge]],'#9399ad',1.2)));
  const drag=rail('the fan spread',0,strength,0,1);
  return {lines:[...(!reveal||reveal===1?fan:[]),...[-spread,spread].map(x=>L([[x,-.69],[x,.69]],cyan,2.8)),
   ...(reveal===1?levels.map(y=>L([[-spread,y],[spread,y]],gold,2)):[]),L([drag.min,drag.max],dim)],
   dots:[label(-.73,.81,'Do the two rails pinch inward?'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[M('Rail spacing',spread*2,'units'),M('Variation in spacing',0,'units')],data:[{label:'Measured rail separation by height',points:levels.map(y=>[y,2*spread])}]};
 });

add('Cornsweet edge',[
 P('Edge contrast',0,45,1,34),P('Decay length',.04,.25,.01,.105),select('Comparison',['Exposed','Cover central edge'])
],String.raw`L(x)=L_0-\operatorname{sgn}(x)\,A\,e^{-|x|/\lambda}`,
 'The ramps meet at a narrow edge, while both distant regions have the same luminance baseline. Raise edge contrast, then cover the center and compare the exposed ends. The lower trace gives the encoded luminance across the stimulus.',
 ([contrast,decay,covered])=>{
  const far=Math.exp(-.8/decay);
  const value=(x:number)=>138-Math.sign(x)*contrast*(Math.exp(-Math.abs(x)/decay)-far)/(1-far);
  const sample=path(160,u=>[mix(-.8,.8,u),value(mix(-.8,.8,u))]);
  const bars=sample.slice(0,-1).map(([x],i)=>rect(x,-.07,sample[i+1][0]+.002,.58,gray(Math.round(value((x+sample[i+1][0])/2)))));
  const drag=rail('edge contrast',0,contrast,0,45);
  return {lines:[...bars,...(covered?[rect(-.47,-.08,.47,.59,ink)]:[]),L([[-.8,-.38],[.8,-.38]],dim),L(sample.map(([x,l])=>[x,-.38+(l-138)/220]),gold,2),L([drag.min,drag.max],dim)],
   dots:[label(-.76,.76,'Compare the far left and right'),label(-.77,-.65,'Encoded luminance profile'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[M('Shared luminance baseline',138),M('Central contrast step',contrast*2)],data:[{label:'Gray value by horizontal position',points:sample}]};
 });

add('Color afterimage study',[
 select('Adaptation palette',['Coral','Lavender','Mint']),select('Exposure stage',['Study the patch','Reveal neutral field']),P('Patch size',.16,.40,.01,.28)
],String.raw`\Delta L_{\text{opponent}}<0\quad\text{after sustained positive drive (schematic)}`,
 'Keep your eyes on the small cross while viewing the color patch for several seconds. Switch to the neutral field and keep looking at the cross. A brief complementary tint may appear even though the display is neutral. The test is manual and does not flash.',
 ([palette,stage,radius])=>{
  const colors=['#ea6b63','#ac79ee','#58ce9b'];
  const drag=rail('patch size',2,radius,.16,.4);
  return {lines:[rect(-.79,-.55,.79,.65,'#a2a2a2'),...(stage?[]:[fill(ellipse(0,.05,radius),colors[palette])]),
   L([[-.027,.05],[.027,.05]],ink),L([[0,.023],[0,.077]],ink),L([drag.min,drag.max],dim)],
   dots:[label(-.75,.79,stage?'Hold your gaze on the same cross':'Fixate the cross for several seconds'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[['Displayed field',stage?'Neutral gray':'Chromatic patch'],M('Patch diameter',2*radius,'units')],
   data:[{label:'Displayed chromatic patch status by stage',points:[[0,1],[1,0]]}]};
 });

add('Linear perspective vanishing points',[
 P('Direction of gaze',-34,34,.5,10,'°'),P('Horizon height',.12,.50,.01,.31),select('Construction lines',['Architecture','Extend guides'])
],String.raw`x_{\infty}=f\tan\theta\quad\text{for lines along the corridor}`,
 'Swing the eye direction and move the horizon. The tracks and repeating wall seams all head toward the same vanishing point. The crossbars bunch up with depth even though their modeled spacing stays fixed.',
 ([yaw,horizon,reveal])=>{
  const vx=.74*Math.tan(yaw*rad),vanish=point(vx,horizon);
  const xz=(x:number,y:number,z:number):Point=>[mix(vx,x,1/z),mix(horizon,y,1/z)];
  const walls=Array.from({length:8},(_,i)=>1+i*.65),left=-.8,right=.8,bottom=-.64,top=.74;
  const corners=[point(left,bottom),point(left,top),point(right,top),point(right,bottom)];
  const drag=rail('gaze direction',0,yaw,-34,34);
  return {lines:[fill([[left,bottom],[right,bottom],vanish],'#26324f'),...corners.map(c=>L([c,xz(...c,reveal?120:8)],cyan,1.6)),
   ...walls.map(z=>L([...corners.map(([x,y])=>xz(x,y,z)),xz(...corners[0],z)],'#858bad',1.4)),
   L([xz(-.45,bottom,1),xz(-.45,bottom,reveal?120:8)],gold),L([xz(.45,bottom,1),xz(.45,bottom,reveal?120:8)],gold),
   ...(reveal?[L([[-.84,horizon],[.84,horizon]],'#8a92aa',1)]:[]),L([drag.min,drag.max],dim)],
   dots:[D(...vanish,5,coral),label(-.75,.84,'Parallel lines in a corridor'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[M('Vanishing point horizontal coordinate',vx),M('World interval between arches',.65,'units')],
   data:[{label:'Apparent arch height by modeled depth',points:walls.map(z=>[z,(top-bottom)/z])}]};
 });

const cheek:Point[]=[[-.38,.35],[-.43,.24],[-.31,.19],[-.27,.20],[-.18,.02],[-.065,-.08],[.055,-.015],[.16,.15]];
const collar:Point[]=[[-.085,-.32],[.02,-.35],[.13,-.33],[.23,-.27],[.30,-.2]];
const glance:Point[]=[[.115,.20],[.16,.215],[.20,.178],[.18,.13],[.14,.115],[.12,.15]];
const contour:Point[]=[[-.47,.49],[-.37,.64],[-.17,.70],[.055,.69],[.24,.62],[.37,.44],[.44,.19],[.41,.04],[.49,-.19],[.67,-.43],[.74,-.64],[-.39,-.64],[-.22,-.49],[-.16,-.30],[-.115,-.09],...cheek.slice(0,5).reverse(),[-.44,.37]];
add('Boring young–old portrait geometry',[
 select('Read the portrait',['Find both faces','Younger face cues','Older face cues']),P('Guide visibility',0,100,1,74,'%')
],String.raw`\Gamma_{\rm young}=\Gamma_{\rm old}\quad\text{(same ink, different feature assignment)}`,
 'Explore this original geometric study of the younger and older portrait interpretation. Try assigning the same marks to an ear and choker, or to an eye and mouth. The cue overlay points to the shared strokes and leaves the underlying drawing in place.',
 ([cue,strength])=>{
  const cueColor=cue===1?cyan:coral,accent=cueColor+Math.round(strength*2.55).toString(16).padStart(2,'0');
  return {lines:[rect(-.84,-.72,.84,.78,'#a79d82'),fill(contour,'#eed5ab','#29263e',2),
   fill([[-.45,.49],[-.24,.70],[.055,.69],[.25,.63],[.39,.43],[.44,.20],[.41,.04],[.50,-.19],[.29,-.22],[.25,-.08],[.32,.22],[.25,.44],[-.08,.48],[-.28,.42],[-.44,.35]],'#38324a'),
   fill([[-.40,-.64],[-.23,-.49],[-.16,-.29],[-.08,-.41],[.18,-.40],[.38,-.30],[.49,-.19],[.67,-.43],[.74,-.64]],'#554662'),
   L(cheek,'#403149',2.6),L(collar,'#403149',4),L(glance,'#403149',2),
   ...(cue?[L(glance,accent,3),L(collar,accent,3),L(cheek,accent,2.6)]:[])],
   dots:cue?[label(.22,.20,cue===1?'Ear':'Eye',cueColor),label(.32,-.34,cue===1?'Choker':'Mouth',cueColor),label(-.57,.06,cue===1?'Jaw':'Nose',cueColor)]:[],
   metrics:[['Feature assignment',['Unmarked','Ear • jaw • choker','Eye • nose • mouth'][cue]],M('Shared strokes highlighted',cue?3:0)],
   data:[{label:'Shared center contour (fixed coordinates)',points:cheek},{label:'Shared lower stroke (fixed coordinates)',points:collar}]};
 });

add('Rotating snakes pattern',[
 select('Brightness order',['Asymmetric order','Mirrored order','Symmetric control']),P('Ring count',1,4,1,3),select('Fixation mark',['Center cross','Mark individual centers'])
],String.raw`\omega_{\rm physical}=0\quad\text{for every ring}`,
 'Keep your gaze near a marker and attend to the rings beside it. They are drawn from a repeating black–blue–white–yellow sequence. Change the order or compare with a symmetric control. The pixels are stationary in every setting and any sense of rotation is perceptual.',
 ([order,count,mark])=>{
  const sectors=52,colors=['#131419','#295cbd','#fbf2e6','#c4aa3f'];
  const indices=[0,1,2,order===2?1:3];
  const cx=[-.43,.43,-.43,.43],cy=[.42,.42,-.33,-.33];
  const centers=Array.from({length:count},(_,i)=>point(count===1?0:cx[i],count===1?.07:cy[i]));
  const lines=centers.flatMap(([x,y],ring)=>Array.from({length:3},(_,band)=>Array.from({length:sectors},(_,sector)=>{
   const phase=(band%2)*.5, from=(sector+phase)*2*Math.PI/sectors,to=from+2*Math.PI/sectors+.002;
   const outer=.30-.078*band,inner=outer-.067;
   const along=(r:number,a:number,b:number)=>path(3,u=>[x+r*Math.cos(mix(a,b,u)),y+r*Math.sin(mix(a,b,u))]);
   const flip=(order===1)!==(ring%2===1),seq=(flip?sectors-sector:sector)%4;
   return fill([...along(outer,from,to),...along(inner,to,from)],colors[indices[seq]]);
  })).flat());
  return {lines:[rect(-.81,-.69,.81,.79,'#49536c'),...lines],
   dots:mark?centers.map(([x,y])=>D(x,y,4,paper)):[D(0,.04,4,paper)],
   metrics:[M('Physical angular speed',0,'°/s'),M('Static micro-patterns',sectors*3*count)],
   data:[{label:'Palette order around first ring (color indices)',points:Array.from({length:sectors},(_,i)=>[i,indices[(order===1?sectors-i:i)%4]])}]};
 });

add('Closure with incomplete contours',[
 P('Gap in each side',.04,.9,.01,.42),select('Inducer arrangement',['Coherent square','One corner turned outward']),select('Construction',['Stimulus only','Trace inferred outline'])
],String.raw`f_{\rm visible}=1-g\quad\text{where }g\text{ is gap fraction}`,
 'Widen the gaps between the four corner brackets. A coherent arrangement can still suggest one square outline. Turn a corner outward to weaken closure while preserving the amount of visible ink. The trace shows the implied square.',
 ([gap,arrangement,trace])=>{
  const half=.44,arm=half*(1-gap),corners=[point(-half,-half),point(-half,half),point(half,half),point(half,-half)];
  const rods=corners.map(([x,y],i)=>{const sense=arrangement&&i===3?-.76:1;return L([[x*(1-sense*arm/half),y],[x,y],[x,y*(1-sense*arm/half)]],i===3&&arrangement?coral:paper,8);});
  const drag=rail('the contour gap',0,gap,.04,.9);
  return {lines:[rect(-.71,-.63,.71,.68,ink),...rods,...(trace?[L([...corners,corners[0]],cyan,1.3)]:[]),L([drag.min,drag.max],dim)],
   dots:[label(-.72,.81,'Can you see a closed contour?'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[M('Visible fraction (coherent layout)',(1-gap)*100,'%'),M('Removed part of each side',2*half*gap)],
   data:[{label:'Visible stroke fraction by gap',points:[[0,1],[gap,1-gap],[1,0]]}]};
 });
export const waterfallChannel:XYZ[]=[[-.54,-.37,.60],[-.11,-.43,.45],[.39,-.49,.02],[.52,-.55,-.44],[.05,-.62,-.68],[-.36,-.68,-.72],[-.54,-.74,-.80]];
export function waterfallProjection([x,y,z]:XYZ,turn:number):Point{
 const angle=turn*rad,depth=x*Math.sin(angle)+z*Math.cos(angle);
 return [x*Math.cos(angle)-z*Math.sin(angle),(y-.35*depth)/Math.hypot(1,.35)+.38];
}
add('Escher-like waterfall sightline',[
 P('Turn away from alignment',-32,32,.5,0,'°'),P('Travel along channel',0,100,1,25,'%'),select('Construction',['Projected channel','Show missing connection'])
],String.raw`\Delta h_{\rm channel}<0,\quad \mathcal P(A)\approx\mathcal P(B)\ \text{at alignment}`,
 'Trace the descending channel and turn the view away from its projection. The downstream end meets the upper intake in the picture at the aligned view. The channel only slopes downhill, so an apparent loop on the page cannot bring water back uphill. This original schematic explores the sightline principle.',
 ([turn,travel,reveal])=>{
  const upper:XYZ=[-.54,-.25,.60], lower=waterfallChannel[0];
  const projected=waterfallChannel.map(p=>waterfallProjection(p,turn));
  const portal=waterfallProjection(upper,turn),terminal=projected.at(-1)!;
  const progress=travel/100*(projected.length-1),i=Math.min(projected.length-2,Math.floor(progress)),u=progress-i;
  const dot=point(mix(projected[i][0],projected[i+1][0],u),mix(projected[i][1],projected[i+1][1],u));
  const drag=rail('the viewpoint',0,turn,-32,32);
  const seam=Math.hypot(portal[0]-terminal[0],portal[1]-terminal[1]);
  return {lines:[L([portal,waterfallProjection(lower,turn)],'#29819c',15),L([portal,waterfallProjection(lower,turn)],cyan,5),
    L(projected,'#87708d',21),L(projected,'#285574',13),L(projected,cyan,3),
    ...(reveal?[L([portal,terminal],gold,3),...projected.map(([x,y])=>L([[x,y],[x,y-.20]],'#a295b7'))]:[]),
    L([drag.min,drag.max],dim)],
   dots:[label(-.75,.82,'Follow the downhill channel'),D(...dot,6,white),D(...drag.at,5,gold)],
   handles:[drag],metrics:[M('Channel elevation change',waterfallChannel.at(-1)![1]-lower[1],'units'),M('Projected terminal-to-intake gap',seam,'units')],
   data:[{label:'Channel height (units) by node',points:waterfallChannel.map(([,y],i)=>[i,y])}]};
 });

add('Jastrow arc size comparison',[
 P('Lateral offset',-.24,.24,.01,.10),select('Compare the tiles',['Offset and stacked','Overlay both arcs','Align equal edges'])
],String.raw`A=\tfrac12\,\Delta\theta\,(R^2-r^2)\quad\text{for both arcs}`,
 'Slide two equal curved tiles past one another. Near the offset alignment, the long side of one sits close to the short side of its neighbor and can make it look larger. The overlap setting shows that their outlines coincide exactly.',
 ([offset,mode])=>{
  const R=.66,r=.45,angle=1.55;
  const arc=(x:number,y:number,scale:number,a:number,b:number)=>path(38,u=>{const theta=mix(a,b,u);return [x+scale*Math.sin(theta),y+scale*Math.cos(theta)];});
  const tile=(x:number,y:number)=>[...arc(x,y,R,-angle/2,angle/2),...arc(x,y,r,angle/2,-angle/2)];
  const second=mode===1?tile(0,-.39):tile(mode===2?0:offset,-.73);
  const drag=rail('the lower arc',0,offset,-.24,.24);
  return {lines:[fill(tile(0,-.39),'#427391',cyan,2.7),fill(second,mode===1?'#eeaf6136':'#725671',gold,2.2),
   L([drag.min,drag.max],dim),...(mode===2?[-1,1].map(s=>L([[s*R*Math.sin(angle/2),.10],[s*R*Math.sin(angle/2),-.29]],dim)):[])],
   dots:[label(-.74,.78,'Which curved tile looks larger?'),D(...drag.at,5,gold)],handles:[drag],
   metrics:[M('Area of each tile',angle*(R*R-r*r)/2,'unit²'),M('Measured area difference',0,'unit²')],
   data:[{label:'Exact area by tile number',points:[[1,angle*(R*R-r*r)/2],[2,angle*(R*R-r*r)/2]]}]};
 });

add('Color constancy under illuminants',[
 P('Illuminant balance',0,100,1,70,'%'),select('Surround',['Complete swatch boards','Isolate the central chips']),select('Adaptation model',['None','White-balance channels'])
],String.raw`p_i=R_i E_i\quad\text{(linear-light, illustrative)}`,
 'Compare the center chips in two color boards. They represent the same surface under standard and tinted light. Isolate just the chips to remove surrounding cues, or turn on channel white balance to compare one computational approximation of illuminant compensation.',
 ([percent,mask,balance])=>{
  const e=[mix(1,1.42,percent/100),mix(1,.93,percent/100),mix(1,.56,percent/100)];
  const sample=[[.17,.36,.42],[.67,.54,.17],[.28,.21,.32],[.13,.35,.25],[.36,.30,.25],[.60,.31,.25],[.27,.26,.32],[.51,.50,.45],[.17,.22,.34]];
  const rgb=(channels:number[])=>`rgb(${channels.map(v=>Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055))).join(',')})`;
  const drag=rail('the tinted illuminant',0,percent,0,100);
  const boards=[-.4,.4].flatMap((center,side)=>sample.flatMap((c,i)=>{
   if(mask&&i!==4)return [];
   const x=center+(i%3-1)*.202,y=.10+(1-Math.floor(i/3))*.209;
   return [rect(x-.097,y-.101,x+.097,y+.101,rgb(c.map((v,k)=>v*(side&&!balance?e[k]:1))))];
  }));
  return {lines:[...boards,L([drag.min,drag.max],dim)],
   dots:[label(-.68,.65,'Standard light'),label(.12,.65,balance?'White-balanced':'Tinted light'),D(...drag.at,6,gold)],
   handles:[drag],metrics:[M('Red illuminant multiplier',e[0],'×'),M('Blue illuminant multiplier',e[2],'×')],
   data:[{label:'Tinted chip by channel before correction (linear-light)',points:sample[4].map((v,i)=>[i,v*e[i]])},
         {label:'Tinted chip by channel after chosen correction',points:sample[4].map((v,i)=>[i,v*(balance?1:e[i])])}]};
 });

add('Texture gradient depth',[
 P('Depth gradient',0,100,1,77,'%'),select('Texture distribution',['Projected cobbles','Equal-size control']),P('Highlight a row',0,6,1,4)
],String.raw`s_i\propto\frac{1}{z_i}\quad\text{under perspective projection}`,
 'Flatten a cobblestone field by reducing the gradient. In perspective, equal-size cobbles pack together and shrink as simulated distance grows. The control keeps the apparent tile sizes and row spacing uniform.',
 ([strength,control,selected])=>{
  const gradient=control?0:strength/100,zs=Array.from({length:7},(_,i)=>1+i*.78);
  const size=(z:number)=>mix(1,1/z,gradient),pos=(i:number,z:number)=>mix(-.62+i*.197,.63-1.25/z,gradient);
  const drag=rail('the texture gradient',0,strength,0,100);
  const beds=zs.flatMap((z,i)=>Array.from({length:9},(_,j)=>{
   const s=size(z),x=(j-4)*.172*s,y=pos(i,z);
   return fill(ellipse(x,y,.073*s,.065*s),i===selected?'#65bdc3':(j+i)%2?'#354e64':'#4c6677',i===selected?cyan:'#2d3b51',1);
  }));
  return {lines:[rect(-.83,-.72,.83,.72,'#1e2b41'),...beds,L([drag.min,drag.max],dim)],
   dots:[D(...drag.at,5,gold),label(-.76,.80,'A uniform surface, seen at a slant')],handles:[drag],
   metrics:[M('Selected apparent tile width',.146*size(zs[selected])),M('Selected row depth',zs[selected],'units')],
   data:[{label:'Apparent tile width by row depth',points:zs.map(z=>[z,.146*size(z)])}]};
 });


add('Ambiguous staircase',[
 P('Step count',3,7,1,5),select('Viewpoint cue',['Unshaded drawing','Viewed from above','Viewed from below']),select('Orientation',['Upright','Rotate by 180°'])
],String.raw`\Pi(S_{\rm above})=\Pi(S_{\rm below})\quad\text{for the bare outline}`,
 'Read the same stepped outline as a staircase viewed from above or a staircase viewed from below. Switch the face shading or turn the whole diagram upside down to encourage the alternative reading. The edges of the drawing stay in the same places for either viewpoint cue.',
 ([count,cue,invert])=>{
  const dx=1.01/count,dy=.80/count,depth=point(.31,.19);
  const rotate=([x,y]:Point):Point=>invert?[-x,-y]:[x,y];
  const near:Point[]=[];
  const faces=Array.from({length:count},(_,i)=>{
   const a=point(-.68+i*dx,-.49+i*dy),b=point(a[0]+dx,a[1]),c=point(b[0],b[1]+dy);
   const far=(p:Point)=>point(p[0]+depth[0],p[1]+depth[1]);
   near.push(a,b,c);
   return [[a,b,far(b),far(a)],[b,c,far(c),far(b)]];
  });
  const shades=cue===0?['#3b455c','#3b455c']:cue===1?['#8aa8bf','#304358']:['#374660','#9f91b9'];
  return {lines:faces.flatMap(pair=>pair.map((p,i)=>fill(p.map(rotate),shades[i],paper,1.5))),
   dots:[label(-.75,.81,'Which side of the steps is facing you?')],
   metrics:[M('Step count',count),['Depth cue',['Bare outline','Upper faces lit','Lower faces lit'][cue]]],
   data:[{label:'Screen-space near edge (fixed across depth cues)',points:near.map(rotate)}]};
 });

add('Pursuit-induced fading',[
 P('Pursuit frequency',0,.60,.01,.30,'Hz'),P('Target contrast',2,45,1,13,'%'),select('Motion control',['Follow moving fixation','Use fixed fixation'])
],String.raw`x(t)=A\sin(2\pi ft),\qquad C=(I_{\rm target}-I_{\rm surround})/I_{\rm surround}`,
 'Press Play, follow the slow-moving fixation dot with your eyes and attend to the faint stationary targets in the surround. A faint target may become less visible during pursuit. Compare with fixed fixation and increase target contrast to check that the marks are continuously displayed. Appearance varies with display and observer.',
 ([speed,contrast,fixed],time)=>{
  const phase=fixed?0:2*Math.PI*speed*time,focus=point(.23*Math.sin(phase),.02);
  const field=104;
  const spots=(x:number,y:number)=>Array.from({length:6},(_,i)=>{
   const r=.067-.009*i,contrastAtRadius=contrast/100*Math.exp(-.5*(r/.032)**2);
   return fill(ellipse(x,y,r),gray(Math.round(field*(1+contrastAtRadius))));
  });
  const targets=Array.from({length:9},(_,i)=>{const a=2*Math.PI*i/9;return point(.53*Math.cos(a),.02+.53*Math.sin(a));});
  const drag=rail('the target contrast',1,contrast,2,45);
  return {lines:[rect(-.81,-.68,.81,.72,gray(field)),...targets.flatMap(([x,y])=>spots(x,y)),L([drag.min,drag.max],dim)],
   dots:[D(...focus,5,'#f6e7bd'),D(...drag.at,5,gold),label(-.74,.82,fixed?'Hold your gaze on the marker':'Play, then follow the moving marker')],
   handles:[drag],metrics:[M('Encoded target contrast',contrast,'%'),M('Targets physically visible',targets.length),M('Fixation frequency',fixed?0:speed,'Hz')],
   data:[{label:'Stationary target positions',points:targets}]};
 });

add('Good continuation at crossings',[
 P('Crossing inclination',16,67,1,36,'°'),select('Trace through intersection',['Unmarked','Continue along tangent','Switch branch']),P('Center gap',0,.30,.01,.10)
],String.raw`\Delta\theta_{\rm continue}=0,\quad\Delta\theta_{\rm switch}=2\alpha`,
 'Find two continuous paths through a crossing. Trace the continuation that preserves tangent direction, then trace the one that turns. Enlarge the missing central region to test whether the outer portions still imply two smooth paths.',
 ([degrees,trace,gap])=>{
  const a=degrees*rad,unit=(sign:number)=>point(Math.cos(a),sign*Math.sin(a));
  const to=(sign:number,r:number):Point=>[unit(sign)[0]*r,unit(sign)[1]*r+.08];
  const sides=[-1,1].flatMap(sign=>[L([to(sign,-.79),to(sign,-gap)],paper,6),L([to(sign,gap),to(sign,.79)],paper,6)]);
  const probe=rail('the crossing angle',0,degrees,16,67);
  const turn=degrees*2;
  return {lines:[...sides,...(trace?[L([to(1,-.79),to(1,0),to(trace===1?1:-1,.79)],cyan,2.8)]:[]),L([probe.min,probe.max],dim)],
   dots:[label(-.76,.83,'Follow the same tangent, or turn'),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Turn when continuing',0,'°'),M('Turn when switching branches',turn,'°')],
   data:[{label:'Direction change by path choice (degrees)',points:[[0,0],[1,turn]]}]};
 });

export const floorPainting=path(70,u=>{
 const a=2*Math.PI*u;
 return [.51*Math.cos(a),.32*Math.sin(a)];
}).map(([sx,sy]):XYZ=>{
 const d=.79/(.61-sy);
 return [sx*d,0,d-.8];
});
export const floorPaintingProjection=([x,,z]:XYZ,eye:number):Point=>[(x-eye)/(z+.8),.61-.79/(z+.8)];
add('Anamorphic floor painting',[
 P('Eye moved sideways',-.72,.72,.01,.32,'units'),select('Viewing surface',['Eye view and floor plan','Floor paint only','Eye view only'])
],String.raw`x_{\rm image}=(x-x_{\rm eye})/(z+d),\quad y_{\rm image}=b-h/(z+d)`,
 'Slide the eye toward the center mark. The floor plan keeps its stretched footprint, while the eye view becomes a regular ellipse only at alignment. The painted points are generated by casting each desired image point back onto the floor.',
 ([eye,view])=>{
  const split=view===0;
  const xEye=split?-.41:0,xPlan=split?.42:0;
  const projection=floorPainting.map(p=>floorPaintingProjection(p,eye));
  const plane=floorPainting.map(([x,,z]):Point=>[xPlan+x*(split?.41:.72),.26*z-.17]);
  const eyeware=(p:Point):Point=>[xEye+p[0]*(split?.40:.58),p[1]+.19];
  const guide=rail('the viewing position',0,eye,-.72,.72);
  const foot=point(xPlan+eye*(split?.41:.72),-.55);
  return {lines:[...(view===1?[]:[rect(split?-.85:-.83,-.48,split?.01:.83,.65,'#253752'),
   fill(projection.map(eyeware),'#8059a0',paper,2.1)]),
   ...(view===2?[]:[rect(split?.03:-.81,-.58,.83,.55,'#343044'),fill(plane,'#675286',violet,2),...arrow(foot,point(xPlan,-.41),gold)]),
   L([guide.min,guide.max],dim)],
   dots:[...(view===1?[]:[label(xEye-(split?.28:.34),.73,'Eye image')]),...(view===2?[]:[label(xPlan-(split?.28:.34),.73,'Floor plan')]),
    D(...guide.at,5,gold)],handles:[guide],
   metrics:[M('Eye shift from alignment',Math.abs(eye),'units'),M('Paint span in depth',Math.max(...floorPainting.map(v=>v[2]))-Math.min(...floorPainting.map(v=>v[2])),'units')],
   data:[{label:'Paint footprint by floor coordinates',points:floorPainting.map(([x,,z])=>[x,z])},{label:'Projected image at this viewpoint',points:projection}]};
 });

