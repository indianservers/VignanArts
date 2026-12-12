import {glacierValleyGeometry} from './earth-history-geometry';
import {earth} from './space-earth-life';
import {cleavageFaces, cleavageGeometry} from './cleavage-geometry';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Point, type XYZ} from './tools';

const tau = 2 * Math.PI;
const dark = '#425776';
const stone = '#997ea1';
const clay = '#d08069';
const sand = '#e7ba71';
const ice = '#a4dfff';
const moss = '#87cb93';
const add = (name: string, ...args: Parameters<typeof model>) => lab(earth, name, model(...args));
const sample = (fn: (u: number) => Point, n = 96) => Array.from({length: n + 1}, (_, i) => fn(i / n));
const ring = (x: number, y: number, r: number) => sample(u => [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u)]);
const shape = (points: Point[], fill: string, border = fill, width = 1) => ({...L([...points, points[0]], border, width), fill});
const block = (x0: number, x1: number, y0: number, y1: number, fill: string, border = fill) =>
 shape([[x0,y0],[x1,y0],[x1,y1],[x0,y1]], fill, border);
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x));
const lerp = (x: number, y: number, a: number) => x + (y - x) * a;
function camera(azimuth: number, elevation: number, scale: number, [x, y]: Point = [0,0]) {
 const a = azimuth * rad, e = elevation * rad;
 return ([u,v,w]: XYZ): Point => [
  x + scale * (u * Math.cos(a) - v * Math.sin(a)),
  y + scale * (w * Math.cos(e) - (u * Math.sin(a) + v * Math.cos(a)) * Math.sin(e))
 ];
}

add('Seismic Wave Travel Times', [
 P('Station distance from epicenter', 15, 320, 1, 160, 'km'),
 P('Source depth', 0, 80, 1, 23, 'km'),
 P('Seconds after rupture', 0, 115, 1, 35, 's')
], 'R=\\sqrt{x^2+z^2},\\quad t_P=R/v_P,\\quad t_S=R/v_S',
 'Move the station or bury the source deeper. Follow the faster compressional P pulse and the slower shear S pulse along the ray, then compare their arrival peaks on a synthetic seismogram. This straight-ray model uses uniform speeds of 6.0 and 3.5 km/s.',
 ([distance, depth, seconds], time) => {
  const r = Math.hypot(distance, depth), p = r / 6, s = r / 3.5, now = Math.min(115, seconds + time * 3);
  const source: Point = [-.77, .45 - depth * .005], station: Point = [-.77 + distance * .00475,.45];
  const along = (travel: number): Point => [lerp(source[0],station[0],clamp(now/travel)),lerp(source[1],station[1],clamp(now/travel))];
  const x = (t: number) => -.79 + 1.56 * t / 115;
  const wavelet = (t: number, onset: number, magnitude: number) => t < onset ? 0 : magnitude * Math.sin((t-onset)*1.52) * Math.exp(-(t-onset)/4.5);
  const signal = (t: number) => wavelet(t,p,.43) + wavelet(t,s,.85);
  return {lines:[L([[-.85,.45],[.82,.45]],moss,2),L([source,station],dark,1),
   L([[-.79,-.38],[.77,-.38]],dark,1), L(sample(u => [x(115*u),-.38+.22*signal(115*u)],240),ice,2),
   L([[x(p),-.67],[x(p),-.22]],gold,1),L([[x(s),-.67],[x(s),-.22]],cyan,1),
   L([[x(now),-.64],[x(now),-.17]],white,1)],
  dots:[D(...source,6,clay,'Focus'),D(...station,7,green,'Station'),D(...along(p),6,gold),D(...along(s),4,cyan),
   D(x(p),-.64,3,gold,'P arrival'),D(x(s),-.71,3,cyan,'S arrival'),D(-.76,-.19,3,ice,'Seismogram')],
  handles:[{label:'the surface station',parameter:0,at:station,min:[-.77+15*.00475,.45],max:[-.77+320*.00475,.45]}],
  metrics:[M('P arrival',p,'s'),M('S arrival',s,'s'),M('S − P gap',s-p,'s'),M('Seismogram cursor',now,'s')],
  data:[S('Synthetic trace (amplitude vs time in seconds)',115,signal),S('P arrival (s) by surface distance (km)',320,d=>Math.hypot(d,depth)/6,15),S('S arrival (s) by surface distance (km)',320,d=>Math.hypot(d,depth)/3.5,15)]};
 });

add('River meander migration', [
 P('Years of bank migration',0,40,1,16,'yr'),
 P('Bank erodibility',.15,1,.01,.64),
 P('Bend to inspect',1,3,1,2)
], 'y_{bank}(x,t)=A(t)\\sin(kx)\\pm w/2',
 'Inspect a bend in plan view and switch between bends to see why the outer cut bank changes sides. The previous channel remains visible as the outer banks retreat and point bars form on the inside. Bank motion uses a prescribed sinusoidal teaching model, with no cutoff, flooding or sediment budget.',
 ([years,erodibility,bend],time)=>{
  const elapsed=Math.min(40,years+.6*time), w=.12, k=2.15*Math.PI;
  const current=.135+.31*(elapsed/40)*erodibility;
  const channel=(x:number,radius:number,offset=0):Point=>[x,radius*Math.sin(k*x)+offset];
  const initial=sample(u=>channel(-.87+1.74*u,.135));
  const upper=sample(u=>channel(-.87+1.74*u,current,w/2));
  const lower=sample(u=>channel(-.87+1.74*u,current,-w/2));
  const crest=(bend-2)*Math.PI/k+.5*Math.PI/k;
  const sense=Math.sign(Math.sin(k*crest));
  const bar=(side:number)=>sample(u=>{
   const v=(u*2-1)*.19;
   return channel(crest+v,current,side*w/2+side*.055*Math.cos(v/.19*Math.PI/2));
  });
  const outside=channel(crest,current,sense*w/2);
  const inside=channel(crest,current,-sense*w/2-.055*sense);
  return {lines:[shape([...upper,...lower.slice().reverse()],'#165979',cyan,1.5),L(initial,'#a1adc2',1.2),
    L(bar(-sense),sand,5),...arrow(outside,[outside[0],outside[1]+sense*.14],clay),
    L([[-.82,-.68],[.83,-.68]],dark,1),L([[-.82,-.68],[-.82+1.65*elapsed/40,-.68]],moss,2)],
   dots:[D(...outside,4,clay,'Cut bank'),D(...inside,4,sand,'Point bar'),D(-.80,.58,3,white,'Initial centerline')],
   metrics:[M('Migration time',elapsed,'yr'),M('Bend amplitude relative to start',current/.135),['Cut bank',sense>0?'Upper map side':'Lower map side']],
   data:[S('Initial lateral centerline by downstream position',.87,x=>channel(x,.135)[1],-.87),S('Migrated lateral centerline by downstream position',.87,x=>channel(x,current)[1],-.87)]};
 });

const bowen = [
 {name:'Olivine',hot:1350,cool:1160,color:'#bed582'},
 {name:'Pyroxene',hot:1220,cool:1030,color:'#b8a7df'},
 {name:'Amphibole',hot:1090,cool:890,color:'#83d1bd'},
 {name:'Biotite',hot:940,cool:735,color:'#d5a385'}
];
add('Bowen reaction series', [
 P('Melt temperature',680,1390,5,1070,'°C'),
 select('Cooling history',['Crystals react with melt','Early crystals removed'])
], '\\text{high-}T\\ \\to\\ \\text{low-}T\\quad\\text{with changing mineral stability}',
 'Cool a simplified silicate melt. On the left, different mafic minerals appear in succession. On the right, plagioclase composition varies from calcium-rich to sodium-rich. The temperature windows and calcium fraction are illustrative and shift with melt chemistry and pressure.',
 ([temperature,remove],time)=>{
  const t=clamp(temperature-time*7,680,1390);
  const y=(temp:number)=>-.63+(temp-680)*1.25/710;
  const position=y(t);
  const ca=clamp((t-750)/580);
  const mafic=bowen.filter(m=>t<=m.hot && t>=m.cool);
  const earlier=bowen.filter(m=>t<m.cool);
  const retained=remove?earlier.map(m=>m.name).join(', '):'Reacted with melt';
  const branch=bowen.map(m=>({m,top:y(m.hot),bottom:y(m.cool)}));
  return {lines:[...branch.map(({m,top,bottom},i)=>block(-.77+i*.038,-.38+i*.038,bottom,top,m.color+'45',m.color)),
    shape([[.25,y(735)],[.71,y(1330)],[.25,y(1330)]],'#5d426e',violet,2),
    L([[-.82,position],[.75,position]],white,2),...arrow([.79,.60],[.79,-.57],gold),
    ...(remove?[block(-.79,-.22,-.68,-.55,'#24324e',dark)]:[])],
   dots:[...branch.map(({m,top},i)=>D(-.76+i*.038,top,3,m.color,m.name)),
    D(.25+.46*ca,position,7,cyan,'Ca fraction'),D(.27,.67,3,ice,'Plagioclase'),
    D(.29,-.72,3,sand,'Na-rich cooler end'),
    ...(remove?[D(-.78,-.76,3,white,'Removed crystal tray'),...earlier.map((m,i)=>D(-.69+i*.12,-.61,6,m.color))]:[])],
   handles:[{label:'the cooling front',parameter:0,at:[.78,position],min:[.78,y(680)],max:[.78,y(1390)]}],
   metrics:[M('Melt temperature',t,'°C'),['Mafic windows at this temperature',mafic.map(m=>m.name).join(', ')||'None shown'],
    M('Illustrative plagioclase Ca fraction',ca),['Earlier minerals',retained||'No earlier crystals yet']],
   data:[S('Illustrative plagioclase Ca fraction by temperature (°C)',1390,v=>clamp((v-750)/580),680),
    ...bowen.map(m=>({label:m.name+' window by temperature (°C)',points:[[m.cool,1],[m.hot,1]] as Point[]}))]};
 });

add('Fault slip and elastic rebound', [
 P('Progress through earthquake cycle',0,100,1,48,'%'),
 P('Accumulated far-field slip deficit',.2,4,.05,1.8,'m'),
 P('Elastic strain-zone half-width',.2,1.3,.02,.65,'km')
], 'u_x(y)=\\tfrac{D}{2}\\operatorname{sgn}(y)\\big(1-e^{-|y|/w}\\big)',
 'Follow a road and fence across a locked strike-slip fault. During loading, the far sides move while the fault stays locked. Rupture releases the modeled slip deficit and leaves a sharp offset. This prescribed displacement field illustrates elastic strain release and does not forecast rupture.',
 ([progress,slip,width],time)=>{
  const cycle=clamp(progress/100+time*.043), loading=clamp(cycle/.72), release=clamp((cycle-.72)/.13);
  const disp=(y:number)=>Math.sign(y)*slip*.5*(loading*(1-Math.exp(-Math.abs(y)/width))+release*Math.exp(-Math.abs(y)/width));
  const px=(x:number,y:number)=>x+.116*disp(y);
  const section=(x:number,low:number,high:number)=>sample(u=>{const y=lerp(low,high,u);return [px(x,y),y];});
  const fences=[-.66,-.44,-.22,.22,.44,.66].flatMap(x=>[L(section(x,-.65,-.005),stone,1),L(section(x,.005,.65),stone,1)]);
  const road=[L(section(0,-.65,-.005),sand,5),L(section(0,.005,.65),sand,5)];
  return {lines:[block(-.84,.84,-.66,-.007,'#343750'),block(-.84,.84,.007,.66,'#293d55'),...fences,...road,
   L([[-.86,0],[.86,0]],clay,3),...arrow([-.6,.48],[-.30,.48],cyan),...arrow([.62,-.48],[.33,-.48],cyan)],
   dots:[D(-.76,.08,3,clay,'Fault'),D(.12,.66,3,sand,'Road'),
    D(px(0,.005),.013,4,white),D(px(0,-.005),-.013,4,white)],
   metrics:[['Cycle stage',cycle<.72?'Locked and straining':cycle<.85?'Rupturing':'After rebound'],M('Fault offset',slip*release,'m'),
    M('Remaining slip deficit',slip*(loading-release),'m')],
   data:[S('Displacement (m) by distance from fault (km)',.65,disp,-.65)]};
 });

add('Geologic cross section construction', [
 P('Fold amplitude',0,360,5,185,'m'),
 P('Bedding tilt',-14,23,1,11,'°'),
 P('Probe along the section',0,5000,25,2900,'m')
], 'z_i(x)=z_{i0}+A\\cos(2\\pi x/\\lambda)+x\\tan\\alpha',
 'Build a synthetic cross section by adjusting a fold and tilting its layers. Below the topographic surface, boundaries trace the predicted geology and their intersections with the profile locate outcrops. The colors identify rock layers and the section uses a vertical exaggeration.',
 ([fold,angle,probe])=>{
  const dx=(x:number)=>-.81+1.61*x/5000, y=(z:number)=>z/1700;
  const surface=(x:number)=>570+132*Math.sin(tau*x/5080-.6)+95*Math.cos(tau*x/2650);
  const contacts=[460,193,-78].map(z=>(x:number)=>z+fold*Math.cos(tau*x/5700+.45)+(x-2500)*Math.tan(angle*rad));
  const colors=['#bc7b70','#cbad70','#79b79e','#5e8fae'];
  const plot=(f:(x:number)=>number)=>sample(u=>[dx(u*5000),y(f(u*5000))],145);
  const top=plot(surface);
  const each=contacts.map(c=>plot(x=>Math.min(surface(x),Math.max(-1110,c(x)))));
  const bottom=plot(()=>-1110);
  const stripes=[top,...each,bottom].slice(0,-1).map((upper,i)=>shape([...upper,...[...each,bottom][i].slice().reverse()],colors[i]+'99',colors[i]));
  const under=contacts.findIndex(c=>surface(probe)>=c(probe));
  const outcrops=contacts.flatMap((c,i)=>{
   const crossings:Point[]=[];
   for(let x=0;x<5000;x+=25){
    if((surface(x)-c(x))*(surface(x+25)-c(x+25))<0)crossings.push([dx(x+12.5),y(surface(x+12.5))]);
   }
   return crossings.map(p=>D(...p,4,colors[i]));
  });
  const selected:Point=[dx(probe),y(surface(probe))];
  return {lines:[...stripes,L(top,white,2.5),L([[selected[0],-.69],[selected[0],selected[1]]],cyan,1.3)],
   dots:[...outcrops,D(...selected,6,cyan,'Surface probe'),D(-.80,.63,3,white,'Topographic profile')],
   handles:[{label:'the cross-section probe',parameter:2,at:[selected[0],-.67],min:[dx(0),-.67],max:[dx(5000),-.67]}],
   metrics:[M('Section position',probe,'m'),M('Ground elevation',surface(probe),'m'),['Surface exposure','Unit '+(under===-1?4:under+1)]],
   data:[S('Topographic elevation (m) by distance (m)',5000,surface),
    ...contacts.map((c,i)=>S('Predicted layer boundary '+(i+1)+' elevation (m)',5000,c))]};
 });

add('Shadow zones of seismic waves', [
 P('Station distance around Earth',0,180,1,119,'°'),
 select('Wave to inspect',['P compression','S shear'])
], '\\text{S stops at liquid outer core; P refracts across its boundary}',
 'Move a detector around an Earth cross section and compare wave types. Direct P arrivals are absent in the approximate 103°–142° shadow zone, with core-transmitted P beyond it. Direct S waves do not cross the liquid outer core. This schematic omits weak diffracted, reflected and converted phases.',
 ([degrees,mode])=>{
  const radius=.67,core=radius*.55;
  const at=(d:number,r=radius):Point=>[r*Math.sin(d*rad),r*Math.cos(d*rad)-.064];
  const source=at(0), station=at(degrees);
  const blocked=mode===1?degrees>=103:degrees>=103&&degrees<=142;
  const color=mode===1?cyan:gold;
  const sections:[number,number,boolean][]=mode===1?[[0,103,false],[103,180,true]]:[[0,103,false],[103,142,true],[142,180,false]];
  const arcs=sections.flatMap(([a,b,quiet])=>[-1,1].map(s=>L(sample(u=>at(s*lerp(a,b,u),.715)),quiet?clay:color,3)));
  const angle=degrees*rad;
  const normal:Point=[Math.sin(angle/2),Math.cos(angle/2)];
  const tangent:Point=[normal[1],-normal[0]];
  const chordPoint=(distance:number,side:number):Point=>[normal[0]*distance+side*tangent[0]*Math.sqrt(core**2-distance**2),normal[1]*distance+side*tangent[1]*Math.sqrt(core**2-distance**2)-.064];
  const turns=mode===0&&degrees>142?[chordPoint(core*.55,-1),chordPoint(core*.55,1)]:[];
  const path:Point[]=blocked?[source,[0,core-.064]]:[source,...turns,station];
  return {lines:[shape(ring(0,-.064,radius),'#463950','#9a809e',2),shape(ring(0,-.064,core),'#673f56',clay,2),
    shape(ring(0,-.064,core*.36),'#9d5965',sand,1),...arcs,L(path,blocked?clay:color,2.6)],
   dots:[D(...source,6,white,'Earthquake'),D(...station,6,color,'Detector'),D(-.28,-.30,3,clay,'Liquid outer core')],
   metrics:[M('Angular distance',degrees,'°'),['Wave',mode===1?'S shear':'P compression'],
    ['Direct or core-transmitted arrival',blocked?'Shadow zone':mode===0&&degrees>142?'Core-transmitted P':'Direct mantle arrival']],
   data:[S('P arrival availability by distance (°)',180,a=>Number(a<103||a>142)),S('S arrival availability by distance (°)',180,a=>Number(a<103))]};
 });

add('Drainage basin area', [
 P('Outlet row down-valley',5,27,1,20),
 select('Outlet valley',['West valley','East valley']),
 P('Elevation difference across valleys',0,90,1,34,'m')
], 'A=N_{upstream}(\\Delta x)^2',
 'Move an outlet along either valley and see which grid cells drain through it. Each cell sends water to its steepest downhill neighbor in an eight-neighbor network. The visible drainage divide follows the modeled ridge and the reported area counts contributing cells.',
 ([row,branch,ridge])=>{
  const width=32,height=29,cell=100;
  const idx=(x:number,y:number)=>x+width*y;
  const coordinate=(x:number,y:number):Point=>[-.76+1.5*x/(width-1),.56-1.18*y/(height-1)];
  const west=(y:number)=>9+2.3*Math.sin(y*.24), east=(y:number)=>23+2*Math.cos(y*.21);
  const z=(x:number,y:number)=>850-15*y+Math.min(.98*(x-west(y))**2,.98*(x-east(y))**2+ridge)+5*Math.sin(x*.24+y*.26);
  const size=width*height, receiving=new Int32Array(size).fill(-1);
  const upstream:Array<number[]>=Array.from({length:size},()=>[]);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   let best=0;
   const from=idx(x,y);
   for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
    if((dx===0&&dy===0)||x+dx<0||x+dx>=width||y+dy<0||y+dy>=height)continue;
    const slope=(z(x,y)-z(x+dx,y+dy))/Math.hypot(dx,dy);
    if(slope>best){best=slope;receiving[from]=idx(x+dx,y+dy);}
   }
   if(receiving[from]!==-1)upstream[receiving[from]].push(from);
  }
  let xOutlet=Math.round((branch===0?west:east)(row)), largest=0, cells:number[]=[];
  // Snap to the most upstream area of the adjacent channel cells.
  for(let x=xOutlet-2;x<=xOutlet+2;x++){
   const found=[idx(x,row)];
   for(let q=0;q<found.length;q++)found.push(...upstream[found[q]]);
   if(found.length>largest){largest=found.length;cells=found;}
  }
  const contributing=new Set(cells), outlet=cells[0];
  xOutlet=outlet%width;
  const sink=coordinate(xOutlet,row);
  const pixels=Array.from({length:size},(_,i)=>{
   const x=i%width,y=Math.floor(i/width),p=coordinate(x,y);
   const c=contributing.has(i)?'rgba(84,230,189,.72)':'rgba(132,140,179,'+(.12+.43*clamp((z(x,y)-480)/440))+')';
   return D(...p,3,c);
  });
  const course=[(y:number)=>Math.round(west(y)),(y:number)=>Math.round(east(y))].map(fn=>L(Array.from({length:height},(_,y)=>coordinate(fn(y),y)),cyan,1));
  return {lines:[...course],dots:[...pixels,D(...sink,6,gold,'Outlet'),D(-.76,.68,3,moss,'Cells draining through outlet')],
   handles:[{label:'the outlet row',parameter:0,at:[.81,sink[1]],min:[.81,coordinate(0,5)[1]],max:[.81,coordinate(0,27)[1]]}],
   metrics:[M('Contributing area',cells.length*cell**2/1e6,'km²'),M('Contributing cells',cells.length),M('Outlet elevation',z(xOutlet,row),'m')],
   data:[{label:'Contributing grid locations (easting m, northing m)',points:cells.map(i=>[(i%width)*cell,(height-1-Math.floor(i/width))*cell])}]};
 });

add('Volcanic Viscosity', [
 P('Viscosity exponent (log₁₀ Pa·s)', 2, 5, .05, 3),
 P('Underlying slope', 1, 18, .5, 8, '°'),
 P('Flow thickness', .3, 2, .05, 1, 'm')
], 'u(z)=\\rho g\\sin\\theta(hz-z^2/2)/\\mu',
 'Compare moving lava with a reference flow at the same thickness and slope. The velocity profile inside a steady Newtonian lava sheet is zero at the bed and fastest at the free surface. This laminar model uses a fixed density and omits cooling, crystals and solidification.',
 ([exponent, degrees, depth], time) => {
  const viscosity = 10 ** exponent;
  const coefficient = 2500 * 9.81 * Math.sin(degrees*rad);
  const speed = (fraction: number, mu: number) => coefficient * depth ** 2 * (fraction - fraction ** 2 / 2) / mu;
  const maxSpeed = Math.max(speed(1,viscosity),speed(1,1e3));
  const slope = Math.tan(degrees*rad), span = .76, h = .066 + .066 * depth;
  const bed = (x: number, lane: number) => lane - slope * (x+.8);
  const lines = [.39,-.34].flatMap((lane,i)=>{
   const y0=bed(-.8,lane),y1=bed(.72,lane),mu=i===0?viscosity:1e3;
   const crayons = Array.from({length:5},(_,j)=>{
    const z = .15 + .18*j, anchor:Point=[-.69,bed(-.69,lane)+h*z];
    const delta = .11 + .42 * speed(z,mu)/maxSpeed;
    return arrow(anchor,[anchor[0]+delta,bed(anchor[0]+delta,lane)+h*z],i===0?gold:ice);
   }).flat();
   const flow = Array.from({length:22},(_,k)=>{
    const z=.08+.83*((k*.317)%1), rate=speed(z,mu)/maxSpeed;
    const x=-.8+1.35*((k*.618+time*.19*rate)%1), end=Math.min(.72,x+.04+.16*rate);
    return L(sample(u=>{
     const at=lerp(x,end,u);
     return [at,bed(at,lane)+h*z+.004*Math.sin(3*Math.PI*u+k)];
    },12),i===0?'#ff96596b':'#7cbdfa64',k%4===0?2.6:1.1);
   });
   return [shape([[-.8,y0],[.72,y1],[.72,y1-.065],[-.8,y0-.065]],'#423631','#805345'),
    shape([[-.8,y0],[.72,y1],[.72,y1+h],[-.8,y0+h]],i===0?'#8d392a':'#274c70',i===0?clay:cyan),
    ...flow,...crayons];
  });
  const drops = [.39,-.34].flatMap((lane,i)=>Array.from({length:10},(_,j)=>{
   const z=(j%4+1)/5, mu=i===0?viscosity:1e3;
   const x=-.78+2*span*((j*.618+time*.34*speed(z,mu)/maxSpeed)%1);
   return D(x,bed(x,lane)+h*z,3,i===0?gold:ice);
  }));
  return {lines,dots:[...drops,D(-.77,.69,3,gold,'Chosen lava'),D(-.77,-.075,3,ice,'Reference: 1,000 Pa·s')],
   metrics:[M('Surface speed',speed(1,viscosity),'m/s'),M('Reference surface speed',speed(1,1e3),'m/s'),M('Viscosity',viscosity,'Pa·s')],
   data:[S('Chosen flow speed (m/s) by height (m)',depth,z=>speed(z/depth,viscosity)),S('Reference speed (m/s) by height (m)',depth,z=>speed(z/depth,1e3))]};
 });

add('River Erosion', [
 P('Water depth', .12, 2, .02, .65, 'm'),
 P('Channel slope', .0005, .018, .0005, .004),
 P('Quartz grain diameter', 1, 150, 1, 30, 'mm')
], '\\tau_b=\\rho ghS,\\quad \\theta=\\tau_b/[(\\rho_s-\\rho)gd]',
 'Adjust flow depth, slope or bed-grain size to cross an illustrative Shields threshold. Moved grains leave their empty bed positions and travel downstream. The threshold 0.045 is an approximation for loose noncohesive grains in a wide uniform channel.',
 ([depth,slope,diameter],time) => {
  const shear=1000*9.81*depth*slope, critical=.045*1650*9.81*diameter/1000;
  const theta=shear/(1650*9.81*diameter/1000), active=shear>=critical;
  const floor=(x:number)=>-.42-.09*x+.028*Math.sin(12*x);
  const level=(x:number)=>floor(x)+.16+.31*depth/2;
  const bed=sample(u=>{const x=-.87+1.73*u;return [x,floor(x)];});
  const surface=sample(u=>{const x=-.87+1.73*u;return [x,level(x)];});
  const grains=Array.from({length:23},(_,i)=>{
   const start=(i+.5)/23, moving=active && i%3===0;
   const displacement=(.14+Math.max(0,theta-.045)*.11)*time;
   const progress=(start+(moving?displacement:0))%1, x=-.86+1.72*progress;
   return D(x,floor(x)+.012+(moving?.12*Math.sin(tau*progress*6)**2:0),3+diameter*.023,moving?gold:sand);
  });
  const max=Math.max(shear,critical)*1.12;
  const x=(value:number)=>-.77+1.54*value/max;
  const current=Array.from({length:35},(_,i)=>{
   const start=-.85+1.55*((i*.618+time*(.033+Math.sqrt(depth*slope)*.45))%1);
   const length=.034+.105*((i*.414)%1), fraction=.1+.86*((i*.213)%1);
   return L(sample(u=>{
    const x=start+u*length;
    return [x,lerp(floor(x),level(x),fraction)+.003*Math.sin(u*9+i)];
   },14),i%4?'#6bc9ed4d':'#c1edf7aa',i%4?1:1.8);
  });
  return {lines:[shape([...bed,[.86,-.67],[-.87,-.67]],'#685044',clay),shape([...surface,...bed.slice().reverse()],'#173a56',cyan),...current,
    L([[-.77,.42],[.77,.42]],dark,5), L([[-.77,.42],[x(shear),.42]],active?gold:cyan,5),
    L([[x(critical),.34],[x(critical),.50]],white,2),...arrow([-.8,.12],[-.45,.12],cyan)],
   dots:[...grains,D(-.78,.60,3,cyan,'Applied bed shear'),D(x(critical),.52,3,white,'Motion threshold')],
   metrics:[M('Bed shear',shear,'Pa'),M('Threshold shear',critical,'Pa'),M('Shields parameter',theta),['Grain behavior',active?'Bedload motion':'Stationary bed']],
   data:[S('Bed shear (Pa) by water depth (m)',2,h=>1000*9.81*h*slope,.12),S('Critical bed shear (Pa) by diameter (mm)',150,d=>.045*1650*9.81*d/1000,1)]};
 });

add('Isostasy', [
 P('Extra mountain height', 0, 5, .1, 2.2, 'km'),
 P('Crust density', 2500, 3000, 10, 2700, 'kg/m³'),
 P('Mantle density', 3200, 3500, 10, 3300, 'kg/m³')
], '\\Delta r=\\rho_c h/(\\rho_m-\\rho_c)',
 'Compare a reference column and one carrying a mountain. Under Airy isostasy, equal density crust thickens under mountains, creating a deeper buoyant root. The plotted compensation depth is fixed and the vertical exaggeration is shared by both columns.',
 ([height,crust,mantle]) => {
  const root=crust*height/(mantle-crust), compensation=125, base=34, y=(depth:number)=>.47-depth*.009;
  const foot=y(base), low=y(base+root), summit=y(-height);
  const balance=(elevation:number, extra:number)=>9.81*(crust*(base+elevation+extra)+mantle*(compensation-base-extra))*1e3/1e9;
  return {lines:[block(-.84,.84,y(compensation),y(0),'#512e48'),block(-.80,-.21,foot,y(0),'#a57c6b',sand),
    block(.05,.64,low,summit,'#a57c6b',sand),L([[-.86,foot],[.71,foot]],white,1),L([[-.86,y(compensation)],[.78,y(compensation)]],violet,2),
    ...arrow([.69,foot],[.69,low],gold)],
   dots:[D(-.78,.57,3,sand,'Reference crust'),D(.07,.57,3,sand,'Mountain column'),
    D(.34,(low+foot)/2,3,gold),D(-.81,y(compensation),3,violet,'Compensation depth')],
   metrics:[M('Extra root',root,'km'),M('Reference pressure at 125 km',balance(0,0),'GPa'),M('Mountain pressure at 125 km',balance(height,root),'GPa')],
   data:[S('Extra root (km) by mountain height (km)',5,h=>crust*h/(mantle-crust))]};
 });

const hardnessNames = ['Talc','Gypsum','Calcite','Fluorite','Apatite','Orthoclase','Quartz','Topaz','Corundum','Diamond'];
const mineralColors = ['#b3c291','#e5dae5','#ffc29d','#a1cd9c','#9cddd9','#b39487','#c3b9ee','#ecc07f','#b37d96','#c4e5ef'];

add('Mineral Hardness', [
 select('Mineral to identify',hardnessNames,5),
 select('Test mineral',hardnessNames,6),
 P('Scratch stroke', 0, 100, 1, 76, '%')
], 'H_{probe}>H_{specimen}\\ \\Longrightarrow\\ \\text{probe can scratch specimen}',
 'Use a mineral of known Mohs rank to try scratching the specimen. A harder tool leaves a groove, while equal ranks are inconclusive in this simplified test. Mohs values are ordinal, so adjacent ranks do not represent equal changes in physical hardness.',
 ([specimen,probe,stroke],time)=>{
  const scratched=probe>specimen, length=clamp(stroke/100+time*.06);
  const point:Point=[-.52+1.02*length,.13-.21*length];
  const scale=(rank:number)=>-.76+rank*.165;
  const facets:Point[]=[[-.68,-.24],[-.79,.13],[-.42,.43],[.19,.44],[.69,.18],[.76,-.20],[.28,-.38],[-.29,-.35]];
  const trace=L([[-.52,.13],point],scratched?'#251d35':white,scratched?4:1);
  const junction:Point=[-.13,.05];
  const specimenColors=['#8e8285','#aa9e9d','#b4a6af','#796c87','#514a70','#70617d','#988792','#b5a29f'];
  const crystal=facets.map((position,i)=>shape([position,facets[(i+1)%facets.length],junction],
   specimenColors[i],mineralColors[specimen]+'65',.65));
  return {lines:[...crystal,
    L([facets[0],[-.41,-.08],facets[2]],mineralColors[specimen],1),
    L([facets[6],[.27,-.08],facets[3]],mineralColors[specimen],1),
    ...(scratched||length===0?[trace]:[]),
    shape([[point[0],point[1]],[point[0]-.16,point[1]+.17],[point[0]+.08,point[1]+.32],[point[0]+.20,point[1]+.17]],mineralColors[probe],white),
    L([[-.76,-.66],[.725,-.66]],dark,2)],
   dots:[...hardnessNames.map((_,i)=>D(scale(i),-.66,i===specimen||i===probe?6:2,i===specimen?cyan:i===probe?gold:white)),
    D(-.73,.57,3,cyan,'Specimen'),D(-.27,.57,3,gold,'Probe'),D(-.74,-.77,2,white,'Mohs rank 1–10')],
   handles:[{label:'the scratch probe',parameter:2,at:point,min:[-.52,.13],max:[.50,-.08]}],
   metrics:[['Specimen',hardnessNames[specimen]+' · '+(specimen+1)],['Probe',hardnessNames[probe]+' · '+(probe+1)],
    ['Result',scratched?'Groove formed':probe===specimen?'Equal rank: inconclusive':'Probe too soft']],
   data:[{label:'Probe Mohs rank vs scratch outcome (1 is scratch)',points:hardnessNames.map((_,i)=>[i+1,Number(i>specimen)])}]};
 });

const rockStates=['Magma','Igneous','Sediment','Sedimentary','Metamorphic'];
const rockColors=[clay,gold,sand,moss,violet];
const rockSteps=[
 [0,1,'Cooling and crystallization'],[1,2,'Weathering and erosion'],[2,3,'Compaction and cementation'],
 [3,4,'Heat and pressure'],[4,0,'Melting'],[4,2,'Metamorphic rock weathering'],[1,4,'Igneous metamorphism'],[3,2,'Sedimentary rock weathering']
] as const;

add('Rock Cycle', [
 select('Process',rockSteps.map(step=>step[2])),
 P('Process progress',0,100,1,50,'%')
], '\\text{starting material}\\xrightarrow{\\text{process}}\\text{product}',
 'Choose a process and advance it to trace one possible route through the rock cycle. A rock can enter several different routes, and metamorphism keeps rock solid. The progress control illustrates the change and is not an elapsed-time prediction.',
 ([step,progress],time)=>{
  const [from,to]=rockSteps[step],u=clamp(progress/100+time*.045);
  const nodes=rockStates.map((_,i):Point=>[-.29+.42*Math.sin(tau*i/5),.5*Math.cos(tau*i/5)]);
  const route=(i:number,j:number,color:string)=>{
   const a=nodes[i],b=nodes[j],d=Math.hypot(a[0]-b[0],a[1]-b[1]);
   return arrow([lerp(a[0],b[0],.09/d),lerp(a[1],b[1],.09/d)],[lerp(b[0],a[0],.09/d),lerp(b[1],a[1],.09/d)],color);
  };
  const outline=ring(.54,.02,.27);
  const texture=(state:number,portion:number)=>Array.from({length:22},(_,i)=>{
   const row=(i*.618)%1,col=(i*.414)%1;
   const angle=tau*row, r=.22*Math.sqrt(col);
   const x=.54+r*Math.cos(angle),y=.02+r*Math.sin(angle);
   if(state===0||state===3||state===4){
    const d=.20*Math.sqrt(1-((i/21-.5)*1.7)**2),base=.02+.4*(i/21-.5);
    return L(sample(j=>[.54+d*(2*j-1),base+(state===3?0:.014)*Math.sin(j*(state===0?8:13)+i)]),rockColors[state]+Math.round(255*portion).toString(16).padStart(2,'0'),state===0?3:2);
   }
   return L([[x-.018,y-.009],[x,y+.019],[x+.02,y-.012],[x-.018,y-.009]],rockColors[state]+Math.round(255*portion).toString(16).padStart(2,'0'),state===1?2:1);
  });
  return {lines:[...rockSteps.flatMap(([a,b],i)=>i===step?[]:route(a,b,dark)),...route(from,to,rockColors[to]),
    L(outline,white,1),...texture(from,1-u),...texture(to,u)],
   dots:[...nodes.map((p,i)=>D(...p,i===from||i===to?8:4,rockColors[i],rockStates[i])),
    D(lerp(nodes[from][0],nodes[to][0],u),lerp(nodes[from][1],nodes[to][1],u),5,white),D(.32,-.38,3,white,'Changing texture')],
   metrics:[['Starting material',rockStates[from]],['Process',rockSteps[step][2]],['Product',rockStates[to]],M('Illustrated progress',u*100,'%')],
   data:[S('Illustrated product fraction vs progress (%)',100,q=>q/100)]};
 });

add('Glacial Valleys', [
 P('Glacial carving progress',0,100,1,72,'%'),
 P('Glacier width factor',.6,1.4,.02,1),
 P('Glacier view along valley',10,70,1,34,'°')
], 'z(x)=\\min\\big[z_{stream}(x),(1-f)z_{stream}(x)+fz_{glacier}(x)\\big]',
 'Compare the original V-shaped stream valley with a glacier-widened cross section. Turn across the valley to see the broad floor extend along the glacier path. This geometric interpolation illustrates valley shape and is not an erosion-rate model.',
 ([progress,width,view])=>{
  const {fraction:f,before,current}=glacierValleyGeometry(progress,width);
  const project=camera(view,27,.49,[-.07,-.11]);
  const section=(y:number,profile:(x:number)=>number)=>sample(u=>{const x=2*u-1;return project([x,y,profile(x)]);});
  const slice=.62;
  const depth=.28;
  const floorWidth=Math.min(2,2*width*(depth/.94)**(1/2.3))*f;
  const channel=Array.from({length:7},(_,i)=>section(-.78+1.4*i/6,current));
  const iceTop=project([0,-.78,-.20*f+.21*f]), iceEnd=project([0,slice,-.20*f+.21*f]);
  const crossSection=section(slice,current), original=section(slice,before);
  const mountain=channel.slice(0,-1).map((row,i)=>shape([...row,...channel[i+1].slice().reverse()],
   ['#66696b','#726c65','#81776a','#8a8175','#918879','#9e9183'][i],'#666775',.65));
  const glacier=(along:number,side:number)=>project([side*width*.27*f,along,current(0)+.16*f]);
  const iceFlow=shape([glacier(-.78,-1),glacier(-.78,1),glacier(slice,1),glacier(slice,-1)],'#4496bd',ice,1.2);
  return {lines:[...mountain,...(f>0?[iceFlow]:[]),...channel.map(p=>L(p,dark,1)),
    ...[-.85,-.57,-.33,0,.33,.57,.85].map(x=>L([project([x,-.78,current(x)]),project([x,slice,current(x)])],stone,1)),
    L(original,sand,2),L(crossSection,ice,3),...arrow(iceTop,iceEnd,cyan)],
   dots:[D(...original[9],4,sand,'Original V'),D(...crossSection[40],4,ice,'Carved floor'),D(...iceEnd,4,cyan,'Ice flow')],
   metrics:[M('Modeled central deepening',-current(0),'relative height'),M('Glacial width index',floorWidth),M('Carving progress',progress,'%')],
   data:[S('Original valley elevation by transverse position',1,before,-1),S('Carved valley elevation by transverse position',1,current,-1)]};
 });

const crystalNames=['Mica','Halite','Calcite'];
add('Crystal cleavage planes', [
 select('Crystal',crystalNames,2),
 select('Cleavage family',['Family A','Family B','Family C']),
 P('Separation along the plane normal',0,100,1,52,'%'),
 P('Turn crystal',0,360,1,31,'°')
], '\\text{cleavage exposes repeated planes with mineral-specific dihedral angles}',
 'Separate the crystal along a selected plane and turn the view. Mica splits into sheets along one family, halite has three right-angle families, and calcite has three nonperpendicular families. The block shows cleavage geometry without modeling force or crack propagation.',
 ([mineral,family,gap,azimuth])=>{
  const {halves,normal,angle,family:selected}=cleavageGeometry([mineral,family,gap]);
  const view=camera(azimuth,30,.53,[.02,.07]);
  const a=azimuth*rad, e=30*rad;
  const depth=([x,y,z]:XYZ)=>(x*Math.sin(a)+y*Math.cos(a))*Math.cos(e)+z*Math.sin(e);
  const facePair=[[4,5],[2,3],[0,1]][selected];
  const faces=halves.flatMap((part,i)=>cleavageFaces.map((vertices,j)=>{
   const p=vertices.map(k=>part[k]);
   const focus=j===facePair[i===0?1:0];
   return {p,focus,depth:p.reduce((sum,q)=>sum+depth(q),0)/4,tint:j%2===0?'#435779':'#554574'};
  }));
  const ordered=faces.sort((p,q)=>p.depth-q.depth);
  const lines=ordered.map(({p,focus,tint})=>shape(p.map(view),focus?'#8c617c':tint,focus?gold:stone,focus?2.4:1.35));
  const normalEnd=view(normal.map(c=>c*.98) as XYZ);
  const anchor=view([0,0,0]);
  return {lines:[...lines,...arrow(anchor,normalEnd,white)],
   dots:[D(-.77,.68,3,gold,'Fresh cleavage faces'),D(...normalEnd,3,white,'Plane normal')],
   metrics:[['Mineral',crystalNames[mineral]],M('Available cleavage families',mineral===0?1:3),
    ['Acute angle between families',mineral===0?'One family only':angle+'°'],
    ['Active plane',mineral===0?'Basal sheets':String.fromCharCode(65+selected)]],
   data:[{label:'Acute angle to active family (degrees)',points:mineral===0?[[3,0]]:[0,1,2].map(i=>[i+1,i===selected?0:angle])}]};
 });

add('Strike and dip from contours', [
 P('Strike azimuth',0,359,1,52,'°'),
 P('Dip angle',5,58,1,26,'°'),
 P('Contour interval',10,65,1,30,'m')
], '\\tan\\delta=\\Delta z/d_{\\perp},\\quad\\mathrm{dip\\ direction}=\\mathrm{strike}+90^\\circ',
 'Change the plane orientation and compare its parallel structure contours with the same plane in a tilted perspective. Strike follows equal-elevation lines. The bed dips perpendicular to them. At a fixed contour interval, closer lines indicate a steeper dip.',
 ([strike,dip,increment])=>{
  const theta=strike*rad,slope=Math.tan(dip*rad),interval=increment/slope;
  const east:Point=[Math.sin(theta),Math.cos(theta)], down:Point=[Math.cos(theta),-Math.sin(theta)];
  const origin:Point=[-.43,.03], half=.36;
  const map=(distance:number,axis:number):Point=>[origin[0]+axis*east[0]+distance*down[0],origin[1]+axis*east[1]+distance*down[1]];
  const lineExtent=(distance:number)=>Math.sqrt(Math.max(0,half*half-distance**2));
  const levels=Array.from({length:9},(_,i)=>i-4).filter(i=>Math.abs(i*interval*.0025)<half);
  const contours=levels.map(i=>{
   const dist=i*interval*.0025, extent=lineExtent(dist);
   return L([map(dist,-extent),map(dist,extent)],i===0?gold:cyan,i===0?3:1.9);
  });
  const project=camera(24,37,.34,[.47,.04]);
  const plane=(x:number,y:number)=>project([x,y,-y*slope*.73]);
  const surface=shape([plane(-.66,-.63),plane(.66,-.63),plane(.66,.63),plane(-.66,.63)],'#39576a',ice,2);
  return {lines:[L(ring(...origin,half),stone,1),...contours,...arrow(origin,map(.29,0),moss),
    surface,...[-.45,-.22,0,.22,.45].map(x=>L([plane(-.65,x),plane(.65,x)],x===0?gold:cyan,x===0?2:1)),
    ...arrow(plane(0,-.49),plane(0,.53),moss)],
   dots:[D(-.79,.55,3,white,'Map view'),D(.28,.55,3,white,'Plane view'),
    D(...map(.35,0),3,moss,'Dip'),D(...map(0,.30),3,gold,'Strike')],
   metrics:[M('Strike',strike,'°'),M('Dip direction',(strike+90)%360,'°'),M('Contour spacing along dip',interval,'m')],
   data:[S('Bed elevation change (m) by perpendicular distance (m)',160,x=>-slope*x,-160)]};
 });

const stations:Point[]=[[-65,37],[65,37],[10,-63]];
add('Triangulate an earthquake epicenter', [
 P('Hidden epicenter easting',-55,60,1,-19,'km'),
 P('Hidden epicenter northing',-53,57,1,11,'km'),
 select('Available stations',['A only','A and B','A, B and C'],2),
 P('Third station timing error',-.7,.7,.05,0,'s')
], 'd=\\Delta t/(v_S^{-1}-v_P^{-1})',
 'Use the P-to-S gap at each detector to draw a distance circle on the map. One station gives a circle, two suggest up to two points, and the third resolves the ambiguity. Add an error to the third timing pick and inspect the distance residual. The model uses uniform wave speeds and a shallow source.',
 ([east,north,mode,error])=>{
  const factor=1/3.5-1/6;
  const radii=stations.map(([x,y],i)=>Math.max(0,Math.hypot(east-x,north-y)+(i===2?error/factor:0)));
  const active=stations.slice(0,mode+1);
  const distance=(s:Point,p:Point)=>Math.hypot(s[0]-p[0],s[1]-p[1]);
  const total=(p:Point)=>active.reduce((sum,s,i)=>sum+(distance(s,p)-radii[i])**2,0);
  let best:Point=[east,north];
  if(mode===2&&error!==0){
   for(const step of [20,5,1,.2]){
    const base=step===20?[0,0] as Point:best;
    for(let y=-6;y<=6;y++)for(let x=-6;x<=6;x++){
     const p:Point=[base[0]+x*step,base[1]+y*step];
     if(total(p)<total(best))best=p;
    }
   }
  }
  // A and B have equal northing, so their common chord is vertical.
  const dx=(radii[0]**2-radii[1]**2+130**2)/(2*130);
  const h=Math.sqrt(Math.max(0,radii[0]**2-dx**2));
  const intersections:Point[]=[[stations[0][0]+dx,37+h],[stations[0][0]+dx,37-h]];
  const unit=240, colors=[cyan,gold,violet];
  const canvas=(p:Point):Point=>[p[0]/unit,p[1]/unit-.02];
  return {lines:[...Array.from({length:9},(_,i)=>{
    const v=(i-4)*.15;
    return [L([[-.84,v],[.84,v]],dark,.7),L([[v,-.73],[v,.65]],dark,.7)];
   }).flat(),...active.map((s,i)=>L(ring(...canvas(s),radii[i]/unit),colors[i],2.4))],
   dots:[...active.map((p,i)=>D(...canvas(p),5,colors[i],'Station '+String.fromCharCode(65+i))),
    ...(mode===1?intersections.map(p=>D(...canvas(p),5,white,'Candidate')):[]),
    ...(mode===2?[D(...canvas(best),7,moss,'Best fit')]:[]),
    D(-.81,.67,3,white,'Distance circles from P–S gaps')],
   metrics:[['Stations used',String(active.length)],['Location constraint',mode===0?'One circle':mode===1?'Two intersections (one if tangent)':'Three-distance fit'],
    ...(mode===2?[M('RMS distance mismatch',Math.sqrt(total(best)/3),'km')]:[])],
   data:[{label:'Measured P–S gap (s) by station index',points:active.map((_,i)=>[i+1,radii[i]*factor])},
    {label:'Inferred distance (km) by station index',points:active.map((_,i)=>[i+1,radii[i]])}]};
 });


