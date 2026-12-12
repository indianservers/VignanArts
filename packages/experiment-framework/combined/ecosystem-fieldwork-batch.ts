import {ecosystem} from './space-earth-life';
import {arrow,cyan,D,gold,green,L,lab,M,model,P,select,violet,white,type Point} from './tools';

const dark = '#48617a', land = '#203d35', deep = '#102837';
const coral = '#ff9a86';
const add = (name: string,...args: Parameters<typeof model>) => lab(ecosystem,name,model(...args));
const frac = (x: number) => x-Math.floor(x);
const pseudo = (n: number) => frac(Math.sin(78.233*(n+1))*43758.5453);
const sum = (values: number[]) => values.reduce((a,b)=>a+b,0);
const points = (n: number,f: (u: number)=>Point) => Array.from({length:n+1},(_,i)=>f(i/n));
const circle = (x:number,y:number,r:number) => points(48,u=>[x+r*Math.cos(2*Math.PI*u),y+r*Math.sin(2*Math.PI*u)]);
const shape = (p: Point[], fill: string,border=fill) => ({...L([...p,p[0]],border,1.5),fill});
const rect = (x:number,y:number,w:number,h:number,fill:string,border=fill) =>
 shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,border);

add('Stage-structured population matrix',[
 P('Adult survival',.25,.95,.01,.75),P('Young that mature',.05,.9,.01,.48),
 P('Young produced per adult',.1,3,.05,1.3),P('Projection year',0,14,1,6)
],'\\begin{pmatrix}J_{t+1}\\\\A_{t+1}\\end{pmatrix}=\\begin{pmatrix}0&f\\\\g&s\\end{pmatrix}\\begin{pmatrix}J_t\\\\A_t\\end{pmatrix}',
'Advance a two-stage population one annual census at a time. Young enter the adult class at rate g, adults persist at rate s, and adults add f young per census interval. The stacked census columns show changing composition. Rates do not depend on density and counts are expected values.',
([survival,mature,fecund,year])=>{
 const history: Point[]=[[24,16]];
 for(let i=0;i<14;i++){const [j,a]=history[i];history.push([fecund*a,mature*j+survival*a]);}
 const [j,a]=history[year], max=Math.max(...history.map(([u,w])=>u+w));
 const x=(i:number)=>-.77+.105*i;
 const generations=history.flatMap(([young,adults],i)=>[
  rect(x(i),-.65,.073,.63*young/max,'#376d68',green),
  rect(x(i),-.65+.63*young/max,.073,.63*adults/max,'#604f89',violet)
 ]);
 return {lines:[...generations,L([[x(year)+.034,-.7],[x(year)+.034,.01]],white,1),
  ...arrow([-.56,.32],[.38,.32],green),...arrow([.38,.53],[-.56,.53],violet),
  L(circle(-.58,.42,.095),green,2),L(circle(.41,.42,.095),violet,2)],
  dots:[D(-.58,.42,7,green,'Young'),D(.41,.42,7,violet,'Adults'),
   D(-.32,.26,3,green,'Mature'),D(-.32,.59,3,violet,'Births'),D(x(year)+.035,-.71,4,white)],
  handles:[{label:'the census year',parameter:3,at:[x(year)+.035,-.71],min:[x(0)+.035,-.71],max:[x(14)+.035,-.71]}],
  metrics:[M('Young at selected census',j),M('Adults at selected census',a),M('Adult share',100*a/(j+a),'%'),
   M('Long-run annual multiplier',(survival+Math.sqrt(survival**2+4*fecund*mature))/2)],
  data:[{label:'Young by census year',points:history.map(([n],i)=>[i,n])},{label:'Adults by census year',points:history.map(([,n],i)=>[i,n])}]};
});

add('Apparent competition',[
 P('Prey A habitat productivity',20,120,1,72),P('Predator recruitment',.002,.016,.001,.009),
 select('Predator access',['Shared predator','Predator excluded'])
],'\\dot B=r_B B(1-B/K_B)-a_BBP,\\qquad\\dot P=P(e_A A+e_B B-m)',
'Change prey A productivity and check the response in prey B. The prey have separate food supplies, but extra prey can sustain more predators and indirectly depress the other prey. Compare the same system with predators excluded. This deterministic food web uses illustrative densities and no spatial refuges.',
([capacity,gain,excluded],time)=>{
 let a=18,b=23,p=excluded?0:7;
 const history: number[][]=[[a,b,p]], dt=.04;
 for(let i=1;i<=1250;i++){
  const da=.65*a*(1-a/capacity)-.035*a*p, db=.55*b*(1-b/65)-.03*b*p, dp=p*(gain*(a+.7*b)-.27-.012*p);
  a+=da*dt;b+=db*dt;p+=dp*dt;
  if(i%25===0)history.push([a,b,p]);
 }
 const index=Math.min(50,Math.floor(50*Math.min(1,time/12+.32))),current=history[index];
 const upper=Math.max(1,...history.flat());
 const roleColors=[gold,cyan,coral];
 const threads=roleColors.map((c,j)=>L(history.map((n,i):Point=>[-.73+i*.029,-.63+.63*n[j]/upper]),c,2));
 return {lines:[...threads,L([[-.73,-.63],[.73,-.63]],dark),...arrow([-.52,.32],[0,.55],coral),
  ...arrow([.52,.32],[0,.55],coral)],
  dots:[D(-.55,.28,5+current[0]*.12,gold,'Prey A'),D(.55,.28,5+current[1]*.12,cyan,'Prey B'),
   D(0,.57,5+current[2]*.24,excluded?dark:coral,excluded?'Predator absent':'Shared predator'),
   ...current.map((n,j)=>D(-.73+index*.029,-.63+.63*n/upper,4,roleColors[j]))],
  metrics:[M('Prey A density',current[0]),M('Prey B density',current[1]),M('Shared predator density',current[2])],
  data:roleColors.map((_,j)=>({label:['Prey A','Prey B','Shared predator'][j]+' by time',points:history.map((n,i)=>[i,n[j]])}))};
});

add('Edge effects in patches',[
 P('Edge influence depth',5,80,1,30,'m'),P('Probe from west boundary',0,240,1,64,'m'),
 P('Probe from south boundary',0,180,1,90,'m')
],'E(x,y)=e^{-d(x,y)/\\ell},\\qquad d=\\min(x,L-x,y,W-y)',
'Move the field probe from a boundary toward the interior. Cells lighten near exposed edges; the nearest boundary sets the distance that controls exposure in this simple model. It represents one decreasing edge effect, with no species-specific thresholds or cumulative corner effects.',
([length,x,y])=>{
 const distance=(a:number,b:number)=>Math.min(a,240-a,b,180-b);
 const exposure=(a:number,b:number)=>Math.exp(-distance(a,b)/length);
 const screen=(a:number,b:number):Point=>[-.74+a*.0057,-.54+b*.0057];
 const tiles=Array.from({length:192},(_,i)=>{
  const a=i%16*15,b=Math.floor(i/16)*15,[u,v]=screen(a,b);
  const e=exposure(a+7.5,b+7.5);
  return rect(u,v,.084,.084,'hsl('+(145-98*e)+' 47% '+(24+31*e)+'%)');
 });
 const p=screen(x,y),d=distance(x,y);
 const edge:Point=d===x?[0,y]:d===240-x?[240,y]:d===y?[x,0]:[x,180];
 return {lines:[...tiles,L([p,screen(...edge)],white,2)],
  dots:[D(...p,5,white,'Probe'),D(-.72,.61,3,gold,'High exposure'),D(.21,.61,3,green,'Interior')],
  handles:[{label:'probe easting',parameter:1,at:p,min:screen(0,y),max:screen(240,y)}],
  metrics:[M('Nearest edge distance',d,'m'),M('Relative exposure',exposure(x,y)),M('Characteristic depth',length,'m')],
  data:[{label:'Relative exposure across the selected transect (m)',points:points(80,u=>[240*u,exposure(240*u,y)])}]};
});

function rarefiedRichness(abundance: number[], sample: number) {
 const population=sum(abundance);
 return sum(abundance.map(count=>{
  let unseen=1;
  for(let j=0;j<sample&&unseen>0;j++)unseen*=Math.max(0,(population-count-j)/(population-j));
  return 1-unseen;
 }));
}
add('Rarefaction sampling',[
 P('Shared subsample of individuals',1,46,1,16),
 select('Community B evenness',['Dominated by one species','More even assemblage']),
], 'E[S_n]=\\sum_i\\left[1-\\binom{N-n_i}{n}/\\binom{N}{n}\\right]',
'Equalize the number of individuals drawn from two unequal catches. Each curve gives expected richness when that many individuals are sampled without replacement. Compare B under two abundance patterns with the same total catch; common individuals can crowd rare species out of a small draw.',
([n,even])=>{
 const populations=[[22,14,9,6,5,3,3,2,1],even?[10,9,8,7,5,4,3]:[30,7,3,2,2,1,1]];
 const scores=populations.map(p=>rarefiedRichness(p,n));
 const x=(i:number)=>-.73+1.43*i/65,y=(s:number)=>-.61+.122*s;
 const palette=[cyan,gold];
 return {lines:[L([[-.73,.53],[-.73,-.61],[.73,-.61]],dark),...populations.map((p,j)=>
  L(Array.from({length:sum(p)+1},(_,i):Point=>[x(i),y(rarefiedRichness(p,i))]),palette[j],2.5)),
  L([[x(n),-.61],[x(n),.54]],white,1)],
  dots:[...scores.map((v,i)=>D(x(n),y(v),5,palette[i])),
   D(-.66,.63,4,cyan,'Catch A'),D(.2,.63,4,gold,'Catch B'),D(x(n),-.65,4,white)],
  handles:[{label:'equalized sample size',parameter:0,at:[x(n),-.65],min:[x(1),-.65],max:[x(46),-.65]}],
  metrics:[M('Common draw',n,'individuals'),M('Expected richness A',scores[0]),M('Expected richness B',scores[1])],
  data:populations.map((p,j)=>({label:'Rarefied richness '+(j?'B':'A')+' by individuals',points:Array.from({length:sum(p)+1},(_,i)=>[i,rarefiedRichness(p,i)])}))};
});

add('Camera trap occupancy',[
 P('Survey occasions',1,8,1,5),P('Detection per occupied site and occasion',.05,.95,.05,.35),
 P('True occupancy probability',.1,.9,.05,.65),select('Survey view',['Camera detections','Show occupied sites'])
],'\\Pr(Z=1\\mid 0^K)=\\psi(1-p)^K/[1-\\psi+\\psi(1-p)^K]',
'Look across the camera-check matrix. A quiet camera may be at an empty site or may miss an animal at an occupied site. Reveal the hidden sites, then add visits and compare the probability of occupancy after all-zero observations. This synthetic single-season model assumes constant p, no false detections and no occupancy changes between visits.',
([visits,p,psi,reveal])=>{
 const siteCount=12;
 const occupied=Array.from({length:siteCount},(_,i)=>pseudo(37+i)<psi);
 const histories=occupied.map((present,i)=>Array.from({length:visits},(_,j)=>Number(present&&pseudo(574+i*13+j)<p)));
 const atLeastOne=histories.filter(h=>sum(h)>0).length;
 const cells=histories.flatMap((history,i)=>history.map((hit,j)=>{
  const col=-.58+j*.148,row=.46-i*.093;
  return rect(col,row,.112,.067,hit?'#56cbaa':reveal&&occupied[i]?'#73649b':deep,hit?green:dark);
 }));
 const hidden=Math.pow(1-p,visits),posterior=psi*hidden/(1-psi+psi*hidden);
 return {lines:cells,dots:[D(-.58,.62,4,cyan,'Occasions →'),D(-.81,.48,4,white,'Sites ↓'),
  D(-.56,-.69,4,green,'Detection'),D(.16,-.69,4,dark,reveal?'Unoccupied / missed':'No detection')],
  metrics:[M('Naive occupancy (detected sites)',100*atLeastOne/siteCount,'%'),M('Seeded occupied sites',sum(occupied.map(Number))),
   M('Occupancy after all-zero history',100*posterior,'%')],
  data:[...histories.map((h,i)=>({label:'Site '+(i+1)+' detections by visit',points:h.map((n,j):Point=>[j+1,n])})),
   {label:'Probability of missing an occupied site by visits',points:Array.from({length:8},(_,i)=>[i+1,(1-p)**(i+1)])}]};
});
add('Resource competition ratios',[
 P('Supply of resource 1',0,12,.1,7.5),P('Supply of resource 2',0,12,.1,6),
 P('A minimum for resource 1',1,8,.1,3.4),P('B minimum for resource 2',1,8,.1,3.2)
],'g_i=\\min(R_1/R^*_{1,i},R_2/R^*_{2,i})-1',
'Move a supplied resource pair across two break-even boundaries. The two consumers cannot substitute one resource for the other, and their limiting resource can differ. This diagram tests initial performance at fixed supply. Long-run competition also depends on consumption and resource renewal.',
([a,b,r,s])=>{
 const thresholds: Point[]=[[r,6],[6,s]], palette=[green,violet], x=(n:number)=>-.68+.105*n,y=(n:number)=>-.65+.105*n;
 const scores=thresholds.map(([u,w])=>Math.min(a/u,b/w)-1);
 const tiles=Array.from({length:144},(_,i)=>{
  const x0=i%12,y0=Math.floor(i/12), aGood=x0+.5>r&&y0+.5>6,bGood=x0+.5>6&&y0+.5>s;
  return rect(x(x0),y(y0),.101,.101,aGood&&bGood?'#275b66':aGood?'#29584b':bGood?'#474260':deep);
 });
 return {lines:[...tiles,...thresholds.map(([u,w],i)=>L([[x(u),y(12)],[x(u),y(w)],[x(12),y(w)]],palette[i],2.5))],
  dots:[D(x(a),y(b),6,white,'Supply'),D(-.7,.73,4,green,'A break-even'),D(.22,.73,4,violet,'B break-even'),
   D(-.28,-.78,3,cyan,'Resource 1 →'),D(-.79,.57,3,cyan,'R2')],
  handles:[{label:'resource 1 supply',parameter:0,at:[x(a),y(b)],min:[x(0),y(b)],max:[x(12),y(b)]}],
  metrics:[M('A growth score',scores[0]),M('B growth score',scores[1]),
   ['A limiting resource',a/r<=b/6?'Resource 1':'Resource 2'],['B limiting resource',a/6<=b/s?'Resource 1':'Resource 2']],
  data:thresholds.map(([u,w],i)=>({label:'Growth score '+(i?'B':'A')+' by resource 1 at selected resource 2',points:points(60,t=>[t*12,Math.min(t*12/u,b/w)-1])}))};
});

add('Patch colonization distance',[
 P('Focal patch distance',20,1200,10,490,'m'),P('Mean of dispersal kernel',50,700,10,280,'m'),
 P('Source colonist pressure',.1,4,.1,1.7)
],'\\lambda(d)=I_0 e^{-d/\\ell},\\qquad p(d)=1-e^{-\\lambda(d)}',
'Drag the focal patch farther from a source. The dispersal ribbons dim as fewer colonists arrive, and the separate probabilities show why a change in mean dispersal matters most for isolated patches. This maps one source, a distance-decay kernel and independent Poisson arrivals; area and directional barriers are omitted.',
([distance,scale,pressure],time)=>{
 const p=(d:number)=>1-Math.exp(-pressure*Math.exp(-d/scale));
 const patches:[number,number,number][]=[[distance,0,.085],[270,.36,.07],[845,-.39,.07]];
 const x=(d:number)=>-.64+d*.00104;
 const nodes=patches.map(([d,y,r])=>({d,y,r,x:x(d),p:p(d)}));
 const flows=nodes.flatMap(({y,x:xx,p:prob})=>[L([[-.64,0],[xx,y]],'rgba(102,240,164,'+(.15+.7*prob)+')',1+5*prob),
  ...points(6,u=>[-.64+(xx+.64)*frac(u+time*.16),y*frac(u+time*.16)]).map(q=>L([q,[q[0]+.014,q[1]]],cyan,1))]);
 return {lines:[...flows,shape(circle(-.64,0,.09),land,green),...nodes.map(n=>shape(circle(n.x,n.y,n.r),deep,n.p>.4?green:violet)),
  L([[x(20),-.61],[x(1200),-.61]],dark)],
  dots:[D(-.64,.13,4,green,'Source'),...nodes.map((n,i)=>D(n.x,n.y,3+n.p*8,green,i===0?'Focal':Math.round(n.d)+' m')),
   D(x(distance),-.61,5,white),D(-.61,-.74,3,white,'Distance from source')],
  handles:[{label:'focal patch distance',parameter:0,at:[x(distance),-.61],min:[x(20),-.61],max:[x(1200),-.61]}],
  metrics:[M('Expected focal arrivals',pressure*Math.exp(-distance/scale)),M('Focal colonization probability',100*p(distance),'%'),
   M('Probability at 845 m',100*p(845),'%')],
  data:[{label:'Colonization probability by source distance (m)',points:points(120,u=>[1200*u,p(1200*u)])}]};
});

add('Nitrogen budget',[
 P('Atmospheric and fertilizer inputs',10,140,1,92,'kg N/ha/yr'),P('Crop removal',0,120,1,56,'kg N/ha/yr'),
 P('Drainage loss',0,65,1,13,'kg N/ha/yr'),P('Other gaseous loss',0,45,1,8,'kg N/ha/yr')
],'\\Delta N=I-U-L-G',
'Balance the annual nitrogen account. Change external inputs or losses and compare the arrow widths. A positive difference accumulates in the field; a negative difference means the observed fluxes must draw down previous stores or include an uncounted input. This is bookkeeping with prescribed annual fluxes, without chemical speciation or rate predictions.',
([input,uptake,drain,gas])=>{
 const balance=input-uptake-drain-gas, output=uptake+drain+gas, max=Math.max(1,input,uptake,drain,gas,Math.abs(balance));
 const links:[Point,Point,number,string][]=[
  [[-.69,.18],[-.21,.18],input,green],[[.17,.28],[.69,.45],uptake,gold],
  [[.16,.04],[.69,-.33],drain,cyan],[[.08,.31],[.31,.63],gas,violet],
  [balance>=0?[0,-.04]:[0,-.57],balance>=0?[0,-.56]:[0,-.04],Math.abs(balance),balance>=0?green:coral]
 ];
 return {lines:[rect(-.22,-.04,.42,.38,land,green),rect(-.21,-.68,.41,.16,deep,balance>=0?green:coral),
  ...links.flatMap(([u,w,n,c])=>[L([u,w],dark,1),...(n>0?[L([u,w],c,2+12*n/max),...arrow(u,w,c)]:[])])],
  dots:[D(-.75,.25,3,green,'Inputs'),D(-.17,.13,3,white,'Field'),D(.61,.55,3,gold,'Crop'),
   D(.48,-.42,3,cyan,'Drainage'),D(.29,.67,3,violet,'Gaseous loss'),D(-.57,-.63,3,white,'Soil storage')],
  metrics:[M('Inputs',input,'kg N/ha/yr'),M('Accounted losses',output,'kg N/ha/yr'),M('Net storage change',balance,'kg N/ha/yr'),
   ['Budget state',balance===0?'Balanced':balance>0?'Accumulation':'Drawdown']],
  data:[{label:'N flux by category (input, crop, drains, gas, storage)',points:[[1,input],[2,uptake],[3,drain],[4,gas],[5,balance]]}]};
});

const traitSites:Point[]=[[.17,.19],[.25,.66],[.43,.51],[.61,.13],[.72,.68],[.85,.84],[.52,.34]];
add('Functional trait dispersion',[
 P('Peripheral species abundance',0,45,1,15),P('Trait 2 weight',.2,2,.05,1),
 select('Community comparison',['Abundance weighted','Equal among present species'])
],'FDis=\\sum_i w_i\\|\\mathbf{x}_i-\\mathbf{c}\\|/\\sum_iw_i',
'Increase the abundance of a species with distinctive traits. The community centroid moves toward it, changing everyone’s distance to that center. This two-trait Euclidean example gives a weighted mean distance, not a species count or area enclosed by the points.',
([extra,scale,equal])=>{
 const base=[18,11,21,8,9,extra,15], weights=equal?base.map(n=>Number(n>0)):base;
 const total=sum(weights), center:Point=[0,1].map(k=>sum(traitSites.map((p,i)=>p[k]*weights[i]))/total) as Point;
 const display=([x,y]:Point):Point=>[-.75+1.44*x,-.62+1.2*y*(.45+.275*scale)];
 const dist=traitSites.map(([a,b])=>Math.hypot(a-center[0],scale*(b-center[1])));
 const fdis=sum(dist.map((d,i)=>d*weights[i]))/total;
 const c=display(center);
 return {lines:[L([[-.75,.61],[-.75,-.62],[.72,-.62]],dark),...traitSites.flatMap((p,i)=>weights[i]?[L([c,display(p)],i===5?gold:cyan,1+weights[i]*.075)]:[])],
  dots:[...traitSites.flatMap((p,i)=>base[i]?[D(...display(p),3+.17*base[i],i===5?gold:cyan,i===5?'Peripheral':'')]:[]),
   D(...c,6,white,'Centroid'),D(-.72,.68,3,green,'Trait 2'),D(.32,-.7,3,green,'Trait 1 →')],
  metrics:[M('Functional dispersion',fdis),M('Centroid trait 1',center[0]),M('Centroid trait 2',center[1]),M('Species present',base.filter(n=>n>0).length)],
  data:[{label:'Distance from centroid by species',points:dist.flatMap((d,i)=>base[i]?[[i+1,d] as Point]:[])},
   {label:'Species abundance by species',points:base.map((d,i)=>[i+1,d])}]};
});

add('Phenology from observation dates',[
 P('True peak day',80,255,1,154,'day'),P('Active-season spread',8,46,1,22,'days'),
 select('Survey effort schedule',['Even through the season','Mostly early visits','Mostly late visits']),
 P('Date cursor',50,285,1,160,'day')
],'\\mathrm{detections}(t)\\propto\\mathrm{phenology}(t)\\times\\mathrm{survey\\ effort}(t)',
'Move the peak flowering date and change when observers visit. A row of detections is the overlap between the underlying season and observer effort, so the most frequently reported day can move even if the biological peak stays fixed. The calendar is synthetic and uses expected observations in roughly weekly bins.',
([peak,width,mode,day])=>{
 const season=(d:number)=>Math.exp(-.5*((d-peak)/width)**2);
 const effort=(d:number)=>mode===0?1:.15+.85*Math.exp(-.5*((d-(mode===1?112:220))/42)**2);
 const days=Array.from({length:34},(_,i)=>50+7*i), vals=days.map(d=>season(d)*effort(d));
 const apparent=days[vals.indexOf(Math.max(...vals))], x=(d:number)=>-.72+1.45*(d-50)/235;
 const profile=(f:(d:number)=>number,base:number)=>
  points(94,u=>[x(50+235*u),base+.24*f(50+235*u)]);
 const calendar=days.flatMap((d,i)=>[rect(x(d),-.56,.036,.24*vals[i],'#a96e53',gold),
  D(x(d)+.011,.1,2+4*effort(d),violet)]);
 return {lines:[...calendar.filter(item=>'points' in item),L(profile(season,.36),green,2.3),
  L([[x(day),-.61],[x(day),.65]],white,1),L([[-.72,-.56],[.73,-.56]],dark)],
  dots:[...calendar.filter(item=>'point' in item),D(x(day),-.62,4,white),
   D(-.72,.68,3,green,'Flowering'),D(-.72,.20,3,violet,'Visit effort'),D(-.72,-.22,3,gold,'Expected reports')],
  handles:[{label:'calendar date',parameter:3,at:[x(day),-.62],min:[x(50),-.62],max:[x(285),-.62]}],
  metrics:[M('Biological peak',peak,'day of year'),M('Peak reporting bin',apparent,'day of year'),
   M('Reporting minus true peak',apparent-peak,'days'),M('Relative reports at cursor',season(day)*effort(day))],
  data:[{label:'Underlying seasonal activity by day',points:days.map(d=>[d,season(d)])},
   {label:'Expected reports by survey day',points:days.map((d,i)=>[d,vals[i]])},{label:'Survey effort by day',points:days.map(d=>[d,effort(d)])}]};
});
add('Mark–recapture population size',[
 P('Animals marked on pass 1',5,65,1,29),P('Animals caught on pass 2',5,65,1,32),
 P('Repeat trial',1,18,1,4),select('Observer view',['Catch records','Reveal all animals'])
],'\\widehat N=(M+1)(C+1)/(R+1)-1',
'Mark one catch, release it into a closed population, then sample again. Only the overlap estimates how common marked animals were in the full population. Change effort or repeat the trial to see variation in the Chapman estimate. The simulation assumes equal catchability and no mark loss, births, deaths or migration.',
([m,c,trial,reveal])=>{
 const population=90, ids=Array.from({length:population},(_,i)=>i);
 const first=new Set(ids.slice().sort((a,b)=>pseudo(a+100*trial)-pseudo(b+100*trial)).slice(0,m));
 const second=new Set(ids.slice().sort((a,b)=>pseudo(a+137*trial+3000)-pseudo(b+137*trial+3000)).slice(0,c));
 const r=ids.filter(i=>first.has(i)&&second.has(i)).length;
 const estimate=(m+1)*(c+1)/(r+1)-1;
 const animals=ids.map(i=>{
  const x=-.7+(i%15)*.099,y=.43-Math.floor(i/15)*.14;
  const a=first.has(i),b=second.has(i);
  return D(x,y,a&&b?6:4,a&&b?coral:b?cyan:a?gold:reveal?'#8b9aad':'#24324b');
 });
 const storage=Array.from({length:6},(_,i)=>rect(-.76,.36-i*.14,1.48,.126,i%2?'#16273b':deep));
 return {lines:storage,dots:[...animals,D(-.72,.65,4,gold,'Marked'),D(-.15,.65,4,cyan,'Second catch'),
  D(.4,.65,5,coral,'Recaught')],metrics:[M('Marked on pass 1',m),M('Caught on pass 2',c),
  M('Marked animals recaptured',r),M('Estimated total',estimate),
  ['True synthetic population',reveal?String(population):'Hidden']],
  data:[{label:'Mark and catch categories (mark only, catch only, recapture, neither)',points:[[1,m-r],[2,c-r],[3,r],[4,population-m-c+r]]}]};
});

add('Keystone predator removal',[
 P('Predator pressure',0,.95,.05,.48),P('Years after treatment',0,16,.5,9),
 select('Experimental treatment',['Keep predator','Remove predator'],1)
],'\\dot D=1.1D(1-D-S)-pD,\\quad\\dot S=.58S(1-D-S)-.85DS',
'Compare adjacent tidepool plots. The predator removes a dominant space-holder, making room for a weaker competitor. Removing the predator can let the dominant species monopolize the available space. This synthetic competition model uses fixed predator pressure, low competitive ability for the subordinate, and cover fractions rather than real species densities.',
([pressure,years,remove])=>{
 const simulate=(p:number)=>{
  let dominant=.35,subordinate=.36;
  const rows:Point[]=[[dominant,subordinate]];
  for(let i=1;i<=320;i++){
   const open=1-dominant-subordinate;
   const d=1.1*dominant*open-p*dominant,s=.58*subordinate*open-.85*dominant*subordinate;
   dominant+=d*.05;subordinate+=s*.05;
   if(i%10===0)rows.push([dominant,subordinate]);
  }
  return rows;
 };
 const reference=simulate(pressure),trial=simulate(remove?0:pressure);
 const index=Math.round(2*years), states=[reference[index],trial[index]];
 const tiles=states.flatMap(([d,s],j)=>Array.from({length:48},(_,i)=>{
  const key=pseudo(i+174), domin=key<d, sub=!domin&&key<d+s;
  return rect(-.73+j*.79+(i%8)*.084,.48-Math.floor(i/8)*.14,.073,.122,
   domin?'#bd765c':sub?'#468b71':'#1a3444',domin?coral:sub?green:dark);
 }));
 return {lines:tiles,dots:[D(-.71,.68,4,violet,'Reference'),D(.05,.68,4,violet,remove?'Predator removed':'Predator kept'),
  D(-.68,-.65,4,coral,'Dominant cover'),D(.09,-.65,4,green,'Subordinate')],
  metrics:[M('Reference dominant cover',100*states[0][0],'%'),M('Trial dominant cover',100*states[1][0],'%'),
   M('Trial subordinate cover',100*states[1][1],'%'),M('Trial minus reference subordinate cover',100*(states[1][1]-states[0][1]),'points')],
  data:[{label:'Reference subordinate cover by year',points:reference.map(([,s],i)=>[i/2,s])},
   {label:'Trial subordinate cover by year',points:trial.map(([,s],i)=>[i/2,s])},
   {label:'Trial dominant cover by year',points:trial.map(([d],i)=>[i/2,d])}]};
});

add('Fragment shape and core area',[
 P('Rectangle aspect ratio',1,9,.1,3.5),P('Area of each fragment',2,16,.1,8,'ha'),
 P('Excluded edge band',0,112,1,30,'m')
],'A_{core}=\\max(0,L-2d)\\max(0,W-2d)',
'Stretch the right-hand fragment while keeping its habitat area equal to the square. A longer edge places more land within the excluded band, which can eliminate the core even though total area stays fixed. This geometric comparison assumes a constant edge buffer depth.',
([aspect,hectares,depth])=>{
 const side=Math.sqrt(hectares*1e4), dimensions=[[side,side],[side*Math.sqrt(aspect),side/Math.sqrt(aspect)]];
 const core=(w:number,h:number)=>Math.max(0,w-2*depth)*Math.max(0,h-2*depth);
 const scale=.67/(Math.max(...dimensions.flat()));
 const active=dimensions.map(([w,h])=>core(w,h));
 const patches=dimensions.flatMap(([w,h],i)=>{
  const x=i===0?-.42:.42,y=.03;
  return [rect(x-w*scale/2,y-h*scale/2,w*scale,h*scale,'#9c704c',gold),
   ...(active[i]>0?[rect(x-(w-2*depth)*scale/2,y-(h-2*depth)*scale/2,(w-2*depth)*scale,(h-2*depth)*scale,'#275d47',green)]:[])];
 });
 return {lines:patches,dots:[D(-.65,.56,4,white,'Square'),D(.19,.56,4,white,'Same area'),
  D(-.61,-.59,4,gold,'Edge band'),D(.23,-.59,4,green,'Core')],
  metrics:[M('Square core',active[0]/1e4,'ha'),M('Stretched core',active[1]/1e4,'ha'),
   M('Core area lost to shape',100*(active[0]-active[1])/(hectares*1e4),'% of fragment')],
  data:[{label:'Rectangle core area (ha) by aspect ratio',points:points(80,u=>{const r=1+8*u;return [r,core(side*Math.sqrt(r),side/Math.sqrt(r))/1e4];})}]};
});

add('Phosphorus retention in wetlands',[
 P('Inlet phosphorus',.15,1.4,.01,.85,'mg/L'),P('Retention time',0,12,.1,4,'days'),
 P('Removal rate',.03,.7,.01,.25,'1/day'),P('Wetland background',.02,.14,.01,.06,'mg/L')
],'C(t)=C^*+(C_0-C^*)e^{-kt}',
'Follow parcels along a wetland channel and compare the inlet color with the outflow. Longer residence allows excess phosphorus to move toward a background concentration. This idealized plug-flow model ignores storms, resuspension and restoration engineering. The wetland and water parcels are synthetic.',
([inlet,days,k,base],time)=>{
 const concentration=(t:number)=>base+(inlet-base)*Math.exp(-k*t);
 const outlet=concentration(days);
 const project=(x:number,y:number,z=0):Point=>[-.68+1.2*x+.23*y,-.36+.31*x+.42*y+.35*z];
 const patch=(a:number,b:number,c:number,d:number,color:string,border=color)=>shape([project(a,b),project(c,b),project(c,d),project(a,d)],color,border);
 const layers=[patch(0,-.31,1,1.23,'#2e534a',green)];
 for(let i=0;i<16;i++){
  const x=i/16,level=(concentration(days*x)-base)/1.38;
  layers.push(patch(x,0,(i+1)/16,.69,'hsl('+(186-106*level)+' 61% '+(28+29*level)+'%)',deep));
 }
 const reeds=Array.from({length:23},(_,i)=>[i/23,.73+.44*pseudo(i+15),.18+.24*pseudo(i+23)])
  .map(([x,y,z])=>L([project(x,y),project(x+.018,y,z)],green,1.25));
 const tracers=Array.from({length:9},(_,i)=>{
  const u=frac(i/9+.13*time);
  return D(...project(u,.22+.21*pseudo(i+87)),2+4*(concentration(days*u)-base)/1.38,white);
 });
 return {lines:[...layers,...reeds],dots:[...tracers,D(...project(0,-.14,.12),4,gold,'Inlet'),
  D(...project(.85,-.12,.12),4,cyan,'Outlet')],
  metrics:[M('Inlet concentration',inlet,'mg/L'),M('Outlet concentration',outlet,'mg/L'),
   M('Fraction retained',100*(inlet-outlet)/inlet,'%')],
  data:[{label:'Dissolved phosphorus concentration (mg/L) by travel day',points:points(100,u=>[days*u,concentration(days*u)])}]};
});

add('Beta diversity turnover',[
 P('Species replaced at site B',0,8,1,4),P('Additional species lost at site B',0,8,1,2),
 P('Species in the original list',8,16,1,12)
],'\\beta_{SOR}=\\frac{b+c}{2a+b+c},\\quad\\beta_{SIM}=\\frac{\\min(b,c)}{a+\\min(b,c)}',
'Replace species at site B, then remove additional species and compare the result. One-for-one replacement creates turnover. Simple loss creates a subset without adding replacement species. These presence/absence lists decompose Sørensen dissimilarity without abundance, trait, or spatial weighting.',
([replace,loss,start])=>{
 const r=Math.min(replace,start-1),removed=Math.min(loss,start-r-1);
 const shared=start-r-removed, onlyA=r+removed, onlyB=r;
 const beta=(onlyA+onlyB)/(2*shared+onlyA+onlyB),turnover=r/(shared+r);
 const groups=[onlyA,shared,onlyB], colors=[gold,green,violet];
 const scale=.57/Math.max(...groups,1);
 const columns=groups.flatMap((count,j)=>Array.from({length:count},(_,i)=>{
  const xx=-.68+j*.43+(i%3)*.071, yy=.37-Math.floor(i/3)*.12;
  return rect(xx,yy,.055,.084,j===0?'#795758':j===1?'#3c6754':'#594674',colors[j]);
 }));
 return {lines:[...columns,rect(-.7,-.55,beta<1e-8?0:1.3*turnover,.076,'#654e9b',violet),
  rect(-.7+1.3*turnover,-.55,1.3*(beta-turnover),.076,'#7a524f',coral),
  ...groups.map((n,i)=>L([[-.68+i*.43,-.32],[-.68+i*.43+scale*n*.35,-.32]],colors[i],2))],
  dots:[D(-.68,.62,4,gold,'Only A'),D(-.25,.62,4,green,'Shared'),D(.19,.62,4,violet,'Only B'),
   D(-.71,-.69,4,violet,'Turnover'),D(.02,-.69,4,coral,'Nestedness')],
  metrics:[M('Shared species',shared),M('Sørensen total dissimilarity',beta),M('Simpson turnover',turnover),
   M('Nestedness component',beta-turnover),M('Additional losses applied',removed)],
  data:[{label:'Beta diversity component (total, turnover, nestedness)',points:[[1,beta],[2,turnover],[3,beta-turnover]]},
   {label:'Species list counts (A only, shared, B only)',points:[[1,onlyA],[2,shared],[3,onlyB]]}]};
});
