import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point,type XYZ} from '../combined/tools';

export const illusionFinalBatch:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(illusionFinalBatch,name,model(...args));
const panel='#212a42', border='#4d6281', bright='#eee5dc', coral='#f29687', mint='#9be7cd';
const clamp=(value:number,min=0,max=1)=>Math.min(max,Math.max(min,value));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const point=(x:number,y:number):Point=>[x,y];
const path=(n:number,fn:(t:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const circle=(x:number,y:number,r:number)=>path(64,u=>[x+r*Math.cos(u*2*Math.PI),y+r*Math.sin(u*2*Math.PI)]);
const fill=(points:Point[],color:string,edge=color,width=1)=>({...L([...points,points[0]],edge,width),fill:color});
const rect=(x:number,y:number,w:number,h:number,color:string)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
const label=(x:number,y:number,text:string)=>D(x,y,0,white,text);
const rgb=(values:number[])=>`rgb(${values.map(v=>Math.round(clamp(v)*255)).join(',')})`;
const gray=(value:number)=>rgb([value,value,value]);
const encode=(value:number)=>value<=.0031308?12.92*value:1.055*value**(1/2.4)-.055;
const linearGray=(value:number)=>gray(encode(value));
const rail=(name:string,parameter:number,value:number,min:number,max:number,y=-.81,x0=-.70,x1=.70)=>({
 label:name,parameter,at:point(mix(x0,x1,(value-min)/(max-min)),y),min:point(x0,y),max:point(x1,y)
});
const cross=(x:number,y:number,color=white,s=.025)=>[L([[x-s,y],[x+s,y]],color),L([[x,y-s],[x,y+s]],color)];

add('Visual search set size',[
 select('Search rule',['Color only','Color and tilt together']),P('Number of items',6,42,6,24),
 P('New board',1,12,1,3),select('Trial',['Search','Reveal result'])
],String.raw`N=\sum_i 1,\quad N_{\rm matches}=\sum_i\mathbf{1}(\mathrm{item}_i=\mathrm{target})`,
 'Find the upright mint bar and decide whether it is present before revealing the answer. Increase the set size and compare a color-only search with a search for the conjunction of color and orientation. The board counts display items and matches. It does not estimate your search time.',
 ([rule,count,seed,reveal])=>{
  const target=seed%4!==0?(seed*11+3)%count:-1;
  const cells=Array.from({length:count},(_,i)=>{
   const layout=(i*13+seed*5)%42;
   const x=-.72+layout%7*.24,y=.57-Math.floor(layout/7)*.22;
   const green=i===target||(rule===1&&(i+seed)%2===0);
   const upright=i===target||(green?false:(i+seed)%3!==0);
   const dx=upright?0:.037;
   return {x,y,green,upright,line:L([[x-dx,y-.046],[x+dx,y+.046]],green?mint:violet,5)};
  });
  return {lines:[rect(-.89,-.68,1.78,1.45,panel),...cells.map(c=>c.line),
   ...(reveal&&target>=0?[L(circle(cells[target].x,cells[target].y,.075),gold,2)]:[])],
   dots:[label(-.84,.86,'Find the upright mint bar'),label(-.82,-.83,reveal?(target>=0?'One target found':'No target on this board'):'Present or absent?')],
   metrics:[M('Items on board',count),['Search stage',reveal?'Result revealed':'Form your judgment'],
    ...(reveal?[M('Matching targets',Number(target>=0))]:[])],
   data:[{label:reveal?'Item and target flag':'Items per board',points:reveal?cells.map((_,i)=>[i+1,Number(i===target)]):[[seed,count]]}]};
 });

export function sculptureSegments():{a:XYZ;b:XYZ;color:string}[]{
 const outline:Point[]=[[-.53,-.31],[-.29,.01],[-.47,.35],[-.14,.26],[.13,.54],[.17,.24],[.51,.15],[.21,-.02],[.32,-.37],[.01,-.22]];
 const depths=[1.25,1.65,2.04,1.37,1.86,1.35,1.95,1.22,1.74,1.46];
 const colors=[cyan,cyan,mint,mint,gold,gold,coral,coral,violet,violet];
 return outline.map(([x,y],i)=>{
  const depth=depths[i],next=outline[(i+1)%outline.length];
  return {a:[x*depth,y*depth,depth],b:[next[0]*depth,next[1]*depth,depth],color:colors[i]};
 });
}

add('View-specific sculpture alignment',[
 P('Viewing position',-.48,.48,.01,.19),select('Inspection',['Projected sculpture','Depth and displaced joints'])
],String.raw`(u,v)=((X-X_e)/Z,Y/Z)`,
 'Slide the viewpoint to align ten separated bars into a star. The bars meet in the image at the central viewing point. Reveal their plan view to see the physical gaps that projection hides.',
 ([eye,reveal])=>{
  const shape=sculptureSegments();
  const project=([x,y,z]:XYZ):Point=>[(x-eye)/z,y/z+.17];
  const plan=([x,,z]:XYZ):Point=>[.68*x,-.69+(z-1.15)*.30];
  const projected=shape.map(({a,b,color})=>L([project(a),project(b)],color,5));
  const gaps=shape.map(({b},i)=>{const a=project(b),next=project(shape[(i+1)%shape.length].a);return Math.hypot(a[0]-next[0],a[1]-next[1]);});
  const probe=rail('viewing position',0,eye,-.48,.48,-.86);
  return {lines:[rect(-.91,-.35,1.82,1.18,panel),
   ...projected,...(reveal?[L([[-.85,-.41],[.85,-.41]],border),...shape.map(({a,b,color})=>L([plan(a),plan(b)],color,3))]:[]),
   L([probe.min,probe.max],border),L([[0,-.9],[0,-.82]],mint)],
   dots:[label(-.83,.89,'Projection'),...(reveal?[label(-.84,-.46,'Bar depths')]:[]),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Mean projected seam gap',gaps.reduce((s,g)=>s+g,0)/gaps.length),M('Number of bars',shape.length)],
   data:[{label:'Projected gap by joint',points:gaps.map((g,i)=>[i+1,g])}]};
 });

add('Glare from radial gradients',[
 P('Outward gradient strength',0,.55,.01,.43),P('Comparison center',.2,.9,.01,.72),
 select('Context',['Outward glare rays','Reversed rays','Centers alone'])
],String.raw`L(r)=L_0+g(1-r),\quad L_{\mathrm{test\ center}}=0.72`,
 'Match the apparent brightness of the left center with the plain center on the right. Reverse the radial ramp or remove its rays to examine how an outward light gradient can suggest glow. The test center stays fixed throughout the comparison.',
 ([gradient,match,context])=>{
  const x0=-.43,x1=.43,y=.16,r=.14;
  const rays=context===2?[]:Array.from({length:12},(_,i)=>{
   const angle=2*Math.PI*i/12;
   const at=(a:number,d:number):Point=>[x0+d*Math.cos(a),y+d*Math.sin(a)];
   return Array.from({length:20},(_,j)=>{
    const u=j/20,v=(j+1)/20,a=mix(r,.35,u),b=mix(r,.35,v)+.001;
    const color=gray(.23+gradient*(context===1?u:1-u));
    return fill([at(angle-.10,a),at(angle+.10,a),at(angle+.10,b),at(angle-.10,b)],color);
   });
  }).flat();
  const probe=rail('comparison center brightness',1,match,.2,.9);
  return {lines:[rect(-.87,-.45,1.74,1.19,'#3b3b3b'),...rays,
   fill(circle(x0,y,r),gray(.72)),fill(circle(x1,y,r),gray(match)),L([probe.min,probe.max],border)],
   dots:[label(-.67,.75,'Test center'),label(.19,.75,'Your match'),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Test center code',.72),M('Comparison center code',match),M('Comparison minus test',match-.72)],
   data:[{label:'Ray brightness by normalized radius',points:path(32,u=>[u,context===2?.23:.23+gradient*(context===1?u:1-u)])}]};
 });

const chroma=(s:number):number[]=>[.62+s*.28,.55-s*.21,.48-s*.21];
add('Perceived saturation along surrounds',[
 P('Surround saturation',0,1,.01,.86),P('Comparison saturation',0,1,.01,.46),
 select('Context',['Contrasting surrounds','Matching surrounds','Plain swatches'])
],String.raw`\mathbf c(s)=\mathbf c_0+s\,\Delta\mathbf c,quad s_{\rm targets}=0.46`,
 'Compare two physically identical orange tiles on competing surrounds. Adjust the plain swatch to match the saturation you see, then remove the surrounds. The control coordinates describe an illustrative RGB family. They are not a perceptually uniform saturation scale.',
 ([surround,match,mode])=>{
  const backgroundA=rgb([.47-surround*.24,.48+surround*.02,.49+surround*.22]);
  const backgroundB=mode===1?backgroundA:rgb(chroma(surround));
  const tiles=mode===2?[]:[rect(-.88,-.27,.81,.87,backgroundA),rect(.07,-.27,.81,.87,backgroundB)];
  const target=rgb(chroma(.46));
  const probe=rail('plain swatch saturation',1,match,0,1,-.83);
  return {lines:[rect(-.93,-.55,1.86,1.27,panel),...tiles,rect(-.65,.02,.35,.32,target),rect(.30,.02,.35,.32,target),
   rect(-.16,-.51,.32,.25,rgb(chroma(match))),L([probe.min,probe.max],border)],
   dots:[label(-.83,.82,'Same starting tiles'),label(.21,-.39,'Your match'),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Physical target coordinates',.46),M('Comparison coordinate',match),M('Target RGB difference',0)],
   data:[{label:'Red, green and blue values of target tile',points:chroma(.46).map((value,i)=>[i+1,value])},
    {label:'Red, green and blue values of match tile',points:chroma(match).map((value,i)=>[i+1,value])}]};
 });

export function pulfrichPoint(seconds:number,delayMs:number,side:number):{actual:XYZ;apparent:XYZ;left:number;right:number}{
 const at=(t:number)=>.53*Math.sin(2*Math.PI*t/3);
 const x=at(seconds),lag=delayMs/1000,b=.27,screen=2;
 const left=at(seconds-(side===0?lag:0)),right=at(seconds-(side===1?lag:0));
 const z=screen*b/(b+(left-right));
 return {actual:[x,0,screen],apparent:[(left+right)*z/(2*screen),0,z],left,right};
}

add('Pulfrich delay demonstration',[
 P('Delay in one eye',0,120,1,74,'ms'),select('Delayed signal',['Left eye','Right eye']),
 P('Phase',0,3,.01,.50,'s'),select('Geometry',['Signals and paths','Trace current eye rays'])
],String.raw`Z_{\rm inferred}=\frac{Z_0b}{b+x_L-x_R}`,
 'Press Play or scrub the swing. Delaying one eye signal makes the two eyes report different horizontal positions while the bob changes direction. Follow the ray intersection and switch which eye is delayed. This is a geometry model and uses a shared screen for both signals.',
 ([delay,side,phase,show],time)=>{
  const t=phase+time;
  const current=pulfrichPoint(t,delay,side);
  const xy=([x,,z]:XYZ):Point=>[x*.87,-.62+z*.33];
  const q=xy(current.apparent),a=xy(current.actual),eyes=[xy([-.135,0,0]),xy([.135,0,0])];
  const pathData=path(96,u=>{const {apparent:[x,,z]}=pulfrichPoint(3*u,delay,side);return [x,z];});
  const probe=rail('swing phase',2,phase,0,3,-.86);
  return {lines:[rect(-.89,-.68,1.78,1.54,panel),L([[-.65,.04],[.65,.04]],border,2),
   L(pathData.map(([x,z])=>xy([x,0,z])),gold,2),
   ...(show?[L([eyes[0],q],cyan,1.7),L([eyes[1],q],coral,1.7)]:[]),
   L([[-.65,.62],[.65,.62]],cyan),L([[-.65,.43],[.65,.43]],coral),L([probe.min,probe.max],border)],
   dots:[D(current.left,.62,6,cyan),D(current.right,.43,6,coral),D(...a,5,white),D(...q,5,gold),
    D(...eyes[0],3,cyan),D(...eyes[1],3,coral),D(...probe.at,5,gold),
    label(-.83,.76,'Left and right eye signals'),label(-.84,-.38,'Top-view rays and inferred path')],
   handles:[probe],metrics:[M('Simulated disparity',current.left-current.right),M('Inferred depth',current.apparent[2]),M('Physical depth',2)],
   data:[{label:'Inferred world X and depth Z',points:pathData}]};
 });

add('Bistable plaid motion',[
 P('Angle between grating normals',35,145,1,98,'°'),P('Intersection darkening',0,1,.01,.54),
 select('Motion cue',['No arrows','One pattern','Two sliding gratings']),P('Phase',0,1,.01,.29)
],String.raw`\mathbf n_1\cdot\mathbf v=\mathbf n_2\cdot\mathbf v=v_s,\quad v_x=v_s/\cos(\theta/2)`,
 'Play the two crossing gratings. You may see a single plaid moving horizontally or two sheets sliding across one another. Adjust the tone at their crossings, then compare the motion of the whole lattice with the individual grating normals.',
 ([separation,overlap,cue,phase],time)=>{
  const n=46, s=1.36/n, half=separation*rad/2, c=Math.cos(half),d=Math.sin(half),shift=phase+time*.74;
  const level=(value:number)=>Math.cos(2*Math.PI*value)>.33;
  const cells=Array.from({length:n*n},(_,i)=>{
   const col=i%n,row=Math.floor(i/n),x=-.68+(col+.5)*s,y=-.68+(row+.5)*s;
   if(x*x+y*y>.68**2)return null;
   const a=level((x*c+y*d)*4.2-shift),b=level((x*c-y*d)*4.2-shift);
   const light=a&&b?mix(.45,.11,overlap):a||b?.53:.79;
   return rect(x-s/2,y-s/2+.09,s+.001,s+.001,gray(light));
  }).filter(p=>p!==null);
  const probe=rail('intersection darkening',1,overlap,0,1);
  const vectors=cue===1?arrow([-.24,.09],[.31,.09],gold):cue===2?[
   ...arrow([0,.09],[.43*c,.09+.43*d],cyan),...arrow([0,.09],[.43*c,.09-.43*d],coral)
  ]:[];
  return {lines:[...cells,L(circle(0,.09,.696),border),...vectors,L([probe.min,probe.max],border)],
   dots:[label(-.76,.86,'Crossing gratings'),D(...probe.at,5,gold)],handles:[probe],
   metrics:[M('Separation of normals',separation,'°'),M('Pattern speed per grating speed',1/c,'×'),M('Intersection gray code',mix(.45,.11,overlap))],
   data:[{label:'Component A, component B and pattern velocity',points:[[c,d],[c,-d],[1/c,0]]}]};
 });

function grating(x:number,y:number,size:number,angle:number,count:number,pattern='stripe'){
 const a=angle*rad, axis=point(Math.cos(a),Math.sin(a)),normal=point(-axis[1],axis[0]);
 if(pattern==='needle'){
  return [L([[x-size*axis[0],y-size*axis[1]],[x+size*axis[0],y+size*axis[1]]],bright,4)];
 }
 return Array.from({length:count},(_,i)=>{
  const offset=mix(-.93,.93,i/(count-1))*size,half=Math.sqrt(size*size-offset*offset);
  return L([[x+normal[0]*offset-axis[0]*half,y+normal[1]*offset-axis[1]*half],
   [x+normal[0]*offset+axis[0]*half,y+normal[1]*offset+axis[1]*half]],bright,2.5);
 });
}

add('Tilt aftereffect',[
 P('Adaptor tilt from vertical',-32,32,1,16,'°'),P('Test tilt from vertical',-20,20,1,0,'°'),
 select('Trial view',['Fixate the adaptor','Judge the test','Inspect true vertical']),select('Suggested exposure',['8 seconds','12 seconds'])
],String.raw`\Delta\theta=\theta_{\rm test}-0^\circ`,
 'Fixate the center of the tilted pattern for the suggested time and then switch to the test. Turn the test until it looks vertical. A short-lived aftereffect can make the test orientation appear repelled from the adapted tilt. Reveal the true vertical guide after making a judgment.',
 ([adaptor,test,stage,long],time)=>{
  const duration=long?12:8;
  const timer=stage===0?Math.min(duration,time):0;
  const probe=rail(stage?'test tilt':'adaptor tilt',stage?1:0,stage?test:adaptor,stage?-20:-32,stage?20:32);
  return {lines:[rect(-.85,-.53,1.70,1.22,panel),L(circle(0,.09,.48),border,1),
   ...grating(0,.09,.42,90-(stage?test:adaptor),13,stage?'needle':'stripe'),
   ...(stage===2?[L([[0,-.39],[0,.57]],cyan,1.4)]:[]),...cross(0,.09,coral),
   L([probe.min,probe.max],border)],
   dots:[label(-.79,.79,stage===0?'Fixate the coral cross':stage===1?'Adjust until the line looks vertical':'Cyan guide shows true vertical'),D(...probe.at,5,gold)],
   handles:[probe],metrics:[M('Suggested fixation duration',duration,'s'),
    ...(stage===0?[M('Current playback time',timer,'s')]:[M('Physical test tilt',test,'°')])],
   data:[{label:'Adaptor and test angles by stimulus index',points:[[0,adaptor],[1,test]]}]};
 });

export function tunnelRings(reverse:number):XYZ[][]{
 return Array.from({length:6},(_,i)=>{
  const z=reverse?3.4-i*.42:1.3+i*.42;
  const width=.70-i*.103,height=.47-i*.072;
  return [[-width*z,-height*z,z],[width*z,-height*z,z],[width*z,height*z,z],[-width*z,height*z,z]];
 });
}

add('Reversible tunnel',[
 P('Highlight ring',1,6,1,3),select('Depth hypothesis',['Receding tunnel','Projecting stack']),
 select('Evidence',['Front drawing only','Front drawing + depth profile'])
],String.raw`x=X/Z,\quad y=Y/Z`,
 'Follow the highlighted nested rectangle, then reverse which ring is nearest. The front view stays fixed. Inspect the side profile to compare two different depth arrangements that cast the same drawing.',
 ([focus,reverse,reveal])=>{
  const rings=tunnelRings(reverse);
  const projected=rings.map(r=>r.map(([x,y,z]):Point=>[x/z,y/z+.22]));
  const joins=projected[0].map((p,i)=>L([p,projected[5][i]],border,1.3));
  const profile=([,y,z]:XYZ):Point=>[mix(-.69,.69,(z-1)/2.6),-.55+y*.094];
  const probe=rail('highlight ring number',0,focus,1,6,-.86);
  return {lines:[rect(-.89,-.30,1.78,1.10,panel),...joins,
   ...projected.map((r,i)=>L([...r,r[0]],i===focus-1?gold:cyan,i===focus-1?3.6:1.5)),
   ...(reveal?rings.map((r,i)=>L([profile(r[0]),profile(r[2])],i===focus-1?gold:violet,i===focus-1?4:2)):[]),
   L([probe.min,probe.max],border)],
   dots:[label(-.81,.87,'One drawing, two depth orders'),...(reveal?[label(-.80,-.39,'Side depth profile')]:[]),D(...probe.at,5,gold)],
   handles:[probe],metrics:[M('Selected ring depth',rings[focus-1][0][2]),M('Outer ring depth',rings[0][0][2]),M('Inner ring depth',rings[5][0][2])],
   data:[{label:'Ring number and assigned depth',points:rings.map((r,i)=>[i+1,r[0][2]])}]};
 });

add('Müller-Lyer depth cue removal',[
 P('Lower comparison length',.60,1.40,.01,.92),P('Fin separation',0,.22,.01,0),
 select('Evidence',['Context and judgment','Remove fins','Overlay shafts'])
],String.raw`L=|x_{\rm right}-x_{\rm left}|`,
 'Adjust the lower shaft until it looks as long as the upper shaft. Pull the fins away, remove them, or put both shafts on the same baseline to measure the match. The fins can bias length judgments while the endpoints stay fixed.',
 ([length,detach,evidence])=>{
  const base=evidence===2?-.02:.38,test=evidence===2?.02:-.23;
  const shaft=(len:number,y:number,dir:number,color:string)=>{
   const start=-len/2,end=len/2;
   const fins=(x:number,sign:number)=>L([[x+sign*.13,y+.11],[x,y],[x+sign*.13,y-.11]],color,2);
   return [L([[start,y],[end,y]],color,3.4),
    ...(evidence===0?[fins(start-dir*detach,-dir),fins(end+dir*detach,dir)]:[])];
  };
  const probe=rail('lower comparison length',0,length,.60,1.40);
  return {lines:[rect(-.91,-.53,1.82,1.25,panel),...shaft(1,base,1,cyan),...shaft(length,test,-1,gold),
   ...(evidence===2?[-.5,.5].map(x=>L([[x,-.15],[x,.17]],white,1)):[]),L([probe.min,probe.max],border)],
   dots:[label(-.82,.82,evidence===2?'Aligned physical endpoints':'Match the lower shaft'),D(...probe.at,5,gold)],
   handles:[probe],metrics:evidence===0?[['Evidence','Match by eye']]:[M('Upper physical length',1),M('Lower physical length',length),M('Length difference',length-1)],
   data:[{label:'Physical start and end by shaft',points:[[-.5,.5],[-length/2,length/2]]}]};
 });

add('Brightness constancy with scene context',[
 P('Patch position',-.62,.62,.01,-.36),P('Comparison card value',.08,.86,.01,.43),
 select('Context',['Painted room scene','Show illumination map','Show material map'])
],String.raw`Y=\rho E`,
 'Move the gray tile across the window-lit floor and match its brightness on the separate card. The display computes luminance from a fixed material reflectance and changing illumination. Use the maps to separate brightness judgments from the encoded light level and material in this model.',
 ([position,match,mode])=>{
  const light=(x:number)=>.29+.68*clamp((x+.08)/.23);
  const floor=(x:number,y:number):Point=>[x,y];
  const reflected=.62;
  const patchY=reflected*light(position);
  const colors=(x:number,reflectance:number)=>linearGray(mode===1?light(x):mode===2?reflectance:reflectance*light(x));
  const tiles=Array.from({length:16},(_,i)=>{
   const x=-.86+i*1.72/16,cw=1.72/16;
   return [rect(x,-.23,cw+.002,.25,colors(x+.03,i%2?.36:.50)),rect(x,.02,cw+.002,.24,colors(x+.03,i%2?.51:.37))];
  }).flat();
  const probe={label:'patch position',parameter:0,at:floor(position,.015),min:floor(-.62,.015),max:floor(.62,.015)};
  return {lines:[rect(-.89,-.36,1.78,1.05,panel),rect(-.79,.31,1.57,.23,'#313a52'),...tiles,
   ...(mode===0?[L([[.09,.27],[.56,.62]],coral,1.4),L([[.21,.27],[.71,.62]],coral,1.4),L([[.33,.27],[.85,.62]],coral,1.4)]:[]),
   rect(position-.11,-.095,.22,.22,colors(position,reflected)),
   rect(-.21,-.78,.42,.27,linearGray(match))],
   dots:[label(-.84,.81,['Window-lit tile floor','Illumination alone','Material reflectance alone'][mode]),label(.24,-.61,'Fixed-light card')],
   handles:[probe],metrics:[M('Tile material reflectance',reflected),M('Tile illumination',light(position)),M('Tile linear luminance',patchY),M('Card linear luminance',match)],
   data:[{label:'Patch luminance by floor position',points:path(80,u=>{const x=mix(-.62,.62,u);return [x,reflected*light(x)];})}]};
 });

add('Two-color checker adaptation',[
 select('Trial',['Adapt to checker','Neutral test','Compare fields']),
 select('Inducer colors',['Copper and teal','Purple and green']),
 select('Cell assignment',['Original','Swapped']),select('Reported tint',['Undecided','Warm tint','Cool tint','No visible difference'])
],String.raw`\mathbf RGB_{i,j}^{\rm test}=(0.54,0.54,0.54)\quad\forall i,j`,
 'Look at the fixation cross while viewing the colored checker, then switch to the neutral test and report the tint you see near the center. Compare fields to inspect the original checker beside the test. Every neutral test cell has the same RGB value, even when a colored afterimage seems visible.',
 ([stage,palette,swap,report])=>{
  const colors=palette?['#8471ab','#799671']:['#ad7a6a','#629395'];
  const board=(cx:number,extent:number,test:boolean)=>{
   const size=extent/6;
   return Array.from({length:36},(_,i)=>{
    const col=i%6,row=Math.floor(i/6);
    return rect(cx-extent/2+col*size,.06-extent/2+row*size,size+.002,size+.002,
     test?gray(.54):colors[(row+col+swap)%2]);
   });
  };
  return {lines:[rect(-.89,-.69,1.78,1.45,panel),
   ...(stage===2?[...board(-.43,.68,false),...board(.43,.68,true)]:[...board(0,1.18,stage===1),...cross(0,.06,white,.037)])],
   dots:stage===2?[label(-.70,.63,'Inducer tiles'),label(.12,.63,'Neutral test')]:[
    label(-.82,.82,stage?'Report your perceived tint':'Fixate the center cross')],
   metrics:[['Trial stage',['Adaptation','Neutral test','Side-by-side reveal'][stage]],
    ['Reported tint',['Undecided','Warm tint','Cool tint','No visible difference'][report]],M('Neutral channel value',.54)],
   data:[{label:'Neutral test code by tile',points:Array.from({length:36},(_,i)=>[i+1,.54])}]};
 });


