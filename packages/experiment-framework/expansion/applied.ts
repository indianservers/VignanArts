import {D,L,M,P,arrow,cyan,gold,model,rad,select,violet,white,type Point,type Model,type XYZ} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionApplied:ExpansionLab[]=[];
const add=(studioId:number,name:string,category:string,objective:string,definition:Model,spatial=false)=>{
 expansionApplied.push({studioId,name,category,objective,model:definition,spatial});
};
const slate='#22374b',dim='#607b98',mint='#72dfba',coral='#f7a18e',tau=2*Math.PI;
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const path=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(p:Point[],fill:string,color=fill)=>({...L([...p,p[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const label=(x:number,y:number,s:string,color=white)=>D(x,y,1,color,s);
const rail=(label:string,parameter:number,value:number,min:number,max:number,y=-.79)=>({
 label,parameter,at:[-.78+1.56*(value-min)/(max-min),y] as Point,min:[-.78,y] as Point,max:[.78,y] as Point
});
const guide=(h:ReturnType<typeof rail>)=>L([h.min,h.max],dim,1.25);

export function remoteCenter(angle:number,insertion:number,mode:number){
 const direction:XYZ=[Math.sin(angle*rad),Math.cos(angle*rad),0];
 const pivot:XYZ=mode?[.14,.08,0]:[0,0,0];
 const at=(d:number):XYZ=>[pivot[0]+d*direction[0],pivot[1]+d*direction[1],0];
 const offset=Math.abs(pivot[0]*direction[1]-pivot[1]*direction[0]);
 return {pivot,at,offset,tip:at(-insertion)};
}
add(16,'Remote center of motion','Mechanism geometry','Pivot the tool and compare the aperture error with centered and displaced guides.',model([
 P('Tool pitch',-58,58,1,25,'°'),P('Tool insertion',.15,.73,.01,.46),select('Guide axis',['Center at aperture','Displaced center'],0)
],String.raw`d_\perp=|(a-p)\times\widehat u|`,
 'Rotate a tool while its two guides stay on concentric arcuate tracks. The aligned center keeps the tool axis through the same aperture as pitch and insertion change. Offset the guides and compare the closest approach to the aperture. This is ideal kinematic geometry.',
 ([angle,insertion,mode])=>{
  const g=remoteCenter(angle,insertion,mode),at=([x,y]:XYZ):Point=>[-.12+x*.87,.07+y*.83];
  const arc=(r:number)=>path(72,u=>at([g.pivot[0]+r*Math.sin((u-.5)*2.17),g.pivot[1]+r*Math.cos((u-.5)*2.17),0]));
  const h=rail('tool pitch',0,angle,-58,58);
  return {lines:[L(arc(.40),violet,3),L(arc(.69),cyan,3),L([at(g.tip),at(g.at(.91))],gold,4),
    L([[-.84,.07],[-.23,.07]],dim,3),L([[-.01,.07],[.82,.07]],dim,3),guide(h)],
   dots:[D(...at([0,0,0]),5,mint),D(...at(g.at(.40)),6,violet),D(...at(g.at(.69)),6,cyan),D(...at(g.tip),5,gold),
    D(...h.at,5,gold),label(-.83,.87,'Concentric guides'),label(.23,-.11,'Fixed aperture',mint)],
   handles:[h],metrics:[M('Distance from aperture to axis',g.offset),M('Inserted distance',insertion)],
   data:[{label:'Aperture error by pitch angle',points:path(80,u=>[-58+116*u,remoteCenter(-58+116*u,insertion,mode).offset])}]};
 }),true);

export function casterYaw(initial:number,distance:number,trail:number){
 return 2*Math.atan(Math.tan(initial*rad/2)*Math.exp(-distance/trail));
}
add(16,'Caster trail self-alignment','Mobile robot kinematics','Tow a swivel wheel and compare the pivot and wheel paths as trail changes.',model([
 P('Initial swivel angle',-158,158,1,104,'°'),P('Caster trail',.15,.71,.01,.37,'m'),P('Towing distance',0,3,.02,1.08,'m')
],String.raw`d\theta/ds=-\sin\theta/\ell,\quad \tan(\theta/2)=\tan(\theta_0/2)e^{-s/\ell}`,
 'Tow a caster pivot along a straight line. The wheel contact follows behind it and swivels until both move in the same direction. Shorter trail reduces the alignment distance in this no-side-slip model. The contact trace records the transient motion.',
 ([start,trail,distance])=>{
  const contact=(x:number):Point=>{const a=casterYaw(start,x,trail);return [x-trail*Math.cos(a),-trail*Math.sin(a)];};
  const project=([x,y]:Point):Point=>[-.66+x*.43,.30+y*.71];
  const a=casterYaw(start,distance,trail),p=contact(distance),q:Point=[distance,0],t=.14,c=project(p);
  const h=rail('towing distance',2,distance,0,3);
  const graph=path(100,u=>[-.68+1.34*u,-.44+.20*casterYaw(start,3*u,trail)/Math.PI]);
  return {lines:[rect(-.88,-.21,1.75,1.00,slate),L([project([0,0]),project([3,0])],dim,2),
    L(path(100,u=>project(contact(u*3))),mint,2.45),L([project(q),c],gold,3.4),
    L([project([p[0]-t*Math.cos(a),p[1]-t*Math.sin(a)]),project([p[0]+t*Math.cos(a),p[1]+t*Math.sin(a)])],cyan,7),
    L([[-.68,-.44],[.66,-.44]],dim),L(graph,violet,2.5),guide(h)],
   dots:[D(...project(q),6,gold),D(...c,4,cyan),D(...h.at,5,gold),label(-.83,.86,'Pivot and swivel wheel'),label(-.72,-.29,'Swivel-angle decay',violet)],
   handles:[h],metrics:[M('Swivel angle',a/rad,'°'),M('Remaining half-angle ratio',Math.exp(-distance/trail))],
   data:[{label:'Heading angle (deg) by towing distance (m)',points:path(100,u=>[u*3,casterYaw(start,u*3,trail)/rad])}]};
 }));

const random=(i:number)=>{const u=Math.sin(i*127.17+.61)*43758.5453;return u-Math.floor(u);};
const response=(x:number)=>.27+.41*x;
export function conformalStudy(coverage:number,noise:number,shift:number,seed:number){
 const residuals=Array.from({length:39},(_,i)=>Math.abs(noise*(2*random(seed*101+i)-1)));
 const rank=Math.ceil(40*coverage/100),q=residuals.slice().sort((a,b)=>a-b)[rank-1];
 const hold=Array.from({length:34},(_,i)=>{
  const x=(i+.5)/34,y=response(x)+noise*(2*random(seed*101+71+i)-1)+shift*(x+.18);
  return {x,y,inside:Math.abs(y-response(x))<=q};
 });
 return {rank,q,hold,residuals};
}
add(17,'Split conformal prediction intervals','Uncertainty and evaluation','Adjust the coverage target, locate the chosen residual, and test the frozen interval on shifted data.',model([
 P('Coverage target',60,95,1,84,'%'),P('Calibration noise amplitude',.055,.26,.005,.15),
 P('Holdout response shift',-.30,.30,.01,.03),P('Synthetic sample seed',1,16,1,5)
],String.raw`k=\lceil(n+1)(1-\alpha)\rceil,\quad C(x)=[\hat f(x)-r_{(k)},\hat f(x)+r_{(k)}]`,
 'Choose a target coverage and locate the corresponding ranked calibration residual. It sets the width of the band around a frozen predictor. Shift the holdout data and watch coverage change even though the calibrated band stays fixed. The standard marginal guarantee assumes exchangeability.',
 ([coverage,noise,shift,seed])=>{
  const {rank,q,hold,residuals}=conformalStudy(coverage,noise,shift,seed),at=(x:number,y:number):Point=>[-.85+1.18*x,-.14+(y-.41)*.86];
  const h=rail('coverage target',0,coverage,60,95);
  const ordered=residuals.slice().sort((a,b)=>a-b);
  return {lines:[rect(-.88,-.63,1.22,1.35,slate),
    polygon([at(0,response(0)-q),at(1,response(1)-q),at(1,response(1)+q),at(0,response(0)+q)],'#335f6a',mint),
    L([at(0,response(0)),at(1,response(1))],mint,2),
    ...ordered.map((v,i)=>L([[.42+i*.011,-.52],[.42+i*.011,-.52+v/.26*1.1]],i===rank-1?gold:dim,i===rank-1?3:1)),guide(h)],
   dots:[...hold.map(p=>D(...at(p.x,p.y),3,p.inside?cyan:coral)),D(...h.at,5,gold),
    label(-.84,.85,'Frozen interval and holdout'),label(.39,.84,'Ranked residuals'),label(.39,-.63,'Gold · chosen rank',gold)],
   handles:[h],metrics:[M('Chosen order statistic',rank),M('Interval half width',q),M('Holdout coverage',hold.filter(p=>p.inside).length/hold.length*100,'%')],
   data:[{label:'Calibration residual by sorted rank',points:ordered.map((v,i)=>[i+1,v])},{label:'Holdout inclusion (1 included)',points:hold.map(p=>[p.x,Number(p.inside)])}]};
 }));

export function selectiveStudy(threshold:number,corruption:number,seed:number){
 const examples=Array.from({length:74},(_,i)=>{
  const trueConfidence=.49+.50*random(i+seed*147),correct=random(i+407+seed*249)<trueConfidence;
  const observed=correct?trueConfidence:mix(trueConfidence,.97,corruption);
  return {observed,correct};
 });
 const measure=(limit:number)=>{
  const kept=examples.filter(p=>p.observed>=limit);
  return {coverage:kept.length/examples.length,risk:kept.length?kept.filter(p=>!p.correct).length/kept.length:0,count:kept.length};
 };
 return {examples,measure,active:measure(threshold)};
}
add(17,'Selective prediction risk and coverage','Uncertainty and evaluation','Sweep an abstention threshold and compare retained coverage with error among retained cases.',model([
 P('Keep predictions above',.50,.99,.01,.74),P('Overconfidence among mistakes',0,1,.01,.10),P('Synthetic cohort seed',1,20,1,7)
],String.raw`\mathrm{coverage}=n_{\rm kept}/n,\quad \mathrm{risk}=n_{\rm wrong,kept}/n_{\rm kept}`,
 'Raise the confidence threshold to abstain on more cases. Compare the share retained with error measured only on those predictions. Introduce confidently wrong scores and see how abstaining can fail to reduce risk. A threshold that keeps no cases has no observed risk.',
 ([threshold,corruption,seed])=>{
  const {examples,measure,active}=selectiveStudy(threshold,corruption,seed),h=rail('confidence threshold',0,threshold,.50,.99);
  const xp=(confidence:number)=>-.81+(confidence-.49)*3.05;
  const chart=(c:number,r:number):Point=>[-.81+c*1.55,-.54+r*.63];
  const evaluated=Array.from({length:91},(_,i)=>measure(.50+.49*i/90)).filter(r=>r.count>0);
  const curve=evaluated.map(r=>chart(r.coverage,r.risk));
  return {lines:[rect(-.87,.03,1.73,.66,slate),L([[xp(threshold),.08],[xp(threshold),.68]],gold,2),
    L([[-.81,-.54],[.74,-.54]],dim),L([[-.81,-.54],[-.81,.02]],dim),L(curve,cyan,2.65),guide(h)],
   dots:[...examples.map((e,i)=>D(xp(e.observed),.12+(i%10)*.049,2.6,e.correct?mint:coral)),
    ...(active.count?[D(...chart(active.coverage,active.risk),6,gold)]:[]),D(...h.at,5,gold),
    label(-.83,.86,'Confidence strip · coral errors'),label(-.83,.01,'Error among kept cases'),label(.29,-.64,'Coverage →')],
   handles:[h],metrics:[M('Coverage',active.coverage*100,'%'),M('Predictions retained',active.count),
    ['Risk among retained',active.count?M('',active.risk*100,'%')[1]:'No retained cases']],
   data:[{label:'Risk versus coverage',points:evaluated.map(r=>[r.coverage,r.risk])}]};
 }));

export function internalCriticalSlope(latitude:number,stratification:number,gradient:number){
 const frequency=tau/(12.42*3600),f=1.4584e-4*Math.sin(latitude*rad),n=stratification*.001;
 const travels=frequency>Math.abs(f)&&frequency<n;
 const ray=travels?Math.sqrt((frequency**2-f**2)/(n*n-frequency**2)):0;
 const bottom=gradient*.01,bed=(x:number)=>.22-bottom*x,launch=.44,end=ray>=bottom?1:0;
 const beam:[Point,Point]=[[launch,bed(launch)],[end,bed(launch)-ray*Math.abs(end-launch)]];
 return {travels,ray,bottom,bed,beam,ratio:ray>1e-10?bottom/ray:0};
}
add(18,'Internal tide critical slope','Waves and stratification','Tilt the shelf and compare its slope with the internal-wave ray.',model([
 P('Latitude',0,82,1,44,'°'),P('Buoyancy frequency',.8,5,.05,2.35,'10⁻³ rad/s'),
 P('Bottom grade',0,17,.1,6.9,'%')
],String.raw`s_{\rm ray}=\sqrt{(\omega^2-f^2)/(N^2-\omega^2)}`,
 'Adjust the shelf grade until it matches the ray slope of an ideal semidiurnal internal tide. Latitude changes the inertial frequency and can shut off propagation in this model. The section compares directions and uses vertical exaggeration.',
 ([lat,n,grade])=>{
  const s=internalCriticalSlope(lat,n,grade),at=(x:number,y:number):Point=>[-.84+1.67*x,.57-y*4.0],h=rail('bottom grade',2,grade,0,17);
  const {bed,beam}=s;
  return {lines:[rect(-.88,-.61,1.76,1.30,slate),...Array.from({length:8},(_,i)=>L([at(0,.023*i),at(1,.023*i)],dim,.7)),
    polygon([at(0,bed(0)),at(1,bed(1)),[.83,-.61],[-.84,-.61]],'#73594f',coral),
    ...(s.travels?[L(beam.map(([x,y])=>at(x,y-.003)),mint,3)]:[]),guide(h)],
   dots:[D(...at(...beam[0]),5,gold),D(...h.at,5,gold),label(-.83,.85,'Shelf slope and internal-tide beam'),
    label(.22,-.64,s.travels?'Mint · wave slope':'No propagating ray',mint)],
   handles:[h],metrics:[M('Bottom grade',grade,'%'),M('Wave-ray grade',s.ray*100,'%'),
    ['Regime',!s.travels?'Evanescent':Math.abs(s.ratio-1)<.05?'Near critical':s.ratio<1?'Subcritical':'Supercritical']],
   data:[{label:'Bed and beam grades (percent) by index',points:[[0,grade],[1,100*s.ray]]}]};
 }),true);

export function saltFingerRegime(warm:number,salt:number,ratio:number){
 const thermal=.20*warm,haline=.78*salt,densityRatio=thermal/haline,stable=thermal>haline;
 return {thermal,haline,densityRatio,stable,fingers:stable&&densityRatio<1/ratio};
}
add(18,'Salt fingering stability','Ocean mixing','Change the warm and salty layer contrasts and compare heat and salt diffusion lengths.',model([
 P('Upper water temperature surplus',.5,12,.1,5.3,'°C'),P('Upper water salinity surplus',.08,2,.01,.91,'PSU'),
 P('Salt-to-heat diffusivity ratio',.01,.22,.01,.07),P('Diffusion time marker',0,1,.01,.49)
],String.raw`R_\rho=\alpha\Delta T/(\beta\Delta S),\quad 1<R_\rho<1/\tau_d`,
 'Put warmer, saltier water above cooler, fresher water. Heat can diffuse out of a descending parcel faster than salt, letting the parcel stay dense. Compare the two diffusion lengths and the idealized stability window. The finger drawing indicates the instability regime; it is a schematic.',
 ([warm,salt,ratio,time])=>{
  const s=saltFingerRegime(warm,salt,ratio),h=rail('diffusion time',3,time,0,1);
  const heat=.23*Math.sqrt(time),ion=heat*Math.sqrt(ratio),size=Math.min(.31,.14+time*.14);
  const bars=[[.69,heat,coral],[.37,ion,mint]] as const;
  const finger=(x:number,d:number)=>path(35,u=>[x+.013*Math.sin(u*tau),.17-u*d]);
  return {lines:[rect(-.86,.17,1.03,.49,'#6e4d5f'),rect(-.86,-.54,1.03,.71,'#284c69'),L([[-.86,.17],[.17,.17]],white,1.05),
    ...(s.fingers?Array.from({length:11},(_,i)=>L(finger(-.80+i*.089,size*(.72+.26*Math.cos(i*2))),mint,3)):[]),
    ...bars.map(([y,x,color])=>L([[.34,y-.20],[.34+x*1.87,y-.20]],color,5)),guide(h)],
   dots:[D(...h.at,5,gold),label(-.83,.84,'Warm, salty upper layer'),label(.33,.67,'Heat spread',coral),
    label(.33,.36,'Salt spread',mint),label(-.83,-.64,'Cool, fresh lower layer')],
   handles:[h],metrics:[M('Density ratio',s.densityRatio),M('Thermal buoyancy equivalent',s.thermal),
    ['Idealized regime',s.fingers?'Salt fingering':s.stable?'Stable to fingers':'Density overturning']],
   data:[{label:'Heat and salt diffusion lengths by index',points:[[0,heat],[1,ion]]}]};
 }));

export function capillaryRise(gap:number,angle:number){
 return 1000*(2*.072*Math.cos(angle*rad)/(998*9.81*(gap/1000)));
}
add(19,'Facade joint capillary break','Building envelope physics','Compare how far water rises in an intact seam and a widened break.',model([
 P('Narrow seam width',.15,2.4,.01,.46,'mm'),P('Widened cavity width',2.5,18,.1,6.5,'mm'),
 P('Contact angle',15,122,1,42,'°'),P('Height of outlet lip',2,22,.25,10,'mm')
],String.raw`h=2\gamma\cos\theta/(\rho g b)`,
 'Drag the seam width and compare static capillary heights for two water-fed vertical gaps. A wider gap raises water less when the surfaces wet, and a contact angle above 90° depresses the meniscus. The outlet line is an illustrative check, omitting wind pressure and drainage.',
 ([gap,broken,angle,lip])=>{
  const heights=[capillaryRise(gap,angle),capillaryRise(broken,angle)],max=Math.max(35,...heights.map(Math.abs)),h=rail('narrow seam width',0,gap,.15,2.4);
  const at=(x:number,y:number):Point=>[x,-.14+y*.70/max];
  return {lines:[rect(-.83,-.57,1.66,.41,'#294864'),
    ...heights.flatMap((v,i)=>{
     const c=i?.43:-.44,width=i?.15+.14*(broken-2.5)/15.5:.055+.10*(gap-.15)/2.25;
     const middle=at(c,v);
     return [rect(c-.26,-.40,.26-width/2,1.05,'#535e76'),rect(c+width/2,-.40,.26-width/2,1.05,'#535e76'),
      L([[c-width*.5,middle[1]],[c+width*.5,middle[1]]],cyan,3),
      ...(v>=0?[rect(c-width*.49,-.14,width*.98,v*.70/max,'#39758b')]:[]),
      L([at(c-.27,lip),at(c+.27,lip)],gold,1.8)];
    }),guide(h)],
   dots:[D(...h.at,5,gold),label(-.78,.86,'Narrow seam'),label(.12,.86,'Widened break'),label(-.77,-.64,'Gold · outlet lip',gold)],
   handles:[h],metrics:[M('Narrow-seam head',heights[0],'mm'),M('Widened-gap head',heights[1],'mm'),
    ['Widened gap reaches lip',heights[1]>=lip?'Yes':'No']],
   data:[{label:'Capillary head (mm) by gap index',points:heights.map((v,i)=>[i,v])}]};
 }));

export function diaphragmResponse(stiffnessRatio:number,loadX:number,load:number){
 const k1=19,k2=19*stiffnessRatio,a=-2.8,b=2.8,center=(k1*a+k2*b)/(k1+k2);
 const rotation=load*(loadX-center)/(k1*(a-center)**2+k2*(b-center)**2);
 const translation=load/(k1+k2),wallA=k1*(translation+rotation*(a-center)),wallB=k2*(translation+rotation*(b-center));
 return {center,translation,rotation,wallA,wallB};
}
add(19,'Diaphragm torsion from eccentric loading','Structural form and response','Move the applied force to the center of rigidity and observe twist vanish.',model([
 P('Right-to-left wall stiffness ratio',.25,4,.05,2.35),P('Horizontal load location',-3,3,.02,-.66,'m'),
 P('Nominal lateral force',0,60,1,36,'kN')
],String.raw`x_R=\frac{\sum k_i x_i}{\sum k_i},\quad \theta=\frac{F(x_F-x_R)}{\sum k_i(x_i-x_R)^2}`,
 'Slide the load across a rigid floor supported by two wall lines. The center of rigidity shifts toward the stiffer wall. When the load passes through that center the idealized floor translates without twisting. Displacement is exaggerated for display.',
 ([ratio,x,force])=>{
  const s=diaphragmResponse(ratio,x,force),at=(x:number,y:number):Point=>[x*.205,y-.02];
  const plate:Point[]=[[-3,-.38],[3,-.38],[3,.37],[-3,.37]],displace=(a:number)=>s.translation+s.rotation*(a-s.center);
  const scale=Math.min(.17,.38/Math.max(.01,Math.abs(displace(-3)),Math.abs(displace(3))));
  const delta=(a:number)=>scale*displace(a);
  const h=rail('horizontal load location',1,x,-3,3);
  return {lines:[polygon(plate.map(([x,y])=>at(x,y)),slate,dim),
    polygon(plate.map(([x,y])=>at(x,y+delta(x))),'#2b535c',mint),
    L([at(-2.8,-.49),at(-2.8,.52)],cyan,3),L([at(2.8,-.49),at(2.8,.52)],violet,3),
    ...(force?[...arrow(at(x,.71),at(x,.40),gold)]:[]),guide(h)],
   dots:[D(...at(s.center,.03),6,coral),D(...at(x,.40),5,gold),D(...h.at,5,gold),
    label(-.81,.85,'Rigid diaphragm plan'),label(-.75,-.63,'Coral · rigidity center',coral)],
   handles:[h],metrics:[M('Center of rigidity',s.center,'m'),M('Rotation',s.rotation,'rad'),
    M('Left wall reaction',s.wallA,'kN'),M('Right wall reaction',s.wallB,'kN')],
   data:[{label:'Wall reaction (kN) by wall coordinate (m)',points:[[-2.8,s.wallA],[2.8,s.wallB]]}]};
 }));
