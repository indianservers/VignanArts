import {D,L,M,P,arrow,cyan,gold,model,select,violet,white,type Model,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionPlanetSound:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,definition:Model,spatial=false)=>expansionPlanetSound.push({studioId,name,category,objective,model:definition,...(spatial?{spatial:true}:{})});
const tau=2*Math.PI,rad=Math.PI/180, mint='#74debf',rose='#f59e8b',slate='#263953',dim='#637b99';
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const path=(n:number,p:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>p(i/n));
const title=(x:number,y:number,text:string,c=white)=>D(x,y,1,c,text);
const fill=(points:Point[],color:string,edge=color)=>({...L([...points,points[0]],edge,1),fill:color});
const box=(x:number,y:number,w:number,h:number,color:string)=>fill([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],color);
const slider=(label:string,parameter:number,value:number,min:number,max:number,y=-.81)=>({label,parameter,
 at:[-.76+1.52*(value-min)/(max-min),y] as Point,min:[-.76,y] as Point,max:[.76,y] as Point});
const bar=(h:ReturnType<typeof slider>)=>L([h.min,h.max],dim);
const shade=(a:number[],b:number[],u:number)=>'rgb('+a.map((x,i)=>Math.round(mix(x,b[i],clamp(u)))).join(',')+')';

const disk=Array.from({length:41*41},(_,i)=>{
 const x=(i%41-20)/20,y=(Math.floor(i/41)-20)/20,mu=Math.sqrt(Math.max(0,1-x*x-y*y));
 return {x,y,weight:.42+.58*mu};
}).filter(p=>p.x*p.x+p.y*p.y<=1);
const starFlux=disk.reduce((a,p)=>a+p.weight,0);
export function stellarOccultation(x:number,impact:number,radius:number,angle:number,rotation:number){
 const c=Math.cos(angle*rad),s=Math.sin(angle*rad),px=x*c-impact*s,py=x*s+impact*c;
 let flux=0,moment=0;
 for(const p of disk)if((p.x-px)**2+(p.y-py)**2<radius*radius){flux+=p.weight;moment+=p.weight*p.x*rotation;}
 return {px,py,loss:flux/starFlux,shift:-moment/Math.max(1e-9,starFlux-flux)};
}
add(6,'Stellar transit rotation shadow','Exoplanet spectroscopy','Move a planet across the stellar disk and infer which rotating hemisphere is hidden from the signed line shift.',model([
 P('Position along transit',-1.2,1.2,.01,-.45),P('Planet radius relative to star',.06,.30,.01,.17),P('Chord offset',-.64,.64,.01,.24),
 P('Sky-projected chord tilt',-90,90,1,20,'°'),P('Projected surface rotation',1,12,.25,5,'km/s')
],String.raw`\Delta v=-\sum_{\rm blocked}I_i v_i/\sum_{\rm visible}I_i`,
 'Slide a planet across a blue-to-red rotating stellar disk. The unblocked spectrum has a shifted centroid because one side loses more light. Tilt the path to change the velocity sequence. The disk is sampled with linear limb darkening and rigid rotation.',
 ([x,r,b,angle,rotation])=>{
  const data=path(90,u=>{const at=2.4*u-1.2;return [at,stellarOccultation(at,b,r,angle,rotation).shift*1000];});
  const g=stellarOccultation(x,b,r,angle,rotation),h=slider('position along transit',0,x,-1.2,1.2);
  const sky=(x:number,y:number):Point=>[-.40+.39*x,.14+.51*y],scale=Math.max(2,...data.map(p=>Math.abs(p[1])));
  const plot=([a,v]:Point):Point=>[.07+(a+1.2)*.78/2.4,.14+.42*v/scale];
  const tiles=disk.filter((_,i)=>i%2===0).map(p=>{const [a,y]=sky(p.x,p.y);return box(a-.017,y-.020,.034,.040,p.x<0?shade([36,46,83],[83,198,231],.45+Math.abs(p.x)*.48):shade([74,48,64],[248,147,120],.45+p.x*.48));});
  const chord=path(2,u=>{const q=stellarOccultation(2.4*u-1.2,b,r,angle,rotation);return sky(q.px,q.py);});
  return {lines:[...tiles,L(chord,white),fill(path(45,u=>sky(g.px+r*Math.cos(tau*u),g.py+r*Math.sin(tau*u))),'#131f38',gold),
    box(.04,-.39,.84,1.05,slate),L([plot([-1.2,0]),plot([1.2,0])],dim),L(data.map(plot),mint,2.8),bar(h)],
   dots:[D(...plot([x,g.shift*1000]),5,gold),D(...h.at,5,gold),title(-.82,.86,'Rotating stellar surface'),title(.06,.86,'Spectral centroid')],
   metrics:[M('Photometric loss',100*g.loss,'%'),M('Apparent velocity anomaly',1000*g.shift,'m/s')],
   data:[{label:'Line centroid anomaly (m/s) by chord position',points:data}],handles:[h]};
 }),true);

const scatter=(a:number)=>{const c=Math.cos(a*rad);return {intensity:(1+c*c)/2,polarization:(1-c*c)/(1+c*c)};};
add(6,'Polarized light around an exoplanet orbit','Exoplanet spectroscopy','Rotate a scattering site around a star and compare the total signal with the polarized fraction at quadrature.',model([
 P('Scattering angle',0,180,1,72,'°'),P('Unpolarized haze contribution',0,1,.01,.13),P('Detector analyzer direction',0,180,1,25,'°')
],String.raw`I_R\propto1+\cos^2\theta,\quad p_R=\sin^2\theta/(1+\cos^2\theta)`,
 'Move the planet around the star and rotate the analyzer. Ideal single Rayleigh scattering has its highest polarization at a right angle. A constant unpolarized haze dilutes the fraction without adding polarized light. The two analyzer channels are complementary.',
 ([a,haze,analyzer])=>{
  const g=scatter(a),I=g.intensity+haze,frac=g.intensity*g.polarization/I,q=I*(1+frac*Math.cos(2*analyzer*rad))/2;
  const center:Point=[-.43,.13],p:Point=[center[0]+.32*Math.cos(a*rad),center[1]+.42*Math.sin(a*rad)];
  const h=slider('scattering angle',0,a,0,180);
  const plot=([x,y]:Point):Point=>[.06+.78*x/180,-.16+.73*y];
  const data=path(90,u=>{const v=scatter(180*u);return [180*u,v.intensity*v.polarization/(v.intensity+haze)];});
  return {lines:[L(path(70,u=>[center[0]+.32*Math.cos(u*Math.PI),center[1]+.42*Math.sin(u*Math.PI)]),violet,2),
    ...arrow(center,p,gold),...arrow(p,[p[0]+.26,p[1]],cyan),box(.03,-.23,.84,.87,slate),L(data.map(plot),mint,3),
    L([[.08,-.42],[.08+.39*q,-.42]],gold,5),L([[.08,-.54],[.08+.39*(I-q),-.54]],violet,5),bar(h)],
   dots:[D(...center,13,gold),D(...p,7,cyan),D(...plot([a,frac]),6,gold),D(...h.at,5,gold),
    title(-.80,.84,'Star, planet, observer'),title(.06,.86,'Polarized fraction'),title(.48,-.38,'Analyzer pair',gold)],
   metrics:[M('Polarized fraction',100*frac,'%'),M('Transmission through analyzer',q),M('Orthogonal analyzer',I-q)],
   data:[{label:'Polarized fraction by scattering angle (degrees)',points:data}],handles:[h]};
 }));

const landmark=[[-72,17],[-32,-22],[19,46],[67,-14],[86,10],[94,-12],[-91,7],[30,-40]];
const libration=(phase:number,e:number,tilt:number):Point=>[2*e*Math.sin(phase*tau)/rad,tilt*Math.sin(phase*tau+.72)];
add(6,'Lunar libration at the limb','Moon observations','Scrub one orbit and identify when a near-limb landmark rotates into or out of view.',model([
 P('Orbital phase',0,1,.01,.29),P('Orbital eccentricity',0,.12,.001,.055),P('Latitude libration amplitude',0,10,.25,6.75,'°')
],String.raw`\lambda_{\rm obs}\simeq2e\sin M,\quad\beta_{\rm obs}=i\sin(M+\phi)`,
 'Scrub one lunar cycle and watch landmarks near the rim appear and disappear. Orbital speed varies while synchronous spin is uniform. This first-order longitude variation and a prescribed latitude oscillation illustrate changing viewing direction, independently of illumination.',
 ([phase,e,tilt],time)=>{
  const t=(phase+time*.09)%1,[lon,lat]=libration(t,e,tilt),to=(lo:number,la:number)=>{
   const x=Math.cos(la*rad)*Math.sin((lo-lon)*rad),u=Math.cos(la*rad)*Math.cos((lo-lon)*rad),v=Math.sin(la*rad);
   const y=v*Math.cos(lat*rad)-u*Math.sin(lat*rad),near=u*Math.cos(lat*rad)+v*Math.sin(lat*rad);
   return {p:[-.37+.35*x,.16+.50*y] as Point,near};
  };
  const shades=Array.from({length:9},(_,i)=>fill(path(60,u=>[-.37+(.35-i*.034)*Math.cos(tau*u),.16+(.50-i*.048)*Math.sin(tau*u)]),shade([48,64,88],[166,177,177],i/12)));
  const features=landmark.map(([a,b])=>to(a,b));
  const h=slider('orbital phase',0,phase,0,1);
  const data=path(96,u=>[u,libration(u,e,tilt)[0]]);
  return {lines:[...shades,L(path(60,u=>to(lon,85*(2*u-1)).p),'#8a9d9e'),
    L(data.map(([u,l]):Point=>[.12+u*.72,.12+l*.024]),cyan,2),
    L(path(96,u=>[.12+u*.72,.12+libration(u,e,tilt)[1]*.024]),violet,2),L([[.12,.12],[.84,.12]],dim),bar(h)],
   dots:[...features.flatMap(({p,near},i)=>near<0?[]:[D(...p,near>.4?6:4,i>3?gold:dim)]),
    D(.12+t*.72,.12+lon*.024,5,gold),D(...h.at,5,gold),title(-.76,.86,'Lunar limb landmarks'),title(.10,.86,'Sub-Earth angles'),
    title(.14,-.22,'Longitude',cyan),title(.14,-.39,'Latitude',violet)],
   metrics:[M('Sub-Earth longitude',lon,'°'),M('Sub-Earth latitude',lat,'°'),M('Modeled landmarks visible',features.filter(p=>p.near>=0).length)],
   data:[{label:'Longitude (degrees) by orbital phase',points:data},{label:'Latitude (degrees) by orbital phase',points:path(96,u=>[u,libration(u,e,tilt)[1]])}],handles:[h]};
 }));

export function plateFlexure(x:number,thickness:number,load:number){
 const D=70e9*(thickness*1e3)**3/(12*(1-.25**2)),alpha=(4*D/(1000*9.81))**.25,u=Math.abs(x*1e3)/alpha;
 return {alpha:alpha/1e3,w:load*1e10*alpha**3/(8*D)*Math.exp(-u)*(Math.cos(u)+Math.sin(u))};
}
add(7,'Elastic forebulge beyond a surface load','Tectonic deformation','Change plate thickness and find the first uplift crest relative to a localized load.',model([
 P('Elastic thickness',8,44,1,19,'km'),P('Line load multiplier',.15,1.4,.01,.72),P('Survey station distance',0,620,5,170,'km')
],String.raw`w={P\alpha^3\over8D}e^{-|x|/\alpha}[\cos(|x|/\alpha)+\sin(|x|/\alpha)],\quad \alpha=(4D/\Delta\rho g)^{1/4}`,
 'Increase plate stiffness and move the survey station away from the load. The same beam-on-fluid model gives a depression first and then a smaller uplift. Vertical displacement is exaggerated. The example uses a two-dimensional line load on a uniform plate.',
 ([thickness,load,station])=>{
  const v=plateFlexure(station,thickness,load),peak=plateFlexure(0,thickness,load).w,h=slider('survey station',2,station,0,620);
  const map=(x:number,w:number):Point=>[-.78+x/620*1.60,.30-w/Math.max(215,peak)*.46];
  const data=path(145,u=>[620*u,-plateFlexure(620*u,thickness,load).w]);
  const ground=data.map(([x,z])=>map(x,-z));
  const crest=Math.PI*v.alpha;
  return {lines:[fill([[-.78,-.61],...ground,[.82,-.61]],slate),L([map(0,0),map(620,0)],dim),L(ground,cyan,3),
    ...arrow([-.78,.64],map(0,peak),rose),L([map(station,0),map(station,v.w)],gold,1.5),bar(h)],
   dots:[D(...map(station,v.w),5,gold),...(crest<=620?[D(...map(crest,plateFlexure(crest,thickness,load).w),5,mint)]:[]),
    D(...h.at,5,gold),title(-.78,.87,'Loaded plate section'),title(.22,.58,'Mint · first forebulge',mint)],
   metrics:[M('Flexural decay length',v.alpha,'km'),M('Survey elevation change',-v.w,'m'),M('First forebulge distance',crest,'km')],
   data:[{label:'Elevation response (m) by distance from load (km)',points:data}],handles:[h]};
 }));

const basinMap=(notch:number)=>{
 const n=25,z=Array.from({length:n*n},(_,i)=>{
  const x=2*(i%n)/(n-1)-1,y=Math.floor(i/n)/(n-1);
  const captureChannel=-.45+.97*y;
  const incisionWeight=clamp((.91-y)/.20)*Math.exp(-(((x-captureChannel)/.22)**2));
  return 1.1*y+.26*Math.exp(-(((x-.06)/.26)**2))-notch*incisionWeight;
 });
 const outs=z.map((v,i)=>{
  const x=i%n,y=Math.floor(i/n);
  if(y===0)return -1;
  let selected=-1,slope=0;
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if((!dx&&!dy)||x+dx<0||x+dx>=n||y+dy<0||y+dy>=n)continue;
   const j=i+dy*n+dx,fall=(v-z[j])/Math.hypot(dx,dy);
   if(fall>slope){slope=fall;selected=j;}
  }
  return selected;
 });
 const sinks=outs.map((_,i)=>{while(outs[i]>=0)i=outs[i];return i;});
 return {n,z,outs,sinks};
};
add(7,'Stream capture at a breached drainage divide','Terrain and watersheds','Lower a saddle and trace which outlet receives a virtual rainfall drop before and after capture.',model([
 P('Saddle incision',0,.43,.005,.25),P('Rain release column',0,24,1,15),P('Rain release row',12,24,1,17),select('Map coloring',['Outlet destination','Surface elevation'])
],String.raw`j=\arg\max_i[(z-z_i)/d_i],\quad \text{track to a local outlet}`,
 'Incise a notch across a synthetic divide and move the rain release. The route follows the steepest descending neighboring cell. Two colors distinguish drainage exits; a third shows local closed depressions. This grid example illustrates drainage reorganization without modeling erosion through time.',
 ([notch,x,y,mode])=>{
  const g=basinMap(notch),at=(i:number):Point=>[-.79+(i%g.n)*.065,-.57+Math.floor(i/g.n)*.047];
  const colors=['#377778','#6f6a9d','#a46952'],fate=(i:number)=>g.sinks[i]>=g.n?2:g.sinks[i]%g.n<12?0:1;
  const h=slider('rain release column',1,x,0,24);
  let p=y*g.n+x;const route=[p];while(g.outs[p]>=0){p=g.outs[p];route.push(p);}
  const cells=g.z.map((z,i)=>box(...at(i),.062,.045,mode?shade([35,49,78],[218,169,103],(z+.3)/1.67):colors[fate(i)]));
  return {lines:[...cells,L(route.map(i=>{const [a,b]=at(i);return [a+.03,b+.02];}),gold,2.4),bar(h)],
   dots:[D(...at(route[0]),6,gold),D(...at(route.at(-1)!),5,white),D(...h.at,5,gold),title(-.80,.84,'Rain routing across a divide'),title(-.73,-.67,'Teal · west     Violet · east     Copper · closed')],
   metrics:[['Receiving region',['Western outlet','Eastern outlet','Local depression'][fate(route[0])]],M('West exit area',100*g.z.filter((_,i)=>fate(i)===0).length/g.z.length,'%')],
   data:[{label:'Route cell elevation by step',points:route.map((cell,i)=>[i,g.z[cell]])}],handles:[h]};
 }));

const logistic=(n:number)=>1/(1+Math.exp(-n));
add(8,'Habitat preference and the ecological trap','Habitat selection','Change an attraction cue and compare where individuals settle with where they would leave more offspring.',model([
 P('Site B cue advantage',-2.5,2.5,.05,1.25),P('Site B offspring per settler',.2,2.2,.02,.66),P('Cue sensitivity',.25,3,.05,1.65)
],String.raw`p_B=[1+e^{-s(c_B-c_A)}]^{-1},\quad W=(1-p_B)W_A+p_BW_B`,
 'Strengthen a settlement cue in habitat B and compare chosen locations with offspring production. A cue that attracts individuals to a lower-fitness site can create an ecological trap. The choice and reproduction stages use separate, illustrative mathematical rules.',
 ([cue,quality,sensitivity])=>{
  const p=logistic(cue*sensitivity),fitness=(1-p)*1.35+p*quality,h=slider('site B cue advantage',0,cue,-2.5,2.5);
  const marks=Array.from({length:32},(_,i)=>{
   const k=Math.round(32*p),local=i<k?i:i-k,x=(i<k?.18:-.78)+(local%8)*.076,y=.57-Math.floor(local/8)*.105;
   return D(x,y,4,i<k?gold:cyan);
  });
  const outcome=(x:number,y:number,v:number,c:string)=>box(x,y,v*.245,.065,c);
  return {lines:[box(-.83,.15,.66,.51,'#264858'),box(.12,.15,.69,.51,'#49425a'),
    outcome(-.79,-.22,1.35,cyan),outcome(.15,-.22,quality,gold),
    L([[-.80,-.32],[.80,-.32]],dim),outcome(-.78,-.48,fitness,mint),bar(h)],
   dots:[...marks,D(...h.at,5,gold),title(-.82,.86,'Habitat A'),title(.12,.86,'Habitat B'),
    title(-.80,-.04,'Offspring per settler'),title(-.79,-.60,'Pooled offspring per settler',mint)],
   metrics:[M('Settlers choosing B',100*p,'%'),M('Offspring per settler overall',fitness),M('B fitness relative to A',quality/1.35)],
   data:[{label:'Settlement share by habitat (0=A, 1=B)',points:[[0,1-p],[1,p]]},{label:'Offspring per settler by habitat',points:[[0,1.35],[1,quality]]}],handles:[h]};
 }));

export function patchSynchrony(correlation:number,amplitude:number,t:number){
 const phase=t*tau,phi=Math.acos(clamp(correlation,-1,1));
 return [60+amplitude*Math.sin(phase),60+amplitude*Math.sin(phase+phi)] as Point;
}
add(8,'Population synchrony and the portfolio effect','Population stability','Shift the timing of two sites and compare variation at each site with variation in their pooled abundance.',model([
 P('Site correlation',-1,1,.01,.17),P('Local fluctuation amplitude',4,46,1,31),P('Seasonal phase',0,1,.01,.24)
],String.raw`{\rm Var}(N_A+N_B)=\sigma_A^2+\sigma_B^2+2\,{\rm Cov}(N_A,N_B)`,
 'Change the relative timing of two populations. Local fluctuation amplitudes stay fixed. When one site peaks while the other declines, the pooled population varies less. The two seasonal waves are deliberately idealized.',
 ([corr,amplitude,phase])=>{
  const data=path(96,u=>[u,patchSynchrony(corr,amplitude,u).reduce((a,b)=>a+b)]),h=slider('site correlation',0,corr,-1,1);
  const x=(u:number)=>-.83+1.66*u,y=(sum:number)=>-.37+(sum-120)*.0038;
  const local=(j:number)=>path(96,u=>[x(u),.32+(patchSynchrony(corr,amplitude,u)[j]-60)*.006]);
  const [a,b]=patchSynchrony(corr,amplitude,phase);
  return {lines:[box(-.86,.001,1.72,.64,slate),box(-.86,-.66,1.72,.58,'#203f52'),
    L(local(0),cyan,2.5),L(local(1),violet,2.5),L(data.map(([u,v]):Point=>[x(u),y(v)]),mint,3),
    L([[x(phase),-.64],[x(phase),.62]],gold,1.2),bar(h)],
   dots:[D(x(phase),y(a+b),5,gold),D(...h.at,5,gold),title(-.82,.85,'Two seasonal populations'),title(-.82,-.04,'Pooled abundance')],
   metrics:[M('Local standard deviation',amplitude/Math.SQRT2),M('Pooled standard deviation',amplitude*Math.sqrt(1+corr)),M('Covariance',corr*amplitude**2/2)],
   data:[{label:'Pooled abundance by phase',points:data}],handles:[h]};
 }));

const seeded=(i:number)=>((Math.imul(i+37,2654435761)>>>0)%10007)/10007;
const seedGrowth=(wet:boolean,g:number,survive:number)=>g*(wet?4.2:.058)+(1-g)*survive;
add(8,'Dormant seed banks as bet hedging','Plant population dynamics','Compare germination strategies under the same run of favorable and unfavorable years.',model([
 P('Fraction of seeds germinating',.02,1,.01,.42),P('Favorable year probability',.15,.85,.01,.48),
 P('Dormant seed survival',.35,.99,.01,.85),P('Weather sequence seed',1,28,1,7)
],String.raw`N_{t+1}=N_t[(1-g)s+gF_t],\quad \overline{G}=\exp E[\log(G_t)]`,
 'Germinating more seeds pays in a productive year but exposes more of the bank to a poor year. Compare your strategy with a cohort that always germinates, under the same synthetic weather sequence. Long-run growth is scored by the geometric mean.',
 ([g,p,s,key])=>{
  const weather=Array.from({length:22},(_,i)=>seeded(i+key*149)<p),a=[0],b=[0];
  for(const wet of weather){a.push(a.at(-1)!+Math.log10(seedGrowth(wet,g,s)));b.push(b.at(-1)!+Math.log10(seedGrowth(wet,1,s)));}
  const limits=[Math.min(...a,...b),Math.max(...a,...b)],top=Math.max(1,limits[1]-limits[0]);
  const at=(i:number,v:number):Point=>[-.81+i*1.62/22,-.53+.87*(v-limits[0])/top];
  const h=slider('fraction of seeds germinating',0,g,.02,1);
  const long=(fraction:number)=>seedGrowth(true,fraction,s)**p*seedGrowth(false,fraction,s)**(1-p);
  return {lines:[...weather.map((wet,i)=>box(-.81+i*1.62/22,.53,.068,.098,wet?mint:rose)),box(-.85,-.58,1.70,1.0,slate),
    L(a.map((v,i)=>at(i,v)),cyan,3),L(b.map((v,i)=>at(i,v)),violet,2),bar(h)],
   dots:[D(...at(22,a[22]),5,cyan),D(...h.at,5,gold),title(-.81,.83,'Same weather for both strategies'),title(-.80,.42,'Log seed-bank size'),
    title(-.80,-.65,'Cyan · chosen     Violet · all germinate')],
   metrics:[M('Geometric-mean multiplier',long(g)),M('All-germinate multiplier',long(1)),M('Arithmetic-mean multiplier',p*seedGrowth(true,g,s)+(1-p)*seedGrowth(false,g,s))],
   data:[{label:'Log10 relative seed bank size by year',points:a.map((v,i)=>[i,v])},{label:'Log10 seed bank with full germination',points:b.map((v,i)=>[i,v])}],handles:[h]};
 }));

function sondeProfile(speed:number,constant:number,inversion:number){
 const trueT=(z:number)=>18-.006*z+inversion*clamp((z-590)/145);
 let m=trueT(0);
 return Array.from({length:181},(_,i)=>{
  const z=i*10,t=trueT(z);
  if(i)m=t+(m-t)*Math.exp(-10/(speed*constant));
  return {z,t,m};
 });
}
add(9,'Radiosonde temperature response lag','Atmospheric measurement','Raise a temperature sonde through an inversion and compare its measured profile with the ambient one.',model([
 P('Ascent speed',.7,9,.1,5.5,'m/s'),P('Sensor time constant',.25,48,.25,19,'s'),P('Inversion strength',1,10,.25,6.0,'°C'),
 P('Probe altitude',0,1800,10,720,'m')
],String.raw`dT_s/dt=(T_a-T_s)/\tau,\quad \ell_{\rm response}=w\tau`,
 'Raise a virtual sensor through a sharp warm layer. The sensor approaches ambient temperature rather than changing immediately. Faster ascent stretches the lag over more altitude. This synthetic profile uses a fixed first-order response.',
 ([speed,constant,inversion,height])=>{
  const profile=sondeProfile(speed,constant,inversion),sample=profile[height/10],at=(t:number,z:number):Point=>[.005+.88*(t-5)/24,-.50+1.11*z/1800];
  const h=slider('probe altitude',3,height,0,1800),markerY=at(sample.t,height)[1];
  return {lines:[box(-.84,-.54,.73,1.19,'#243f5d'),box(-.84,at(0,590)[1],.73,at(0,735)[1]-at(0,590)[1],'#805e54'),
    box(-.02,-.54,.87,1.19,slate),L(profile.map(p=>at(p.t,p.z)),cyan,2.4),L(profile.map(p=>at(p.m,p.z)),gold,2.5),
    L([[-.74,markerY],at(sample.m,height)],dim,1),bar(h)],
   dots:[D(-.49,markerY,9,white),D(...at(sample.m,height),5,gold),D(...h.at,5,gold),title(-.81,.86,'Inversion ascent'),title(.02,.86,'Recorded and ambient'),
    title(.03,-.65,'Gold · sensor   Cyan · air')],
   metrics:[M('Sensor bias',sample.m-sample.t,'°C'),M('Response length',speed*constant,'m')],
   data:[{label:'Ambient temperature (°C) by altitude (m)',points:profile.map(p=>[p.z,p.t])},{label:'Sonde temperature (°C) by altitude (m)',points:profile.map(p=>[p.z,p.m])}],handles:[h]};
 }));

add(9,'Fog contrast and meteorological visibility','Atmospheric optics','Increase fog extinction and compare landmark contrast with the two-percent visibility threshold.',model([
 P('Fog extinction',.55,18,.05,4.8,'km⁻¹'),P('Landmark distance',.06,2.4,.01,.58,'km'),P('Intrinsic landmark contrast',.15,1,.01,.82)
],String.raw`C(d)=C_0e^{-\beta d},\quad V=-\ln(.02)/\beta`,
 'Look past a line of markers into uniform fog. Each silhouette loses contrast exponentially with distance. Adjust extinction independently of the selected landmark. Standard meteorological visibility uses an ideal black target and a two-percent threshold.',
 ([beta,d,c])=>{
  const h=slider('selected landmark distance',1,d,.06,2.4),haze=(distance:number)=>Math.exp(-beta*distance)*c;
  const fog='#99b3bc',landmarks=Array.from({length:6},(_,i)=>{
   const z=.12+i*.40,x=-.78+i*.266,w=.116/(1+z*.6),height=.38/(1+z*.66),color=shade([153,179,188],[10,23,39],haze(z));
   return [box(x,.09,w,height,color),fill([[x-.021,.09+height],[x+w*.5,.17+height],[x+w+.021,.09+height]],color)];
  }).flat();
  const curve=path(108,u=>[u*2.4,haze(u*2.4)]),plot=([x,y]:Point):Point=>[-.79+x*1.58/2.4,-.61+.56*y];
  return {lines:[box(-.86,.055,1.72,.63,fog),...landmarks,L([plot([0,.02]),plot([2.4,.02])],violet,1.4),
    L(curve.map(plot),cyan,2.5),bar(h)],
   dots:[D(...plot([d,haze(d)]),5,gold),D(...h.at,5,gold),title(-.82,.85,'Landmark contrast through fog'),title(-.80,-.05,'Contrast vs. distance')],
   metrics:[M('Landmark contrast',100*haze(d),'%'),M('Meteorological visibility',-Math.log(.02)/beta,'km')],
   data:[{label:'Landmark contrast by distance (km)',points:curve}],handles:[h]};
 }));

const refractionPath=(slope:number,depth:number,launch:number,bounce:number)=>{
 const output:Point[]=[[0,6]];let z=6,v=1000*Math.tan(launch*rad);
 for(let i=1;i<=240;i++){
  const distance=.125*i;
  v+=.125*.001*(z<=depth?slope:118);z+=.125*v;
  if(z<0){if(!bounce){output.push([distance,0]);break;}z=-z;v=-v;}
  output.push([distance,z]);
  if(z>190)break;
 }
 return output;
};
add(9,'Atmospheric duct ray turning','Atmospheric propagation','Tilt a ray into a refractivity layer and compare escape height with a standard-gradient path.',model([
 P('Layer modified refractivity gradient',-400,150,5,-240,'M-units/km'),P('Layer thickness',12,100,1,42,'m'),
 P('Launch elevation',0,1.1,.01,.26,'°'),select('Surface interaction',['Terminate on surface','Ideal reflection'],1)
],String.raw`d^2z/d x^2\simeq10^{-3}\,dM/dz\quad [x:{\rm km},z:{\rm m}]`,
 'Vary the gradient of a shallow refractivity layer and watch a low-angle ray bend toward or away from the surface. The dotted-scale reference uses a positive gradient everywhere. The effective-height approximation treats the interface as horizontal and optionally reflects at an ideal surface.',
 ([slope,depth,launch,bounce])=>{
  const ray=refractionPath(slope,depth,launch,bounce),ref=refractionPath(118,depth,launch,bounce),h=slider('launch elevation',2,launch,0,1.1);
  const at=([x,z]:Point):Point=>[-.82+x*1.64/30,-.53+clamp(z,0,190)*1.19/190];
  return {lines:[box(-.85,-.53,1.7,1.21,slate),box(-.85,-.53,1.7,depth*1.19/190,'#29465b'),
    L([[-.85,-.53],[.85,-.53]],white),L(ref.map(at),violet,1.6),L(ray.map(at),gold,2.9),bar(h)],
   dots:[D(...at(ray[0]),6,cyan),D(...h.at,5,gold),title(-.83,.87,'Ray height above ground'),title(-.81,-.67,'Gold · trial    Violet · standard gradient')],
   metrics:[M('Maximum sampled height',Math.max(...ray.map(p=>p[1])),'m'),M('Last traced range',ray.at(-1)![0],'km')],
   data:[{label:'Ray height (m) by horizontal range (km)',points:ray},{label:'Standard-gradient ray height',points:ref}],handles:[h]};
 }));

const thaw=(day:number,warm:number,k:number,ice:number)=>{
 let degree=0;
 for(let d=0;d<day;d++)degree+=Math.max(0,warm*Math.sin(Math.PI*(d+.5)/125)-2);
 return {degree,z:Math.sqrt(2*k*86400*degree/(334e6*ice))};
};
add(7,'Seasonal thaw front in frozen ground','Cold-region geology','Advance the thaw season and compare the accumulated warmth with the moving ground-ice boundary.',model([
 P('Day of warm season',0,125,1,72),P('Peak surface warming',3,19,.5,11,'°C'),P('Soil heat conductivity',.40,2.3,.05,1.25,'W/(m·K)'),P('Ice volume fraction',.18,.64,.01,.35)
],String.raw`z=\sqrt{2k\,86400\,{\rm TDD}/(\rho_wL_f\theta_{\rm ice})}`,
 'Advance through a synthetic warm season. The Stefan balance spends conductive heat on melting ground ice, so the thaw depth responds to the square root of cumulative positive temperature. The estimate assumes uniform soil and omits refreezing and sensible heat.',
 ([day,warm,k,ice])=>{
  const g=thaw(day,warm,k,ice),data=path(125,u=>[125*u,thaw(Math.round(125*u),warm,k,ice).z]);
  const h=slider('day in the thaw season',0,day,0,125),scale=Math.max(1.6,data.at(-1)![1]*1.12);
  const y=(z:number)=>.52-1.03*z/scale,at=([d,z]:Point):Point=>[.06+.78*d/125,y(z)];
  const blocks=Array.from({length:48},(_,i)=>{
   const x=-.79+(i%8)*.091,p=.44-Math.floor(i/8)*.16;
   return L([[x,p],[x+.040,p-.059]],p>y(g.z)?'#ae8063':'#6e94b1',1.5);
  });
  return {lines:[box(-.84,-.53,.78,1.05,'#314d6a'),box(-.84,y(g.z),.78,.52-y(g.z),'#936849'),...blocks,
    L([[-.84,y(g.z)],[-.06,y(g.z)]],gold,3),box(.02,-.53,.86,1.05,slate),L(data.map(at),cyan,2.8),
    L([[at([day,0])[0],.52],at([day,g.z])],gold,1),bar(h)],
   dots:[D(...at([day,g.z]),5,gold),D(...h.at,5,gold),title(-.82,.83,'Frozen ground section'),title(.06,.83,'Thaw depth by day')],
   metrics:[M('Positive surface degree-days',g.degree,'°C·day'),M('Thaw depth',g.z,'m')],
   data:[{label:'Estimated thaw depth (m) by day',points:data}],handles:[h]};
 }));

const sampleRate=22050;
const audio=(seconds:number,fn:(t:number,i:number)=>number)=>{
 const count=Math.round(seconds*sampleRate);
 const mono=Float32Array.from({length:count},(_,i)=>clamp(fn(i/sampleRate,i)*Math.min(1,i/200,(count-i)/200),-.96,.96));
 return {sampleRate,channels:[mono]};
};
const pitchBank=(phase:number,width:number)=>{
 const octave=((phase%12)+12)%12/12;
 return Array.from({length:8},(_,i)=>{
  const log=i+octave;
  return [27.5*2**log,Math.exp(-.5*((log-4.5)/width)**2)] as Point;
 });
};
const shepardModel=model([
 P('Pitch class position',0,12,1,7),P('Register envelope width',.65,1.6,.01,1.04),
 select('Audition direction',['Ascending staircase','Descending staircase'])
],String.raw`s(t,p)=\sum_k G(k+p/12)\sin(2\pi f_0 2^{k+p/12}t)`,
 'Follow one pitch-class cycle and listen to a short staircase. Octave-spaced tones enter and leave the register envelope, weakening evidence for absolute pitch height. At the wrap, the component frequency set returns to its starting configuration.',
 ([phase,width,direction])=>{
  const bank=pitchBank(phase,width),base=pitchBank(0,width),h=slider('pitch class position',0,phase,0,12);
  const at=([f,a]:Point):Point=>[-.80+1.62*Math.log2(f/27.5)/8,-.50+1.07*a];
  const count=12,theta=phase/12*tau;
  return {lines:[box(-.86,-.54,1.72,1.19,slate),
    L(path(100,u=>at([27.5*2**(8*u),Math.exp(-.5*((8*u-4.5)/width)**2)])),mint,2.2),
    ...base.map(([f,a])=>L([at([f,0]),at([f,a])],dim,1.8)),
    ...bank.map(([f,a])=>L([at([f,0]),at([f,a])],gold,4.0)),bar(h)],
   dots:[...bank.map(p=>D(...at(p),4,gold)),D(...h.at,5,gold),
    ...Array.from({length:count},(_,i)=>D(-.81+i*.147,.73,Math.abs(Math.sin((i/count*tau-theta)/2))<.02?4:2,cyan)),
    title(-.82,.91,direction?'Descending pitch-class sequence':'Ascending pitch-class sequence'),
    title(-.82,-.67,'Log frequency · octaves above 27.5 Hz')],
   metrics:[M('Active pitch class',phase%12),M('Strongest component',bank.reduce((a,b)=>a[1]>b[1]?a:b)[0],'Hz')],
   data:[{label:'Amplitude weight by component frequency (Hz)',points:bank}],handles:[h]};
 });
add(10,'Shepard pitch staircase','Auditory perception','Audition pitch classes cycling upward or downward through a fixed octave-weighting envelope.',{...shepardModel,audition:([phase,width,direction])=>{
 const notes=Array.from({length:17},(_,i)=>pitchBank(phase+(direction?-i:i),width)),dt=.24;
 return audio(notes.length*dt,(t)=>{
  const n=Math.min(notes.length-1,Math.floor(t/dt)),local=t-n*dt;
  const bank=notes[n],envelope=Math.sin(Math.PI*local/dt)**.72;
  return envelope*.62*bank.reduce((sum,[f,g])=>sum+g*Math.sin(tau*f*local),0)/bank.reduce((sum,p)=>sum+p[1],0);
 });
}});

const harmonicSum=(t:number,count:number,spread:number)=>{
 let sum=0;
 for(let j=1;j<=count;j++)sum+=Math.cos(tau*j*t+spread*Math.PI*j*(j-1)/count);
 return sum;
};
const phaseModel=model([
 P('Harmonic count',2,18,1,11),P('Schroeder phase amount',0,1,.01,.82),select('Audition',['Alternating reference and spread','Spread only'])
],String.raw`s(t)=\sum_{n=1}^N\cos(n\omega t+\phi_n),\quad \phi_n=a\pi n(n-1)/N`,
 'Spread each harmonic’s phase while preserving its magnitude. Both traces therefore have the same RMS before common playback scaling, but their peaks can differ. Listen for whether the change in waveform is as obvious as the change on the display.',
 ([count,spread])=>{
  const h=slider('Schroeder phase amount',1,spread,0,1);
  const raw=path(640,u=>[u,harmonicSum(u,count,spread)]),base=path(640,u=>[u,harmonicSum(u,count,0)]);
  const show=(p:Point,y:number):Point=>[-.79+1.58*p[0],y+.30*p[1]/count];
  const peak=Math.max(...raw.map(p=>Math.abs(p[1]))),rms=Math.sqrt(count/2);
  return {lines:[box(-.85,.03,1.70,.64,slate),box(-.85,-.65,1.70,.63,'#283650'),
    L(base.map(p=>show(p,.33)),violet,2.5),L(raw.map(p=>show(p,-.34)),cyan,2.5),bar(h)],
   dots:[D(...h.at,5,gold),title(-.83,.86,'Aligned harmonics',violet),title(-.83,.04,'Same amplitudes, phase spread',cyan)],
   metrics:[M('Aligned crest factor',count/rms),M('Phase-spread crest factor',peak/rms),M('Unscaled RMS for either waveform',rms)],
   data:[{label:'Aligned waveform by period fraction',points:base},{label:'Phase-spread waveform by fraction',points:raw}],handles:[h]};
 });
add(10,'Phase-only waveform crest factor','Digital synthesis','Change harmonic phase at fixed amplitude, then compare the waveform peaks and hear the rendered signals.',{...phaseModel,audition:([count,spread,mode])=>audio(2.8,t=>{
 const local=t%.70,fade=Math.min(1,local*38,(.70-local)*38);
 return .85*fade*harmonicSum(t*122,count,mode||Math.floor(t/.70)%2?spread:0)/count;
})});

const quantize=(x:number,bits:number,dither:number,key:number)=>{
 const step=2/(2**bits);
 const u=(i:number)=>{const n=Math.sin(i*12.9898+78.233)*43758.5453;return n-Math.floor(n);};
 const noise=dither?(u(key*2+17)+u(key*2+18)-1)*step:0;
 return clamp(step*Math.round((x+noise)/step),-1,1);
};
const quantizationModel=model([
 P('Quantizer bit depth',3,9,1,5),P('Original signal amplitude',.035,.64,.005,.13),
 select('Quantizer input',['No dither','Triangular dither']),select('Audition signal',['Quantized tone','Quantization error only'])
],String.raw`y=\Delta\,{\rm round}[(x+d)/\Delta],\quad d=\Delta(U_1+U_2-1)`,
 'Lower bit depth on a quiet tone and inspect the step plateaus. Triangular dither is added before rounding. It replaces signal-related patterns with a more noise-like error. The audition can play the quantized signal or the residual itself.',
 ([bits,level,dither,audition])=>{
  const signal=Array.from({length:160},(_,i)=>{
   const p=i/159,x=level*Math.sin(tau*2*p),y=quantize(x,bits,dither,i);
   return {p,x,y,error:y-x};
  });
  const h=slider('quantizer bit depth',0,bits,3,9),step=2/2**bits;
  const chart=(p:number,y:number):Point=>[-.79+1.58*p,.32+.30*y/(Math.max(.2,level+step))];
  const errors=signal.map(v=>v.error),errMax=Math.max(step, ...errors.map(Math.abs));
  return {lines:[box(-.85,-.03,1.70,.68,slate),box(-.85,-.66,1.70,.59,'#30364d'),
    L(signal.map(v=>chart(v.p,v.x)),cyan,2),L(signal.flatMap((v,i)=>i?[chart(v.p,signal[i-1].y),chart(v.p,v.y)]:[chart(v.p,v.y)]),gold,2.3),
    L(signal.map(v=>[-.79+1.58*v.p,-.36+.21*v.error/errMax]),violet,1.9),bar(h)],
   dots:[D(...h.at,5,gold),title(-.81,.85,'Input and sample steps'),title(-.81,.02,audition?'Auditioning the residual':'Error relative to input')],
   metrics:[M('Quantization step',step),M('Error RMS',Math.sqrt(errors.reduce((s,e)=>s+e*e,0)/errors.length))],
   data:[{label:'Input value by period fraction',points:signal.map(p=>[p.p,p.x])},{label:'Quantization error by period fraction',points:signal.map(p=>[p.p,p.error])}],handles:[h]};
 });
add(10,'Dither and quantization error','Digital audio','Change bit depth and compare the quantized signal with an audible triangular-dither error control.',{...quantizationModel,audition:([bits,level,dither,error])=>audio(1.95,(t,i)=>{
 const original=level*Math.sin(tau*169*t),sample=quantize(original,bits,dither,i);
 return error?2.5*(sample-original):sample;
})});
