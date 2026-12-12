import {D,L,M,P,arrow,cyan,gold,lab,model,rad,select,violet,white,type Bank,type Point} from './tools';

export const oceanCompletionCoast:Bank={};
const add=(name:string,...args:Parameters<typeof model>)=>lab(oceanCompletionCoast,name,model(...args));
const dark='#162e47', deep='#102440', tide='#225873', steel='#52758e', amber='#f2b875', mint='#71dec2', coral='#f39c87', sand='#9b755c';
const tau=2*Math.PI,g=9.81;
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
const mix=(a:number,b:number,f:number)=>a+(b-a)*f;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string,color=fill)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill,color);
const mark=(x:number,y:number,text:string,color=white)=>D(x,y,1,color,text);
const tone=(t:number,a:number[],b:number[])=>`rgb(${a.map((x,i)=>Math.round(mix(x,b[i],clamp(t,0,1)))).join(',')})`;
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.78)=>({
 label,parameter,min:[-.77,y] as Point,max:[.77,y] as Point,at:[-.77+1.54*(value-min)/(max-min),y] as Point
});
const track=(h:ReturnType<typeof rail>)=>L([h.min,h.max],steel,1.3);

export function saltWedgeGeometry([river,salinity,depth]:number[]){
 const toe=clamp(.76*(160/river)**(1/3)*Math.sqrt(salinity/34)*(depth/12)**.35,.11,.96);
 const thickness=(x:number)=>.84*depth*Math.max(0,1-x/toe)**.65;
 return {toe,depth,thickness};
}
add('Estuary salt wedge',[
 P('River discharge',45,540,5,170,'m³/s'),P('Ocean salinity',22,37,.5,34,'PSU'),
 P('Channel depth',6,18,.25,12,'m'),P('Probe upstream distance',0,1,.01,.46),P('Probe depth fraction',0,1,.01,.78)
],String.raw`L_w\propto Q^{-1/3}\sqrt S H^{0.35}`,
 'Set the river discharge and move a salinity probe along a channel. Fresh river water flows across the top of the denser seawater wedge. The wedge toe retreats toward the mouth as flow increases. This prescribed interface illustrates the effect of discharge and salinity without solving estuary hydraulics.',
 (v,t)=>{
  const [river,salinity,depth,probe,level]=v,{toe,thickness}=saltWedgeGeometry(v);
  const at=(x:number,z:number):Point=>[-.84+1.67*x,.45-.91*z/depth];
  const bed=(x:number)=>at(x,depth);
  const interfaceLine=path(78,u=>at(toe*u,depth-thickness(toe*u)));
  const current=at(probe,level*depth),h=rail('probe depth fraction',4,level,0,1);
  const local=thickness(probe),sample=local>0&&depth*(1-level)<local?salinity:1.6;
  const jets=Array.from({length:11},(_,i)=>{
   const x=i<6?(i*.178+.025+1-(t*river*.001)%1)%1:toe*((i*.21+t*.15)%1);
   const z=i<6?.105*depth:depth-.52*thickness(x);
   return D(...at(x,z),i<6?3:3.4,i<6?cyan:mint);
  });
  return {lines:[rect(-.84,-.46,1.67,.91,tide),polygon([...interfaceLine,bed(0)],'#26566a',mint),
    rect(-.84,-.57,1.67,.11,sand),L([at(0,0),at(1,0)],cyan,2.4),
    L([at(probe,0),bed(probe)],gold,1.3),...arrow(at(.38,.10*depth),at(.21,.10*depth),cyan),
    ...arrow(at(.03,depth*.91),at(toe*.37,depth*.91),mint),track(h)],
   dots:[...jets,D(...current,5,gold),D(...bed(toe),5,mint),D(...h.at,5,gold),
    mark(-.84,.73,'Ocean mouth',cyan),mark(.32,.73,'River',cyan),mark(-.79,-.62,'Dense salt wedge',mint)],
   handles:[{label:'probe upstream distance',parameter:3,at:current,min:at(0,level*depth),max:at(1,level*depth)},h],
   metrics:[M('Wedge toe (channel fraction)',toe),M('Local salty layer thickness',local,'m'),M('Probe salinity',sample,'PSU')],
   data:[{label:'Salt layer thickness (m) by upstream channel fraction',points:path(110,u=>[u,thickness(u)])}]};
 });

function basinCurrent(drag:number,beta:number){
 const width=drag/beta,normalize=-Math.expm1(-1/width);
 const along=(x:number)=>Math.exp(-x/width)/(width*normalize)-1;
 const enclosed=(x:number)=>-Math.expm1(-x/width)/normalize-x;
 return {width,along,enclosed};
}
add('Western boundary current intensification',[
 P('Linear drag',.025,.48,.005,.08),P('Planetary beta',.75,2.5,.05,1.6),P('Cross-basin probe',0,1,.01,.14),
 select('Display',['Transport closure','Transport closure with interior'])
],String.raw`v/U=e^{-x/\delta}/[\delta(1-e^{-1/\delta})]-1,\quad\delta=r/\beta`,
 'Set drag to widen or narrow the western current. The slab model balances a broad interior return flux with a narrow exponential jet. Inspect the signed section at one longitude. Its integral is zero by construction.',
 ([drag,beta,x,show])=>{
  const {width,along,enclosed}=basinCurrent(drag,beta),at=(x:number,y:number):Point=>[-.85+x*.76,-.48+y*1.11];
  const ref=Math.max(1,along(0)),chart=(x:number,u:number):Point=>[.13+x*.68,-.35+.93*u/ref];
  const arrows=Array.from({length:36},(_,i)=>{
   const x=(i%9+.2)/9,y=.13+Math.floor(i/9)*.24,dir=along(x);
   const p=at(x,y),q=at(x,y+Math.sign(dir)*Math.min(.15,.02+Math.abs(dir)*.044));
   return arrow(p,q,dir>0?mint:'#6e87af');
  }).flat();
  const probe=at(x,.64),h={label:'cross-basin probe',parameter:2,at:probe,min:at(0,.64),max:at(1,.64)};
  const curve=path(100,u=>chart(u,along(u)));
  return {lines:[rect(...at(0,0),.76,1.11,dark),...arrows,L([at(x,0),at(x,1)],gold,1.4),
    L([chart(0,0),chart(1,0)],steel),L(curve,mint,2.65),
    ...(show?[L([chart(0,-1),chart(1,-1)],violet,1.3)]:[]),
    L([chart(x,0),chart(x,along(x))],gold,1.6)],
   dots:[D(...probe,5,gold),D(...chart(x,along(x)),5,gold),mark(-.84,.83,'West · gyre section'),mark(.13,.83,'Signed flow profile',mint)],
   handles:[h],metrics:[M('Boundary layer fraction',width),M('Transport at probe (scaled)',along(x)),M('Transport west of probe (scaled)',enclosed(x)),M('Net basin transport (scaled)',enclosed(1))],
   data:[{label:'Meridional transport density by cross-basin fraction',points:path(120,u=>[u,along(u)])}]};
 });

add('Shallow-water tidal asymmetry',[
 P('Overtide to principal ratio',0,.55,.01,.35),P('Overtide phase',-180,180,2,28,'°'),
 P('Tide clock',0,12.4,.05,3.6,'h')
],String.raw`Q=\sin(\omega t)+a\sin(2\omega t+\phi)`,
 'Shift the overtide relative to the principal tide. The linked level and exchange-rate traces show that unequal flood and ebb can still move equal water volumes over a full period. Gold bars mark spans with positive inflow.',
 ([a,phase,hour])=>{
  const p=phase*rad,q=(u:number)=>Math.sin(tau*u)+a*Math.sin(2*tau*u+p);
  const level=(u:number)=>-Math.cos(tau*u)-.5*a*Math.cos(2*tau*u+p);
  const positive=Array.from({length:1440},(_,i)=>q((i+.5)/1440)), flood=positive.filter(v=>v>0);
  const x=(u:number)=>-.84+1.68*u,h=rail('overtide phase',1,phase,-180,180);
  const t=hour/12.42, f=(u:number):Point=>[x(u),-.29+.265*q(u)];
  return {lines:[rect(-.88,.07,1.76,.61,dark),rect(-.88,-.63,1.76,.63,deep),
    L(path(120,u=>[x(u),.36+.19*level(u)]),cyan,2.4),L([f(0),[x(0),-.29]],steel),
    L([[x(0),-.29],[x(1),-.29]],steel),L(path(140,f),violet,2.6),
    ...Array.from({length:144},(_,i)=>q((i+.5)/144)>0?L([[x(i/144),-.56],[x((i+1)/144),-.56]],gold,3):L([[x(i/144),-.56],[x((i+1)/144),-.56]],steel)),
    L([[x(t),-.62],[x(t),.68]],gold,1.15),track(h)],
   dots:[D(...f(t),4,gold),D(...h.at,5,gold),mark(-.85,.83,'Water level'),mark(-.86,-.02,'Exchange rate')],
   handles:[h],metrics:[M('Flood duration',12.42*flood.length/1440,'h'),M('Ebb duration',12.42*(1440-flood.length)/1440,'h'),
    M('Peak flood',Math.max(...positive)),M('Peak ebb magnitude',-Math.min(...positive)),M('Net mean exchange',positive.reduce((s,v)=>s+v,0)/1440)],
   data:[{label:'Signed exchange by tide hour (scaled)',points:path(144,u=>[u*12.42,q(u)])}]};
 });

export function marineSnowSettling(radius:number,excess:number,viscosity:number){
 const r=radius/1000,mu=viscosity/1000,speed=2*excess*g*r*r/(9*mu);
 return {speed,reynolds:1025*speed*2*r/mu};
}
add('Marine snow particle settling',[
 P('Particle A radius',.10,.75,.01,.37,'mm'),P('Particle B radius',.10,.75,.01,.25,'mm'),
 P('Excess density',.5,12,.25,4,'kg/m³'),P('Collector depth',10,130,1,64,'m'),P('Elapsed days',0,18,.05,2,'days')
],String.raw`w_s=2(\rho_p-\rho_w)gr^2/(9\mu)`,
 'Release two porous aggregates into a synthetic tank. Compare the depths they reach and the time they take to reach a collector. The colder lower layer is more viscous. The Reynolds readout shows when the spherical low-Reynolds-number estimate becomes questionable.',
 ([a,b,excess,collector,days],t)=>{
  const layer=45,at=(x:number,z:number):Point=>[x,.63-1.21*z/145],toDay=86400;
  const forces=[a,b].map(r=>[marineSnowSettling(r,excess,1.05),marineSnowSettling(r,excess,1.6)]);
  const elapsed=days+t*.50;
  const depth=(i:number,time:number)=>{
   const [top,bottom]=forces[i].map(f=>f.speed*toDay),transition=layer/top;
   return time<=transition?time*top:layer+(time-transition)*bottom;
  };
  const arrival=(i:number)=>Math.min(collector,layer)/(forces[i][0].speed*toDay)+Math.max(0,collector-layer)/(forces[i][1].speed*toDay);
  const h={label:'collector depth',parameter:3,at:at(-.88,collector),min:at(-.88,10),max:at(-.88,130)};
  return {lines:[rect(-.82,at(0,45)[1],1.65,1.21*45/145,'#26607a'),rect(-.82,-.58,1.65,1.21*100/145,dark),
    L([at(-.82,layer),at(.82,layer)],steel),L([at(-.85,collector),at(.83,collector)],gold,1.5),
    ...[-.35,.35].map((x,i)=>L([at(x,0),at(x,Math.min(collector,depth(i,elapsed)))],i?mint:cyan,2)),
    L([h.min,h.max],steel)],
   dots:[...[-.35,.35].map((x,i)=>D(...at(x,Math.min(collector,depth(i,elapsed))),7+7*[a,b][i],i?mint:cyan)),
    D(...h.at,5,gold),mark(-.81,.84,'Aggregate A',cyan),mark(.25,.84,'Aggregate B',mint),mark(-.82,-.69,'Gold · collector depth',gold)],
   handles:[h],metrics:[M('A arrival time',arrival(0),'days'),M('B arrival time',arrival(1),'days'),M('Peak particle Reynolds number',Math.max(...forces.flat().map(f=>f.reynolds))),
    ['Stokes regime',Math.max(...forces.flat().map(f=>f.reynolds))<.5?'Low Reynolds number':'Drag correction may be needed']],
   data:forces.map((_,i)=>({label:`Aggregate ${i+1} depth over elapsed days`,points:path(120,u=>[u*18,Math.min(collector,depth(i,u*18))])}))};
 });

const fresnelTable=(()=>{
 const dt=.0125,table:Point[]=[[0,0]];
 for(let i=1;i<=960;i++){
  const p=Math.PI/2*((i-.5)*dt)**2,last=table[i-1];
  table.push([last[0]+dt*Math.cos(p),last[1]+dt*Math.sin(p)]);
 }
 return table;
})();
const fresnel=(x:number):Point=>{
 const a=Math.abs(x)*80,i=Math.floor(a),sgn=Math.sign(x);
 if(i>=fresnelTable.length-1)return [sgn*.5,sgn*.5];
 return [sgn*mix(fresnelTable[i][0],fresnelTable[i+1][0],a-i),sgn*mix(fresnelTable[i][1],fresnelTable[i+1][1],a-i)];
};
export function breakwaterWave(x:number,y:number,wavelength:number,phase:number){
 const angle=tau*y/wavelength-phase*rad;
 if(y<=0)return {amplitude:1,height:Math.cos(angle)};
 const [c,s]=fresnel(x*Math.sqrt(2/(wavelength*Math.max(.003,y))));
 const real=.5+(c+s)/2,imag=(s-c)/2;
 return {amplitude:Math.hypot(real,imag),height:real*Math.cos(angle)-imag*Math.sin(angle)};
}
add('Wave diffraction behind a breakwater',[
 P('Incident wavelength',.18,.68,.01,.39),P('Probe across the shadow',-.9,.9,.01,-.36),
 P('Probe behind the tip',.05,.92,.01,.53),P('Wave phase',0,360,2,28,'°')
],String.raw`\nu=x\sqrt{2/(\lambda y)},\quad A=(1+C(\nu)+S(\nu)+i[S(\nu)-C(\nu)])/2`,
 'Move the probe into the shadow and shorten the wavelength. The diffracted pattern reaches past the straight shadow boundary. A shorter wavelength gives a narrower transition at the same distance behind the tip. The model uses the paraxial, linear half-plane Fresnel approximation and omits reflected waves.',
 ([wave,x,y,phase],t)=>{
  const at=(x:number,y:number):Point=>[x*.82,y*.67-.03],phaseNow=phase+t*45,cols=51,rows=45;
  const raster=Array.from({length:cols*rows},(_,i)=>{
   const u=(i%cols)*2/cols-1,v=Math.floor(i/cols)*1.85/rows-.85;
   const {height}=breakwaterWave(u+1/cols,v+.925/rows,wave,phaseNow);
   return rect(...at(u,v),1.64/cols+.002,1.2395/rows+.003,tone((height+1.22)/2.44,[18,32,71],[83,206,216]));
  });
  const probe=at(x,y),h={label:'probe across the shadow',parameter:1,at:probe,min:at(-.9,y),max:at(.9,y)};
  const current=breakwaterWave(x,y,wave,phaseNow);
  return {lines:[...raster,L([at(-1,0),at(0,0)],amber,6),L([at(0,0),at(0,1)],white,1),L([at(-.96,y),at(.96,y)],gold,1)],
   dots:[D(...at(0,0),5,amber),D(...probe,5,gold),mark(-.84,.88,'Diffracted wave field'),mark(-.84,-.73,'Breakwater · gold',amber),mark(.20,-.73,'Waves travel north')],
   handles:[h],metrics:[M('Local amplitude / incident amplitude',current.amplitude),M('Instantaneous relative height',current.height),
    M('Fresnel transition scale',Math.sqrt(wave*y/2),'map units')],
   data:[{label:'Relative amplitude across probe transect',points:path(110,u=>{const x=mix(-1,1,u);return [x,breakwaterWave(x,y,wave,phaseNow).amplitude];})}]};
 });

function plumePulse(source:number,spread:number,hours:number){
 const ctr=.26+hours*.14,sx=Math.sqrt(.09+spread*hours*.13),sy=Math.sqrt(.027+spread*hours*.075);
 const concentration=(x:number,y:number)=>source/(tau*sx*sy)*Math.exp(-.5*((x-ctr)**2/sx**2+y*y/sy**2));
 return {ctr,sx,sy,concentration};
}
add('River plume spreading',[
 P('Released freshwater tracer',0,135,1,72,'units'),P('Horizontal mixing',.04,.44,.01,.20),
 P('Elapsed time',0,10,.1,5,'h'),P('Transect station',0,2.65,.01,.98,'km')
],String.raw`C=\frac{M}{2\pi\sigma_x\sigma_y}\exp[-\tfrac12((x-ut)^2/\sigma_x^2+y^2/\sigma_y^2)]`,
 'Open the river gate to release a pulse, then move a transect across it. Horizontal mixing spreads the tracer and reduces its peak. The planar Gaussian integrates to the amount released over the full ocean plane. The lower section illustrates a shallow lens beneath the selected transect.',
 ([source,spread,hour,s],t)=>{
  const {ctr,sy,concentration}=plumePulse(source,spread,hour+t*.25),at=(x:number,y:number):Point=>[-.78+1.58*x/2.7,.18+.44*y];
  const C0=concentration(ctr,0),rows=22,cols=43;
  const raster=Array.from({length:rows*cols},(_,i)=>{
   const j=i%cols,k=Math.floor(i/cols),x=j*2.7/cols,y=-1+k*2/rows;
   return rect(...at(x,y),1.58/cols+.002,.88/rows+.002,tone(concentration(x,y)/120,[21,50,79],[83,207,201]));
  });
  const h={label:'transect station',parameter:3,at:at(s,.92),min:at(0,.92),max:at(2.65,.92)};
  const cut=(y:number):Point=>[y*.79,-.48];
  const lens=path(70,u=>{const y=mix(-1,1,u);return [cut(y)[0],-.48-.24*Math.min(1,concentration(s,y)/110)];});
  return {lines:[...raster,rect(-.89,-.28,.107,.92,sand),rect(-.89,.12,.107,.12,tide),
    L([at(s,-1),at(s,1)],gold,2),L([at(ctr,0),at(ctr,Math.min(1,sy))],mint),
    polygon([[cut(-1)[0],-.48],[cut(1)[0],-.48],...lens.slice().reverse()],'#397d91',mint)],
   dots:[D(...h.at,5,gold),D(...at(ctr,0),5,mint),mark(-.84,.83,'Surface tracer patch'),mark(-.80,-.38,'Fresh lens across transect',mint)],
   handles:[h],metrics:[M('Conserved tracer inventory',source),M('Peak concentration (scaled)',C0),M('Cross-plume standard deviation',sy,'km')],
   data:[{label:'Tracer across transect by cross-stream displacement (km)',points:path(100,u=>{const y=mix(-1,1,u);return [y,concentration(s,y)];})}]};
 });

function eddyCenters(t:number,crossing:number):Point[]{
 return [[-.59+.108*t,.20-.007*t],[.55-.076*t,(crossing?-.10:-.52)+.006*t]];
}
add('Mesoscale eddy tracking',[
 P('First observation day',0,10,1,6,'days'),P('Gap between maps',1,5,1,3,'days'),
 select('Eddy trajectories',['Separated tracks','Close approach'],1),select('Proposed target',['Positive eddy','Negative eddy'])
],String.raw`\eta(x,y)=A\sum_i s_i\exp[-\|\mathbf x-\mathbf c_i(t)\|^2/(2\sigma^2)]`,
 'Compare two synthetic sea-surface height maps and match the marked eddy. A nearest-position match can choose the wrong object when centers pass close together. Compare the proposed match with the hidden trajectory identity and with the signs of the two anomalies.',
 ([day,gap,crossing,choice])=>{
  const c0=eddyCenters(day,crossing),c1=eddyCenters(day+gap,crossing),
   at=(panel:number,x:number,y:number):Point=>[panel*.89-.45+x*.39,.14+y*.53];
  const difference=(x:number,y:number,centers:Point[])=>centers.reduce((s,[cx,cy],i)=>s+(i?-1:1)*Math.exp(-((x-cx)**2+(y-cy)**2)/.10),0);
  const raster=[c0,c1].flatMap((c,p)=>Array.from({length:27*27},(_,i)=>{
   const x=(i%27+.5)*2/27-1,y=(Math.floor(i/27)+.5)*2/27-1,v=difference(x,y,c);
   return rect(...at(p,x-1/27,y-1/27),.78/27+.001,1.06/27+.002,tone(Math.abs(v),[25,37,65],v>0?[67,206,198]:[175,113,216]));
  }));
  const d=c1.map(([x,y])=>Math.hypot(x-c0[0][0],y-c0[0][1])),near=d[0]<=d[1]?0:1;
  const h=rail('gap between maps',1,gap,1,5);
  return {lines:[...raster,L([at(0,...c0[0]),at(1,...c1[choice])],gold,2.1),
    ...(choice!==near?[L([at(0,...c0[0]),at(1,...c1[near])],steel,1.3)]:[]),track(h)],
   dots:[...c0.map((p,i)=>D(...at(0,...p),i?4:6,i?violet:mint)),
    ...c1.map((p,i)=>D(...at(1,...p),i===choice?6:4,i?violet:mint)),D(...h.at,5,gold),
    mark(-.83,.84,`Day ${day}`),mark(.08,.84,`Day ${day+gap}`),mark(-.79,-.55,'Gold · proposed track',gold)],
   handles:[h],metrics:[M('Proposed center displacement',d[choice]),['Identity check',choice?'Different synthetic eddy':'Same synthetic eddy'],
    ['Nearest-position choice',near?'Negative eddy':'Positive eddy'],['Match margin',Math.abs(d[0]-d[1])<.18?'Ambiguous positions':'Separated positions']],
   data:[{label:'True positive-eddy x coordinate by elapsed day',points:path(80,u=>[15*u,eddyCenters(15*u,crossing)[0][0]])},
    {label:'True negative-eddy x coordinate by elapsed day',points:path(80,u=>[15*u,eddyCenters(15*u,crossing)[1][0]])}]};
 });

const interpolate=(x:number,knots:Point[])=>{
 const last=knots.findIndex(([a])=>a>=x);
 if(last<=0)return knots[last===0?0:knots.length-1][1];
 const [a,b]=knots[last-1],[c,d]=knots[last];
 return mix(b,d,(x-a)/(c-a));
};
add('Argo profile interpolation',[
 P('Thermocline midpoint',150,470,5,305,'m'),P('Added cast sample depth',60,710,5,300,'m'),
 select('Sampling',['Coarse casts only','Coarse casts + added sample'],1),select('Overlay',['Estimated profile','Estimate with synthetic truth'],1)
],String.raw`\widehat T(z)=T_a+(T_b-T_a)(z-z_a)/(z_b-z_a)`,
 'Place one more sample inside a thin thermocline and compare a linear estimate with the synthetic profile. The reconstruction passes through every observed point and can miss the strong gradient between points. The error strip shows where another measurement might help.',
 ([mid,depth,extra,truth])=>{
  const reference:Point[]=[[0,25],[mid-55,23],[mid+45,8],[760,4]];
  const physical=(z:number)=>interpolate(z,reference);
  const grid=[0,120,500,760,...(extra?[depth]:[])].sort((a,b)=>a-b);
  const casts:Point[]=Array.from(new Set(grid)).map(z=>[z,physical(z)]);
  const approx=(z:number)=>interpolate(z,casts);
  const err=path(100,u=>{const z=u*760;return [z,approx(z)-physical(z)];});
  const at=(z:number,temp:number):Point=>[-.83+.94*temp/26,.66-z/760*1.26];
  const strip=(z:number,error:number):Point=>[.55+error*.029,at(z,0)[1]];
  const current=at(depth,physical(depth)),h={label:'added cast sample depth',parameter:1,at:[-.88,current[1]] as Point,min:[-.88,at(60,0)[1]] as Point,max:[-.88,at(710,0)[1]] as Point};
  return {lines:[rect(-.85,-.60,.98,1.26,dark),rect(.30,-.60,.51,1.26,deep),
    L([strip(0,0),strip(760,0)],steel),L(err.map(([z,e])=>strip(z,e)),violet,2.1),
    ...(truth?[L(reference.map(([z,tmp])=>at(z,tmp)),mint,2.4)]:[]),
    L(casts.map(([z,tmp])=>at(z,tmp)),cyan,2.7),L([[h.at[0],h.at[1]],current],gold,1.5),L([h.min,h.max],steel)],
   dots:[...casts.map(([z,tmp])=>D(...at(z,tmp),4,z===depth?gold:cyan)),D(...h.at,5,gold),
    mark(-.81,.85,'Profile and cast samples'),mark(.31,.85,'Signed error',violet)],
   handles:[h],metrics:[M('Truth at added cast',physical(depth),'°C'),M('Interpolated value there',approx(depth),'°C'),
    M('Maximum sampled profile error',Math.max(...err.map(p=>Math.abs(p[1]))),'°C')],
   data:[{label:'Interpolation error (°C) by depth (m)',points:err},{label:'Observed cast points (depth m, temperature °C)',points:casts}]};
 });

export function shelfSurge(wind:number,pressure:number,depth:number,lengthKm:number){
 const rho=1025,stress=1.225*.00165*wind*Math.abs(wind),h0=6;
 const weight=Math.abs(depth-h0)<1e-8?1/h0:Math.log(depth/h0)/(depth-h0);
 return {wind:stress*lengthKm*1000*weight/(rho*g),pressure:-pressure*100/(rho*g)};
}
add('Storm surge setup',[
 P('Onshore wind speed',-24,36,.5,22,'m/s'),P('Pressure anomaly',-65,15,1,-28,'hPa'),
 P('Outer shelf depth',10,75,1,27,'m'),P('Shelf width',10,120,1,64,'km')
],String.raw`\eta=\int_0^L\tau/(\rho_wgh)\,dx-\Delta p/(\rho_wg)`,
 'Place an onshore or offshore wind over a sloping shelf and change atmospheric pressure. The section shows the baseline and the combined water-level response. The component bars distinguish wind stress from the inverse-barometer contribution. This steady model omits tides, waves, and flooding.',
 ([wind,pressure,depth,width])=>{
  const result=shelfSurge(wind,pressure,depth,width),sum=result.wind+result.pressure;
  const at=(x:number,y:number):Point=>[-.86+x*.99,y];
  const bed=(x:number)=>-.54+x*.38*(depth/75+.43);
  const setup=(x:number)=>result.pressure+result.wind*Math.log(depth/mix(depth,6,x))/Math.log(depth/6);
  const level=(x:number)=>.09+.21*setup(x);
  const h=rail('onshore wind speed',0,wind,-24,36);
  const bars=[result.wind,result.pressure,sum],scale=.27/Math.max(...bars.map(Math.abs),.6);
  const surface=path(55,u=>at(u,level(u)));
  return {lines:[polygon([...surface,at(1,bed(1)),at(0,bed(0))],'#235f78'),
    polygon([at(0,bed(0)),at(1,bed(1)),at(1,-.63),at(0,-.63)],sand,amber),
    L([at(0,.09),at(1,.09)],white,1),L(surface,cyan,2.7),
    ...(Math.abs(wind)>1?arrow([-.58,.48],[-.58+Math.sign(wind)*.39,.48],gold):[]),
    L([[.54,-.61],[.54,.52]],steel),
    ...bars.map((v,i)=>L([[.54,.39-i*.30],[.54+v*scale,.39-i*.30]],[amber,violet,mint][i],9)),track(h)],
   dots:[D(...at(1,level(1)),5,gold),D(...h.at,5,gold),mark(-.84,.83,'Shallow shelf'),mark(.30,.83,'Water-level terms'),
    mark(.31,.49,'Wind',amber),mark(.31,.19,'Pressure',violet),mark(.31,-.11,'Sum',mint)],
   handles:[h],metrics:[M('Wind component',result.wind,'m'),M('Pressure component',result.pressure,'m'),M('Coastal surge',sum,'m')],
   data:[{label:'Total shelf setup (m) by distance (km)',points:path(80,u=>[u*width,setup(u)])}]};
 });

export function seagrassCurrent(free:number,density:number,patch:number,height:number){
 const shelter=.79*(1-Math.exp(-1.8*density*patch));
 return free*(1-shelter*Math.exp(-((Math.max(0,height-.30)/.24)**2)));
}
add('Sea grass exposure to currents',[
 P('Incoming current',.05,.85,.01,.36,'m/s'),P('Canopy drag density',0,2.4,.05,1.1),
 P('Distance into canopy',0,1,.01,.62),P('Meter height fraction',0,1,.01,.25)
],String.raw`u(z,x)=U[1-s(x)\exp(-\max(0,z-z_c)^2/\sigma^2)]`,
 'Move a current meter into a seagrass bed and then raise it above the leaves. The profiles compare the incoming speed with the sheltered current. The synthetic drag relation slows the lower water column as the meter moves deeper into the bed.',
 ([free,density,patch,height],time)=>{
  const at=(x:number,z:number):Point=>[-.85+x*.88,-.52+z*1.15];
  const profile=(z:number,u:number):Point=>[.18+u/.85*.62,at(0,z)[1]];
  const speed=(z:number)=>seagrassCurrent(free,density,patch,z);
  const probe=at(patch,height),h={label:'distance into the bed',parameter:2,at:probe,min:at(0,height),max:at(1,height)};
  const blades=Array.from({length:Math.round(density*9)},(_,i)=>{
   const x=.09+(i%13)*.069,z=.25+.05*Math.sin(i*4.6),bend=.07+.14*free+.02*Math.sin(time*2+i);
   return L(path(16,u=>at(x+bend*u*u,z*u)),i%4===0?mint:'#51a295',i%4===0?2:1.25);
  });
  return {lines:[rect(-.85,-.52,.91,1.15,dark),rect(-.85,-.61,.91,.09,sand),rect(.16,-.52,.65,1.15,deep),
    ...blades,...[.14,.5,.83].flatMap(z=>arrow(at(.04,z),at(.34,z),steel)),
    L([profile(0,free),profile(1,free)],violet,2),L(path(72,u=>profile(u,speed(u))),mint,2.6),
    L([at(patch,0),probe],gold,1.4),L([profile(height,0),profile(height,speed(height))],gold,1.4)],
   dots:[D(...probe,5,gold),D(...profile(height,speed(height)),5,gold),
    mark(-.83,.84,'Canopy section'),mark(.15,.84,'Speed profiles'),mark(.18,-.65,'Violet · incoming',violet)],
   handles:[h],metrics:[M('Speed at meter',speed(height),'m/s'),M('Speed reduction',100*(1-speed(height)/free),'%'),M('Near-bed speed',speed(0),'m/s')],
   data:[{label:'Sheltered current (m/s) by height fraction',points:path(100,u=>[u,speed(u)])}]};
 });

export function breakingDepth(height:number,index:number){return height/index;}
add('Breaking wave depth ratio',[
 P('Incident wave height',.45,3.5,.05,1.50,'m'),P('Breaker index',.45,.95,.01,.78),
 P('Beach slope',.018,.115,.001,.043),P('Incoming crest phase',0,1,.01,.30)
],String.raw`H_b/h_b=\gamma,\quad h_b=H/\gamma`,
 'Raise the incoming wave and find where its height reaches the selected fraction of local depth. The same boundary appears in the beach section and the height-to-depth profile. This model keeps wave height fixed up to the breaking point and uses a simple height cap afterward.',
 ([height,index,slope,phase],time)=>{
  const depth=breakingDepth(height,index),offshore=depth/slope,span=190,beach=(u:number)=>-.57+.47*u;
  const at=(u:number,y:number):Point=>[-.85+1.69*u,y];
  const uB=clamp(1-offshore/span,0,1);
  const h=rail('breaker index',1,index,.45,.95);
  const wave=path(160,u=>{
   const d=(1-u)*span*slope,cap=Math.min(height,index*d),wave=.12*Math.sin((u*8+phase-time*.4)*tau);
   return at(u,.02+wave*cap/3.5);
  });
  const ratios=path(150,u=>at(u,.43+.26*Math.min(1.25,height/Math.max(.01,(1-u)*span*slope))));
  return {lines:[polygon([at(0,-.60),at(1,-.60),at(1,beach(1)),at(0,beach(0))],sand,amber),
    polygon([...wave,at(1,beach(1)),at(0,beach(0))],tide,cyan),
    L([at(0,.43+index*.26),at(1,.43+index*.26)],steel,1.25),L(ratios,mint,2.15),
    L([at(uB,beach(uB)),at(uB,.43+index*.26)],gold,1.5),track(h)],
   dots:[D(...at(uB,.02),6,white),D(...at(uB,.43+index*.26),5,gold),D(...h.at,5,gold),
    mark(-.84,.86,'Height-to-depth ratio',mint),mark(-.83,.19,'Beach cross-section'),mark(.37,-.67,'Shore →',amber)],
   handles:[h],metrics:[M('Critical water depth',depth,'m'),M('Distance of crossing offshore',offshore,'m'),['Crossing status',offshore>span?'Seaward of the section':'Visible on the section']],
   data:[{label:'Capped wave height (m) by offshore distance (m)',points:path(120,u=>[span*u,Math.min(height,index*span*u*slope)])}]};
 });

export function coastalKelvin(depth:number,hemisphere:number,x:number,y:number,hour:number){
 const speed=Math.sqrt(g*depth),radius=speed/(7.292115e-5*1000);
 const center=(hemisphere?-1:1)*speed*hour*3.6;
 return {speed,radius,center,amplitude:Math.exp(-y/radius-.5*((x-center)/245)**2)};
}
add('Coastal Kelvin waves',[
 P('Effective water depth',5,70,1,24,'m'),select('Hemisphere',['Northern','Southern']),
 P('Elapsed time',0,13,.1,5.2,'h'),P('Cross-shore gauge distance',0,425,5,140,'km')
],String.raw`c=\sqrt{gH},\quad R_d=c/|f|,\quad \eta=\eta_0(x-ct)e^{-y/R_d}`,
 'Advance a pulse trapped against a straight coast. The pulse keeps the coast on its right in the Northern Hemisphere for this orientation. Switch hemispheres to reverse alongshore propagation and move the gauge farther offshore to measure its exponential decay.',
 ([depth,hemisphere,hour,probe],t)=>{
  const now=hour+t*.32,{speed,radius,center}=coastalKelvin(depth,hemisphere,0,0,now);
  const tx=(x:number)=>-.82+(x+1350)/2700*1.63,ty=(y:number)=>-.45+y/450*1.09,at=(x:number,y:number):Point=>[tx(x),ty(y)];
  const data=(x:number,y:number)=>coastalKelvin(depth,hemisphere,x,y,now).amplitude;
  const grid=Array.from({length:58*24},(_,i)=>{
   const j=i%58,k=Math.floor(i/58),x=-1350+j*2700/58,y=k*450/24;
   return rect(...at(x,y),1.63/58+.002,1.09/24+.002,tone(data(x,y),[15,38,71],[68,216,204]));
  });
  const h=rail('elapsed time',2,hour,0,13);
  const visible=clamp(center,-1350,1350);
  return {lines:[...grid,rect(-.82,-.59,1.63,.14,sand),L([at(-1350,0),at(1350,0)],amber,2.4),
   L([at(visible,0),at(visible,450)],white,1.1),
   ...arrow(at(-270,42),at(hemisphere?-490:-50,42),gold),track(h)],
   dots:[D(...at(visible,probe),5,gold),D(...at(visible,0),5,cyan),D(...h.at,5,gold),
    mark(-.81,.83,'Coastally trapped pulse'),mark(-.80,-.63,'Coast',amber)],
   handles:[{label:'cross-shore gauge',parameter:3,at:at(visible,probe),min:at(visible,0),max:at(visible,425)},h],
   metrics:[M('Phase speed',speed,'m/s'),M('Deformation radius',radius,'km'),M('Amplitude relative to coast',Math.exp(-probe/radius)),
    M('Alongshore pulse center',center,'km')],
   data:[{label:'Fraction of coastal amplitude by distance offshore (km)',points:path(80,u=>[450*u,Math.exp(-450*u/radius)])}]};
 });

export function offEquatorEkman(stress:number,latitude:number){
 const f=2*7.292115e-5*Math.sin(latitude*rad);
 return -stress/(1025*f);
}
add('Equatorial divergence',[
 P('Zonal wind stress',-.24,.24,.005,-.115,'N/m²'),P('Latitude of comparison bands',4,25,.5,10,'°'),
 P('Comparison band separation',500,3200,10,1700,'km'),select('Evidence',['Surface flow and section','Section with vertical budget'])
],String.raw`M_y=-\tau_x/(\rho f),\quad w=(M_N-M_S)/W`,
 'Reverse the zonal winds and compare the off-equator transport on both sides. Under westward winds, flow pulls away from the equator and deeper water replaces it. The band formula is evaluated away from the equator, where the Coriolis parameter is nonzero.',
 ([stress,latitude,width,show])=>{
  const north=offEquatorEkman(stress,latitude),south=offEquatorEkman(stress,-latitude),vertical=(north-south)/(width*1000);
  const d=.25*Math.tanh(north/5);
  const h=rail('zonal wind stress',0,stress,-.24,.24);
  const section:Point[][]=[
   [[-.72,-.23],[-.27,-.23],[-.06,-.01],[0,.15],[-.24,.23],[-.68,.23]],
   [[.72,-.23],[.27,-.23],[.06,-.01],[0,.15],[.24,.23],[.68,.23]]
  ];
  const ribbons=stress===0?[]:section.flatMap(p=>{
   const q=vertical>=0?p:p.slice().reverse();
   return [L(q,mint,2.2),...arrow(q[3],q[4],mint)];
  });
  return {lines:[rect(-.87,.41,1.72,.31,dark),rect(-.87,-.56,1.72,.84,deep),L([[-.81,.56],[.81,.56]],steel),
    ...(Math.abs(stress)>.002?arrow([-.24,.65],[-.24+stress*2.45,.65],amber):[]),
    ...(Math.abs(d)>.002?[...arrow([-.48,.55],[-.48-d,.55],cyan),...arrow([.49,.55],[.49+d,.55],cyan)]:[]),
    L([[-.84,.23],[.84,.23]],cyan,2),...ribbons,
    ...(show&&stress?[...arrow([0,-.37],[0,-.37+.19*Math.sign(vertical)],gold)]:[]),track(h)],
   dots:[D(...h.at,5,gold),mark(-.84,.86,'Transport on either side'),mark(-.82,.35,'Overturning section'),
    mark(-.86,-.65,'South'),mark(.55,-.65,'North')],
   handles:[h],metrics:[M('Northern band',north,'m²/s'),M('Southern band',south,'m²/s'),M('Vertical replacement (positive upward)',vertical*86400,'m/day')],
   data:[{label:'Meridional transport (m²/s) at sampled latitude',points:[[-latitude,south],[latitude,north]]}]};
 });

export function stericExpansion(thickness:number,warming:number,alpha:number){
 return thickness*(1/(1-alpha*warming)-1);
}
add('Steric sea-level rise',[
 P('Upper-layer warming',0,6,.1,3.1,'°C'),P('Warmed layer thickness',30,460,5,220,'m'),
 P('Deep-layer warming',0,3,.05,.60,'°C'),P('Thermal expansion coefficient',.8,3.4,.05,2.1,'10⁻⁴ /°C')
],String.raw`\rho'=\rho(1-\alpha\Delta T),\quad \Delta H=H(\rho/\rho'-1)`,
 'Warm the upper and deep layers in one of two equal-mass columns. The warm column takes up more space. Compare the two layer contributions in the height budget. Expansion is exaggerated in the drawing and the model uses one constant expansion coefficient.',
 ([warming,thick,deepWarm,alpha])=>{
  const upper=stericExpansion(thick,warming,alpha*1e-4),lower=stericExpansion(600-thick,deepWarm,alpha*1e-4),total=upper+lower;
  const divider=-.51+.95*(1-thick/600),gain=.34,deepY=divider+lower*gain,top=.44+total*gain;
  const h=rail('upper-layer warming',0,warming,0,6);
  return {lines:[rect(-.76,-.51,.33,divider+.51,deep,steel),rect(-.76,divider,.33,.44-divider,tide,cyan),
    rect(-.26,-.51,.33,deepY+.51,'#334171',violet),rect(-.26,deepY,.33,top-deepY,'#815768',coral),
    L([[-.80,.44],[.10,.44]],white,1),L([[.10,.44],[.10,top]],gold,2),
    L([[.34,-.51],[.34,-.51+upper*.77]],coral,10),L([[.54,-.51],[.54,-.51+lower*.77]],violet,10),
    L([[.76,-.51],[.76,-.51+total*.77]],mint,10),track(h)],
   dots:[D(...h.at,5,gold),D(.10,top,4,gold),mark(-.79,.84,'Baseline'),mark(-.25,.84,'Warmed'),mark(.27,.84,'Expansion budget'),
    mark(.29,-.65,'Upper',coral),mark(.48,-.65,'Deep',violet),mark(.68,-.65,'Total',mint)],
   handles:[h],metrics:[M('Upper-layer expansion',100*upper,'cm'),M('Deep-layer expansion',100*lower,'cm'),M('Steric height increase',100*total,'cm')],
   data:[{label:'Steric expansion budget (m) by layer index',points:[[1,upper],[2,lower],[3,total]]}]};
 });
