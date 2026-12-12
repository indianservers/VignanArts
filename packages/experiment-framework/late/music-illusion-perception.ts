import {D,L,M,P,S,cyan,gold,lab,lerp,model,pink,rad,select,violet,white,type Bank,type Point} from '../combined/tools';
import type {ViewHandle} from '../models';
import {curve} from '../../geometry-engine';
import {ambiguousCylinderRim,amesGeometry,pinhole,type ScenePoint} from './music-illusion-geometry';

export const perceptionIllusions:Bank={};
const neutral='#4e5870';
const line=(points:Point[],color:string,width=1.4)=>L(points,color,width);
const poly=(points:Point[],fill:string,edge='transparent',width=1)=>({...line([...points,points[0]],edge,width),fill});
const rectangle=(x0:number,y0:number,x1:number,y1:number,fill:string,edge?:string)=>
 poly([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],fill,edge);
const disk=(x:number,y:number,rx:number,ry:number,fill:string,edge?:string)=>
 poly(curve(42,t=>[x+rx*Math.cos(2*Math.PI*t),y+ry*Math.sin(2*Math.PI*t)]),fill,edge);
const label=(x:number,y:number,name:string,color=white)=>D(x,y,2.2,color,name);
const range=(count:number)=>Array.from({length:count},(_,i)=>i);
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const gray=(x:number)=>'rgb('+[x,x,x].map(v=>Math.round(255*clamp(v))).join(',')+')';
const gray8=(x:number)=>gray(x/255);
const rail=(title:string,parameter:number,value:number,min:number,max:number,y=-.80,x0=-.76,x1=.76):ViewHandle=>
 ({label:title,parameter,at:[lerp(x0,x1,(value-min)/(max-min)),y],min:[x0,y],max:[x1,y]});
const railLine=(handle:ViewHandle)=>line([handle.min,handle.max],neutral,1.6);
const series=(name:string,values:number[])=>({label:name,points:values.map((v,i):Point=>[i+1,v])});
const legend=(left:string,right:string,y=.79)=>[label(-.83,y,left,cyan),label(.22,y,right,gold)];
const add=(name:string,...args:Parameters<typeof model>)=>lab(perceptionIllusions,name,model(...args));

add('Checker Shadow',[
 P('Shadow strength',0,75,1,50,'%'),select('Compare target patches',['In the scene','Bridge with target A','Side by side'])
],String.raw`g_B=g_{\rm lit}(1-s),\quad g_A=g_{\rm dark}`,
 'Judge the two selected squares in the checkerboard, then connect them with a strip of A’s gray or lift them onto the same neutral surround. With the default shadow, the two displayed target values are identical. Shadow cues and checker context can still make B look lighter. The readout reports screen values rather than surface reflectance.',
 ([strength,comparison])=>{
  const warp=(u:number,v:number):Point=>[-.85+1.38*u+.31*v,-.57+.09*u+.91*v];
  const shadowAt=(u:number,v:number)=>{
   const across=Math.abs(u-(.38+.60*v));
   return clamp((.21-across)/.065)*clamp((v-.20)/.17);
  };
  const cell=(i:number,j:number)=>{
   const base=(i+j)%2?204:102;
   return Math.round(base*(1-strength/100*shadowAt((i+.5)/7,(j+.5)/6)));
  };
  const a=cell(1,1),b=cell(4,3);
  const first=warp(1.5/7,1.5/6),second=warp(4.5/7,3.5/6);
  const foot=warp(.91,.94);
  const control=rail('shadow strength',0,strength,0,75);
  const board=range(6).flatMap(j=>range(7).map(i=>poly([
   warp(i/7,j/6),warp((i+1)/7,j/6),warp((i+1)/7,(j+1)/6),warp(i/7,(j+1)/6)
  ],gray8(cell(i,j)))));
  return {
   lines:comparison===2?[
    rectangle(-.80,-.53,.80,.61,gray8(135)),
    rectangle(-.59,-.29,-.13,.31,gray8(a)),rectangle(.13,-.29,.59,.31,gray8(b)),railLine(control)
   ]:[...board,
    disk(foot[0],foot[1],.105,.052,'#244a43'),
    rectangle(foot[0]-.105,foot[1],foot[0]+.105,foot[1]+.27,'#38665b'),
    rectangle(foot[0]-.096,foot[1],foot[0]-.057,foot[1]+.27,'#4b8174'),
    disk(foot[0],foot[1]+.27,.105,.055,'#78a895'),
    ...(comparison===1?[line([first,second],gray8(a),20)]:[]),railLine(control)
   ],
   dots:comparison===2?legend('Square A','Square B'):[
    label(first[0]-.03,first[1]-.02,'A',white),label(second[0]-.03,second[1]-.02,'B',white)
   ],handles:[control],
   metrics:[M('Square A code value',a),M('Square B code value',b),M('Signed difference B − A',b-a)],
   data:[series('sRGB gray code value by target', [a,b])]
  };
 });

add('Ames Room',[
 P('Room skew',0,.5,.01,.40),P('Equal figure height',.7,1.55,.01,1.42,'m'),
 select('Height comparison',['Hidden','Show height bars'])
],String.raw`x'=x/z,\quad y'=y/z,\quad h_{\rm image}=h/z`,
 'Look through the fixed peephole at two equal-height silhouettes. Drag the skew control. The back wall keeps the same projected edges while one corner moves nearer and the other farther. The nearer figure grows in the image because apparent height scales inversely with distance. The 3D view exposes the tilted floor and the true depths.',
 ([skew,height,reveal])=>{
  const room=amesGeometry(skew,height),[n,b]=[room.near.map(pinhole),room.back.map(pinhole)];
  const warp=(x:number,z:number)=>pinhole([lerp(lerp(room.near[0][0],room.near[1][0],x),lerp(room.back[0][0],room.back[1][0],x),z),
   lerp(room.near[0][1],lerp(room.back[0][1],room.back[1][1],x),z),lerp(room.near[0][2],lerp(room.back[0][2],room.back[1][2],x),z)]);
  const floor=range(5).flatMap(j=>range(8).map(i=>poly([warp(i/8,j/5),warp((i+1)/8,j/5),warp((i+1)/8,(j+1)/5),warp(i/8,(j+1)/5)],
   (i+j)%2?'#2c5268':'#223d52')));
  const control=rail('room skew',0,skew,0,.5,-.87);
  const figures=room.figures.map(({base,height:h},i)=>{
   const a=pinhole(base),s=h/base[2],c=i?'#f19db2':'#7ce3d0';
   return {a,s,c,parts:[disk(a[0],a[1]+.86*s,.13*s,.14*s,c),
    poly([[a[0]-.11*s,a[1]+.67*s],[a[0]+.11*s,a[1]+.67*s],[a[0]+.22*s,a[1]+.36*s],
     [a[0]+.09*s,a[1]+.35*s],[a[0]+.07*s,a[1]],[a[0]-.03*s,a[1]],[a[0]-.05*s,a[1]+.29*s],
     [a[0]-.10*s,a[1]],[a[0]-.21*s,a[1]],[a[0]-.17*s,a[1]+.38*s],[a[0]-.25*s,a[1]+.35*s]],c)]};
  });
  return {lines:[
   poly([n[0],n[3],b[3],b[0]],'#23495e',neutral),poly([b[1],b[2],n[2],n[1]],'#304660',neutral),
   poly([n[3],n[2],b[2],b[3]],'#184056',neutral),poly(b,'#3c6580',neutral),...floor,
   rectangle(-.12,-.31,.12,.06,'#24445b','#7da0b0'),rectangle(-.075,-.26,.075,.015,'#36566d','#577e92'),
   ...figures.flatMap(({a,s,c,parts},i)=>reveal?[...parts,
    line([[a[0]+(i?.12:-.12),a[1]],[a[0]+(i?.12:-.12),a[1]+s]],c,3)]:parts),
   railLine(control)
  ],dots:[label(-.84,.76,'Fixed peephole'),label(-.80,-.72,'Square the room',gold)],handles:[control],
   metrics:[M('Figure height, both',height,'m'),M('Left distance',room.figures[0].base[2],'m'),M('Right distance',room.figures[1].base[2],'m'),
    M('Left / right projected height',figures[0].s/figures[1].s,'×')],
   data:[series('Physical figure height (m)',[height,height]),series('Peephole image height (relative)',figures.map(f=>f.s))]};
 });

add('Ambiguous Cylinder',[
 P('Target squareness exponent',2,7,.1,5.4),P('View elevation',-45,45,1,45,'°'),
 select('Cylinder overlay',['Solid surface','Show ruling lines','Show both calibrated projections'])
],String.raw`v_\pm=y\cos 45^\circ\pm z\sin 45^\circ`,
 'Rotate the elevation between the two endpoints. One rim is round in the positive-elevation projection and square-like at the negative endpoint. The fixed, nonplanar rim is constructed from a circle and a rounded square that share the same horizontal coordinate. The apparent outline changes while the solid remains fixed.',
 ([exponent,elevation,reveal])=>{
  const rim=ambiguousCylinderRim(exponent,72);
  const project=(angle:number,x0:number,y0:number,scale:number)=>([x,y,z]:ScenePoint):Point=>
   [x0+x*scale,y0+scale*(y*Math.cos(rad*angle)+z*Math.sin(rad*angle))];
  const side=project(elevation,-.27,.18,.56);
  const projection=rim.map(side);
  const lower=rim.map(([x,y,z])=>side([x,y-.60,z]));
  const patches=range(72).map(i=>({depth:(rim[i][2]+rim[i+1][2])*Math.cos(elevation*rad)-(rim[i][1]+rim[i+1][1])*Math.sin(elevation*rad),i}));
  patches.sort((a,b)=>a.depth-b.depth);
  const topOutline=project(45,.57,.36,.22), bottomOutline=project(-45,.57,-.21,.22);
  const control=rail('change view elevation',1,elevation,-45,45);
  return {lines:[
   ...patches.map(({i})=>poly([projection[i],projection[i+1],lower[i+1],lower[i]],
    'hsl(205 46% '+(27+14*(1+Math.sin(i*Math.PI/36))/2)+'%)',reveal===1?'#6fbed6':'transparent',.65)),
   poly(projection,'#1b354d','#7ce1f9',2.2),
   ...(reveal===2?[line(rim.map(topOutline),cyan,2.2),line(rim.map(bottomOutline),gold,2.2)]:[]),railLine(control)
  ],dots:[label(-.84,.80,'Single fixed rim'),...(reveal===2?[label(.33,.67,'+45° projection',cyan),label(.33,.08,'−45° projection',gold)]:[])],
   handles:[control],metrics:[M('Elevation',elevation,'°'),M('Square-like endpoint exponent',exponent),
    ['Calibrated view',elevation===45?'Round rim':elevation===-45?'Rounded-square rim':'Intermediate projection']],
   data:[{label:'Projected rim coordinates',points:projection}]};
 });

add('Zöllner tilt illusion',[
 P('Cross-stroke inclination',12,74,1,42,'°'),P('Cross-stroke length',.07,.24,.01,.19),
 select('Comparison',['Context only','Alignment comb','Remove context'])
],String.raw`y_i=y_0+i\Delta y,\quad \theta_{i,\rm context}=(-1)^i\alpha`,
 'Drag the angle of short strokes crossing horizontal tracks. Adjacent tracks carry opposite inclinations and can appear tilted away from parallel. Lay down the alignment comb or remove the short strokes to check that all six tracks have zero slope.',
 ([angle,length,reveal])=>{
  const control=rail('cross-stroke inclination',0,angle,12,74,-.82);
  const rows=range(6).map(i=>.53-i*.219);
  const tracks=rows.map(y=>line([[-.78,y],[.78,y]],white,2.0));
  const strokes=rows.flatMap((y,i)=>range(10).map(j=>{
   const x=-.68+1.35*j/9,dx=.5*length*Math.cos(angle*rad),dy=.5*length*Math.sin(angle*rad)*(i%2?-1:1);
   return line([[x-dx,y-dy],[x+dx,y+dy]],i%2?'#e9adc5':'#8ddddb',1.5);
  }));
  return {lines:[...tracks,...(reveal===2?[]:strokes),
   ...(reveal===1?[line([[-.78,-.61],[-.78,.62]],gold),line([[.78,-.61],[.78,.62]],gold),
    ...rows.flatMap(y=>[line([[-.83,y],[-.73,y]],gold,2),line([[.73,y],[.83,y]],gold,2)])]:[]),railLine(control)],
   dots:legend('Six parallel tracks','Alternating cross-strokes'),handles:[control],
   metrics:[M('Track slope',0,'°'),M('Adjacent context difference',2*angle,'°')],
   data:[series('Actual track inclination (degrees)',rows.map(()=>0)),series('Cross-stroke inclination (degrees)',rows.map((_,i)=>(i%2?-1:1)*angle))]};
 });

add('Mach bands',[
 P('Transition width',.15,1.25,.01,.55),P('Luminance probe',-.83,.83,.01,-.31),
 select('Readout',['Physical profile','Physical + local contrast'])
],String.raw`g(x)=g_0+(g_1-g_0)\,\operatorname{clamp}\left(\frac{x+w/2}{w}\right)`,
 'Move the probe near the two ends of a gray ramp. The image has flat plateaus and a monotone transition, yet thin light or dark bands can appear at its corners. The optional curve compares each value with its local average as an illustrative contrast signal. It is not a prediction of measured brightness.',
 ([width,probe,show])=>{
  const luminance=(x:number)=>.20+.61*clamp(x/width+.5);
  const context=(x:number)=>luminance(x)-range(17).reduce((sum,i)=>sum+luminance(x+(i-8)*.017),0)/17;
  const control:ViewHandle={label:'slide gray-level probe',parameter:1,at:[probe,-.78],min:[-.83,-.78],max:[.83,-.78]};
  const strips=range(172).map(i=>{
   const l=-.86+1.72*i/172,r=l+1.72/172;
   return rectangle(l,.04,r+.001,.63,gray(luminance((l+r)/2)));
  });
  return {lines:[...strips,
   line(curve(97,t=>{const x=-.86+1.72*t;return [x,-.60+.57*luminance(x)];}),cyan,2.6),
   ...(show?[line([[-.86,-.57],[.86,-.57]],neutral),line(curve(120,t=>{const x=-.86+1.72*t;return [x,-.57+2.9*context(x)];}),pink,2.4)]:[]),
   line([[probe,-.78],[probe,.64]],gold),railLine(control)
  ],dots:[label(-.84,.80,'Gray ramp'),label(-.84,-.12,'Actual profile',cyan),...(show?[label(.32,-.20,'Local contrast',pink)]:[])],
   handles:[control],metrics:[M('Gray value at probe',luminance(probe)),M('Ramp width',width),...(show?[M('Gray minus local mean',context(probe))]:[])],
   data:[S('Normalized screen gray value',.86,luminance,-.86),...(show?[S('Gray minus local mean',.86,context,-.86)]:[])]};
 });

type RGB=[number,number,number];
const cool:RGB=[51,104,163],warm:RGB=[178,91,56],target:RGB=[155,151,143];
const rgb=(triplet:RGB)=>'rgb('+triplet.map(Math.round).join(',')+')';
const blend=(a:RGB,b:RGB,amount:number):RGB=>[lerp(a[0],b[0],amount),lerp(a[1],b[1],amount),lerp(a[2],b[2],amount)];
const colorChannels=(preset:RGB)=>series('Target sRGB channels (R, G, B)',preset);
add('Color induction stripes',[
 P('Surround saturation',0,100,1,100,'%'),P('Surround stripe width',.05,.27,.01,.16),
 select('Target comparison',['In separate surrounds','Common neutral surround'])
],String.raw`\mathbf C_{\rm target,L}=\mathbf C_{\rm target,R}`,
 'Increase the color of the broad strips next to two equal gray targets. The target next to orange can look cooler, and the target next to blue can look warmer. Moving both to a common surround checks the actual equality. The RGB readout describes the stimulus and does not score anyone’s color percept.',
 ([saturation,width,compare])=>{
  const control=rail('surround saturation',0,saturation,0,100);
  const panels=[{x:-.44,color:warm},{x:.44,color:cool}];
  const lines=panels.flatMap(({x,color})=>{
   const surround=rgb(blend([114,114,114],color,saturation/100));
   return [
    rectangle(x-.37,-.49,x+.37,.57,compare?'#727272':surround),
    ...(!compare?range(5).map(i=>rectangle(x-.37,-.45+i*.225,x+.37,-.45+i*.225+width*.42,
     rgb(blend([114,114,114],color,saturation*.006)))):[]),
    rectangle(x-.14,-.37,x+.14,.44,rgb(target)),
   ];
  });
  return {lines:[...lines,railLine(control)],dots:legend('Target A','Target B'),handles:[control],
   metrics:[['Both targets','155, 151, 143 sRGB'],M('Target channel difference',0),M('Surround saturation',saturation,'%')],
   data:[colorChannels(target)]};
 });

function randomBit(x:number,y:number,seed:number){
 let z=Math.imul(x+137,0x1b873593)^Math.imul(y+211,0x85ebca6b)^Math.imul(seed,0x9e3779b1);
 z=Math.imul(z^(z>>>16),0x7feb352d);
 return (z^(z>>>15))&1;
}

add('Random-dot stereogram disparity',[
 P('Horizontal disparity',-5,5,1,2,'cells'),P('Pattern seed',1,23,1,7),
 select('Guide',['Unmarked eye images','Reveal displaced region']),
 select('Eye image relation',['Correlated random dots','Independent random dots'])
],String.raw`d=x_L-x_R`,
 'Compare two random-dot eye images. In the correlated pair, the background dots match at the same horizontal position, while a central patch matches at a horizontal displacement. Switch to independent dots to remove that designed correspondence. Try fusing the fields if comfortable or use the reveal to inspect the geometry directly.',
 ([disparity,seed,reveal,independent])=>{
  const columns=42,rows=28,w=.80,h=1.12,panelX=[-.85,.04],low=13,high=29,j0=9,j1=21;
  const at=(panel:number,i:number,j:number):Point=>[panelX[panel]+w*i/columns,-.54+h*j/rows];
  const raster=[0,1].flatMap(panel=>range(rows).flatMap(j=>{
   const bits=range(columns).map(i=>{
    if(panel===1&&independent)return randomBit(i,j,seed+271);
    if(panel===0||j<j0||j>=j1) return randomBit(i,j,seed);
    if(i>=low-disparity&&i<high-disparity) return randomBit(i+disparity,j,seed);
    return i>=low&&i<high?randomBit(i,j,seed+137):randomBit(i,j,seed);
   });
   const runs=[];
   for(let i=0;i<columns;){
    let end=i+1;
    while(end<columns&&bits[end]===bits[i])end++;
    const a=at(panel,i,j),b=at(panel,end,j+1);
    runs.push(rectangle(a[0],a[1],b[0]+.0006,b[1]+.0006,bits[i]?'#dbe6e7':'#293640'));
    i=end;
   }
   return runs;
  }));
  const outline=[0,1].map(panel=>{
   const d=panel*disparity,a=at(panel,low-d,j0),b=at(panel,high-d,j1);
   return line([a,[b[0],a[1]],b,[a[0],b[1]],a],gold,2);
  });
  const control=rail('adjust horizontal disparity',0,disparity,-5,5);
  return {lines:[...raster,...(reveal&&!independent?outline:[]),railLine(control)],
   dots:legend('Left eye field','Right eye field'),handles:[control],
   metrics:[['Correspondence',independent?'Independent dot noise':'Matched background and target'],
    ...(independent?[]:[M('Background disparity',0,'cells'),M('Target disparity',disparity,'cells'),
     ['Geometry',disparity>0?'Crossed disparity':disparity<0?'Uncrossed disparity':'Same plane'] as [string,string]])],
   data:[series('Requested horizontal displacement (cells)',[disparity]),series('Programmed correspondence (absent 0, present 1)',[Number(!independent)])]};
 });

add('Phi phenomenon',[
 P('Right cue onset after left',160,740,5,295,'ms'),P('Trial phase',0,1150,10,0,'ms'),
 select('Cue display',['Brief disappearances','Brief appearances'])
],String.raw`\Delta t=t_{\rm right}-t_{\rm left}`,
 'Press Play or scrub the cue sequence. Two stationary bars change visibility in succession, and there is no rendered object between them. Under some timing conditions the sequence may suggest motion without a traveling object. The effect depends on viewing and timing. The diagram shows the actual cue schedule.',
 ([onset,phase,appear],time)=>{
  const duration=125,elapsed=(phase+1000*time)%2400;
  const present=(start:number)=>elapsed>=start&&elapsed<start+duration;
  const stimulus=(start:number)=>(present(start)===Boolean(appear))?'#9faed2':'#64728e';
  const x=(milliseconds:number)=>-.81+1.62*milliseconds/1150;
  const control:ViewHandle={label:'scrub trial phase',parameter:1,at:[x(phase),-.82],min:[x(0),-.82],max:[x(1150),-.82]};
  const schedule=(start:number,y:number,color:string)=>[
   line([[x(0),y],[x(1150),y]],neutral,1.4),rectangle(x(start),y-.075,x(start+duration),y+.075,color)
  ];
  return {lines:[
   rectangle(-.83,.04,.83,.63,'#74839d'),
   rectangle(-.50,.12,-.36,.54,stimulus(0)),rectangle(.36,.12,.50,.54,stimulus(onset)),
   ...schedule(0,-.24,'#629fbb'),...schedule(onset,-.50,'#927ac0'),
   line([[x(Math.min(elapsed,1150)),-.68],[x(Math.min(elapsed,1150)),-.13]],gold),railLine(control)
  ],dots:[label(-.83,.82,'Stationary cue pair'),label(-.82,-.13,'Left cue',cyan),label(-.82,-.42,'Right cue',violet)],
   handles:[control],metrics:[M('Right cue begins after left',onset,'ms'),M('Cue duration',duration,'ms'),M('Gap between cues',onset-duration,'ms')],
   data:[{label:'Left cue change state',points:[[0,1],[duration,1],[duration,0],[1150,0]]},
    {label:'Right cue change state',points:[[0,0],[onset,0],[onset,1],[onset+duration,1],[onset+duration,0],[1150,0]]}]};
 });

add('Gestalt proximity',[
 P('Column spacing',.09,.25,.005,.145),P('Row spacing',.09,.25,.005,.205),
 select('Spacing guide',['Dots only','Show nearest pairs'])
],String.raw`R=\frac{d_{\rm column}}{d_{\rm row}}`,
 'Pull the spacing control to make columns or rows closer while every dot stays the same size and color. Many viewers see groups along the shorter gaps. The comparison overlay highlights nearest neighbors, and equal spacing removes this distance cue. Physical screen geometry can also affect the judgment.',
 ([column,row,reveal])=>{
  const control=rail('column spacing',0,column,.09,.25,-.80);
  const rowControl=rail('row spacing',1,row,.09,.25,-.66,.53,.83);
  const points=range(5).flatMap(j=>range(7).map(i=>[(i-3)*column,(2-j)*row+.12] as Point));
  const horizontal=points.flatMap((p,i)=>i%7<6?[line([p,points[i+1]],'#297680',3)]:[]);
  const vertical=points.slice(0,28).map((p,i)=>line([p,points[i+7]],'#526194',3));
  return {lines:[
   rectangle(-.89,-.49,.89,.72,'#141e32','#374461'),...(reveal?[...(column<=row?horizontal:[]),...(row<=column?vertical:[])]:[]),
   railLine(control),railLine(rowControl)
  ],dots:[...points.map(p=>D(...p,5,'#a8e0dc')),label(-.82,.84,'Identical dots'),label(-.80,-.65,'Column spacing',gold)],handles:[control,rowControl],
   metrics:[M('Column gap / row gap',column/row),['Closer-neighbor axis',column<row?'Horizontal':row<column?'Vertical':'Equal']],
   data:[series('Center spacing by axis (horizontal, vertical)',[column,row])]};
 });

const forkY=[.43,.13,-.17,-.47];
const prongCenters=[.34,.02,-.29];
add('Impossible trident projection',[
 P('Reveal aperture',0,100,1,100,'%'),
 select('Compare local cues',['Complete impossible drawing','Highlight changing edge','Possible three-prong control'])
],String.raw`N_{\rm tips}=3,\quad N_{\rm arms}=2`,
 'Trace one edge through the fork and compare the counts at the two ends. The rounded tips read as three cylinders while the bracket reads as two arms. Shifting the aperture isolates local cues. The comparison shows how a consistent three-prong drawing avoids the role change between material edge and open gap.',
 ([opening,comparison])=>{
  const control=rail('open the inspection aperture',0,opening,0,100,-.80);
  const normal=comparison===2;
  const x0=-.69,x1=.52,y0=forkY[0],y3=forkY[3];
  const rounded=(y:number,rx=.082,r=.081)=>disk(x0,y,rx,r,'#1e3952','#8bc6e2');
  const topPath:Point[]=[
   [x0,.421],[.50,.62],[.73,.49],[.73,.29],[.55,.17],
   [x0,.259],[x0,.421]
  ];
  const bottomPath:Point[]=[
   [x0,-.209],[.52,.10],[.73,-.01],[.73,-.23],[.52,-.36],[x0,-.371]
  ];
  const inconsistent:Point[]=[
   [x0,.10],[.02,.197],[.53,.319],[.73,.29]
  ];
  const xLeft=-.90+.40*(1-opening/100),xRight=.90-.40*(1-opening/100);
  const maskLines=[rectangle(-1,-.64,xLeft,.72,'#0c0c28'),rectangle(xRight,-.64,1,.72,'#0c0c28')];
  const object=normal?[
   rectangle(.46,y3,.72,y0,'#203c59','#9bc3e0'),
   ...prongCenters.flatMap(y=>[poly([[x0,y+.081],[x1,y+.081],[x1,y-.081],[x0,y-.081]],'#314d70','#9bc3e0',1.6),rounded(y)])
  ]:[
   poly(topPath,'#446387','#a3cce8',2),poly(bottomPath,'#31496c','#a3cce8',2),
   poly([[.5,.62],[.73,.49],[.73,-.23],[.52,-.36],[.52,.10],[.62,.163],[.62,.245],[.50,.31]],'#314766','#a7cde6',2),
   poly([[x0,.102],[.04,.20],[.55,.34],[.56,.215],[x0,-.06]],'#466990'),
   line(inconsistent,comparison===1?gold:'#bcd7eb',comparison===1?3:1.7),
   line([[x0,-.06],[.01,.055],[.52,.10]],comparison===1?gold:'#abcbe4',comparison===1?3:1.7),
   ...prongCenters.map(y=>rounded(y))
  ];
  return {lines:[...object,...maskLines,railLine(control)],
   dots:legend('Tip side',normal?'Consistent bracket':'Conflicting bracket'),handles:[control],
   metrics:[M('Rounded tips',3),M('Arms at bracket',normal?3:2),['Local contour interpretation',normal?'Consistent':'Conflicting']],
   data:[series('Prong count by end (tips, bracket)',[3,normal?3:2])]};
 });

add('Poggendorff alignment',[
 P('Right fragment height',-.75,.65,.005,.03),P('Occluder width',.20,.75,.01,.50),P('Line angle',23,57,1,38,'°'),
 select('Alignment guide',['Hide continuation','Reveal straight continuation'])
],String.raw`y_{\rm exit}=y_{\rm entry}+w\tan\theta`,
 'Drag the right segment until it appears to continue the left segment through the opaque stripe. Then reveal the straight geometric continuation and compare your offset. Width and inclination determine the actual exit position. The experiment measures alignment geometry rather than an observer’s threshold.',
 ([height,width,degrees,reveal])=>{
  const entry=-.27,m=Math.tan(rad*degrees);
  const actual=entry+width*m;
  const left=-width/2,right=width/2;
  const start:Point=[left-.27,entry-.27*m],end:Point=[right+.26,height+.26*m];
  const handle:ViewHandle={label:'align the right segment',parameter:0,at:[right,height],min:[right,-.75],max:[right,.65]};
  return {lines:[
   rectangle(left,-.72,right,.72,'#656f90','#bac4dc'),
   line([start,[left,entry]],cyan,3),line([[right,height],end],pink,3),
   ...(reveal?[line([[left,entry],[right,actual],[right+.26,actual+.26*m]],gold,2),
    line([[right+.02,height],[right+.02,actual]],white,1.5)]:[])
  ],dots:[label(-.80,.84,'Match the fragments'),...(reveal?[label(right,actual,'Geometric exit',gold)]:[])],
   handles:[handle],metrics:[M('Selected exit height',height),...(reveal?[M('Geometric exit height',actual),M('Signed alignment error',height-actual)]:[])],
   data:[series('Left and selected right fragment contact heights',[entry,height]),...(reveal?[series('Revealed geometric exit height',[actual])]:[])]};
 });

add('Simultaneous brightness contrast',[
 P('Surround luminance difference',0,82,1,70,'%'),P('Right target gray code',80,185,1,133),
 select('Comparison stage',['Match within surrounds','Place in common surround'])
],String.raw`\Delta g=g_R-g_L`,
 'Adjust the gray of the right target until the centers appear equally bright. Put them on a common gray field to check the match. Both target values start equal, but a darker surround can make its center look brighter. The numeric difference is a display-code measurement and does not quantify visual sensitivity.',
 ([contrast,value,reveal])=>{
  const dark=gray(.51-.5*contrast/100),light=gray(.51+.5*contrast/100);
  const control=rail('match right target gray',1,value,80,185);
  return {lines:[
   rectangle(-.86,-.52,-.04,.60,reveal?gray(.51):dark),rectangle(.04,-.52,.86,.60,reveal?gray(.51):light),
   disk(-.45,.04,.22,.26,gray8(133)),disk(.45,.04,.22,.26,gray8(value)),railLine(control)
  ],dots:legend('Reference','Match target'),handles:[control],
   metrics:reveal?[M('Reference gray code',133),M('Matched gray code',value),M('Signed match error',value-133)]:[M('Surround code difference',contrast,'%'),['Comparison','Reveal to see the gray codes']],
   data:[series('Selected sRGB gray code values',[133,value])]};
 });

add('Chromatic assimilation',[
 P('Stripe repetitions',5,26,1,15),P('Inducer coverage',12,68,1,32,'%'),
 select('Context',['Interleaved inducers','Remove interleaved inducers'])
],String.raw`\mathbf C_{\rm exposed,L}=\mathbf C_{\rm exposed,R}`,
 'Change the spacing of fine blue and orange bars that cross two pale disks. The visible material between the bars has exactly the same color in both disks. With fine spacing the exposed regions can appear closer in hue to the nearby bars. Remove the bars to inspect the untreated disk color.',
 ([count,coverage,remove])=>{
  const control=rail('change stripe repetitions',0,count,5,26);
  const base:RGB=[208,181,157],x0=-.87,x1=.87,pitch=(x1-x0)/count;
  const bars=range(count).flatMap(i=>{
   const x=x0+pitch*i;
   return [rectangle(x,-.57,x+pitch*coverage/100,.58,'#4079a9'),rectangle(x+pitch*.42,-.57,x+pitch*(.42+coverage/100),.58,'#ce7750')];
  });
  const clippedDisk=(cx:number,shift:number)=>{
   const lineParts=range(count+4).flatMap(i=>{
    const rx=.32,ry=.38,start=x0+(i-1+shift)*pitch,end=start+pitch*coverage/100;
    const lo=Math.max(cx-rx,start),hi=Math.min(cx+rx,end);
    if(lo>=hi)return [];
    const top=(x:number)=>ry*Math.sqrt(Math.max(0,1-((x-cx)/rx)**2))+.01;
    const bottom=(x:number)=>.02-top(x);
    return [poly([...curve(7,u=>{const x=lerp(lo,hi,u);return [x,top(x)];}),
     ...curve(7,u=>{const x=lerp(hi,lo,u);return [x,bottom(x)];})],shift?'#ce7750':'#4079a9')];
   });
   return lineParts;
  };
  return {lines:[
   rectangle(-.89,-.57,.89,.58,'#747182'),...(remove?[]:bars),
   disk(-.42,.01,.32,.38,rgb(base),'#f3d7c5'),disk(.42,.01,.32,.38,rgb(base),'#f3d7c5'),
   ...(remove?[]:[...clippedDisk(-.42,0),...clippedDisk(.42,.42)]),railLine(control)
  ],dots:legend('Same exposed color','Same exposed color'),handles:[control],
   metrics:[M('Repetitions across scene',count),M('Inducer coverage',coverage,'%'),M('Exposed-color channel difference',0)],
   data:[colorChannels(base),series('Stimulus stripe coverage (percent)',[coverage])]};
 });
