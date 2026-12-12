import {ecosystem} from './space-earth-life';
import {canopyLight,canopyPlotRadius,canopyYear,gapRadius,radialSample,radialTail,seedlingHeights} from './field-process-geometry';
import {arrow,cyan,D,gold,green,L,lab,M,model,P,S,select,violet,white,type Point} from './tools';

const tau=2*Math.PI,dim='#526781',ochre='#d79363';
const sample=(n:number,fn:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const fraction=(x:number)=>x-Math.floor(x);
const box=(x:number,y:number,w:number,h:number,fill:string,edge=fill)=>({
 ...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],edge,1),fill
});
const ring=(x:number,y:number,r:number)=>sample(64,u=>[x+r*Math.cos(tau*u),y+r*Math.sin(tau*u)]);
const fill=(points:Point[],edge:string,body:string)=>({...L([...points,points[0]],edge,1.5),fill:body});

lab(ecosystem,'Litterfall seasonality',model([
 P('Deciduous share of annual litter',0,100,1,70,'%'),P('Litterfall peak day',1,365,1,292),
 P('Seasonal pulse concentration',2,18,.5,9),P('Annual litter input',180,620,10,420,'g/m²'),
 P('Sampling day',1,365,1,265)
],String.raw`L_d=M[(1-f)/365+fe^{k\cos(\omega(d-p))}/\sum_j e^{k\cos(\omega(j-p))}]`,
 'Move the seasonal peak and sweep a sampling trap across the year. Deciduous leaf fall concentrates input into a seasonal pulse while the reference evergreen component supplies a constant background. Their annual total stays fixed. The pulse is a synthetic annual pattern and timing in real forests varies with species and climate.',
 ([share,peak,shape,annual,day],time)=>{
  const selected=Math.min(365,day+time*7), seasonal=(d:number)=>Math.exp(shape*(Math.cos(tau*(d-peak)/365)-1));
  const norm=Array.from({length:365},(_,d)=>seasonal(d+1)).reduce((a,b)=>a+b,0);
  const steady=(1-share/100)*annual/365;
  const flux=(d:number)=>steady+share*annual/100*seasonal(d)/norm;
  const maximum=steady+share*annual/100/norm,x=(d:number)=>-.75+1.5*(d-1)/364,y=(f:number)=>-.51+.85*f/maximum;
  const daily=Array.from({length:365},(_,i):Point=>[i+1,flux(i+1)]);
  const bins=Array.from({length:12},(_,i)=>{
   const a=Math.floor(i*365/12),b=Math.floor((i+1)*365/12);
   const mean=daily.slice(a,b).reduce((sum,p)=>sum+p[1],0)/(b-a);
   return box(x(a+1),-.51,x(b)-x(a+1),y(mean)+.51,'#53403e',ochre);
  });
  const total=daily.slice(0,Math.floor(selected)).reduce((a,b)=>a+b[1],0);
  return {lines:[...bins,L(daily.map(([d,f])=>[x(d),y(f)]),gold,2),
   L([[x(1),y(steady)],[x(365),y(steady)]],green,2),
   L([[x(selected),-.51],[x(selected),y(flux(selected))]],white,1),L([[x(1),-.65],[x(365),-.65]],dim)],
   dots:[D(x(selected),y(flux(selected)),5,gold),D(-.75,.62,3,gold,'Daily litterfall'),
    D(-.75,.48,3,ochre,'Monthly mean'),D(.12,.62,3,green,'Steady input'),D(-.74,-.75,2,white,'Jan'),D(.65,-.75,2,white,'Dec')],
   handles:[{label:'the sampling date',parameter:4,at:[x(day),-.65],min:[x(1),-.65],max:[x(365),-.65]}],
   metrics:[M('Litterfall at sample',flux(selected),'g/m²/day'),M('Accumulated this year',total,'g/m²'),M('Full-year input',annual,'g/m²')],
   data:[{label:'Daily litterfall (g/m²/day) by day',points:daily}]};
 }));

lab(ecosystem,'Species abundance ranks',model([
 P('Dominance strength',0,2.3,.05,1.1),P('Species richness',5,30,1,18),P('Inspected rank percentile',0,100,1,25,'%')
],String.raw`p_i=i^{-s}/\sum_k k^{-s},\qquad N_{\rm eff}=\exp(-\sum_i p_i\ln p_i)`,
 'Rank a synthetic community from most to least abundant. Turn up dominance and compare the steepening rank curve with the even community of the same richness. Tile widths show how much of the community is held by the leading species. This example prescribes a power-law rank distribution.',
 ([strength,richness,percent])=>{
  const raw=Array.from({length:richness},(_,i)=>(i+1)**-strength),total=raw.reduce((a,b)=>a+b,0);
  const p=raw.map(v=>v/total), rank=Math.round((richness-1)*percent/100);
  const x=(i:number)=>-.77+1.54*i/(richness-1),y=(v:number)=>-.54+.77*Math.max(0,(Math.log10(v)+4)/4);
  const colors=[cyan,gold,green,violet,ochre];let left=-.77;
  const shares=p.map((part,i)=>{
   const rect=box(left,.46,1.54*part,.16,colors[i%colors.length],'#22304a');
   left+=1.54*part;
   return rect;
  });
  const trueSeries={label:'Ranked relative abundance by species rank',points:p.map((v,i):Point=>[i+1,v])};
  const effective=Math.exp(-p.reduce((a,v)=>a+v*Math.log(v),0));
  return {lines:[...shares,L(p.map((v,i)=>[x(i),y(v)]),cyan,2.8),
   L([[x(0),y(1/richness)],[x(richness-1),y(1/richness)]],gold,1.5),
   L([[x(rank),-.64],[x(rank),y(p[rank])]],white,1),L([[x(0),-.64],[x(richness-1),-.64]],dim),
   ...[1,.1,.01,.001,.0001].map(v=>L([[-.83,y(v)],[.77,y(v)]],dim,.7))],
   dots:[D(x(rank),y(p[rank]),5,cyan),D(-.74,.73,3,white,'Species shares'),
    D(-.74,.34,3,gold,'Even reference'),D(.16,.34,3,cyan,'Ranked abundance'),D(-.74,-.77,2,white,'Highest rank')],
   handles:[{label:'the rank probe',parameter:2,at:[-.77+1.54*percent/100,-.64],min:[-.77,-.64],max:[.77,-.64]}],
   metrics:[M('Most abundant species share',100*p[0],'%'),M('Inspected species rank',rank+1),M('Effective species count',effective)],
   data:[trueSeries,{label:'Even-community relative abundance by species rank',points:p.map((_,i):Point=>[i+1,1/richness])}]};
 }));

const taxa=[
 {label:'Mayfly A',ept:true,base:21,stress:.86,color:cyan},{label:'Mayfly B',ept:true,base:9,stress:.48,color:'#77adc3'},
 {label:'Stonefly',ept:true,base:14,stress:.55,color:green},{label:'Caddis A',ept:true,base:16,stress:.72,color:gold},
 {label:'Caddis B',ept:true,base:7,stress:.82,color:ochre},{label:'Midge',ept:false,base:23,stress:1.8,color:violet},
 {label:'Worm',ept:false,base:7,stress:2.2,color:'#d899d7'},{label:'Snail',ept:false,base:9,stress:1.1,color:'#9eb98d'}
];
lab(ecosystem,'Stream macroinvertebrate index',model([
 P('Synthetic stream stress',0,100,1,30,'%'),P('Standardized sampling sweeps',1,12,1,5),
 select('Tray display',['All groups','EPT only','Non-EPT only'])
],String.raw`\%\,\mathrm{EPT}=100\frac{N_{\mathrm{mayfly}}+N_{\mathrm{stonefly}}+N_{\mathrm{caddisfly}}}{N_{\rm total}}`,
 'Compare a synthetic stream sample by counting the mayfly, stonefly and caddisfly groups in its tray. EPT richness counts distinct groups and percent EPT counts individuals. Sampling effort can reveal rare groups. These illustrative counts and responses are teaching values and do not assign an ecological condition class to a real stream.',
 ([stress,effort,display])=>{
  const counts=taxa.map(t=>{
   const q=stress/100;
   const response=t.ept?Math.max(0,1-q/t.stress)**.63:1+(t.stress-1)*q;
   return Math.round(t.base*response*effort/6);
  });
  const total=counts.reduce((a,b)=>a+b,0),ept=counts.reduce((a,b,i)=>a+(taxa[i].ept?b:0),0);
  const average=Math.max(5,...counts), lines:ReturnType<typeof box>[]=[],dots:ReturnType<typeof D>[]=[];
  taxa.forEach((t,i)=>{
   const x=-.78+(i%4)*.4,y=.42-Math.floor(i/4)*.80;
   const visible=display===0||((display===1)===t.ept);
   lines.push(box(x,y-.23,.36,.43,visible?'#202e46':'#202237',dim));
   dots.push(D(x+.017,y+.08,2,visible?t.color:dim,t.label));
   if(visible){
    const n=counts[i],cells=Math.min(20,Math.ceil(20*n/average));
    for(let c=0;c<cells;c++)dots.push(D(x+.047+(c%5)*.060,y-.015-Math.floor(c/5)*.043,2.9,t.color));
    dots.push(D(x+.022,y-.26,2,white,String(n)));
   }
  });
  return {lines,dots,
   metrics:[M('EPT richness',counts.filter((n,i)=>taxa[i].ept&&n>0).length,'groups'),
    M('EPT abundance share',100*ept/total,'%'),M('Total individuals counted',total)],
   data:[{label:'Individuals by taxon number (tray order)',points:counts.map((n,i)=>[i+1,n])}]};
 }));

lab(ecosystem,'Dispersal kernel',model([
 P('Mean dispersal distance',8,52,1,26,'m'),
 select('Radial kernel',['Exponential area density','Gaussian area density']),
 P('Boundary distance from source',5,125,1,48,'m')
],String.raw`P_{\exp}(R>r)=(1+2r/\mu)e^{-2r/\mu},\qquad P_{\mathrm{G}}(R>r)=e^{-\pi r^2/(4\mu^2)}`,
 'Keep the mean distance fixed and compare two spatial kernels. The map shows synthetic landing positions while the probability curve shows the fraction expected beyond the boundary. The exponential area-density kernel retains a longer far-distance tail. Directions are uniform and the landscape has no barriers.',
 ([mean,kernel,radius])=>{
  const center:Point=[-.41,0],scale=.0025,proj=(d:number):Point=>[.082+.66*d/150,-.48+.88*radialTail(d,mean,kernel)];
  const at=(r:number,z:number):Point=>[center[0]+scale*r*Math.cos(z),center[1]+scale*r*Math.sin(z)];
  const points=Array.from({length:180},(_,i)=>{
   const first=.001+.998*(i+.5)/180,second=.001+.998*fraction(.13+i*.754877666);
   const r=radialSample(mean,kernel,first,second),angle=tau*fraction(.323+i*.618033989),point=at(r,angle);
   return {r,point};
  });
  const d=radialTail(radius,mean,kernel),mark=proj(radius);
  const comparison=S('Other kernel tail probability by radius (m)',150,r=>radialTail(r,mean,1-kernel));
  return {lines:[L(ring(...center,scale*radius),gold,2),L(sample(96,u=>proj(150*u)),cyan,2.6),
    L(comparison.points.map(([r,p])=>[proj(r)[0],-.48+.88*p]),violet,1.2),
    L([[proj(0)[0],.4],[proj(0)[0],-.48],[proj(150)[0],-.48]],dim),
    L([[mark[0],-.52],mark],gold,1)],
   dots:[...points.filter(({point:[x,y]})=>x>-.835&&x<.035&&Math.abs(y)<.49).map(({r,point})=>D(...point,2.3,r>radius?gold:cyan)),
    D(...center,7,white),D(...mark,5,gold),D(-.78,.57,3,white,'Landing positions'),
    D(.08,.58,3,cyan,'Fraction beyond radius'),D(.08,-.64,3,violet,'Other kernel')],
   handles:[{label:'the boundary radius',parameter:2,at:at(radius,0),min:at(5,0),max:at(125,0)}],
   metrics:[M('Beyond boundary',100*d,'%'),M('Other kernel beyond boundary',100*radialTail(radius,mean,1-kernel),'%'),
    M('Mean distance, both kernels',mean,'m')],
   data:[S('Selected kernel tail probability by radius (m)',150,r=>radialTail(r,mean,kernel)),comparison,
    {label:'Sampled landing radii (m) by rank in sample',points:points.map(({r},i)=>[i+1,r])}]};
 }));

lab(ecosystem,'Seed dispersal by animals',model([
 P('Median seed retention',5,75,1,24,'min'),P('Animal displacement rate',5,28,1,14,'m/min'),
 P('Observation after feeding',0,110,1,54,'min'),P('Time of direction change',10,45,1,23,'min')
],String.raw`P(T>t)=2^{-t/t_{1/2}},\qquad \mathbf x_{\rm seed}=\mathbf x_{\rm animal}(T)`,
 'Follow a seed cohort after an animal feeds. The map connects the parent plant to deposition sites along the animal’s path. Longer retention leaves more seeds in transit and can shift deposition past a turn. The route and retention distribution are prescribed, and the model ends at deposition.',
 ([retention,speed,duration,turn],time)=>{
  const now=Math.min(110,duration+time*3),scale=.00046;
  const at=(min:number):Point=>{
   const before=Math.min(min,turn),after=Math.max(0,min-turn),along=speed*before,across=speed*after;
   return [-.72+scale*(along+.69*across),-.23+scale*.87*across];
  };
  const n=55,retained=(t:number)=>2**(-t/retention);
  const times=Array.from({length:n},(_,i)=>-retention*Math.log2(1-(i+.5)/n));
  const released=times.filter(t=>t<=now),current=at(now),mid=at(turn);
  const plot=(minute:number,q:number):Point=>[-.71+1.40*minute/110,-.72+.35*q];
  const data=S('Retained seed fraction by time (min)',110,retained);
  const seeds=released.map(t=>{
   const [x,y]=at(t);
   return D(x+.015*Math.sin(t*3.1),y+.016*Math.cos(t*2.4),2.8,gold);
  });
  return {lines:[L([at(0),mid,at(110)],dim,2),L([at(0),at(Math.min(turn,now)),current],cyan,3),
   ...arrow(at(0),at(Math.min(12,Math.max(2,now))),cyan),
   L(data.points.map(([t,q])=>plot(t,q)),violet,2),L([plot(0,0),plot(110,0)],dim)],
   dots:[...seeds,D(...at(0),8,green),D(...mid,4,white),D(...current,7,cyan),
    D(...plot(now,retained(now)),4,violet),D(-.74,.58,3,gold,'Deposited seeds'),D(-.74,.44,3,green,'Parent plant'),
    D(.12,.58,3,cyan,'Animal'),D(.12,.44,3,white,'Turn'),D(-.73,-.79,3,violet,'Fraction in transit')],
   handles:[{label:'the observation time',parameter:2,at:plot(duration,0),min:plot(0,0),max:plot(110,0)}],
   metrics:[M('Cohort deposited',released.length,'seeds'),M('Expected fraction still in transit',100*retained(now),'%'),
    M('Released beyond the turn',released.filter(t=>t>turn).length,'seeds')],
   data:[data,{label:'East and north deposition coordinates (m) relative to parent',points:released.map(t=>{
    const [x,y]=at(t);return [(x+.72)/scale,(y+.23)/scale];
   })}]};
 }));

lab(ecosystem,'Canopy gap regeneration',model([
 P('Initial canopy gap radius',4,15,.5,11,'m'),P('Canopy closure rate',.025,.16,.005,.07,'1/yr'),
 P('Years since gap formed',0,28,1,9,'yr'),P('Seedling distance from gap center',0,20,.5,4,'m')
],String.raw`r_g(t)=r_0e^{-kt},\qquad L(d,t)=L_0+a(r_g)\max(0,1-d^2/(r_g+1.6)^2)`,
 'Open a gap in a forest canopy and move a seedling probe from its center to the edge. Compare a light-demanding seedling with a slower shade-tolerant seedling as the gap closes. The growth curves depend on cumulative local light in a simplified competition model. Soil, seed supply and different canopy shapes are excluded.',
 ([initial,closure,age,probe],time)=>{
  const year=canopyYear(age,time),radius=gapRadius(initial,closure,year),center:Point=[-.36,0], scale=.0185;
  const start=ring(...center,scale*initial),active=ring(...center,scale*radius);
  const chartX=(t:number)=>.055+.68*t/28,chartY=(h:number)=>-.48+.85*h/11;
  const heights=sample(56,f=>[f*28,0]).map(([t])=>({t,values:seedlingHeights(probe,initial,closure,t)}));
  const grow=seedlingHeights(probe,initial,closure,year);
  const marks=Array.from({length:49},(_,i)=>{
   const x=(i%7-3)*5.5,y=(Math.floor(i/7)-3)*5.5;
   const l=canopyLight(Math.hypot(x,y),initial,closure,year);
   return D(center[0]+scale*x,center[1]+scale*y,3+6*l,l>.22?gold:green);
  });
  const atProbe=(d:number):Point=>[center[0]+scale*d,0];
  return {lines:[box(center[0]-.39,-.39,.78,.78,'#253d35',green),fill(active,gold,'#584838'),L(start,ochre,1),
    L([center,atProbe(probe)],white,1),L([[chartX(0),.37],[chartX(0),-.48],[chartX(28),-.48]],dim),
    ...[0,1].map((i)=>L(heights.map(({t,values})=>[chartX(t),chartY(values[i])]),i===0?gold:green,2.5))],
   dots:[...marks,D(...atProbe(probe),4,white),D(chartX(year),chartY(grow[0]),4,gold),D(chartX(year),chartY(grow[1]),4,green),
    D(-.73,.58,3,gold,'Gap light map'),D(.06,.58,3,gold,'Light-demanding'),D(.06,.47,3,green,'Shade-tolerant')],
   handles:[{label:'the seedling probe',parameter:3,at:atProbe(probe),min:atProbe(0),max:atProbe(canopyPlotRadius)}],
   metrics:[M('Current gap radius',radius,'m'),M('Local light fraction',100*canopyLight(probe,initial,closure,year),'%'),
    M('Light-demanding height',grow[0],'m'),M('Shade-tolerant height',grow[1],'m')],
   data:[0,1].map((i)=>({label:(i===0?'Light-demanding':'Shade-tolerant')+' height (m) by year',points:heights.map(({t,values})=>[t,values[i]])}))};
 }));
