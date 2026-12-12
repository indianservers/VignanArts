import {ocean,waveProperties} from './water-air';
import {D,L,M,P,S,cyan,gold,lab,model,rad,select,violet,white,type Point} from './tools';

const ink='#425877', oceanFill='#16314c', pale='#ebd4af', tau=2*Math.PI;
const add=(name:string,...args:Parameters<typeof model>)=>lab(ocean,name,model(...args));
const range=(n:number,f:(i:number)=>Point)=>Array.from({length:n},(_,i)=>f(i));
const mark=(x:number,y:number,label:string,color=white)=>D(x,y,2.5,color,label);
const shape=(points:Point[],fill:string)=>({...L([...points,points[0]],fill,1),fill});
const x=(u:number)=>-.83+1.66*u;
const rail=(label:string,p:number,u:number,y=-.85)=>({label,parameter:p,at:[x(u),y] as Point,min:[-.83,y] as Point,max:[.83,y] as Point});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],ink,1.3);

export function conservedWaveHeight(height:number,deepGroupSpeed:number,localGroupSpeed:number){
 return height*Math.sqrt(deepGroupSpeed/localGroupSpeed);
}
add('Wave Shoaling',[
 P('Offshore wave height',.25,2.4,.05,1.3,'m'),P('Wave period',4,14,.2,9,'s'),
 P('Cross-shore buoy',0,100,1,65,'%'),P('Shoreward depth',.5,9,.1,1.1,'m')
],String.raw`H^2c_g=\mathrm{constant},\quad \omega^2=gk\tanh(kd)`,
 'Slide a buoy toward shore. A wave keeps its period while depth changes its wavelength and group speed. The lossless height estimate preserves energy flux before breaking. The shaded end of the transect begins where the estimate reaches the chosen depth limit of 0.78 times water depth.',
 ([height,period,probe,shallow],time)=>{
  const depth=(u:number)=>28+(shallow-28)*u;
  const origin=waveProperties(period,28);
  const stepCount=120,length=300;
  let phase=0;
  const stations=Array.from({length:stepCount+1},(_,i)=>{
   const u=i/stepCount,d=depth(u),flow=waveProperties(period,d);
   const expected=conservedWaveHeight(height,origin.group,flow.group);
   if(i>0)phase+=flow.k*length/stepCount;
   return {u,d,phase,height:expected,group:flow.group,length:flow.length,exhausted:expected>=.78*d};
  });
  const local=stations[Math.round(probe/100*stepCount)],breaking=stations.find(s=>s.exhausted);
  const coast=stations.map(({u,d}):Point=>[x(u),-.12-.60*d/28]);
  const water=stations.slice(0,breaking?stations.indexOf(breaking):stations.length).map(({u,height,phase}):Point=>[x(u),.08+.095*height*Math.cos(phase-tau*time/period)]);
  const h=rail('the buoy position',2,probe/100);
  return {lines:[shape([[-.83,.08],[.83,.08],...coast.slice().reverse()],oceanFill),L(coast,'#9e8268',3),
   ...(breaking?[shape([[x(breaking.u),.12],[.83,.12],[.83,.50],[x(breaking.u),.50]],'#555166')]:[]),
   L(water,cyan,3),L([[x(local.u),.10],[x(local.u),-.12-.60*local.d/28]],gold,2),track(h)],
   dots:[D(...h.at,4,gold),D(x(local.u),.11,6,gold),mark(-.81,.70,'Offshore',cyan),mark(.55,.70,'Shore',pale),
    ...(breaking?[D(x(breaking.u),.49,4,violet,'Limit')]:[])],handles:[h],
   metrics:[M('Water depth',local.d,'m'),M('Group speed',local.group,'m/s'),M('Wavelength',local.length,'m'),
    ['Wave height',local.exhausted?'Beyond breaking limit':M('',local.height,'m')[1]]],
   data:[{label:'Pre-breaking wave height (m) by cross-shore distance (m)',points:stations.filter(s=>!breaking||s.u<breaking.u).map(s=>[length*s.u,s.height])},
   {label:'Group speed (m/s) by cross-shore distance (m)',points:stations.map(s=>[length*s.u,s.group])}]};
 });

export const heatedLayerTemperature=(flux:number,hours:number,depth:number)=>3600*hours*flux/(1025*3990*depth);
add('Ocean mixed-layer heating',[
 P('Heat pulse',0,650,5,340,'W/m²'),P('Shallow layer',4,35,.5,10,'m'),P('Deep layer',35,95,1,55,'m'),P('Elapsed hours',0,48,.5,26,'h')
],String.raw`\Delta T=\frac{Qt}{\rho c_p d}`,
 'Give the same net surface heat input to two water columns. Drag the clock to watch an equal energy budget produce unequal temperature changes. A thinner well-mixed layer warms faster. Both columns have constant density and heat capacity, with no heat loss or entrainment.',
 ([flux,a,b,hours])=>{
  const depths=[a,b],centers=[-.43,.43],h=rail('the heat-pulse clock',3,hours/48);
  const temperature=depths.map(d=>heatedLayerTemperature(flux,hours,d));
  const heat=flux*hours*3600/1e6;
  return {lines:[...depths.flatMap((d,i)=>{
   const c=centers[i],bottom=.43-d/110;
   const temp=temperature[i],light=40+Math.min(32,temp*5);
   return [shape([[c-.27,bottom],[c+.27,bottom],[c+.27,.43],[c-.27,.43]],'hsl('+ (199-Math.min(150,temp*24))+' 54% '+light+'%)'),
    L([[c-.27,bottom],[c+.27,bottom]],white,1.4),L([[c-.31,.43],[c+.31,.43]],cyan,2),
    L([[c-.33,-.57],[c-.33+.62*flux*hours/(650*48),-.57]],gold,5)];
   }),track(h)],
   dots:[D(...h.at,5,gold),mark(-.71,.68,'Shallow mixed layer',cyan),mark(.15,.68,'Deep mixed layer',violet),
    mark(-.70,-.69,'Equal heat inputs',gold)],handles:[h],
   metrics:[M('Heat supplied to either column',heat,'MJ/m²'),M('Shallow warming',temperature[0],'K'),M('Deep warming',temperature[1],'K')],
   data:depths.map((d,i)=>S((i?'Deep':'Shallow')+' temperature change (K) by elapsed hour',48,t=>heatedLayerTemperature(flux,t,d)))};
 });

const waterTypes=[['Clear offshore',.055],['Coastal',.14],['Turbid bay',.35]] as const;
const lightAt=(attenuation:number,depth:number)=>Math.exp(-attenuation*depth);
add('Light attenuation with depth',[
 P('Meter depth',0,100,1,18,'m'),
 select('Left water type',waterTypes.map(v=>v[0])),select('Right water type',waterTypes.map(v=>v[0]),2),
 P('Reference transmission',1,50,1,10,'%')
],String.raw`I(z)/I(0)=e^{-K_d z}`,
 'Lower paired light meters into clear and turbid water. The light bars compare the readings at equal depth. Move the reference transmission to see where each column crosses that fraction. The example uses constant attenuation coefficients within each column.',
 ([depth,left,right,threshold])=>{
  const coefficients=[waterTypes[left][1],waterTypes[right][1]],centers=[-.46,.43];
  const depths=coefficients.map(k=>-Math.log(threshold/100)/k);
  const y=(z:number)=>.57-1.22*z/100;
  const bands=coefficients.flatMap((k,i)=>Array.from({length:25},(_,j)=>{
   const top=j*4,bottom=top+4,c=centers[i];
   const light=10+42*lightAt(k,top);
   return shape([[c-.3,y(top)],[c+.3,y(top)],[c+.3,y(bottom)],[c-.3,y(bottom)]],'hsl(203 59% '+light+'%)');
  }));
  const clipY=(z:number)=>y(Math.min(100,z));
  const marker:Point=[-.83,y(depth)];
  return {lines:[...bands,...centers.map((c,i)=>L([[c-.30,clipY(depths[i])],[c+.30,clipY(depths[i])]],violet,1.7)),
   L([[-.81,y(depth)],[.74,y(depth)]],gold,2),L([[-.83,y(0)],[-.83,y(100)]],ink,1.3)],
   dots:[D(...marker,5,gold),...centers.map(c=>D(c,y(depth),6,gold)),mark(-.77,.76,waterTypes[left][0],cyan),
    mark(.12,.76,waterTypes[right][0],cyan),mark(-.78,-.83,'Gold · matched depths',gold)],
   handles:[{label:'the light-meter depth',at:marker,min:[-.83,y(0)],max:[-.83,y(100)],parameter:0}],
   metrics:[M('Left transmission',100*lightAt(coefficients[0],depth),'%'),M('Right transmission',100*lightAt(coefficients[1],depth),'%'),
    M('Left reference depth',depths[0],'m'),M('Right reference depth',depths[1],'m')],
   data:coefficients.map((k,i)=>S((i?'Right':'Left')+' transmitted light (%) by depth (m)',100,z=>100*lightAt(k,z)))};
 });

export function tidalPair(time:number,a:number,b:number,phaseDegrees:number){
 const first=tau*time/12.4206,second=tau*time/12+phaseDegrees*rad;
 return {first,second,level:a*Math.cos(first)+b*Math.cos(second)};
}
add('Tidal constituent interference',[
 P('Lunar semidiurnal amplitude',.05,2,.05,1,'m'),P('Solar semidiurnal amplitude',0,2,.05,.72,'m'),
 P('Solar starting phase',0,360,1,60,'°'),P('Tide clock',0,360,1,52,'hours')
],String.raw`\eta=A_{M2}\cos(\omega_{M2}t)+A_{S2}\cos(\omega_{S2}t+\phi)`,
 'Move the tide clock and inspect two rotating phasors. The projection on the horizontal axis is the instantaneous contribution from each constituent. When the phases align the combined envelope grows. The two periods are fixed and all amplitudes and starting phases are synthetic.',
 ([a,b,phase,time])=>{
  const point=tidalPair(time,a,b,phase),scale=.37/(a+b),x0=-.48;
  const arrowA:Point=[x0+a*scale*Math.cos(point.first),.21+a*scale*Math.sin(point.first)];
  const arrowB:Point=[arrowA[0]+b*scale*Math.cos(point.second),arrowA[1]+b*scale*Math.sin(point.second)];
  const tMin=Math.max(0,time-20),tMax=tMin+40;
  const plot=(h:number,level:number):Point=>[.02+.79*(h-tMin)/40,.18+.38*level/(a+b)];
  const graph=range(121,i=>{const t=tMin+40*i/120;return plot(t,tidalPair(t,a,b,phase).level);});
  const h=rail('the tide clock',3,time/360);
  return {lines:[L([[x0-.4,.21],[x0+.40,.21]],ink),L([[x0,-.19],[x0,.61]],ink),L([[x0,.21],arrowA],cyan,3),L([arrowA,arrowB],violet,3),L([[x0,.21],arrowB],gold,2),
   L(graph,cyan,2.2),L([plot(tMin,0),plot(tMax,0)],ink),L([[arrowB[0],.21],arrowB],gold,1),track(h)],
   dots:[D(...h.at,5,gold),D(...arrowB,5,gold),D(...plot(time,point.level),6,gold),mark(-.81,.72,'Lunar + solar phasors'),mark(.05,.72,'Combined gauge trace')],
   handles:[h],metrics:[M('Instantaneous level',point.level,'m'),M('Envelope',Math.hypot(arrowB[0]-x0,arrowB[1]-.21)/scale,'m')],
   data:[S('Modeled tide level (m) by time (h)',tMax,t=>tidalPair(t,a,b,phase).level,tMin)]};
 });
