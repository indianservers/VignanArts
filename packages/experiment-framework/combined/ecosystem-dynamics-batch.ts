import {ecosystem} from './space-earth-life';
import {arrow, cyan, D, gold, L, lab, M, model, P, S, select, violet, white, type Point} from './tools';

const add = (name: string, ...args: Parameters<typeof model>) => lab(ecosystem,name,model(...args));
const sample = (n: number, f: (u: number) => Point) => Array.from({length:n+1},(_,i)=>f(i/n));
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi,Math.max(lo,x));
const polygon = (p: Point[], fill: string, edge = fill, width = 1) => ({...L([...p,p[0]],edge,width),fill});
const box = (x0: number,y0: number,x1: number,y1: number,fill: string,edge = fill) =>
 polygon([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],fill,edge);
const muted = '#46566d', rust = '#ed937d', dark = '#273850', moss = '#83cca1';
const frac = (n: number) => n-Math.floor(n);

add('Environmental niche envelopes',[
 P('Test temperature',0,36,.5,24,'°C'),P('Test moisture',0,100,1,47,'%'),
 P('Temperature niche width',3,12,.5,6,'°C'),P('Suitability cutoff',.15,.85,.01,.5)
],'s=e^{-[(T-18)^2/(2\\sigma_T^2)+(W-62)^2/(2\\sigma_W^2)]}',
 'Test two environmental conditions together. A location can have a suitable temperature but fail the moisture requirement. The shaded enclosure marks cells above the chosen threshold in a synthetic Gaussian suitability surface. It excludes competition, dispersal and physiological limits.',
 ([temperature,moisture,width,cutoff])=>{
  const x=(t:number)=>-.76+1.43*t/36,y=(w:number)=>-.61+1.19*w/100;
  const score=(t:number,w:number)=>Math.exp(-.5*(((t-18)/width)**2+((w-62)/21)**2));
  const colors=['#252d46','#30425b','#3c6470','#568779','#83b388','#b6d688'];
  const tile=Array.from({length:24*18},(_,i)=>{
   const col=i%24,row=Math.floor(i/24),t=36*col/24,w=100*row/18;
   const value=score(t+.75,w+100/36),shade=value<cutoff?colors[0]:colors[Math.ceil(value*5)];
   return box(x(t),y(w),x(t+1.5),y(w+100/18),shade);
  });
  const at:Point=[x(temperature),y(moisture)],value=score(temperature,moisture);
  return {lines:[...tile,L([[x(0),at[1]],[x(36),at[1]]],cyan,1),L([[at[0],y(0)],[at[0],y(100)]],gold,1)],
   dots:[D(...at,6,white),D(-.75,.69,3,moss,'Moisture ↑'),D(-.74,-.73,3,gold,'Temperature →')],
   handles:[{label:'the temperature probe',parameter:0,at:[at[0],y(0)],min:[x(0),y(0)],max:[x(36),y(0)]},
    {label:'the moisture probe',parameter:1,at:[.71,at[1]],min:[.71,y(0)],max:[.71,y(100)]}],
   metrics:[M('Suitability at test point',value),['Envelope status',value>=cutoff?'Inside':'Outside'],M('Approximate area above cutoff',100*tile.filter(cell=>cell.fill!==colors[0]).length/tile.length,'% of plotted space')],
   data:[S('Suitability along temperature slice',36,t=>score(t,moisture)),S('Suitability along moisture slice',100,w=>score(temperature,w))]};
 });

function occupied(p: number,c: number,e: number,t: number) {
 const g=c-e;
 return Math.abs(g)<1e-8?p/(1+c*p*t):p*Math.exp(g*t)/(1+c*p*Math.expm1(g*t)/g);
}

add('Metapopulation occupancy',[
 P('Colonization rate',.05,.8,.01,.42,'1/year'),P('Local extinction rate',.03,.65,.01,.2,'1/year'),
 P('Initially occupied fraction',.05,.95,.01,.32),P('Year to inspect',0,40,.5,17,'years')
],'\\dot p=cp(1-p)-ep,\\quad p^*=\\max(0,1-e/c)',
 'Tune colonization against extinction, then move through time to see patch occupancy rise or fall. The mosaic represents the expected fraction, with cells ordered for legibility. This Levins model assumes identical habitat patches and spatially uniform dispersal.',
 ([c,e,start,baseYear],playback)=>{
  const year=Math.min(40,baseYear+playback);
  const n=48,p=occupied(start,c,e,year),equilibrium=Math.max(0,1-e/c),count=Math.round(n*p);
  const tiles=Array.from({length:n},(_,i)=>{
   const a=i%8,b=Math.floor(i/8),rank=i*19%n,fill=rank<count?moss:dark;
   return box(-.78+.088*a,.50-.145*b,-.718+.088*a,.59-.145*b,fill,rank<count?moss:muted);
  });
  const x=(t:number)=>.06+.72*t/40,y=(f:number)=>-.56+1.1*f;
  const trace=sample(120,u=>[x(40*u),y(occupied(start,c,e,40*u))]);
  return {lines:[...tiles,L([[x(0),y(0)],[x(40),y(0)]],muted),L([[x(0),y(equilibrium)],[x(40),y(equilibrium)]],violet,1.5),
    L(trace,moss,2.6),L([[x(year),y(0)],[x(year),y(p)]],gold,1)],
   dots:[D(-.78,.71,3,moss,'Occupied patches'),D(.07,.69,3,violet,'Equilibrium'),D(x(year),y(p),5,gold),D(.08,-.69,3,white,'Time →')],
   handles:[{label:'the occupancy year',parameter:3,at:[x(year),y(0)],min:[x(0),y(0)],max:[x(40),y(0)]}],
   metrics:[M('Occupied fraction',100*p,'%'),M('Long-term occupancy',100*equilibrium,'%'),M('Instantaneous change',c*p*(1-p)-e*p,'fraction/year')],
   data:[S('Occupied fraction over time',40,t=>occupied(start,c,e,t)),S('Colonization flux against occupancy',1,f=>c*f*(1-f)),S('Extinction flux against occupancy',1,f=>e*f)]};
 });

add('Trophic cascades',[
 P('Predator pressure',0,1,.02,.56),P('Plant regrowth',.2,1.5,.05,.6,'1/year'),
 P('Grazing strength',.15,1.65,.05,.95),P('Years after predator change',0,25,.5,10,'years')
],'\\dot H=\\lambda(H^*-H),\\quad H^*=1/(1+4P),\\quad \\dot V=r(1-V)-aHV',
 'Raise predator pressure and compare grazer and plant compartments against an unchanged reference. Predators suppress grazers, which indirectly releases plants from grazing. This reduced three-level model holds predators externally fixed and omits alternative food, seasonal forcing and habitat feedback.',
 ([predator,regrowth,grazing,baseYear],playback)=>{
  const year=Math.min(25,baseYear+playback);
  const simulate=(p:number)=>{
   const bank: number[][]=[[1/(1+4*.2),regrowth/(regrowth+grazing/(1+4*.2))]];
   for(let i=1;i<=100;i++){
    const [h,v]=bank[i-1];const nextH=h+.25*.65*(1/(1+4*p)-h);
    bank.push([nextH,v+.25*(regrowth*(1-v)-grazing*h*v)]);
   }
   return bank;
  };
  const states=simulate(predator),control=simulate(.2),at=Math.round(year*4),[h,v]=states[at];
  const rows=[{value:predator,baseline:.2,y:.45,color:violet,title:'Predators'},
   {value:h,baseline:control[at][0],y:.04,color:gold,title:'Grazers'},{value:v,baseline:control[at][1],y:-.37,color:moss,title:'Plants'}];
  const bar=(f:number)=>-.19+.92*f;
  return {lines:[...rows.flatMap(({value,baseline,y,color})=>[box(bar(0),y-.06,bar(1),y+.06,dark,muted),
    box(bar(0),y-.06,bar(value),y+.06,color),L([[bar(baseline),y-.1],[bar(baseline),y+.1]],white,2)]),
    ...arrow([-.53,.40],[-.53,.16],rust),...arrow([-.53,-.01],[-.53,-.25],rust)],
   dots:[...rows.map(({y,color,title})=>D(-.75,y+.055,4,color,title)),D(-.74,-.65,3,white,'White ticks show unchanged pressure')],
   metrics:[M('Change in grazer biomass',h-control[at][0]),M('Change in plant cover',100*(v-control[at][1]),'percentage points'),M('Plant cover',100*v,'%')],
   data:[{label:'Grazer biomass index by year',points:states.map(([a],i)=>[i*.25,a])},{label:'Plant cover by year',points:states.map(([,b],i)=>[i*.25,b])},
    {label:'Plant cover without predator change',points:control.map(([,b],i)=>[i*.25,b])}]};
 });

add('Vegetation zonation with elevation',[
 P('Warming at the mountain base',-4,6,.25,2,'°C'),P('Environmental lapse rate',4,9,.1,6.5,'°C/km'),
 P('Transect elevation',0,3500,25,1800,'m')
],'T(z)=18+\\Delta T-\\Gamma z,\\quad z_i=(18+\\Delta T-T_i)/\\Gamma',
 'Walk upslope and compare the vegetation band at each temperature threshold. Warming moves the same thermal boundary uphill and a steeper lapse rate pulls it downhill. This illustrative transect uses fixed thresholds and does not represent observed species ranges or account for precipitation and soils.',
 ([warming,lapse,elevation])=>{
  const temp=(z:number)=>18+warming-lapse*z/1000,cut=(temperature:number)=>clamp((18+warming-temperature)*1000/lapse,0,3500);
  const zones=[{name:'Woodland',fill:'#8eac71',low:0,high:cut(12)},
   {name:'Montane forest',fill:'#4c8d7d',low:cut(12),high:cut(5)},
   {name:'Alpine tundra',fill:'#748daa',low:cut(5),high:cut(-2)},
   {name:'Nival zone',fill:'#c2cee8',low:cut(-2),high:3500}];
  const y=(z:number)=>-.58+1.25*z/3500, left=(z:number)=>-.8+1.2*z/3500,right=(z:number)=>.82-.42*z/3500;
  const bands=zones.filter(z=>z.high>z.low).map(z=>polygon([[left(z.low),y(z.low)],[right(z.low),y(z.low)],[right(z.high),y(z.high)],[left(z.high),y(z.high)]],z.fill,white));
  const current=temp(elevation),at=y(elevation);
  const label=current>12?zones[0].name:current>5?zones[1].name:current>-2?zones[2].name:zones[3].name;
  return {lines:[...bands,L([[left(elevation),at],[right(elevation),at]],gold,2),L([[-.84,y(0)],[-.84,y(3500)]],muted,2)],
   dots:[...zones.filter(z=>z.high-z.low>=420).map(z=>D(left((z.low+z.high)/2)+.1,y((z.low+z.high)/2),3,white,z.name)),
    D(-.84,at,5,gold),D(-.82,-.73,3,white,'Elevation ↑')],
   handles:[{label:'the elevation probe',parameter:2,at:[-.84,at],min:[-.84,y(0)],max:[-.84,y(3500)]}],
   metrics:[M('Temperature at probe',current,'°C'),['Thermal vegetation band',label],M('5 °C boundary (unclipped)',(13+warming)*1000/lapse,'m')],
   data:[S('Temperature (°C) by elevation (m)',3500,temp)]};
 });

function lakeRunoff(load: number,reaeration: number) {
 const state=[[.1+load,.11,.08,8.6]];
 for(let i=1;i<=180;i++){
  const [p,a,d,o]=state[i-1],take=.40*a*p/(.18+p),death=.14*a,decay=.12*d;
  state.push([p+.25*(-take-.035*p),a+.25*(take-death),d+.25*(death-decay),
   Math.max(0,o+.25*(reaeration*(8.6-o)-6*decay*(o/(.3+o))))]);
 }
 return state;
}

add('Nutrient runoff and eutrophication',[
 P('Runoff nutrient pulse',0,3,.05,1.7,'model units'),P('Oxygen replenishment',.015,.23,.005,.04,'1/day'),
 P('Day after runoff',0,45,.25,19,'days')
],'\\dot A=U(P,A)-mA,\\quad \\dot D=mA-kD,\\quad \\dot O=k_a(O_{sat}-O)-b kD\\frac{O}{K_O+O}',
 'Send a nutrient pulse through a well-mixed model lake. Algae take up nutrients, dead algae feed decomposers, and decomposition can lower oxygen after the bloom. Change replenishment to compare recovery. Nutrient and biomass units are scaled, and the model omits layering, nutrient recycling and daily photosynthesis cycles.',
 ([load,air,baseDay],playback)=>{
  const day=Math.min(45,baseDay+playback*1.5);
  const state=lakeRunoff(load,air),baseline=lakeRunoff(0,air),[p,a,,o]=state[Math.round(day*4)];
  const x=(t:number)=>-.22+.98*t/45,y=(ox:number)=>-.52+1.07*ox/9;
  const lake:Point[]=[[-.81,.37],[-.46,.37],[-.39,.21],[-.44,-.46],[-.69,-.55],[-.79,-.37]];
  const specks=Array.from({length:Math.round(clamp(a/1.5)*65)},(_,i)=>D(-.76+.29*frac(i*.618),-.37+.64*frac(i*.792),2,moss));
  const oxygen=state.map((s,i):Point=>[i*.25,s[3]]);
  return {lines:[polygon(lake,o<3?'#5b4b4f':'#246078',cyan,2),...arrow([-.82,.56],[-.63,.39],gold),
    L([[x(0),y(0)],[x(45),y(0)]],muted),L(baseline.map((s,i)=>[x(i*.25),y(s[3])]),white,1.4),
    L(oxygen.map(([t,ox])=>[x(t),y(ox)]),cyan,3),L([[x(day),y(0)],[x(day),y(o)]],gold,1.3)],
   dots:[...specks,D(-.8,.69,3,gold,'Runoff'),D(-.78,-.64,3,moss,'Algae'),D(-.19,.69,3,cyan,'Dissolved oxygen'),D(x(day),y(o),5,gold)],
   handles:[{label:'the post-runoff day',parameter:2,at:[x(day),y(0)],min:[x(0),y(0)],max:[x(45),y(0)]}],
   metrics:[M('Dissolved oxygen',o,'mg/L'),M('Algal biomass',a,'model units'),M('Remaining dissolved nutrient',p,'model units')],
   data:[{label:'Oxygen (mg/L) by day',points:oxygen},{label:'No-pulse oxygen (mg/L) by day',points:baseline.map((s,i)=>[i*.25,s[3]])},
    {label:'Algal biomass by day',points:state.map((s,i)=>[i*.25,s[1]])}]};
 });

type Branch = {segments: Point[]; span:number; species:number[]};
const tree: Branch[]=[
 {segments:[[-.78,0],[-.57,0]],span:2,species:[0,1,2,3,4,5]},
 {segments:[[-.57,0],[-.57,.4],[-.27,.4]],span:3,species:[0,1,2]},
 {segments:[[-.57,0],[-.57,-.4],[-.23,-.4]],span:3.4,species:[3,4,5]},
 {segments:[[-.27,.4],[-.27,.53],[.29,.53]],span:5.6,species:[0,1]},
 {segments:[[-.27,.4],[-.27,.21],[.76,.21]],span:10.3,species:[2]},
 {segments:[[-.23,-.4],[-.23,-.27],[.36,-.27]],span:5.9,species:[3,4]},
 {segments:[[-.23,-.4],[-.23,-.58],[.76,-.58]],span:9.9,species:[5]},
 {segments:[[.29,.53],[.29,.64],[.76,.64]],span:4.7,species:[0]},
 {segments:[[.29,.53],[.29,.43],[.76,.43]],span:4.7,species:[1]},
 {segments:[[.36,-.27],[.36,-.16],[.76,-.16]],span:4,species:[3]},
 {segments:[[.36,-.27],[.36,-.37],[.76,-.37]],span:4,species:[4]},
];
const letters=['A','B','C','D','E','F'];

add('Phylogenetic diversity',[
 select('First species',letters,0), select('Second species',letters,1),select('Third slot',['Empty',...letters],0)
],'PD=\\sum_{b:\\,b\\text{ on any selected root-to-tip path}}\\ell_b',
 'Select the same number of closely and distantly related species. Only branches that connect the chosen tips to the root count, and shared branches count once. Faith’s rooted phylogenetic diversity measures branch length rather than richness. Branch lengths in this teaching tree are synthetic.',
 ([a,b,c])=>{
  const present=new Set(c?[a,b,c-1]:[a,b]),chosen=(branch:Branch)=>branch.species.some(t=>present.has(t));
  const pd=tree.filter(chosen).reduce((x,branch)=>x+branch.span,0);
  return {lines:tree.map(branch=>L(branch.segments,chosen(branch)?moss:muted,chosen(branch)?3.2:1.4)),
   dots:[...Array.from({length:6},(_,i)=>D(.76,[.64,.43,.21,-.16,-.37,-.58][i],present.has(i)?5:3,present.has(i)?gold:white,letters[i])),
    D(-.78,0,4,white,'Root'),D(-.72,-.73,3,moss,'Count each highlighted branch once')],
   metrics:[M('Selected species richness',present.size),M('Faith phylogenetic diversity',pd,'branch units'),M('Share of full tree represented',100*pd/tree.reduce((x,b)=>x+b.span,0),'%')],
   data:[{label:'Included branch length by branch index',points:tree.map((branch,i)=>[i+1,chosen(branch)?branch.span:0])}]};
 });

const fieldPlants=Array.from({length:150},(_,i)=>{
 const x=frac((i+1)*.61803398875),u=frac((i+1)*.754877666),v=frac((i+1)*.569840291);
 return {x,y:i<90?.68+.27*(u+v-1):u};
});

add('Transect sampling bias',[
 P('Transect position',0,100,1,66,'% of field width'),P('Transect width',5,32,1,13,'% of field width'),
 P('Transects sampled',1,4,1,1)
],'\\widehat D=n_{\\rm sampled}/A_{\\rm sampled}',
 'Slide a belt transect through a patchy field. The same belt gives different density estimates depending on which clusters it crosses. Add evenly spaced belts to broaden coverage. All plants inside a belt are counted and the field census is known here, so placement bias can be inspected directly.',
 ([position,width,count])=>{
  const half=width/200,p=position/100;
  const belts=Array.from({length:count},(_,i)=>{
   const center=count===1?p:frac(p+i/count);
   return [Math.max(0,center-half),Math.min(1,center+half)] as Point;
  }).sort((a,b)=>a[0]-b[0]);
  let covered=0,last=0;
  for(const [lo,hi] of belts){covered+=Math.max(0,hi-Math.max(last,lo));last=Math.max(last,hi);}
  const observed=(y:number)=>belts.some(([lo,hi])=>y>=lo&&y<=hi);
  const hit=fieldPlants.filter(p=>observed(p.y)).length,density=hit/covered;
  const yy=(y:number)=>-.58+1.15*y,xx=(x:number)=>-.81+1.52*x;
  return {lines:[box(xx(0),yy(0),xx(1),yy(1),'#203546',muted),...belts.map(([lo,hi])=>box(xx(0),yy(lo),xx(1),yy(hi),'#31535d',cyan))],
   dots:[...fieldPlants.map(({x,y})=>D(xx(x),yy(y),observed(y)?3:1.8,observed(y)?gold:moss)),
    D(-.79,.7,3,gold,'Plants inside belts'),D(-.76,-.71,3,moss,'Field census: 150 plants')],
   handles:[{label:'the first belt transect',parameter:0,at:[.79,yy(p)],min:[.79,yy(0)],max:[.79,yy(1)]}],
   metrics:[M('Plants sampled',hit),M('Area sampled',100*covered,'%'),M('Estimated density',density,'plants/field area'),M('Bias versus census',density-150,'plants/field area')],
   data:[S('Estimated density versus single-belt placement',1,y=>{
    const lower=Math.max(0,y-half),upper=Math.min(1,y+half);
    return fieldPlants.filter(p=>p.y>=lower&&p.y<=upper).length/(upper-lower);
   })]};
 });

add('Density-dependent survival',[
 P('Juveniles entering cohort',10,240,5,110),P('Crowding half-saturation',15,160,5,70,'juveniles'),
 P('Survival without crowding',.25,.98,.01,.85)
],'s(N)=s_0/(1+N/K),\\qquad E[S]=N\\,s(N)',
 'Add juveniles to the same nursery. Individual survival falls with crowding even as the expected number of survivors rises toward a ceiling. The dot cohort illustrates expected fractions. Survival is a single-step Beverton–Holt relationship without random deaths or age structure.',
 ([n,k,s0])=>{
  const survival=(count:number)=>s0/(1+count/k),rate=survival(n),survivors=n*rate;
  const tokens=Math.round(n/2),surviving=Math.round(tokens*rate);
  const dots=Array.from({length:tokens},(_,i)=>D(-.79+.072*(i%12),.47-.105*Math.floor(i/12),3,i<surviving?moss:muted));
  const x=(count:number)=>-.73+1.48*count/240,y=(p:number)=>-.68+.39*p;
  return {lines:[box(-.84,-.52,.13,.54,'#182a3f',muted),box(.22,.24,.76,.42,dark,muted),box(.22,.24,.22+.54*rate,.42,moss),
    L(sample(90,u=>[x(240*u),y(survival(240*u))]),cyan,2),L([[x(n),y(0)],[x(n),y(rate)]],gold,1)],
   dots:[...dots,D(.22,.52,3,moss,'Survival share'),D(.23,.1,3,muted,'1 dot ≈ 2 juveniles'),D(-.72,-.76,3,cyan,'Survival vs starting cohort'),D(x(n),y(rate),5,gold)],
   handles:[{label:'the starting cohort',parameter:0,at:[x(n),y(0)],min:[x(10),y(0)],max:[x(240),y(0)]}],
   metrics:[M('Per-individual survival',100*rate,'%'),M('Expected survivors',survivors),M('Large-cohort survivor ceiling',s0*k)],
   data:[S('Survival probability vs juvenile count',240,survival),S('Expected survivor count vs juvenile count',240,q=>q*survival(q))]};
 });

add('Optimal foraging',[
 P('Preferred prey encounters',.05,1.25,.025,.35,'1/min'),P('Alternative prey encounters',.05,1.5,.025,.6,'1/min'),
 P('Alternative handling time',1,5,.1,2.4,'min')
],'R(\\mathcal D)=\\frac{\\sum_{i\\in\\mathcal D}\\lambda_iE_i}{1+\\sum_{i\\in\\mathcal D}\\lambda_i h_i}',
 'Compare accepting only the preferred prey with accepting both. The alternative is worth taking when its energy per handling minute exceeds the expected rate from searching only for preferred prey. This model assumes independent encounters, a fixed handling time and energy maximization.',
 ([preferred,alternative,handling])=>{
  const narrow=(a:number)=>a*16/(1+a*1.2);
  const wide=(a:number)=>(a*16+alternative*6)/(1+a*1.2+alternative*handling);
  const gain=[narrow(preferred),wide(preferred)],accept=gain[1]>=gain[0];
  const limit=6/handling;
  const dots=[D(-.77,.57,4,gold,'Preferred prey'),D(-.77,.15,4,violet,'Alternative prey')];
  const prey=[{x:-.56,y:.36,c:gold},{x:-.56,y:-.07,c:violet}].map(o=>polygon(sample(22,u=>[o.x+.12*Math.cos(2*Math.PI*u),o.y+.082*Math.sin(2*Math.PI*u)]),o.c,white));
  const ys=[.35,-.06],x0=-.28,scale=(q:number)=>x0+.1044*q;
  return {lines:[...prey,...gain.flatMap((value,i)=>[box(x0,ys[i]-.07,scale(10),ys[i]+.07,dark,muted),
    box(x0,ys[i]-.07,scale(value),ys[i]+.07,i===0?gold:violet)]),L([[scale(limit),-.17],[scale(limit),.46]],white,1)],
   dots:[...dots,D(x0,.52,3,gold,'Preferred-only gain'),D(x0,.12,3,violet,'Mixed-diet gain'),D(-.74,-.37,3,moss,accept?'Accept alternative':'Keep searching'),
    D(-.74,-.57,3,white,'White line: alternative profitability')],
   metrics:[M('Preferred-only gain',gain[0],'energy/min'),M('Mixed-diet gain',gain[1],'energy/min'),M('Alternative profitability',limit,'energy/min')],
   data:[S('Preferred-only energy rate by preferred encounter rate',1.25,narrow,.05),S('Mixed-diet energy rate by preferred encounter rate',1.25,wide,.05)]};
 });

add('Fire regime succession',[
 P('Fire return interval',8,90,1,32,'years'),P('Recovery reset strength',.35,1,.05,.8),P('Landscape year',0,140,1,70,'years')
],'a(t+1)=a(t)+1\\quad\\text{between fires};\\qquad a^+=(1-s)a^-',
 'Change the modeled fire interval and inspect how many patches remain in early recovery versus mature cover. Patches burn on staggered schedules. The simple recovery clock advances by a year and partly resets on each fire. It uses illustrative age classes and excludes variation in species, soils and weather.',
 ([interval,severity,baseYear],playback)=>{
  const year=Math.min(140,baseYear+Math.floor(playback*2));
  const cellAge=(i:number,t:number)=>{
   const offset=Math.round(i*interval/24);let age=(i*11)%29;
   for(let y=1;y<=t;y++) age=(y-offset)%interval===0?(age+1)*(1-severity):age+1;
   return age;
  };
  const color=(age:number)=>age<8?rust:age<25?gold:moss, ages=Array.from({length:24},(_,i)=>cellAge(i,year));
  const tiles=ages.flatMap((age,i)=>{
   const x=-.79+.125*(i%8),y=.46-.2*Math.floor(i/8),fill=color(age);
   return [box(x,y,x+.10,y+.15,fill,white),...(age>=25?[L([[x+.02,y+.035],[x+.054,y+.131],[x+.088,y+.035]],'#326358',1.7)]:[])];
  });
  const x=(t:number)=>-.75+1.50*t/140,y=(age:number)=>-.64+.5*clamp(age/120),record=Array.from({length:141},(_,i):Point=>[i,cellAge(0,i)]);
  return {lines:[...tiles,L(record.map(([t,a])=>[x(t),y(a)]),moss,2.2),L([[x(year),y(0)],[x(year),y(120)]],gold,1.2)],
   dots:[D(-.77,.69,3,white,'Landscape recovery'),D(.27,.60,3,rust,'0–7 yr'),D(.27,.42,3,gold,'8–24 yr'),D(.27,.24,3,moss,'25+ yr'),D(-.74,-.74,3,moss,'Patch 1 recovery age →')],
   handles:[{label:'the landscape year',parameter:2,at:[x(year),y(0)],min:[x(0),y(0)],max:[x(140),y(0)]}],
   metrics:[M('Early recovery patches',ages.filter(a=>a<8).length),M('Mature patches',ages.filter(a=>a>=25).length),M('Patch 1 recovery age',ages[0],'years')],
   data:[{label:'Patch 1 recovery age by year',points:record},{label:'Current recovery age by patch',points:ages.map((a,i)=>[i+1,a])}]};
 });

add('Soil organic matter turnover',[
 P('Years since carbon input stopped',0,90,1,18,'years'),P('Initial fast-pool share',.1,.8,.01,.38),
 P('Fast-pool decay rate',.08,.45,.01,.24,'1/year'),P('Slow-pool decay rate',.003,.04,.001,.016,'1/year')
],'C(t)=C_{f0}e^{-k_ft}+C_{s0}e^{-k_st},\\qquad F_{CO_2-C}=k_fC_f+k_sC_s',
 'Stop fresh litter inputs and inspect the fast and slow carbon pools. The fast pool dominates early losses. More resistant carbon can remain long after the first pulse decays. The two first-order pools do not exchange material and their rates hold temperature and moisture fixed.',
 ([baseYear,fast,kf,ks],playback)=>{
  const year=Math.min(90,baseYear+playback*2);
  const f=(t:number)=>100*fast*Math.exp(-kf*t),s=(t:number)=>100*(1-fast)*Math.exp(-ks*t),remaining=f(year)+s(year);
  const stocks=[{title:'Fast carbon',base:.45,value:f(year),color:gold},
   {title:'Slow carbon',base:.1,value:s(year),color:moss},{title:'Cumulative CO₂-C',base:-.24,value:100-remaining,color:rust}];
  const x=(t:number)=>-.09+.86*t/90,y=(stock:number)=>-.56+1.12*stock/100;
  return {lines:[...stocks.flatMap(r=>[box(-.79,r.base-.08,-.19,r.base+.065,dark,muted),box(-.79,r.base-.08,-.79+.6*r.value/100,r.base+.065,r.color)]),
   L(sample(90,u=>[x(90*u),y(f(90*u)+s(90*u))]),white,2.7),
   L(sample(90,u=>[x(90*u),y(s(90*u))]),moss,1.5),L([[x(year),y(0)],[x(year),y(remaining)]],gold,1)],
   dots:[...stocks.map(r=>D(-.79,r.base+.10,3,r.color,r.title)),D(x(year),y(remaining),5,gold),D(-.08,.65,3,white,'Remaining carbon')],
   handles:[{label:'the elapsed decomposition time',parameter:0,at:[x(year),y(0)],min:[x(0),y(0)],max:[x(90),y(0)]}],
   metrics:[M('Total carbon remaining',remaining,'carbon units'),M('Current CO₂-C flux',kf*f(year)+ks*s(year),'units/year'),
    M('Fraction of remaining soil carbon in slow pool',100*s(year)/remaining,'%')],
   data:[S('Fast pool stock by year',90,f),S('Slow pool stock by year',90,s),S('CO₂-C flux by year',90,t=>kf*f(t)+ks*s(t))]};
 });

add('Invasive species front',[
 P('Elapsed time',0,18,.25,9,'model steps'),P('Population diffusion',.15,1.2,.025,.55,'space²/step'),
 P('Local growth coefficient',.12,.65,.01,.36,'1/step'),P('Fixed sensor position',-5,23,.25,11,'space units')
],'u_t=D u_{xx}+ru(1-u),\\quad u=[1+e^{(x-ct)\\sqrt{r/(6D)}}]^{-2},\\quad c=5\\sqrt{Dr/6}',
 'Compare a fixed sensor reading with the moving edge of an abstract population. Random spread smooths density while local growth fills the area behind the edge. This closed-form Fisher–KPP traveling wave starts as an already formed front on an unbounded line. It represents no species or field site.',
 ([baseTime,diffusion,growth,sensor],playback)=>{
  const time=Math.min(18,baseTime+playback*.65);
  const speed=5*Math.sqrt(diffusion*growth/6),length=Math.sqrt(6*diffusion/growth);
  const density=(x:number,t:number)=>1/(1+Math.exp((x-speed*t)/length))**2;
  const half=speed*time+length*Math.log(Math.SQRT2-1);
  const mapX=(x:number)=>-.78+1.53*(x+5)/28, rowY=(t:number)=>-.57+.75*t/18;
  const colors=['#263449','#344a65','#3f686d','#55927e','#7db782','#a3ce87'];
  const map=Array.from({length:26*13},(_,i)=>{
   const col=i%26,row=Math.floor(i/26),x=col*28/26-5,t=row*18/13;
   const level=density(x+14/26,t+9/13);
   return box(mapX(x),rowY(t),mapX(x+28/26),rowY(t+18/13),colors[Math.round(5*level)]);
  });
  const current=density(sensor,time),profile=sample(85,u=>[mapX(-5+28*u),.30+.28*density(-5+28*u,time)]);
  return {lines:[...map,L(profile,moss,2.8),L([[mapX(-5),rowY(time)],[mapX(23),rowY(time)]],gold,1.3),
   L([[mapX(sensor),rowY(0)],[mapX(sensor),.59]],cyan,1.3)],
   dots:[D(mapX(sensor),.30+.28*current,5,cyan),D(-.77,.67,3,moss,'Population across space'),D(-.77,-.71,3,gold,'Map time rises ↑')],
   handles:[{label:'the fixed sensor',parameter:3,at:[mapX(sensor),rowY(0)],min:[mapX(-5),rowY(0)],max:[mapX(23),rowY(0)]}],
   metrics:[M('Density at sensor',100*current,'% of carrying capacity'),M('50% front position',half,'space units'),M('Wave speed',speed,'space units/step')],
   data:[S('Population profile by position',23,x=>density(x,time),-5),S('Density at fixed sensor by time',18,t=>density(sensor,t))]};
 });

add('Stable isotope mixing',[
 P('Measured mixture δ¹³C',-32,-8,.1,-19,'‰'),P('Source A δ¹³C',-34,-19,.1,-28,'‰'),
 P('Source B δ¹³C',-18,-6,.1,-13,'‰'),P('Additive fractionation correction',-4,4,.1,1,'‰')
],'f_B=\\frac{\\delta_{\\rm measured}-\\Delta-\\delta_A}{\\delta_B-\\delta_A}',
 'Move the mixture reading between two source signatures. Its position on the isotope ruler gives the inferred source fractions after correcting for fractionation. A reading outside the source interval has no feasible two-source mixture. This linear mass balance assumes equal element concentrations and known source signatures.',
 ([measured,a,b,correction])=>{
  const target=measured-correction,f=(target-a)/(b-a),valid=f>=0&&f<=1;
  const x=(d:number)=>-.79+1.55*(d+36)/32;
  const mark=(d:number,y:number,color:string)=>L([[x(d),y-.065],[x(d),y+.07]],color,2.3);
  const bars=valid?[box(-.72,-.57,-.72+1.44*(1-f),-.37,moss),box(-.72+1.44*(1-f),-.57,.72,-.37,violet)]:
   [box(-.72,-.57,.72,-.37,dark,rust),L([[-.72,-.57],[.72,-.37]],rust,2)];
  return {lines:[L([[x(-36),.29],[x(-4),.29]],muted,2),L([[x(a),.29],[x(b),.29]],white,3),
    mark(a,.29,moss),mark(b,.29,violet),mark(target,.29,valid?gold:rust),...arrow([x(measured),.56],[x(target),.39],cyan),...bars],
   dots:[D(-.77,.69,3,cyan,'Measured → corrected'),D(x(a),.14,3,moss,'A'),D(x(b),.14,3,violet,'B'),
    D(-.71,-.72,3,valid?gold:rust,valid?'Inferred source fractions':'No feasible mixture')],
   handles:[{label:'the measured isotope signature',parameter:0,at:[x(measured),.56],min:[x(-32),.56],max:[x(-8),.56]}],
   metrics:[M('Corrected mixture signature',target,'‰'),['Feasible mixture',valid?'Yes':'No'],...(valid?[M('Source A fraction',100*(1-f),'%'),M('Source B fraction',100*f,'%')]:[])] as [string,string][],
   data:[S('Modeled mixture δ13C adjusted for fractionation vs source B fraction',1,q=>a+(b-a)*q+correction)]};
 });

add('Source and sink populations',[
 P('Emigration from source',0,.45,.01,.22,'fraction/generation'),P('Sink local growth multiplier',.45,.98,.01,.72),
 P('Initial source population',20,160,5,95),P('Generation to inspect',0,35,1,18)
],'S_{t+1}=g(S_t)-m g(S_t),\\quad K_{t+1}=\\lambda K_t+m g(S_t),\\quad g(S)=\\frac{R S}{1+S/C}',
 'Disconnect the habitats and compare the outcome. Local reproduction can sustain the source, while the sink declines alone because it replaces fewer individuals than it loses. The density-limited source sends one-way migrants each generation. The sink omits density dependence and counts are continuous expectations.',
 ([m,lambda,start,baseGeneration],playback)=>{
  const gen=Math.min(35,baseGeneration+Math.floor(playback));
  const states=[[start,40,0]],grow=(s:number)=>1.75*s/(1+s/210);
  for(let i=0;i<35;i++){
   const [a,b]=states[i],next=grow(a),flow=m*next;
   states.push([next-flow,lambda*b+flow,flow]);
  }
  const [source,sink,flow]=states[gen],solo=40*lambda**gen;
  const x=(i:number)=>-.79+1.54*i/35, ymax=Math.max(100,...states.flatMap(([a,b])=>[a,b]));
  const y=(n:number)=>-.63+.67*n/ymax;
  const track=(i:number)=>states.map(s=>s[i]),curve=(series:number[])=>series.map((n,i):Point=>[x(i),y(n)]);
  return {lines:[box(-.78,.20,-.24,.58,'#38675c',moss),box(.23,.20,.77,.58,'#454576',violet),
   ...arrow([-.18,.37],[.16,.37],flow>0?gold:muted),L(curve(track(0)),moss,2),L(curve(track(1)),violet,2.8),
   L(sample(70,u=>[x(35*u),y(40*lambda**(35*u))]),white,1),L([[x(gen),y(0)],[x(gen),.05]],gold,1)],
   dots:[D(-.74,.48,3,moss,'Source births'),D(.27,.48,3,violet,'Sink receives'),D(-.78,-.74,3,white,'White: isolated sink'),D(x(gen),y(sink),5,gold)],
   handles:[{label:'the generation probe',parameter:3,at:[x(gen),y(0)],min:[x(0),y(0)],max:[x(35),y(0)]}],
   metrics:[M('Source population',source),M('Connected sink population',sink),M('Isolated sink population',solo),M('Immigration this generation',flow)],
   data:[{label:'Source population by generation',points:track(0).map((n,i)=>[i,n])},{label:'Connected sink population by generation',points:track(1).map((n,i)=>[i,n])},
    S('Isolated sink population by generation',35,n=>40*lambda**n)]};
 });

add('Functional response types',[
 P('Prey density',0,200,2,52,'prey/area'),P('Half-saturation density',10,80,1,43,'prey/area'),
 P('Maximum intake',2,24,.5,11,'prey/day'),select('Response to inspect',['Type I','Type II','Type III'],2)
],'f_I=M\\min(N/2K,1),\\quad f_{II}=MN/(K+N),\\quad f_{III}=MN^2/(K^2+N^2)',
 'Sweep prey density and compare three predator intake rules. Type I increases linearly to a cap, Type II rises quickly and then saturates, and Type III starts slowly before accelerating through intermediate densities. The curves share a half-saturation density and maximum so shape differences stand out. No specific predator is represented.',
 ([density,half,cap,mode])=>{
  const labels=['Type I','Type II','Type III'],colors=[gold,cyan,violet];
  const rules=[(d:number)=>cap*clamp(d/(2*half)),(d:number)=>cap*d/(half+d),(d:number)=>cap*d*d/(half*half+d*d)];
  const chosen=rules[mode](density),x=(d:number)=>-.8+1.17*d/200,y=(rate:number)=>-.60+1.13*rate/cap;
  const sampleDots=Array.from({length:24},(_,i)=>D(.47+.10*(i%3),-.43+.12*Math.floor(i/3),3.6,i<Math.round(24*chosen/cap)?colors[mode]:muted));
  return {lines:[L([[x(0),y(0)],[x(200),y(0)]],muted,2),L([[x(0),y(cap)],[x(200),y(cap)]],muted,1),
    L([[x(half),y(0)],[x(half),y(cap)]],white,1),...rules.map((rule,i)=>L(sample(96,u=>[x(200*u),y(rule(200*u))]),colors[i],mode===i?3.2:1.6)),
    L([[x(density),y(0)],[x(density),y(chosen)]],white,1)],
   dots:[...sampleDots,D(.43,.60,3,colors[mode],'Intake / capacity'),...labels.map((label,i)=>D(-.79+.39*i,.67,3,colors[i],label)),D(x(density),y(chosen),5,white)],
   handles:[{label:'the prey density probe',parameter:0,at:[x(density),y(0)],min:[x(0),y(0)],max:[x(200),y(0)]}],
   metrics:[M('Selected prey intake',chosen,'prey/day'),M('Fraction of maximum intake',100*chosen/cap,'%'),M('Intake at half-saturation',rules[mode](half),'prey/day')],
   data:rules.map((r,i)=>S(labels[i]+' intake (prey/day) by prey density',200,r))};
 });
