import {volcanoForms,volcanoGeometry} from './earth-history-geometry';
import {earth} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, pink, rad, S, select, violet, white, type Point} from './tools';

const dark = '#495e78';
const clay = '#c68d71';
const amber = '#e4ab62';
const river = '#65b9fa';
const tau = 2 * Math.PI;
const G = 9.80665;
const add = (name: string, ...args: Parameters<typeof model>) => lab(earth, name, model(...args));
const sample = (f: (u: number) => Point, n = 64) => Array.from({length: n + 1}, (_, i) => f(i / n));
const circle = (x: number, y: number, r: number) => sample(u => [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u)]);
const box = (x0: number, y0: number, x1: number, y1: number): Point[] =>
 [[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]];
const filled = (points: Point[], fill: string, edge = fill, width = 1) => ({...L(points, edge, width), fill});
const mix = (a: number, b: number, fraction: number) => a + (b - a) * fraction;
const fract = (x: number) => x - Math.floor(x);
const marker = (x: number, y: number, label: string, hue = white) => D(x, y, 2, hue, label);
function camera(angle: number, elevation: number, scale: number, yOffset = 0) {
 const c = Math.cos(rad*angle), s = Math.sin(rad*angle);
 const se = Math.sin(rad*elevation), ce = Math.cos(rad*elevation);
 return (x: number, y: number, z: number): Point => [
  scale*(x*c-y*s), yOffset+scale*(z*ce+se*(x*s+y*c))
 ];
}

const minerals = [
 {name:'Hematite',surface:'#888da0', powder:'#be6552', streak:'Reddish brown', hardness:5.8},
 {name:'Magnetite',surface:'#717e91', powder:'#20242b', streak:'Black', hardness:5.8},
 {name:'Pyrite',surface:'#dfbe6b', powder:'#4a514d', streak:'Greenish black', hardness:6.3},
 {name:'Galena',surface:'#a3aabe', powder:'#616876', streak:'Lead gray', hardness:2.5},
 {name:'Fluorite',surface:'#a47be0', powder:'#f4f0e8', streak:'White', hardness:4}
];
add('Mineral streak comparison', [
 select('Specimen A',minerals.map(m=>m.name)),select('Specimen B',minerals.map(m=>m.name),1),
 P('Stroke distance',0,100,1,68,'%')
], 's=L_{\\mathrm{drag}}/L_{\\mathrm{plate}}',
 'Rub two specimens on white unglazed porcelain by increasing stroke distance. Hematite and magnetite can look similarly metallic, yet their powdered streaks differ. The display uses representative colors. Real surfaces and powder colors can vary.',
 ([a,b,distance])=>{
  const length=distance/100, selected=[minerals[a],minerals[b]];
  const lines=selected.flatMap((m,i)=>{
   const y=.33-i*.66, x=-.53+length*.99;
   const crystal:Point[]=[[x-.15,y+.12],[x-.14,y+.26],[x-.05,y+.33],[x+.1,y+.28],[x+.15,y+.19],[x+.07,y+.1],[x-.15,y+.12]];
   return [
    filled(box(-.79,y-.22,.78,y+.085),'#e6e2d9','#a6a6b0',2),
    ...Array.from({length:5},(_,j)=>L([[-.53,y-.066+j*.013],[x,y-.064+j*.013]],m.powder,2.4)),
    filled(crystal,m.surface,white,1.4),
    L([[x-.14,y+.26],[x+.015,y+.23],[x+.1,y+.28]],white,1),
    L([[x+.015,y+.23],[x+.07,y+.1]],dark,1)
   ];
  });
  return {lines,dots:[marker(-.74,.62,selected[0].name),marker(-.74,-.04,selected[1].name)],
   metrics:selected.map((m,i)=>[(i===0?'Specimen A · ':'Specimen B · ')+m.name,distance>0?m.streak:'No stroke yet']),
   data:[{label:'Representative Mohs hardness by specimen (A=1; B=2)',points:selected.map((m,i)=>[i+1,m.hardness])},
    {label:'Rubbed fraction by specimen (A=1; B=2)',points:[[1,length],[2,length]]}]};
 });

add('Volcano cone shape', [
 select('Volcano form',volcanoForms.map(v=>v.shape),1),
 P('Height multiplier',.5,1.5,.05,1),
 P('View azimuth',0,360,1,30,'°'),
 P('View elevation',12,68,1,34,'°')
], 'z(r)=H(1-r/R)^p\\quad (0\\leq r\\leq R)',
 'Switch between representative profiles and tilt the 3D construction. Shield volcanoes have a large footprint relative to height, while cinder cones are steeper. The profiles are illustrative axisymmetric shapes without individual lava flows or collapse features.',
 ([kind,multiplier,azimuth,elevation])=>{
  const v=volcanoGeometry(kind,multiplier), scale=1.02/Math.max(v.radius,1.5*volcanoForms[kind].height);
  const {height,elevation:at}=v;
  const project=camera(azimuth,elevation,scale,-.1);
  // A fixed view of a ridge and an oblique model use the same profile.
  const scene=(r:number,z:number,angle:number) => project(.7*r*Math.cos(angle),.7*r*Math.sin(angle),.7*z);
  const rings=Array.from({length:9},(_,i)=>v.radius*(i+1)/9);
  const meridians=Array.from({length:12},(_,i)=>i*tau/12);
  const lines = [
   ...rings.map(r=>L(sample(u=>scene(r,at(r),u*tau)), r===v.radius?amber:clay,1.4)),
   ...meridians.map(f=>L(sample(u=>scene(v.radius*u,at(v.radius*u),f),24),amber,1.5)),
   L(sample(u=>{const r=(2*u-1)*v.radius;return [-.76+1.52*u,-.71+.27*at(Math.abs(r))/height];}),gold,2.4),
   L([[-.76,-.71],[.76,-.71]],dark,1)
  ];
  const midSlope=Math.atan(height*v.exponent/v.radius*.5**(v.exponent-1))/rad;
  return {lines,dots:[D(...scene(0,height,0),5,gold,'Summit'),marker(-.74,-.8,'Radial profile')],
   metrics:[M('Base diameter',2*v.radius,'km'),M('Summit height',height,'km'),M('Mid-flank angle',midSlope,'°')],
   data:[S('Elevation (km) by radial distance (km)',v.radius,at)]};
 });

add('Groundwater contaminant plume', [
 P('Elapsed time',1,120,1,44,'day'),
 P('Pore-water speed',.12,1.15,.01,.54,'m/day'),
 P('Longitudinal dispersivity',.08,2,.02,.58,'m'),
 P('Monitoring well distance',10,150,1,42,'m')
], 'C(x,y,t)=\\frac{M}{2\\pi\\sigma_x\\sigma_y}\\exp\\left[-\\frac{(x-vt)^2}{2\\sigma_x^2}-\\frac{y^2}{2\\sigma_y^2}\\right],\\quad\\sigma_i^2=\\sigma_0^2+2D_it',
 'Follow an inert, instantaneous tracer release in a uniform groundwater flow. Advection moves the plume center, while dispersion widens the footprint and dilutes the peak. The cross section is depth-integrated and contains no reactions, extraction or field data.',
 ([days,v,alpha,well],play)=>{
  const t=Math.min(128,days+play),diff=alpha*v;
  const widths=(age:number)=>[Math.sqrt(1+2*diff*age),Math.sqrt(1+.36*diff*age)];
  const concentration=(x:number,y:number,age:number)=>{
   const [sx,sy]=widths(age);
   return Math.exp(-.5*((x-v*age)**2/sx**2+y*y/sy**2))/(tau*sx*sy);
  };
  const [sx,sy]=widths(t), span=Math.max(168,v*t+3*sx+8), across=Math.max(10,3*sy);
  const at=(x:number,y:number):Point=>[-.68+x*1.38/span,y*.53/across];
  const contours=[3.0,2.3,1.65,1.05,.52];
  const colors=['#152840','#1c4055','#24596a','#2d7684','#42a1aa'];
  const envelope=contours.map((r,i)=>filled(sample(u=>at(v*t+r*sx*Math.cos(tau*u),r*sy*Math.sin(tau*u))),colors[i],i===0?cyan:colors[i],1.2));
  return {lines:[...[-.53,.53].map(y=>L([[-.82,y],[.81,y]],dark,1)),...envelope,
    L([at(well,-across),at(well,across)],gold,1.5),...arrow([-.66,.65],[.15,.65],river)],
   dots:[D(...at(0,0),5,white,'Release'),D(...at(v*t,0),5,cyan,'Centroid'),
    D(...at(well,0),5,gold),marker(-.63,-.68,'Well · gold line')],
   metrics:[M('Centroid distance',v*t,'m'),M('Down-flow spread σ',sx,'m'),M('Normalized well concentration',concentration(well,0,t),'m⁻²')],
   data:[S('Normalized well concentration (m⁻²) by time (days)',128,age=>concentration(well,0,age),1),
    S('Normalized centerline concentration (m⁻²) by distance (m)',span,x=>concentration(x,0,t))]};
 });

const bedColors=['#4b5774','#a36a65','#876f5c','#cb9b53','#a2957d'];
add('Sedimentary bed correlation', [
 P('Right section shift',-.35,.35,.01,.12,'section units'),
 select('Right section preservation',['All beds','Missing mudstone','Missing ash'],1),
 select('Key bed to test',['Volcanic ash','Fossil limestone'],0)
], '\\Delta y=y_{\\mathrm{right,key}}-y_{\\mathrm{left,key}}',
 'Match beds by their marker and vertical order. The gold key represents a volcanic ash fall and the green key a distinct fossil assemblage. An absent marker breaks direct matching. The illustrative logs vary in thickness and are drawn without real locality data.',
 ([offset,gap,mode])=>{
  const left=[.17,.20,.13,.055,.17], right=[.16,.14,.19,.055,.13].map((q,i)=>gap===1&&i===2||gap===2&&i===3?0:q);
  const bed=mode===0?3:1, trace=(thick:number[],y:number)=>thick.map((size,index)=>{
   const z=y+thick.slice(0,index).reduce((sum,v)=>sum+v,0);
   return {z,size,mid:z+size/2};
  });
  const l=trace(left,-.46),r=trace(right,-.46+offset);
  const bars=(column:typeof l,x:number)=>column.flatMap(({z,size},i)=>{
   if(!size)return [];
   const glyph=i===3?gold:i===1?green:bedColors[i];
   return [filled(box(x,z,x+.32,z+size),bedColors[i],i===bed?glyph:white,i===bed?2:1),
    ...(i===1||i===3?[L([[x+.05,z+size/2],[x+.27,z+size/2]],glyph,2)]:[])];
  });
  return {lines:[...bars(l,-.68),...bars(r,.33),
    ...(r[bed].size?[L([[-.36,l[bed].mid],[.33,r[bed].mid]],mode===0?gold:green,2.7)]:[])],
   dots:[marker(-.69,.68,'West log'),marker(.31,.68,'East log'),
    marker(-.68,-.76,mode===0?'Ash marker selected':'Fossil bed selected',mode===0?gold:green)],
   handles:[{label:'the east log',parameter:0,at:[.73,-.27+offset],min:[.73,-.62],max:[.73,.08]}],
   metrics:[['Key bed in right log',r[bed].size?'Preserved':'Absent'],
    ...(r[bed].size?[M('Apparent key elevation gap',r[bed].mid-l[bed].mid,'section units')]:[])],
   data:[{label:'West thickness by bed index',points:left.map((q,i)=>[i+1,q])},
    {label:'East preserved thickness by bed index',points:right.map((q,i)=>[i+1,q])}]};
 });

add('Dune migration asymmetry',[
 P('Dune height',.5,4,.05,1.8,'m'),P('Windward slope',6,18,1,11,'°'),
 P('Sand flux',.01,.14,.002,.045,'m²/day'),P('Elapsed time',0,180,1,64,'day')
],'\\tan\\phi=H/L_{\\mathrm{lee}},\\quad c=q/H',
'Watch the crest migrate downwind while maintaining a gentle windward ramp and a steep 33° slip face. Sand arriving at the crest avalanches down the lee side. The profile translates rigidly under constant bulk sand flux, measured relative to the floor.',
([h,slope,q,days],play)=>{
 const wind=h/Math.tan(slope*rad),lee=h/Math.tan(33*rad),speed=q/h,d=speed*(days+play);
 const horizontal=1.4/Math.max(wind+lee+d,6), rise=.18+.38*h/4;
 const foot=-.72,crest=foot+wind*horizontal, x=d*horizontal;
 const original:Point[]=[[foot,-.44],[crest,-.44+rise],[crest+lee*horizontal,-.44]];
 const moved=original.map(([a,b]):Point=>[a+x,b]);
 const grain=fract(.64+play*.63), trackX=grain<.66?mix(moved[0][0],moved[1][0],grain/.66):mix(moved[1][0],moved[2][0],(grain-.66)/.34);
 const trackY=grain<.66?mix(moved[0][1],moved[1][1],grain/.66):mix(moved[1][1],moved[2][1],(grain-.66)/.34);
 return {lines:[L([[-.77,-.45],[.77,-.45]],dark,1),L(original,violet,1.4),filled(moved,'#5e4642',amber,2.3),
  ...arrow([-.61,.48],[.31,.48],cyan)],
  dots:[D(trackX,trackY+.028,4,gold),marker(-.6,.54,'Wind direction'),marker(-.71,-.62,'Violet · starting profile',violet)],
  metrics:[M('Crest advance',d,'m'),M('Migration speed',speed,'m/day'),M('Lee slope',33,'°')],
  data:[S('Crest displacement (m) by time (days)',192,t=>t*speed),
   {label:'Current dune profile (distance m, elevation m)',points:[[d,0],[d+wind,h],[d+wind+lee,0]]}]};
});

add('Optical thin-section extinction',[
 P('Stage angle',0,360,1,34,'°'),P('Grain extinction angle',0,89,1,21,'°'),
 select('Microscope mode',['Crossed polars','Plane polarized'])
],'I/I_0=\\sin^2[2(\\phi-\\phi_0)]\\sin^2(\\pi\\Delta n\\,d/\\lambda)',
'Rotate an anisotropic grain past the fixed crosshairs. Under crossed polars, it goes dark every 90° when its vibration directions line up with the polarizers. The colors are illustrative, and the normalized trace assumes a fixed retardance.',
([angle,extinction,mode],time)=>{
 const stage=angle+time*10;
 const iAt=(a:number)=>Math.sin(2*(a-extinction)*rad)**2;
 const brightness=mode?.7:iAt(stage);
 const light=Math.round(20+200*brightness),tint='rgb('+Math.round(light*.72)+','+Math.round(light*.81)+','+light+')';
 const turn=stage*rad, shape:Point[]=[[-.29,-.2],[-.07,-.25],[.26,-.22],[.34,.06],[.16,.29],[-.18,.28],[-.29,-.2]];
 const orient=([x,y]:Point):Point=>[-.27+x*Math.cos(turn)-y*Math.sin(turn),.07+x*Math.sin(turn)+y*Math.cos(turn)];
 const dial=[0,90,180,270].map(a=>L([[-.27+.42*Math.cos(a*rad),.07+.42*Math.sin(a*rad)],[-.27+.47*Math.cos(a*rad),.07+.47*Math.sin(a*rad)]],white,1.7));
 const scan=S('Normalized crossed-polar transmission by stage angle (°)',360,iAt);
 const graph=(x:number,y:number):Point=>[.23+x*.00138,-.29+y*.58];
 const s=((stage%360)+360)%360;
 return {lines:[filled(circle(-.27,.07,.42),'#131627',dark,2),filled(shape.map(orient),tint,tint,1.4),...dial,
  L([[-.68,.07],[.14,.07]],white,1),L([[-.27,-.34],[-.27,.48]],white,1),
  L([graph(0,0),graph(360,0)],dark,1),L(scan.points.map(([x,y])=>graph(x,y)),cyan,2.3)],
  dots:[D(...graph(s,iAt(s)),4,cyan),marker(.22,.42,'Crossed-polar trace',cyan),marker(-.64,-.49,'Rotating stage')],
  metrics:[M('Transmitted fraction',100*brightness,'%'),M('Extinction offset',Math.abs(((stage-extinction+45)%90+90)%90-45),'°')],
  data:[scan]};
});

add('Caldera collapse concept',[
 P('Magma withdrawal',0,9,.1,3.1,'km³'),P('Ring-fault radius',1,3,.05,1.9,'km'),
 P('Azimuth',0,360,1,32,'°'),P('Elevation',15,72,1,43,'°')
],'\\Delta z=\\frac{V_{\\rm withdrawn}}{\\pi R^2}',
'Lower the central roof block by withdrawing magma. The stationary rim and dropping floor distinguish collapse from excavation by an explosion. The roof is treated as a vertical cylindrical piston with fixed radius. The model does not predict failure onset.',
([volume,radius,azimuth,elevation])=>{
 const depth=volume/(Math.PI*radius**2), scale=.52/Math.max(radius,depth*.7);
 const view=camera(azimuth,elevation,scale,.03);
 const at=(r:number,z:number,a:number)=>view(r*Math.cos(a),r*Math.sin(a),z);
 const rim=(r:number,z:number)=>sample(u=>at(r,z,tau*u));
 const bore=Array.from({length:14},(_,i)=>tau*i/14);
 const surface=[
  filled(rim(radius*1.43,0),'#493b46',clay,2),
  filled(rim(radius,0),'#241c39',amber,2.2),
  ...bore.map(a=>L([at(radius,0,a),at(radius,-depth,a)],clay,1.1)),
  filled(rim(radius,-depth),'#684049',amber,1.7)
 ];
 const ticks=Array.from({length:6},(_,i)=>L([[-.72,-.72+i*.055],[-.67,-.72+i*.055]],dark,1));
 const q=Math.min(.27,.27*depth/2.9);
 return {lines:[...surface,...ticks,L([[-.67,-.45],[-.67,-.72]],white,1),
  L([[-.67,-.45-q],[-.43,-.45-q]],gold,2.1)],
  dots:[D(...view(0,0,-depth),4,gold,'Roof block'),marker(-.66,-.82,'Subsidence gauge',gold)],
  metrics:[M('Subsidence',1000*depth,'m'),M('Roof block area',Math.PI*radius**2,'km²')],
  data:[S('Subsidence (km) by magma volume withdrawn (km³)',9,v=>v/(Math.PI*radius**2))]};
});

const soils=[
 {name:'Sand',initial:110,final:42,decay:1.3,color:gold},
 {name:'Loam',initial:68,final:14,decay:1.15,color:green},
 {name:'Clay',initial:39,final:4,decay:1.75,color:violet}
];
add('Infiltration on different soils',[
 P('Rainfall intensity',5,130,1,55,'mm/h'),P('Rain duration',.2,5,.05,2.1,'h'),
 select('Probe soil',soils.map(s=>s.name),1)
],'f_c=f_\\infty+(f_0-f_\\infty)e^{-kt},\\quad F=\\int_0^t\\min(I,f_c)\\,dt',
'Give sand, loam, and clay the same constant rain. Infiltration follows the rain rate until it reaches the soil’s decreasing infiltration capacity. The excess becomes runoff. These Horton curves are illustrative and omit storage and changing rainfall.',
([rain,duration,mode])=>{
 const capacity=(soil:typeof soils[number],t:number)=>soil.final+(soil.initial-soil.final)*Math.exp(-soil.decay*t);
 const absorbed=(soil:typeof soils[number],t:number)=>{
  if(rain<=soil.final)return rain*t;
  const cross=rain>=soil.initial?0:Math.log((soil.initial-soil.final)/(rain-soil.final))/soil.decay;
  const a=Math.min(cross,t);
  return rain*a+soil.final*(t-a)+(soil.initial-soil.final)*(Math.exp(-soil.decay*a)-Math.exp(-soil.decay*t))/soil.decay;
 };
 const total=rain*duration;
 const bars=soils.flatMap((soil,i)=>{
  const x=-.68+i*.49, base=-.59, b=mix(base,.5,absorbed(soil,duration)/total);
  return [filled(box(x,base,x+.35,b),soil.color,white,1),filled(box(x,b,x+.35,.5),'#3e689c',white,1)];
 });
 return {lines:[...bars,L([[-.73,-.59],[.73,-.59]],white,1)],
  dots:[...soils.map((soil,i)=>marker(-.66+i*.49,-.68,soil.name,soil.color)),
   marker(-.69,.67,'Blue · runoff',river)],
  metrics:[M('Rain depth',total,'mm'),M(soils[mode].name+' infiltrated',absorbed(soils[mode],duration),'mm'),
   M(soils[mode].name+' runoff',total-absorbed(soils[mode],duration),'mm')],
  data:soils.flatMap(soil=>[S(soil.name+' capacity (mm/h) by time (h)',duration,t=>capacity(soil,t)),
   S(soil.name+' cumulative infiltration (mm) by time (h)',duration,t=>absorbed(soil,t))])};
});

const stratStages=['Sandstone deposition','Shale deposition','Limestone deposition','Dike intrusion','Fault displacement','Erosion and gravel'];
add('Relative stratigraphic dating',[
 select('Reconstruct up to',stratStages,5),select('Inspect evidence',
  ['Superposition','Dike contact','Fault offset','Erosional surface'],2)
],'t_{\\rm deposition}<t_{\\rm intrusion}<t_{\\rm fault}<t_{\\rm unconformity}',
'Build the outcrop one event at a time. Oldest layers lie at the bottom unless overturned. The dike is younger than the beds it cuts. The fault offsets the dike and the erosion surface cuts the older rocks. This is an ordering problem with no numerical event ages.',
([stage,evidence])=>{
 const xFault=.03, jump=stage>=4?.17:0;
 const layers=['#665272','#8f685a','#64807e'];
 const section=layers.flatMap((color,i)=>{
  if(i>stage)return [];
  const base=-.61+i*.22, top=base+.22;
  return [filled(box(-.79,base,xFault,top),color,white,1),
   filled(box(xFault,base+jump,.76,top+jump),color,white,1)];
 });
 const dike=stage>=3?[
  filled([[-.36,-.61],[-.21,-.61],[xFault,-.15],[xFault,.012],[-.36,-.61]],amber,amber),
  filled([[xFault,-.15+jump],[.21,.05+jump],[.13,.05+jump],[xFault,.012+jump],[xFault,-.15+jump]],amber,amber)
 ]:[];
 const gravel=stage>=5?[
  filled([[-.79,.01],[-.47,.04],[-.15,.015],[.15,.065],[.5,.021],[.76,.051],[.76,.29],[-.79,.29],[-.79,.01]],'#967356',gold,1.8)
 ]:[];
 const focus:Point[]=[[-.61,-.36],[-.27,-.44],[xFault,-.27],[.41,.1]];
 return {lines:[...section,...dike,...(stage>=4?[L([[xFault,-.69],[xFault,.23]],pink,2.6)]:[]),...gravel],
  dots:[D(...focus[evidence],5,cyan),marker(-.74,.52,stratStages[stage])],
  metrics:[['Latest event shown',stratStages[stage]],['Clue',['Higher undisturbed bed is younger','Dike cuts older beds','Fault cuts and shifts the dike','Gravel rests across truncated rocks'][evidence]]],
  data:[{label:'Relative event order by displayed event index (oldest=1)',points:stratStages.slice(0,stage+1).map((_,i)=>[i+1,i+1])}]};
});


add('Surface wave dispersion',[
 P('Soft-layer thickness',.3,8,.1,2.2,'km'),P('Long-wave speed limit',2.5,5,.05,3.7,'km/s'),
 P('Wavelength to follow',2,48,.5,17,'km'),P('Packet travel time',0,35,1,15,'s')
],'\\omega(k)=c_s k+(c_d-c_s)(1-e^{-kH})/H,\\quad c_g=d\\omega/dk',
'Compare the carrier wave crests with the moving surface-wave envelope. A simple positive dispersion law tends toward the slow shallow speed for short wavelengths and the faster deep speed for long wavelengths. This illustrates a layered Earth without solving its eigenmodes.',
([height,deep,wavelength,elapsed],time)=>{
 const shallow=1.5,k=tau/wavelength,cg=shallow+(deep-shallow)*Math.exp(-k*height);
 const cp=(w:number)=>{const wave=tau/w;return shallow+(deep-shallow)*(-Math.expm1(-wave*height))/(wave*height);};
 const t=elapsed+time*.7, distance=cg*t, sigma=1.25*wavelength;
 const edge=Math.max(145,distance+3*sigma), draw=(x:number,a:number):Point=>[-.79+1.58*x/edge,.16+a*.42];
 const envelope=(x:number)=>Math.exp(-.5*((x-distance)/sigma)**2);
 const top=sample(u=>draw(edge*u,envelope(edge*u)),145);
 const bottom=sample(u=>draw(edge*u,-envelope(edge*u)),145);
 const carrier=sample(u=>draw(edge*u,envelope(edge*u)*Math.sin(k*(edge*u-cp(wavelength)*t))),210);
 return {lines:[L(top,violet,1.2),L(bottom,violet,1.2),L(carrier,cyan,2.2),L([[-.79,.16],[.79,.16]],dark,1)],
  dots:[D(...draw(distance,0),4,gold,'Packet center'),marker(-.73,-.47,'Cyan · crests',cyan),marker(.06,-.47,'Violet · envelope',violet)],
  metrics:[M('Phase speed',cp(wavelength),'km/s'),M('Group speed',cg,'km/s'),M('Packet travel distance',distance,'km')],
  data:[S('Phase speed (km/s) by wavelength (km)',48,cp,2),
   S('Group speed (km/s) by wavelength (km)',48,w=>shallow+(deep-shallow)*Math.exp(-tau*height/w),2)]};
});

add('Slope failure factor',[
 P('Slope angle',12,52,1,33,'°'),P('Pore pressure',0,12,.1,4.8,'kPa'),
 P('Effective cohesion',0,12,.1,2.5,'kPa'),P('Effective friction angle',14,48,1,31,'°')
],'FS=\\frac{c^\\prime+(\\gamma z\\cos^2\\beta-u)\\tan\\phi^\\prime}{\\gamma z\\sin\\beta\\cos\\beta}',
'Increase pore pressure at a fixed hypothetical slip surface and watch effective resistance shrink. The simplified infinite-slope calculation assumes a 2 m vertical thickness and 19 kN/m³ unit weight, with positive effective contact stress across the input range. A ratio below one marks model instability.',
([angle,pressure,cohesion,friction])=>{
 const b=angle*rad,n=38*Math.cos(b)**2, drive=38*Math.sin(b)*Math.cos(b);
 const rest=(p:number)=>cohesion+(n-p)*Math.tan(friction*rad);
 const fs=rest(pressure)/drive;
 const drop=.62*Math.tan(b), tilt:Point[]=[[-.72,.55],[.29,.55-drop],[.72,.55-drop],[.72,-.53],[-.72,-.53],[-.72,.55]];
 const slip:Point[]=[[-.72,.31],[.29,.31-drop],[.63,.31-drop]];
 const driveY=-.68;
 const force=(q:number)=>-.66+q*.026;
 return {lines:[filled(tilt,'#4d394c',amber,2),L(slip,fs<1?pink:cyan,2.8),
  ...arrow([-.21,.55-drop*.5],[-.01,.55-drop*.7],gold),
  L([[-.66,driveY],[force(drive),driveY]],gold,4),L([[-.66,driveY-.12],[Math.min(.77,force(rest(pressure))),driveY-.12]],cyan,4)],
  dots:[marker(-.64,.66,'Slope material'),marker(.17,driveY,'Driving',gold),marker(.17,driveY-.12,'Resisting',cyan)],
  metrics:[M('Factor of safety',fs),M('Effective normal stress',n-pressure,'kPa'),['Threshold',fs<1?'Resistance below driving stress':'Resistance at or above driving stress']],
  data:[S('Factor of safety by pore pressure (kPa)',12,p=>rest(p)/drive)]};
});

add('Rock porosity measurements',[
 P('Specimen bulk volume',30,150,1,90,'cm³'),P('Connected pore fraction',.05,.42,.01,.22),
 P('Water added',0,65,1,18,'mL'),P('Trapped air',0,30,1,7,'% of connected pores')
],'\\phi=(V_{\\rm bulk}-V_{\\rm solids})/V_{\\rm bulk},\\quad V_{\\rm held}=\\min(V_{\\rm supplied},\\phi V_{\\rm bulk}(1-f_a))',
'Fill a dry, measured rock core with water and compare how much enters the connected pores with how much remains in the cylinder. Trapped air makes a water-uptake measurement underestimate the modeled porosity. The pore shapes are illustrative.',
([volume,porosity,water,air])=>{
 const capacity=volume*porosity*(1-air/100), held=Math.min(water,capacity), spill=water-held;
 const wetted=held/(volume*porosity), samples=Math.round(porosity*77);
 const points=Array.from({length:samples},(_,i):Point=>[-.68+fract((i+1)*.618)*.55,-.52+fract((i+1)*.3817)*1.04]).sort((a,b)=>a[1]-b[1]);
 const cylinder=box(.23,-.55,.61,.53), fillY=-.55+spill/65*1.08;
 return {lines:[filled(box(-.73,-.61,-.08,.62),'#514254',clay,2),
  filled(box(.23,-.55,.61,fillY),'#235887',cyan,1),
  L(cylinder,white,2),...Array.from({length:8},(_,i)=>L([[.56,-.48+.138*i],[.61,-.48+.138*i]],white,1))],
  dots:[...points.map(([x,y],i)=>D(x,y,3.8,i<Math.round(wetted*samples)?cyan:'#28243c')),
   marker(-.71,.74,'Rock core'),marker(.19,.65,'Unabsorbed water',cyan)],
  metrics:[M('Actual connected porosity',100*porosity,'%'),M('Water absorbed',held,'mL'),M('Porosity inferred from water',100*held/volume,'%')],
  data:[S('Absorbed water (mL) by supplied water (mL)',65,w=>Math.min(w,capacity)),
   S('Unabsorbed water (mL) by supplied water (mL)',65,w=>Math.max(0,w-capacity))]};
});

add('Lahar channel propagation',[
 P('Flow depth',.4,5,.1,2.1,'m'),P('Bulk flow speed',1,14,.25,5.5,'m/s'),
 P('Elapsed time',0,75,1,28,'min'),P('Down-valley gauge',2,22,.5,11,'km')
],'c=U+\\sqrt{gh},\\quad t_{\\rm arrival}=x/c',
'Track a volcanic debris-flow disturbance down a synthetic valley. A simple shallow-water characteristic estimates arrival at a gauge. The river bends show distance along the channel. This idealized kinematic comparison omits sediment deposition, yield strength, and topographic flooding.',
([depth,speed,minutes,gauge],time)=>{
 const wave=speed+Math.sqrt(G*depth), t=minutes+time*.45, distance=wave*t*.06;
 const at=(km:number):Point=>[-.78+1.56*(km/24),.32*Math.sin(km*.52)+.13*Math.cos(km*.25)];
 const path=sample(u=>at(24*u),120);
 const edges=[-.09,.09].map(shift=>L(path.map(([x,y]):Point=>[x,y+shift]),dark,1.2));
 const range=Math.min(distance,24), start=Math.max(0,range-3);
 return {lines:[...edges,L(path,'#276282',5),
  L(sample(u=>at(mix(start,range,u)),36),amber,distance<24?6:1.5)],
  dots:[D(...at(0),6,amber,'Source'),D(...at(gauge),5,cyan,'Gauge'),
   D(...at(range),5,gold,distance>=24?'Front beyond map':'Front'),marker(-.66,.67,'Synthetic valley · plan view')],
  metrics:[M('Front distance',distance,'km'),M('Characteristic speed',wave,'m/s'),M('Gauge arrival',gauge/(.06*wave),'min')],
  data:[S('Front distance (km) by time (min)',80,m=>m*.06*wave),
   S('Arrival time (min) by channel distance (km)',24,km=>km/(.06*wave))]};
});

add('Flood recurrence curves',[
 P('Return period',2,200,1,100,'year'),P('Observation window',1,100,1,30,'year'),
 P('Peak-flow spread',50,250,5,120,'m³/s')
],'p=1/T,\\quad P(\\geq1\\ \\mathrm{exceedance})=1-(1-1/T)^n',
'Choose a return period and compare the selected annual threshold with a fixed synthetic sequence of flood peaks. A 100-year flood has a 1% chance in each independent stationary year. The gauge record is generated from a fictional Gumbel distribution.',
([period,window,spread])=>{
 const flow=(p:number)=>420-spread*Math.log(-Math.log(1-p));
 const selected=flow(1/period), chances=1-(1-1/period)**window;
 const series=Array.from({length:100},(_,i):Point=>[i+1,Math.max(0,flow(.004+.992*fract(Math.sin((i+1)*12.9898)*43758.5453)))]);
 const exportCurve=S('Synthetic annual peak threshold (m³/s) by return period (years)',200,t=>flow(1/t),2);
 const max=Math.max(selected*1.09,...series.map(p=>p[1]));
 const plotX=(x:number)=>-.76+1.53*(x-1)/Math.max(1,window-1), plotY=(y:number)=>-.57+1.13*y/max;
 const dots=series.slice(0,window).map(([x,y])=>D(plotX(x),plotY(y),y>=selected?4.4:2.2,y>=selected?pink:cyan));
 return {lines:[L([[-.76,-.57],[.77,-.57]],dark,1),L([[-.76,plotY(selected)],[.77,plotY(selected)]],gold,2.1)],
  dots:[...dots,marker(-.72,.69,'Symbol = annual peak'),marker(-.72,-.69,'Gold · chosen threshold',gold)],
  metrics:[M('Annual exceedance chance',100/period,'%'),M('At least one exceedance in window',100*chances,'%'),
   M('Peak threshold',selected,'m³/s')],
  data:[{label:'Synthetic gauge peak (m³/s) by record year',points:series.slice(0,window)},exportCurve]};
});

const timeBands = [
 {name:'Hadean',older:4567,younger:4000,color:'#5b476e'},
 {name:'Archean',older:4000,younger:2500,color:'#845877'},
 {name:'Proterozoic',older:2500,younger:538.8,color:'#b96d72'},
 {name:'Paleozoic',older:538.8,younger:251.902,color:'#508d82'},
 {name:'Mesozoic',older:251.902,younger:66,color:'#417d9d'},
 {name:'Cenozoic',older:66,younger:0,color:'#b58d47'}
];
add('Geologic timescale zoom',[
 P('Target age',0,4567,.1,70,'Ma'),P('Zoom span',12,4567,1,310,'Myr'),
 select('Age marker',['K–Pg boundary','Permian–Triassic boundary','Base of Cambrian','Archean–Proterozoic'])
],'x=(t_{\\rm old}-t)/(t_{\\rm old}-t_{\\rm young})',
'Use the upper timeline as an overview and move the age window to resolve events packed near the present. Colored bands show the three Precambrian eons and the three Phanerozoic eras. Age boundaries are rounded for an introductory view. Ma is time before present.',
([age,span,event])=>{
 const chosen=[66,251.902,538.8,2500][event],x0=-.78,x1=.76,w=x1-x0;
 const younger=Math.max(0,Math.min(4567-span,age-span/2)),older=younger+span;
 const map=(t:number,top:number,base:number)=>x0+w*(top-t)/(top-base);
 const render=(top:number,base:number,y:number,showLabel:boolean)=>timeBands.flatMap(b=>{
  const left=map(Math.min(top,b.older),top,base),right=map(Math.max(base,b.younger),top,base);
  if(right<=left)return [];
  const panel=filled(box(left,y,right,y+.22),b.color,white,1);
  return [{panel,label:showLabel&&right-left>.34?marker(left+.022,y+.105,b.name):null}];
 });
 const overview=render(4567,0,.29,true),zoom=render(older,younger,-.34,true);
 const focus=map(age,older,younger),left=map(older,4567,0),right=map(younger,4567,0);
 const eventX=map(chosen,older,younger);
 return {lines:[...overview.map(x=>x.panel),...zoom.map(x=>x.panel),L(box(left,.25,right,.56),cyan,2),
  L([[left,.25],[x0,-.1]],dark,1),L([[right,.25],[x1,-.1]],dark,1),
  L([[focus,-.4],[focus,.01]],white,2),...(chosen>=younger&&chosen<=older?[L([[eventX,-.36],[eventX,-.08]],gold,2.5)]:[])],
  dots:[...overview.flatMap(x=>x.label?[x.label]:[]),...zoom.flatMap(x=>x.label?[x.label]:[]),
   marker(-.75,.65,'Earth history overview'),marker(-.73,-.56,'Selected window'),marker(-.73,-.72,'Gold · boundary',gold)],
  metrics:[M('Window oldest age',older,'Ma'),M('Window youngest age',younger,'Ma'),
   ['Unit at target',timeBands.find(b=>age>=b.younger&&age<=b.older)?.name??'Outside chart'],M('Selected boundary',chosen,'Ma')],
  data:[{label:'Chronostratigraphic band (younger boundary Ma, older boundary Ma)',points:timeBands.map(b=>[b.younger,b.older])}]};
});

add('Gravity anomaly of a buried sphere',[
 P('Center depth',150,1000,5,420,'m'),P('Sphere radius',40,140,5,105,'m'),
 P('Density contrast',-1500,1500,50,700,'kg/m³'),P('Gravimeter position',-1600,1600,10,240,'m')
],'\\Delta g_z=G\\frac{(4\\pi a^3/3)\\Delta\\rho\\,z}{(x^2+z^2)^{3/2}}',
'Move the gravimeter across a buried sphere. More depth gives a broader, weaker surface anomaly, while negative density contrast reverses its sign. The profile uses a compressed vertical display, with true mGal values exported. The sphere stays below the observation line in a uniform background.',
([depth,radius,contrast,x])=>{
 const mass=(4*Math.PI/3)*radius**3*contrast;
 const anomalous=(offset:number)=>6.6743e-11*mass*depth/(offset*offset+depth*depth)**1.5*1e5;
 const surface=.01, origin=-.13, vertical=.00067, horizontal=.00045;
 const gx=(distance:number)=>distance*horizontal, peakBound=6.6743e-11*(4*Math.PI/3)*140**3*1500/(150**2)*1e5;
 const graph=(h:number,value:number):Point=>[gx(h),.39+.27*Math.asinh(value/.04)/Math.asinh(peakBound/.04)];
 const readings=S('Vertical gravity anomaly (mGal) by survey distance (m)',1600,anomalous,-1600);
 const body=sample(u=>[horizontal*radius*Math.cos(tau*u),origin-depth*vertical+vertical*radius*Math.sin(tau*u)]);
 return {lines:[L([[-.76,surface],[.76,surface]],clay,2),L([[-.76,.39],[.76,.39]],dark,1),
  filled(body,contrast>=0?'#78504c':'#40568c',contrast>=0?amber:violet,2),
  L(readings.points.map(([h,a])=>graph(h,a)),cyan,2),L([[gx(x),surface],graph(x,anomalous(x))],white,1)],
  dots:[D(gx(x),surface,4,gold),D(...graph(x,anomalous(x)),4,cyan),marker(-.73,.71,'Residual gravity profile',cyan)],
  handles:[{label:'the gravimeter',parameter:3,at:[gx(x),surface],min:[gx(-1600),surface],max:[gx(1600),surface]}],
  metrics:[M('Local vertical anomaly',anomalous(x),'mGal'),M('Centerline anomaly',anomalous(0),'mGal'),M('Half-maximum width',2*depth*Math.sqrt(2**(2/3)-1),'m')],
  data:[readings]};
});


