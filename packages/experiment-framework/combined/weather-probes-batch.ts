import {weather} from './water-air';
import {dryLapseRate,dryParcelState,radarBeamHeight,radarBeamWidth,radarMaxRange} from './field-process-geometry';
import {arrow,cyan,D,gold,L,lab,M,model,P,S,violet,white,type Point} from './tools';

const dim='#4d6386';
const sample=(n:number,fn:(f:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));

lab(weather,'Weather radar beam height',model([
 P('Probe slant range',10,280,1,125,'km'),P('Beam elevation angle',.5,4,.05,.75,'°'),
 P('Effective Earth radius factor',.8,1.8,.01,1.33),P('Target-layer altitude',0,18,.1,2.1,'km'),
 P('Radar antenna altitude',0,.7,.01,.2,'km')
],String.raw`h(s,\theta)=h_0+\sqrt{s^2+(kR)^2+2skR\sin\theta}-kR`,
 'Drag the range probe along the radar fan and compare the target layer with the beam’s lower edge, center and upper edge. The beam broadens and usually samples higher levels farther from the radar. The scene exaggerates height and uses a constant effective Earth radius and a 0.95° beamwidth. It shows geometric coverage over a smooth reference surface.',
 ([range,tilt,k,target,site])=>{
  const h=(s:number,offset=0)=>radarBeamHeight(s,tilt+offset,k,site);
  const size=radarBeamWidth/2,x=(r:number)=>-.79+1.58*r/radarMaxRange,y=(z:number)=>-.61+1.15*z/27;
  const center=sample(90,u=>[x(u*radarMaxRange),y(h(u*radarMaxRange))]);
  const limits=[-size,size].map(off=>sample(90,u=>[x(u*radarMaxRange),y(h(u*radarMaxRange,off))]));
  const l=h(range,-size),r=h(range,size),middle=h(range),probe:Point=[x(range),y(middle)];
  const layers=[0,5,10,15,20,25].map(z=>L([[x(0),y(z)],[x(radarMaxRange),y(z)]],dim,1));
  const inside=target>=l&&target<=r;
  const band=[...limits[0],...limits[1].slice().reverse()];
  return {lines:[...layers,{...L([...band,band[0]],cyan,1.5),fill:'#20496a'},L(center,cyan,2.4),
   L([[x(0),y(target)],[x(radarMaxRange),y(target)]],gold,2),
   L([[x(range),-.71],[x(range),y(r)]],white,1),
   L([[x(range)-.027,y(l)],[x(range)+.027,y(l)]],white,1),
   L([[x(range)-.027,y(r)],[x(range)+.027,y(r)]],white,1)],
   dots:[D(x(0),y(site),5,white,'Radar'),D(...probe,5,cyan),D(x(range),y(target),6,inside?gold:violet),
    D(-.74,.67,3,cyan,'Beam envelope'),D(.16,.67,3,gold,'Target altitude'),D(-.76,-.78,2,white,'Slant range →')],
   handles:[{label:'the beam range probe',parameter:0,at:[x(range),-.71],min:[x(10),-.71],max:[x(radarMaxRange),-.71]}],
   metrics:[M('Beam center altitude',middle,'km'),M('Vertical beam span',r-l,'km'),
    ['Target layer at probe',inside?'Inside envelope':target<l?'Below lower edge':'Above upper edge']],
   data:[S('Center height (km) by slant range (km)',radarMaxRange,s=>h(s)),
    S('Lower edge (km) by slant range (km)',radarMaxRange,s=>h(s,-size)),
    S('Upper edge (km) by slant range (km)',radarMaxRange,s=>h(s,size))]};
 }));

lab(weather,'Dry parcel buoyancy',model([
 P('Environmental lapse rate',2,15,.1,6.5,'K/km'),P('Initial parcel warmth excess',-8,12,.1,4,'K'),
 P('Lift parcel to altitude',0,4,.05,.50,'km')
],String.raw`T_p=T_0+\Delta T_0-\Gamma_d z,\qquad B=g(T_p-T_e)/T_e`,
 'Lift an unsaturated parcel and compare it with the surrounding air at the same level. The parcel always cools at the dry adiabatic rate in this model. If it becomes cooler than the environment it is negatively buoyant, even if it started warmer at the surface. The linear temperature profiles share the same pressure at each level and omit mixing and condensation.',
 ([lapse,excess,height])=>{
  const state=(z:number)=>dryParcelState(z,lapse,excess), at=state(height);
  const low=Math.min(state(4).environment,state(4).parcel)-3, high=Math.max(state(0).environment,state(0).parcel)+3;
  const x=(t:number)=>-.57+1.34*(t-low)/(high-low),y=(z:number)=>-.57+.99*z/4;
  const env=sample(64,f=>[x(state(4*f).environment),y(4*f)]),parcel=sample(64,f=>[x(state(4*f).parcel),y(4*f)]);
  const bx=-.76, altitude=y(height), positive=at.buoyancy>=0;
  const top:Point=[bx,altitude+.12*Math.tanh(at.buoyancy/.22)];
  const crossing=lapse===dryLapseRate?null:excess/(dryLapseRate-lapse);
  const neutral=crossing!==null&&crossing>=0&&crossing<=4;
  return {lines:[...Array.from({length:5},(_,i)=>L([[-.85,y(i)],[.77,y(i)]],dim,1)),
    L(env,cyan,2.8),L(parcel,gold,2.8),L([[x(at.environment),altitude],[x(at.parcel),altitude]],positive?gold:violet,4),
    L([[bx,y(0)],[bx,y(4)]],dim,1),...(Math.abs(at.buoyancy)>.02?arrow([bx,altitude],top,positive?gold:violet):[])],
   dots:[D(x(at.environment),altitude,4,cyan),D(x(at.parcel),altitude,6,gold),
    ...(neutral?[D(x(state(crossing).parcel),y(crossing),4,white,'Neutral level')]:[]),
    D(-.76,.62,3,cyan,'Environment'),D(.05,.62,3,gold,'Dry parcel'),D(-.51,-.73,3,white,'Temperature →')],
   handles:[{label:'the parcel height',parameter:2,at:[bx,altitude],min:[bx,y(0)],max:[bx,y(4)]}],
   metrics:[M('Buoyant acceleration',at.buoyancy,'m/s²'),M('Parcel minus environment',at.parcel-at.environment,'K'),
    ['Dry displacement tendency',lapse<dryLapseRate?'Restoring':lapse>dryLapseRate?'Destabilizing':'Neutral']],
   data:[S('Environmental temperature (K) by height (km)',4,z=>state(z).environment),
    S('Parcel temperature (K) by height (km)',4,z=>state(z).parcel),
    S('Buoyancy (m/s²) by height (km)',4,z=>state(z).buoyancy)]};
 }));
