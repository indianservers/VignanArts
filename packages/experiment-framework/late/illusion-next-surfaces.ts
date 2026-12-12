import {D,L,M,P,S,cyan,gold,lab,model,rad,select,white,type Bank,type Frame,type Point,type XYZ} from '../combined/tools';

export const illusionNextSurfaces:Bank={};
const add=(name:string,...definition:Parameters<typeof model>)=>lab(illusionNextSurfaces,name,model(...definition));
const tau=2*Math.PI, paper='#f2ead8', ink='#202635', muted='#68768f';
const clamp=(value:number,min=0,max=1)=>Math.max(min,Math.min(max,value));
const path=(n:number,sample:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>sample(i/n));
const ring=(x:number,y:number,radius:number,n=48)=>path(n,u=>[x+radius*Math.cos(tau*u),y+radius*Math.sin(tau*u)]);
const poly=(points:Point[],fill:string,stroke=fill,width=1):Frame['lines'][number]=>({...L([...points,points[0]],stroke,width),fill});
const rect=(x0:number,y0:number,x1:number,y1:number,fill:string,stroke=fill)=>poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],fill,stroke);
const gray=(value:number)=>rgb(value,value,value);
function rgb(...channels:number[]){
 const code=channels.map(channel=>{
  const value=clamp(channel);
  return Math.round(255*(value<=.0031308?12.92*value:1.055*value**(1/2.4)-.055));
 });
 return 'rgb('+code.join(',')+')';
}
const caption=(x:number,y:number,content:string,color=white)=>D(x,y,0,color,content);
const between=(value:number,min:number,max:number,start:Point,end:Point):Point=>{
 const u=(value-min)/(max-min);
 return [start[0]+u*(end[0]-start[0]),start[1]+u*(end[1]-start[1])];
};
const handle=(label:string,parameter:number,value:number,min:number,max:number,start:Point,end:Point)=>({
 label,parameter,at:between(value,min,max,start,end),min:start,max:end
});

add('Scintillating grid intensity control',[
 P('Disk luminance',.04,.94,.01,.84),P('Street luminance',.02,.55,.01,.12),
 P('Fixation column',-3,3,1,0),select('Intersection geometry',['Aligned','Disks removed','Disks shifted'])
],String.raw`C=(Y_{\rm disk}-Y_{\rm street})/(Y_{\rm disk}+Y_{\rm street})`,
 'Look at the fixation ring, then glance between intersections. Dark spots may appear inside bright disks away from your gaze. Change disk or street luminance independently, then shift the disks off the crossings. The picture stays still and contains no dark spots inside the disks.',
 ([disk,street,fix,mode])=>{
  const positions=Array.from({length:7},(_,i)=>(i-3)*.225);
  const lines=[rect(-.86,-.82,.86,.82,gray(.006)),
   ...positions.flatMap(p=>[rect(p-.024,-.79,p+.024,.79,gray(street)),rect(-.83,p-.024,.83,p+.024,gray(street))]),
   ...positions.flatMap(x=>positions.flatMap(y=>mode===1?[]:[poly(ring(x+(mode===2?.081:0),y,.039,20),gray(disk))]))];
  const probe=handle('fixation ring',2,fix,-3,3,[-.675,0],[.675,0]);
  lines.push(L(ring(...probe.at,.065,32),'#54b9d4',1.4));
  return {lines,dots:[D(...probe.at,2,cyan)],handles:[probe],
   metrics:[M('Disk to street luminance ratio',disk/street),M('Disk-street Michelson contrast',(disk-street)/(disk+street))],
   data:[{label:'Relative linear luminance by surface (0 field, 1 street, 2 disk)',points:[[0,.006],[1,street],...(mode===1?[]:[[2,disk] as Point])]}]};
 });

add('Isoluminant red–green edges',[
 P('Green luminance offset',-.11,.15,.001,.035),P('Red/green stripe pairs',2,9,1,5),
 select('View',['Color and luminance strip','Luminance only'])
],String.raw`Y_{\rm sRGB}=0.2126 R_{\rm lin}+0.7152 G_{\rm lin}+0.0722 B_{\rm lin}`,
 'Drag the balance toward zero. At nominal isoluminance the red and green stripes still differ in hue, while the grayscale diagnostic becomes flat. This uses linear-light sRGB weights. Individual eyes and uncalibrated screens can shift the actual perceptual match.',
 ([offset,count,mode])=>{
  const red=.16,green=red+offset,pitch=1.58/(2*count);
  const lines=[rect(-.85,-.53,.85,.76,'#202633'),
   ...Array.from({length:count*2},(_,i)=>{
    const value=i%2?green:red,x=-.79+i*pitch;
    const color=mode?gray(value):i%2?rgb(0,green/.7152,0):rgb(red/.2126,0,0);
    return [rect(x,0,x+pitch+.001,.61,color),rect(x,-.43,x+pitch+.001,-.24,gray(value))];
   }).flat()];
  const probe=handle('green-channel balance',0,offset,-.11,.15,[-.73,-.73],[.73,-.73]);
  lines.push(L([probe.min,probe.max],muted),L([between(0,-.11,.15,[-.73,-.78],[.73,-.78]),between(0,-.11,.15,[-.73,-.67],[.73,-.67])],cyan));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.79,.78,'Alternating red and green'),caption(-.76,-.224,'Computed luminance'),caption(-.72,-.65,'Balance green luminance')],handles:[probe],
   metrics:[M('Red relative luminance',red),M('Green relative luminance',green),M('Green minus red',offset)],
   data:[{label:'Linear luminance by stripe index',points:Array.from({length:count*2},(_,i)=>[i,i%2?green:red])}]};
 });

const occludedObjects=[
 {name:'Coral card',color:'#e98b78',outline:[[-.73,.45],[.19,.62],[.32,-.23],[-.59,-.38]] as Point[]},
 {name:'Blue medallion',color:'#74acd8',outline:ring(.26,.14,.47)},
 {name:'Gold ribbon',color:'#e3bd65',outline:[[-.64,-.16],[-.45,-.47],[.72,.15],[.54,.46]] as Point[]}
];
const stackOrders=[[0,1,2],[1,2,0],[2,0,1],[2,1,0],[0,2,1],[1,0,2]];
add('Occlusion ordering',[
 select('Stack, front to back',['Ribbon, medallion, card','Card, ribbon, medallion','Medallion, card, ribbon','Card, medallion, ribbon','Medallion, ribbon, card','Ribbon, card, medallion']),
 P('Explode the stack',0,100,1,0,'%'),select('Hidden contours',['Covered','Show complete outlines'])
],String.raw`\operatorname{visible}(x,y)=\arg\max_{i:(x,y)\in S_i} d_i`,
 'Reorder three opaque cutouts. Where an edge disappears into another edge, the resulting T-junction suggests which surface is in front. Explode the stack to inspect the hidden shapes, or draw their complete contours on top of the intact overlap.',
 ([preset,spread,reveal])=>{
  const order=stackOrders[preset];
  const separation=spread/100,zoom=.84-.46*separation;
  const objectCenter=[-.21,.26,.045];
  const offset=(index:number,rank:number)=>separation*((rank-1)*.55-objectCenter[index]*.38);
  const placed=order.map((index,rank)=>occludedObjects[index].outline.map(([x,y]):Point=>[zoom*x+offset(index,rank),zoom*y]));
  const lines=[rect(-.86,-.56,.86,.76,'#182235'),
   ...placed.flatMap((shape,rank)=>{
    const index=order[rank],color=occludedObjects[index].color;
    if(index!==1)return [poly(shape,color,'#182235',1.2)];
    return [poly(shape,color,'#182235',1.2),L(ring(zoom*.26+offset(index,rank),zoom*.14,zoom*.368), '#c3e2f5',2)];
   }),
   ...(reveal?placed.map((shape,rank)=>L([...shape,shape[0]],rank===2?white:'#f4e9b8',1.4)):[])];
  const probe=handle('layer separation',1,spread,0,100,[-.73,-.77],[.73,-.77]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.72,-.66,'Overlapped'),caption(.41,-.66,'Separated')],handles:[probe],
   metrics:[['In front',occludedObjects[order[2]].name],['Middle',occludedObjects[order[1]].name],['Behind',occludedObjects[order[0]].name]],
   data:[{label:'Painter rank by object (0 card, 1 medallion, 2 ribbon)',points:order.map((object,rank)=>[object,rank])}]};
 });

export function reliefHeight(x:number,z:number,sign:number,amplitude:number){
 return sign*amplitude*Math.max(0,1-x*x-z*z)**2;
}
const reliefShade=(x:number,z:number,sign:number,amplitude:number,angle:number)=>{
 const slope=4*sign*amplitude*Math.max(0,1-x*x-z*z);
 const nx=slope*x,nz=slope*z;
 return .07+.76*Math.max(0,(nx*Math.sin(angle)+Math.cos(angle))/Math.hypot(nx,1,nz));
};

add('Concave–convex relief',[
 P('Relief height',0,.48,.01,.32),P('Light tilt',-80,80,1,48,'°'),select('Comparison',['Opposite light directions','Same light direction'])
],String.raw`h=sA\max(0,1-x^2-z^2)^2,\quad Y\propto\max(0,\widehat{\mathbf n}\cdot\widehat{\mathbf l})`,
 'Compare a raised dome with a matching hollow. Opposite slopes under opposite light directions can produce identical shading, even though their measured center heights have opposite signs. Switch both to the same lighting or rotate the 3D surfaces to expose the hidden depth.',
 ([amp,tilt,comparison])=>{
  const light=tilt*rad;
  const sample=(i:number,x:number,z:number)=>reliefShade(x,z,i?-1:1,amp,i&&!comparison?-light:light);
  const n=32;
  const lines=[-.45,.45].flatMap((center,i)=>[
   ...Array.from({length:n*n},(_,tile)=>{
    const col=tile%n,row=Math.floor(tile/n),x=2*col/n-1,z=2*row/n-1;
    const luminance=sample(i,x+1/n,z+1/n), color=rgb(luminance*.81,luminance*.92,luminance);
    return rect(center+.36*x,.28+.36*z,center+.36*(x+2/n)+.0006,.28+.36*(z+2/n)+.0006,color);
   }),
   L(path(64,u=>{const x=2*u-1;return [center+.36*x,-.53+.44*reliefHeight(x,0,i?-1:1,amp)];}),i?cyan:gold,2.5),
   L([[center-.36,-.53],[center+.36,-.53]],muted,1.1)
  ]);
  const probe=handle('the common light tilt',1,tilt,-80,80,[-.73,-.84],[.73,-.84]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.80,.76,'Raised surface',gold),caption(.09,.76,'Hollow surface',cyan),caption(-.80,-.28,'Height sections')],handles:[probe],
   metrics:[M('Dome center height',amp),M('Hollow center height',-amp),M('Shading difference at x = 0.5',Math.abs(sample(0,.5,0)-sample(1,.5,0)))],
   data:[S('Dome height through the center',1,x=>reliefHeight(x,0,1,amp),-1),S('Hollow height through the center',1,x=>reliefHeight(x,0,-1,amp),-1),
    S('Dome image luminance',1,x=>sample(0,x,0),-1),S('Hollow image luminance',1,x=>sample(1,x,0),-1)]};
 });

add('Motion aftereffect',[
 P('Pattern speed',.15,1.25,.01,.63,'cycles/s'),select('Adaptation direction',['Rightward drift','Leftward drift']),
 P('Drift exposure',4,10,1,8,'s'),select('Protocol',['Play drift, then stop','Stationary control'])
],String.raw`Y(x,t)=Y_0+A\cos(2\pi[kx-s f\min(t,T)])`,
 'Press Play and keep your gaze on the center mark during the drift. As the pattern stops, the same stripes may seem to move in the opposite direction. Restart and reverse the drift to compare the expected aftereffect. The timeline confirms that the test image stays physically still.',
 ([speed,direction,exposure,control],time)=>{
  const sign=direction?-1:1;
  const adapting=!control&&time<exposure;
  const phase=control?0:sign*speed*Math.min(time,exposure);
  const lines=[rect(-.83,-.41,.83,.64,'#1d2838'),...Array.from({length:148},(_,i)=>{
   const x=(i+.5)/148*1.48-.74,halfHeight=.44*Math.sqrt(1-(x/.754)**2);
   const y=.19+.145*Math.cos(tau*(4.8*x-phase));
   return rect(x-1.48/296,.1-halfHeight,x+1.48/296+.0005,.1+halfHeight,rgb(y*.66,y*.93,y));
  })];
  const rail=(at:number)=>-.75+1.5*at/12,stop=rail(exposure);
  lines.push(rect(rail(0),-.65,stop,-.57,control?muted:'#3d849e'),rect(stop,-.65,rail(12),-.57,'#5a577a'));
  const probe=handle('the end of the exposure',2,exposure,4,10,[rail(4),-.79],[rail(10),-.79]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(0,.1,4,'#fff4d8'),D(rail(time),-.61,5,gold),D(...probe.at,5,gold),caption(-.77,.76,'Fixate the mark during drift'),
   caption(-.75,-.51,control?'Stationary control':'Moving exposure'),caption(stop-.03,-.51,'Still test')],handles:[probe],
   metrics:[['Protocol phase',control?'Stationary throughout':adapting?'Drift exposure':'Stationary test'],M('Displayed drift rate',adapting?sign*speed:0,'cycles/s'),M('Stop time',exposure,'s')],
   data:[{label:'Physical stripe phase (cycles) by elapsed time (s)',points:[[0,0],[exposure,control?0:sign*speed*exposure],[12,control?0:sign*speed*exposure]]}]};
 });

const wing=[[0,.27],[-.24,.47],[-.51,.42],[-.64,.27],[-.61,.10],[-.53,-.05],[-.41,-.18],[-.25,-.20],[-.23,-.32],[-.11,-.37],[0,-.18]] as Point[];
const moth=(cx:number,cy:number)=>[
 ...wing.map(([x,y]):Point=>[cx+.67*x,cy+.76*y]),
 ...wing.slice(1,-1).reverse().map(([x,y]):Point=>[cx-.67*x,cy+.76*y]),
];
const noise=(i:number)=>{const n=Math.sin(i*17.248+3.61)*18231.845;return n-Math.floor(n);};
add('Camouflage edge disruption',[
 P('Contour interruption',0,100,1,74,'%'),P('Moth location on bark',-.23,.23,.01,.17),select('Field view',['Search the bark','Reveal moth contour','Flatten the background'])
],String.raw`f_{\rm intact}=1-f_{\rm interrupted}`,
 'Find the bark-colored moth. Its outline is easier to follow when the dark pattern stops before the boundary. Increase the interruption and the dark wing markings cross into similarly colored bark. Reveal the contour after searching. The fraction measures the drawn outline breaks, not a probability of detection.',
 ([amount,cx,mode])=>{
  const cy=.05,outline=moth(cx,cy),grain='#9a7b63',dark='#695c4d';
  const lines=[rect(-.86,-.65,.86,.68,'#8c7561'),
   ...Array.from({length:mode===2?0:68},(_,i)=>{
    const x=-.82+1.64*noise(i),y=-.63+1.16*noise(i+121),hi=Math.min(.66,y+.035+.38*noise(i+221));
    return L(path(8,u=>[x+.02*Math.sin(u*2.4+5*x)*u,y+(hi-y)*u]),[dark,'#a99378','#584b45','#b2977c'][i%4],.6+3.8*noise(i+444));
   }),poly(outline,grain)];
  let interrupted=0,total=0;
  const breaks:number[]=[];
  for(let i=0;i<outline.length;i++){
   const next=outline[(i+1)%outline.length],p=outline[i];
   const edgeLength=Math.hypot(next[0]-p[0],next[1]-p[1]);
   const breakFraction=amount/100;
   const a=between(.5-breakFraction/2,0,1,p,next),b=between(.5+breakFraction/2,0,1,p,next);
   lines.push(L([p,a],dark,1.5),L([b,next],dark,1.5));
   if(amount){
    const toward=(q:Point,factor:number):Point=>[q[0]+(cx-q[0])*factor,q[1]+(cy-q[1])*factor];
    lines.push(poly([toward(a,.19),toward(b,.17),toward(b,-.12),toward(a,-.13)],i%3===0?'#b39778':dark));
   }
   total+=edgeLength;
   interrupted+=edgeLength*breakFraction;
   breaks.push(edgeLength*breakFraction);
  }
  lines.push(L([[cx,cy-.14],[cx,cy+.19]],'#695d51',4));
  if(mode===1)lines.push(L([...outline,outline[0]],gold,2));
  const probe=handle('contour interruption',0,amount,0,100,[-.72,-.94],[.72,-.94]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.82,.81,'Find the moth'),caption(-.72,-.83,'Contour interruption')],handles:[probe],
   metrics:[M('Outline used by crossing marks',100*interrupted/total,'%'),['Location reveal',mode===1?'Contour on':'Contour off']],
   data:[{label:'Interrupted length by outline segment',points:breaks.map((length,i)=>[i,length])}]};
 });

export const MIRROR_RADIUS=.25;
export const MIRROR_HEIGHT=.96;
export const mirrorTarget=(shape:number):Point[]=>shape
 ?[[0,.36],[.16,.235],[0,.11],[-.16,.235],[0,.36]].flatMap((p,i,vertices)=>i===vertices.length-1?[p as Point]:path(18,u=>between(u,0,1,p as Point,vertices[i+1] as Point)))
 :path(96,u=>{
  const a=tau*u;
  return [.0105*Math.sin(a)**3*16,.115+.0095*(17+13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))];
 });

export function mirrorRay(p:Point,elevation:number):{hit:XYZ,floor:XYZ}{
 const [x,v]=p, a=Math.asin(clamp(x/MIRROR_RADIUS,-1,1)),angle=elevation*rad;
 const z=MIRROR_RADIUS*Math.cos(a),y=(v+z*Math.sin(angle))/Math.cos(angle);
 const run=y/Math.tan(angle);
 return {hit:[x,y,z],floor:[x+run*Math.sin(2*a),0,z+run*Math.cos(2*a)]};
}

add('Mirror anamorphosis',[
 P('Eye elevation',22,50,1,34,'°'),select('Reflected emblem',['Heart','Diamond']),select('Ray overlay',['Hidden','Trace sample rays'])
],String.raw`\mathbf r=2(\mathbf n\cdot\mathbf e)\mathbf n-\mathbf e,\quad \mathbf F=\mathbf H-\frac{H_y}{r_y}\mathbf r`,
 'Choose an emblem, then tilt the modeled line of sight. The copper pattern on the floor stretches or contracts so rays reflected by the cylindrical mirror still form that emblem at the selected angle. The model uses parallel viewing rays, as if the eye were far away. Turn on the ray traces to see how floor points reach the mirror.',
 ([elevation,shape,trace])=>{
  const target=mirrorTarget(shape),rays=target.map(p=>mirrorRay(p,elevation));
  const floor=([x,,z]:XYZ):Point=>[-.45+.31*x,.53-.61*z];
  const front=([x,y]:Point):Point=>[.47+1.6*x,.01+1.62*y];
  const hits=rays.map(r=>floor(r.hit)),drawing=rays.map(r=>floor(r.floor));
  const lines=[rect(-.86,-.51,-.04,.70,'#2a363e'),rect(.07,-.14,.87,.70,'#172337'),
   ...Array.from({length:24},(_,i)=>{
    const x=.082+i*.0324,reflection=.5+.5*Math.cos((i/23-.33)*Math.PI*1.6);
    return rect(x,-.08,x+.0327,.65,rgb(.035+.06*reflection,.08+.08*reflection,.11+.095*reflection));
   }),
   ...Array.from({length:7},(_,i)=>L([floor([-1.28,0,.25*i]),floor([1.28,0,.25*i])],'#485461',.65)),
   poly(ring(-.45,.53,MIRROR_RADIUS*.31).map(([x,y]):Point=>[x,.53+(y-.53)*(.61/.31)]),'#60748e','#9cb9ca',1),
   L(drawing,'#f4b876',3),L(target.map(front),gold,3),
   ...(trace?[5,19,35,55,71].map(i=>L([drawing[i],hits[i]],'#80cadc',1)):[])];
  const probe=handle('eye elevation',0,elevation,22,50,[-.73,-.76],[.73,-.76]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.84,.79,'Floor pattern'),caption(.08,.79,'Mirror image'),caption(-.72,-.68,'Eye elevation')],handles:[probe],
   metrics:[M('Eye elevation',elevation,'°'),M('Farthest floor mark',Math.max(...rays.map(({floor:[x,,z]})=>Math.hypot(x,z))))],
   data:[{label:'Emblem in orthographic mirror image',points:target},{label:'Floor marks x and z',points:rays.map(({floor:[x,,z]})=>[x,z])}]};
 });

add('Oppel–Kundt filled space',[
 P('Unfilled span',.48,1.38,.01,1.08),P('Internal marks',0,14,1,9),select('Length guides',['Hide guides','Show endpoints against ruler'])
],String.raw`\Delta L=L_{\rm empty}-L_{\rm filled}\;\;(L_{\rm filled}=1.08)`,
 'Drag the plain right-hand endpoint until the empty space looks as wide as the tick-filled space. A subdivided interval can appear longer than an empty interval. Reveal the common ruler to check the physical spans, then change the mark count and try another match.',
 ([empty,count,reveal])=>{
  const start=-.68,filled=1.08,top=.33,bottom=-.30;
  const probe=handle('empty span endpoint',0,empty,.48,1.38,[start+.48,bottom],[start+1.38,bottom]);
  const tick=(x:number,y:number,h:number)=>L([[x,y-h],[x,y+h]],ink,2.6);
  const lines=[rect(-.83,-.62,.83,.67,paper),
   tick(start,top,.132),tick(start+filled,top,.132),tick(start,bottom,.132),tick(start+empty,bottom,.132),
   ...Array.from({length:count},(_,i)=>tick(start+(i+1)*filled/(count+1),top,.098)),
   ...(reveal?[L([[start,-.52],[start,.54]],'#a57150',1),L([[start+filled,-.52],[start+filled,.54]],'#a57150',1),
    L([[start,-.53],[start+empty,-.53]],'#804d33',2),...Array.from({length:7},(_,i)=>tick(start+i*.18,-.52,.026))]:[])];
  return {lines,dots:[D(...probe.at,5,'#95411c'),caption(-.79,.83,'Filled span'),caption(-.79,-.78,'Drag the plain right endpoint')],handles:[probe],
   metrics:[M('Interior marks',count),...(reveal?[M('Filled span',filled),M('Empty span',empty),M('Empty minus filled',empty-filled)]:[['Length comparison','Reveal the guides to measure']] as [string,string][])],
   data:[{label:'Physical span (1 filled, 2 empty)',points:[[1,filled],[2,empty]]}]};
 });

add('Benary cross',[
 P('Right triangle gray',.10,.66,.005,.31),select('Cross context',['Full cross','Triangles on one background','Add equal-value samples'])
],String.raw`\Delta Y=Y_{\rm right}-Y_{\rm left},\quad Y_{\rm left}=0.31`,
 'Adjust the right triangle until it looks as light as the left one. One triangle fills a corner of the cross while one interrupts the dark arm. They can look different even when their gray levels match. Hide the surround to check your match. The task illustrates how edge placement and grouping influence lightness.',
 ([value,show])=>{
  const left=.31,cross='#202029',triangleLeft=[[-.645,.12],[-.375,.12],[-.645,-.15]] as Point[];
  const triangleRight=[[.145,.12],[.415,.12],[.145,.39]] as Point[];
  const lines=[rect(-.86,-.57,.86,.70,'#f3f0ec'),
   ...(show===1?[]:[rect(-.145,-.46,.145,.61,cross),rect(-.71,-.15,.71,.12,cross)]),
   poly(triangleLeft,gray(left)),poly(triangleRight,gray(value)),
   ...(show===2?[rect(-.47,-.50,-.19,-.36,gray(left)),rect(.19,-.50,.47,-.36,gray(value))]:[])];
  const probe=handle('right triangle gray',0,value,.10,.66,[-.74,-.76],[.74,-.76]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.73,-.88,'Match the right triangle to the left')],handles:[probe],
   metrics:show?[M('Left relative luminance',left),M('Right relative luminance',value),M('Right minus left',value-left)]:[['Measurement','Hide the context or add samples to compare luminance']],
   data:[{label:'Target relative luminance (0 left, 1 right)',points:[[0,left],[1,value]]}]};
 });

add('Color-spreading transparency',[
 P('Colored spoke rotation',0,30,1,0,'°'),select('Spoke color',['Rose','Teal','Violet']),select('Pixel evidence',['Stimulus','Mark uncolored sample sites','Real colored overlay'])
],String.raw`\Delta\theta=\theta_{\rm inner}-\theta_{\rm outer}`,
 'Look for a transparent colored disk where inner spokes line up with dark outer spokes. Turn the inner spokes out of alignment to test the role of continuity. Mark the untouched spaces between spokes or add a real tint for comparison. The default image only colors the spokes.',
 ([angle,hue,show])=>{
  const foreground=['#df6a76','#36aaa0','#9c72d1'][hue],tint=['#f0c8c6','#c4e8db','#e2d5eb'][hue];
  const sheet='#f5efd9',cx=0,cy=.05,r=.29;
  const pos=(theta:number,distance:number):Point=>[cx+distance*Math.cos(theta),cy+distance*Math.sin(theta)];
  const lines=[rect(-.79,-.61,.79,.67,sheet),...(show===2?[poly(ring(cx,cy,r),tint)]:[]),
   ...Array.from({length:8},(_,i)=>{
    const a=i*tau/8,b=a+angle*rad;
    return [L([pos(a,r),pos(a,.61)],ink,2.8),L([pos(b,0),pos(b,r)],foreground,2.8)];
   }).flat()];
  const probe=handle('inner spoke twist',0,angle,0,30,[-.73,-.80],[.73,-.80]);
  lines.push(L([probe.min,probe.max],muted));
  const sampleSites=Array.from({length:8},(_,i)=>pos((i+.5)*tau/8+angle*rad,.21));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.76,.80,'Do you see a transparent disk?'),...(show===1?sampleSites.map(q=>D(...q,2,ink)):[])],handles:[probe],
   metrics:[M('Contour rotation mismatch',angle,'°'),['Pixels between spokes',show===2?'Tinted by the overlay':'Paper color']],
   data:[{label:'Inner spoke angle versus outer spoke angle (degrees)',points:Array.from({length:8},(_,i)=>[i*45,i*45+angle])}]};
 });

const terrain=[[-.48,.22,.166],[-.15,.43,.102],[.14,.14,.19],[.51,.31,.109],[-.43,-.22,.12],[-.08,-.28,.135],[.46,-.28,.177]];
add('Shading-from-light ambiguity',[
 P('Tile rotation',0,180,1,0,'°'),select('Assumed light source',['Above the page','Below the page']),select('Evidence',['Terrain only','Show fixed sample values'])
],String.raw`Y(\theta)=Y_0+A\cos\theta,\;\;\operatorname{sgn}(h)\text{ depends on the assumed light}`,
 'Interpret the disks as craters or mounds, rotate the tile halfway, then decide again. The two tone patterns have simply turned upside down. A common assumption that light comes from above can reverse which disks look raised. Change the indicated light direction without changing the image.',
 ([angle,light,reveal])=>{
  const a=angle*rad,centerY=.04;
  const turn=(x:number,y:number):Point=>[x*Math.cos(a)-y*Math.sin(a),centerY+x*Math.sin(a)+y*Math.cos(a)];
  const lines=[poly(ring(0,centerY,.72,72),'#a58776','#cfb494',1.6)];
  lines.push(...Array.from({length:90},(_,i)=>{
   const theta=tau*noise(i+40),r=.71*Math.sqrt(noise(i+140));
   const [x,y]=turn(r*Math.cos(theta),r*Math.sin(theta));
   return L([[x,y],[x+.008,y+.004]],i%3?'#b0927f':'#947969',1.1);
  }));
  terrain.forEach(([cx,cy,r],i)=>{
   const shade=i%3===0?-1:1;
   for(let slice=0;slice<32;slice++){
    const y0=-1+2*slice/32,y1=-1+2*(slice+1)/32;
    const width=(y:number)=>r*Math.sqrt(Math.max(0,1-y*y));
    const luma=.33+.23*shade*(y0+y1)/2;
    lines.push(poly([turn(cx-width(y0),cy+r*y0),turn(cx+width(y0),cy+r*y0),turn(cx+width(y1),cy+r*y1),turn(cx-width(y1),cy+r*y1)],rgb(luma*1.14,luma*.85,luma*.71)));
   }
  });
  const y=light?-.55:.62;
  lines.push(L([[.76,y],[.76,y+(light?.20:-.20)]],gold,2),L([[.72,y+(light?.15:-.15)],[.76,y+(light?.20:-.20)],[.80,y+(light?.15:-.15)]],gold,2));
  const probe=handle('the tile rotation',0,angle,0,180,[-.74,-.82],[.74,-.82]);
  lines.push(L([probe.min,probe.max],muted));
  const [cx,cy,r]=terrain[0],samples=[turn(cx,cy+r*.66),turn(cx,cy-r*.66)];
  return {lines,dots:[D(...probe.at,5,gold),caption(-.78,.83,'Rotate the same terrain image'),caption(.67,y+(light?-.09:.07),'Light',gold),
   ...(reveal?samples.map((q,i)=>D(...q,3,white,i?'Lighter':'Darker')):[])],handles:[probe],
   metrics:[M('Image rotation',angle,'°'),['Suggested illumination',light?'Below':'Above'],['Source luminance range','0.10 to 0.56']],
   data:[{label:'Source luminance by vertical position on marked disk',points:[[-1,.56],[0,.33],[1,.10]]}]};
 });

function schroderOutline(count:number){
 const depth=.21,width=1.07/(count+1),rise=.68/count;
 const a:Point[]=[[-.535-depth/2,.34-depth/2]];
 for(let i=0;i<=count;i++){
  const [x,y]=a.at(-1)!;
  a.push([x+width,y]);
  if(i<count)a.push([x+width,y-rise]);
 }
 const b=a.map(([x,y]):Point=>[x+depth,y+depth]);
 return [a,b];
}

add('Schröder stairs',[
 P('Rotate the drawing',0,180,1,0,'°'),P('Risers',3,8,1,5),select('Depth cue',['No face cue','Highlight the left wall','Highlight the right wall'])
],String.raw`\mathbf p'=R(\theta)\mathbf p,\quad 0\leq\theta\leq\pi`,
 'Turn the same line drawing upside down. The stair treads can appear upright or hang from above. The same set of edges supports either depth order. Highlight a wall to help one interpretation emerge, then turn the cue off and see if it persists.',
 ([angle,count,cue])=>{
  const [a,b]=schroderOutline(count),theta=angle*rad;
  const rotate=([x,y]:Point):Point=>[x*Math.cos(theta)-y*Math.sin(theta),.05+x*Math.sin(theta)+y*Math.cos(theta)];
  const first=a.map(rotate),second=b.map(rotate);
  const [x0,y0]=a[0],[x1,y1]=a.at(-1)!;
  const [x2,y2]=b[0],[x3]=b.at(-1)!;
  const wallA=[...first,rotate([x0,y1])],wallB=[...second,rotate([x3,y2])];
  const wallColor=(wall:number)=>cue===wall?(wall===1?'#b6d5d8':'#e7c498'):paper;
  const lines=[rect(-.87,-.63,.87,.73,paper),poly(wallA,wallColor(1),ink,2),poly(wallB,wallColor(2),ink,2),
   L(first,ink,2.4),L(second,ink,2.4),...first.map((p,i)=>L([p,second[i]],ink,1.9))];
  const probe=handle('the drawing rotation',0,angle,0,180,[-.74,-.83],[.74,-.83]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(...probe.at,5,gold),caption(-.81,.84,'The reversible stair drawing')],handles:[probe],
   metrics:[M('Rotation',angle,'°'),M('Risers',count),M('Corresponding edge separation',Math.hypot(x2-x0,y2-y0))],
   data:[{label:'First staircase edge after rotation',points:first},{label:'Second staircase edge after rotation',points:second},
    {label:'Wall corner x coordinates for cue comparison',points:[[0,x1],[1,x3]]}]};
 });

add('Enigma illusion',[
 P('Spokes',32,128,4,92),P('Channel width',.022,.074,.002,.050),select('Annulus control',['Open channels','Block channels with small disks','Remove the radial pattern'])
],String.raw`\theta_i=2\pi i/N,\quad\omega_{\rm stimulus}=0`,
 'Fixate the center of the stationary wheel. You may see streaming around one or more annuli. Add small stationary disks to interrupt the channels, or replace the radial pattern with a plain field. The raster is held fixed throughout playback.',
 ([spokes,width,control])=>{
  const centerY=.075,outer=.64,radii=[.216,.37,.526],levels=['#dda783','#8aa3c8','#d1a0ad'],dark='#252831';
  const at=(r:number,a:number):Point=>[r*Math.cos(a),centerY+r*Math.sin(a)];
  const lines=[poly(ring(0,centerY,outer,128),paper)];
  if(control!==2)for(let i=0;i<spokes;i++){
   const start=tau*i/spokes,end=tau*(i+.52)/spokes;
   lines.push(poly([at(0,0),at(outer,start),at(outer,end)],dark));
  }
  radii.forEach((r,index)=>{
   const segments=96;
   for(let j=0;j<segments;j++){
    const a=tau*j/segments,b=tau*(j+1.02)/segments;
    lines.push(poly([at(r-width/2,a),at(r+width/2,a),at(r+width/2,b),at(r-width/2,b)],levels[index]));
   }
   if(control===1)for(let i=0;i<12;i++){
    const p=at(r,tau*i/12);
    lines.push(poly(ring(...p,width*.28,10),dark));
   }
  });
  lines.push(poly(ring(0,centerY,.074,44),'#bb937d'),L(ring(0,centerY,outer,128),'#cbb9a5',1));
  const probe=handle('annular channel width',1,width,.022,.074,[-.73,-.80],[.73,-.80]);
  lines.push(L([probe.min,probe.max],muted));
  return {lines,dots:[D(0,centerY,3,dark),D(...probe.at,5,gold),caption(-.77,.84,'Fixate the center of the wheel')],handles:[probe],
   metrics:[M('Physical rotation speed',0,'°/s'),M('Radial spokes',control===2?0:spokes),M('Channel width',width),M('Channel interruptions',control===1?36:0)],
   data:[{label:'Inner and outer radii by channel index',points:radii.flatMap((radius,i)=>[[i,radius-width/2],[i,radius+width/2]] as Point[])}]};
 });

// Fixed glyph strokes keep target legibility independent of device fonts.
const glyphs:Record<string,Point[][]>={
 H:[[[-1,-1],[-1,1]],[[1,-1],[1,1]],[[-1,0],[1,0]]],
 N:[[[-1,-1],[-1,1],[1,-1],[1,1]]],
 F:[[[-1,-1],[-1,1],[1,1]],[[-1,.15],[.65,.15]]],
 K:[[[-1,-1],[-1,1]],[[1,1],[-1,-.15],[1,-1]]],
 T:[[[-1,1],[1,1]],[[0,1],[0,-1]]],
 V:[[[-1,1],[0,-1],[1,1]]],
 X:[[[-1,1],[1,-1]],[[-1,-1],[1,1]]],
 Y:[[[-1,1],[0,.05],[1,1]],[[0,.05],[0,-1]]]
};
const letterNames=['H','N','F','K','T','V','X','Y'];
add('Crowding of peripheral letters',[
 P('Flanker spacing',.11,.34,.01,.16),P('Target distance from fixation',.35,.92,.01,.79),
 P('Trial card',1,8,1,3),select('Flankers',['Radial','Tangential','None']),
 select('Answer',['Hide','Reveal'])
],String.raw`r=d_{\rm flanker}/e_{\rm target}`,
 'Keep your gaze on the fixation cross and try to identify the middle letter. Widen the spacing or remove the flankers while preserving target size and contrast. Change the trial card before trying again. The spacing-to-eccentricity ratio describes the display geometry. Your own crowding threshold depends on viewing distance and observer.',
 ([spacing,eccentricity,trial,mode,show])=>{
  const width=.044,height=.066,fix:Point=[-.47,.20],target:Point=[fix[0]+eccentricity,fix[1]];
  const index=(trial*5+2)%letterNames.length, answer=letterNames[index];
  const placements:{letter:string;at:Point}[]=[{letter:answer,at:target}];
  if(mode!==2)for(const side of [-1,1]){
   const at:Point=mode?[target[0],target[1]+side*spacing]:[target[0]+side*spacing,target[1]];
   placements.push({letter:letterNames[(index+(side===1?3:5))%letterNames.length],at});
  }
  const probe=handle('flanker spacing',0,spacing,.11,.34,[-.73,-.72],[.73,-.72]);
  const lines=[rect(-.85,-.38,.85,.70,paper),
   L([[fix[0]-.032,fix[1]],[fix[0]+.032,fix[1]]],ink,2),L([[fix[0],fix[1]-.032],[fix[0],fix[1]+.032]],ink,2),
   ...placements.flatMap(({letter,at:[cx,cy]})=>glyphs[letter].map(stroke=>L(stroke.map(([x,y]):Point=>[cx+width*x,cy+height*y]),ink,2.5))),
   ...(show?[L(ring(...target,.092,44),'#b53635',1.4)]:[]),
   L([probe.min,probe.max],muted)];
  return {lines,dots:[D(...probe.at,5,gold),caption(-.79,.82,'Keep looking at the cross'),caption(-.72,-.60,'Flanker spacing')],
   handles:[probe],metrics:[mode<2?M('Spacing / eccentricity',spacing/eccentricity):['Spacing / eccentricity','No flankers'],['Target letter',show?answer:'Hidden until reveal']],
   data:[{label:'Glyph centers on the display',points:placements.map(({at})=>at)}]};
 });

export const perspectiveDepths=(near:number,far:number)=>[near,near+far];
add('Orthographic versus perspective ambiguity',[
 P('Front object distance',1,6,.05,2),P('Depth gap',0,9,.05,3),select('Projection view',['Compare both','Orthographic only','Perspective only'])
],String.raw`h_{\rm ortho}=sH,\quad h_{\rm persp}=fH/z\quad(H_A=H_B)`,
 'Move the rear object away from the eye in the plan view. Identical objects retain equal height under orthographic projection. Under perspective, their height ratio equals their inverse depth ratio. A large distant object can match the projected height of a smaller nearer one.',
 ([near,gap,view])=>{
  const depths=perspectiveDepths(near,gap),height=(depth:number,mode:number)=>mode?.58/depth:.46;
  const objectColors=['#ecbc73','#79cbd1'], floorY=-.03;
  const plan=(depth:number,offset=0):Point=>[-.76+.10*depth,-.59+offset];
  const positions=depths.map((z,i)=>plan(z,i?.115:-.065)),eye=plan(0,.01);
  const views=view?[view-1]:[0,1];
  const lines=[rect(-.84,-.83,.84,-.33,'#233147'),L([plan(0,.02),plan(15,.02)],muted),
   ...positions.map((end,i)=>L([eye,end],objectColors[i],1.5))];
  const dots=[D(...eye,5,white),caption(-.81,-.90,'Plan view'),
   ...positions.map((p,i)=>D(...p,5,objectColors[i]))];
  views.forEach((mode,i)=>{
   const center=views.length===1?0:i?.44:-.44;
   lines.push(rect(center-.37,-.13,center+.37,.67,'#28354b'),L([[center-.31,floorY],[center+.31,floorY]],muted,1));
   depths.forEach((depth,index)=>{
    const h=height(depth,mode),x=center+(index?.16:-.16),w=h*.31;
    lines.push(poly([[x-w,floorY],[x+w,floorY],[x+w,floorY+h*.72],[x,floorY+h],[x-w,floorY+h*.72]],objectColors[index]));
   });
   dots.push(caption(center-.32,.78,mode?'Perspective rays':'Parallel rays'));
  });
  const probe=handle('the rear object in plan view',1,gap,0,9,plan(near,.115),plan(near+9,.115));
  dots.push(D(...probe.at,5,objectColors[1]));
  return {lines,dots,handles:[probe],
   metrics:[M('Orthographic back / front',1),M('Perspective back / front',near/(near+gap)),M('Actual height ratio',1)],
   data:[{label:'Orthographic image height by depth',points:depths.map(z=>[z,height(z,0)])},
    {label:'Perspective image height by depth',points:depths.map(z=>[z,height(z,1)])}]};
 });
