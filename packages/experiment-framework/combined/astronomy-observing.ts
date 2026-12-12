import {cosmic} from './space-earth-life';
import {D, L, M, P, S, arrow, cyan, gold, green, lab, model, pink, rad, select, violet, white, type Point} from './tools';

const tau = 2 * Math.PI;
const muted = '#4f5c7f';
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const sample = (count: number, at: (u: number) => Point) =>
 Array.from({length:count + 1}, (_, i) => at(i / count));
const offset = ([x, y]: Point, dx: number, dy: number): Point => [x + dx, y + dy];
const circle = (x: number, y: number, r: number, squash = 1) =>
 sample(72, u => [x + r * Math.cos(tau*u), y + squash*r * Math.sin(tau*u)]);
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

add('Three-body slingshot', [
 P('Planetocentric approach speed', 4, 24, .25, 12, 'km/s'),
 P('Periapsis distance from Jupiter center', 1.15, 6, .05, 1.8, 'Jupiter radii'),
 P('Planet motion direction', 0, 360, 1, 190, '°')
], String.raw`e=1+r_p v_\infty^2/GM,\quad \delta=2\arcsin(1/e),\quad \mathbf v_{\odot}=\mathbf v_p+\mathbf v_\infty`,
 'Fly past Jupiter without firing a thruster. In the planet frame, both ends of the hyperbola have the same speed. The vector diagram adds Jupiter’s motion to those two velocities. Rotate that motion to see how the same bend can either raise or lower heliocentric energy. The flyby uses patched conics and ignores Jupiter’s recoil.',
 ([speed, distance, angle], time) => {
  const mu = 126686534, rp = distance * 71492, semiaxis = mu / speed**2;
  const e = 1 + rp / semiaxis, transverse = Math.sqrt(e*e - 1);
  const delta = 2 * Math.asin(1/e), vx = speed / e, vy = speed * transverse / e;
  const planetX = 13.06 * Math.cos(angle*rad), planetY = 13.06 * Math.sin(angle*rad);
  const incoming = Math.hypot(planetX+vx, planetY+vy), outgoing = Math.hypot(planetX-vx, planetY+vy);
  const hMax = Math.acosh((3.6 + e)/(e - 1));
  const xAt = (h: number) => (e - Math.cosh(h)) / (e-1);
  const yAt = (h: number) => transverse * Math.sinh(h) / (e-1);
  const pathScale = .33 / Math.max(4.6, Math.abs(yAt(hMax)));
  const path = (h: number): Point => [-.47 + xAt(h)*pathScale, .02 + yAt(h)*pathScale];
  const h = (2*(time*.2 % 1)-1)*hMax;
  const center: Point = [.38, -.02], scale = .36 / (speed + 13.06);
  const tip = offset(center, planetX * scale, planetY * scale);
  const inTip = offset(tip, vx * scale, vy * scale);
  const outTip = offset(tip, -vx * scale, vy * scale);
  return {lines:[L(sample(110,u=>path((2*u-1)*hMax)), gold, 3),
   {...L(circle(-.47,.02,pathScale/distance),gold,2),fill:'#785732'},
   ...arrow(center,tip,white),...arrow(tip,inTip,cyan),...arrow(tip,outTip,pink),
   L([center,inTip],cyan,1),L([center,outTip],pink,1)],
   dots:[D(-.47,.02,3,gold,'Jupiter'),D(...path(h),5,white),
    D(...inTip,4,cyan),D(...outTip,4,pink),D(-.74,-.55,2,gold,'Jupiter frame'),
    D(.03,-.55,2,white,'Sun frame'),D(.03,-.69,2,cyan,'Inbound'),D(.46,-.69,2,pink,'Outbound')],
   metrics:[M('Planet-frame speed at infinity',speed,'km/s'),M('Turn',delta/rad,'°'),
    M('Sun-frame speed inbound',incoming,'km/s'),M('Sun-frame speed outbound',outgoing,'km/s'),
    M('Change in heliocentric specific energy',.5*(outgoing**2-incoming**2),'km²/s²')],
   data:[S('Specific energy change (km²/s²) vs planet motion direction (deg)',360,a=>-2*13.06*vx*Math.cos(a*rad))]};
 });

add('Distance modulus', [
 P('Absolute magnitude of standard candle', -7, 4, .1, -2, 'mag'),
 P('Observed apparent magnitude', 5, 23, .1, 14, 'mag'),
 P('Foreground extinction', 0, 4, .1, .7, 'mag'),
 P('Trial log₁₀ distance in parsecs', 0, 7, .01, 3.4)
], String.raw`m=M+5\log_{10}(d/10\,{\rm pc})+A`,
 'Drag the gold marker on the distance ruler until the simulated aperture matches the observed one. Apparent magnitude increases as a source gets fainter. Account for dust using the extinction slider before inferring distance. The aperture sizes compress the flux ratio so both remain visible.',
 ([absolute, observed, extinction, logDistance]) => {
  const predicted = absolute + 5*(logDistance-1) + extinction;
  const modulus = observed - extinction - absolute;
  const trueLog = 1 + modulus/5;
  const mismatch = predicted-observed;
  const factor = 10**(-.4*mismatch);
  const rings = (x: number) => [L(circle(x,.28,.15),muted),L(circle(x,.28,.19),muted)];
  const trueMark = -.77 + 1.54*clamp(trueLog,0,7)/7;
  const trialMark = -.77 + 1.54*logDistance/7;
  return {lines:[...rings(-.46),...rings(.46),
   L([[-.77,-.34],[.77,-.34]],white,2),...Array.from({length:8},(_,i)=>{
    const x = -.77 + i*1.54/7; return L([[x,-.29],[x,-.4]],muted);
   }), L([[trueMark,-.43],[trueMark,-.57]],cyan,3),L([[trialMark,-.23],[trialMark,-.35]],gold,3)],
   dots:[D(-.46,.28,13,cyan),D(.46,.28,clamp(13-2.8*mismatch,2,28),gold),
    D(-.69,.56,2,cyan,'Observation'),D(.23,.56,2,gold,'Trial aperture'),
    D(trialMark,-.23,6,gold), D(-.72,-.68,2,white,'Log distance (pc)'),D(-.77,-.5,2,muted,'0'),D(.77,-.5,2,muted,'7')],
   handles:[{label:'the trial distance marker',at:[trialMark,-.23],parameter:3,min:[-.77,-.23],max:[.77,-.23]}],
   metrics:[M('Extinction-corrected modulus',modulus,'mag'),M('Inferred distance',10**trueLog,'pc'),
    M('Predicted apparent magnitude',predicted,'mag'),M('Trial / observed flux',factor,'×')],
   data:[S('Predicted magnitude vs log distance in parsecs',7,x=>absolute+5*(x-1)+extinction)]};
 });

type Star = {x:number;y:number;vx:number;vy:number;galaxy:number};

add('Galaxy merger flyby', [
 P('Center-to-center impact parameter', .5, 2, .05, .72, 'disk units'),
 P('Companion / primary mass', .15, 1, .05, .7),
 P('Flyby speed', .65, 1.6, .05, .85, 'model speed'),
 select('Companion disk spin', ['Prograde','Retrograde']),
 P('Time from closest approach', -4, 4, .05, 2.1, 'model time')
], String.raw`\ddot{\mathbf r}=\mathbf g_{\rm host}(\mathbf r)+\mathbf g_{\rm comp}(\mathbf r)-\mathbf g_{\rm comp}(\mathbf R_{\rm host})`,
 'Compare how a passing galaxy pulls on the near and far sides of a disk. Stars move under softened gravity. Subtracting the companion’s pull on the whole disk isolates the differential tide while the two centers follow straight tracks. Prograde and retrograde disks spin in opposite senses relative to the encounter. The model omits self-gravity, gas and coalescence.',
 ([separation, ratio, velocity, spin, epoch]) => {
  const softening = .17;
  const center = (t:number, second:number):Point => {
   const fraction = second ? 1/(1+ratio) : -ratio/(1+ratio);
   return [fraction*velocity*t, fraction*separation];
  };
  const stars: Star[] = [];
  for (let galaxy=0;galaxy<2;galaxy++) {
   const [cx,cy] = center(-4, galaxy);
   const mass = galaxy ? ratio : 1;
   const direction = galaxy && spin ? 1 : -1;
   for (let ring=0;ring<5;ring++) {
    const r = (.19 + ring*.125)*(galaxy ? .85 : 1);
    const tangential = Math.sqrt(mass*r*r/(r*r+softening**2)**1.5);
    for (let sector=0;sector<18;sector++) {
     const angle = (sector+.27*ring+.11*Math.sin(sector*6.4+ring*4.1))*tau/18, c = Math.cos(angle), s = Math.sin(angle);
     stars.push({x:cx+r*c,y:cy+r*s,vx:cx/-4-direction*tangential*s,vy:direction*tangential*c,galaxy});
    }
   }
  }
  const steps = Math.max(1, Math.ceil((epoch+4)/.022)), dt = (epoch+4)/steps;
  const kick = (star:Star, centers:Point[], interval:number) => {
   for (let j=0;j<2;j++) {
    const [cx,cy] = centers[j];
    const dx = cx-star.x, dy = cy-star.y;
    const factor = interval*(j ? ratio : 1)/(dx*dx+dy*dy+softening**2)**1.5;
    star.vx += factor*dx; star.vy += factor*dy;
    if (j!==star.galaxy) {
     const coreX=cx-centers[star.galaxy][0], coreY=cy-centers[star.galaxy][1];
     const common = interval*(j ? ratio : 1)/(coreX*coreX+coreY*coreY+softening**2)**1.5;
     star.vx -= common*coreX; star.vy -= common*coreY;
    }
   }
  };
  let centers = [center(-4,0), center(-4,1)];
  for (let i=0;i<steps;i++) {
   const t = -4+(i+1)*dt, next = [center(t,0), center(t,1)];
   for (const star of stars) {
    kick(star,centers,.5*dt);
    star.x += star.vx*dt; star.y += star.vy*dt;
    kick(star,next,.5*dt);
   }
   centers = next;
  }
  const spread=Math.max(3.4,...stars.map(s=>Math.hypot(s.x,s.y)));
  const projection = (x:number,y:number):Point => [.84*x/spread,.84*y/spread];
  const extent = (galaxy:number) => Math.max(...stars.filter(s=>s.galaxy===galaxy).map(s=>
   Math.hypot(s.x-centers[galaxy][0],s.y-centers[galaxy][1])));
  return {lines:centers.map(([,y],i)=>L([projection(-spread,y),projection(spread,y)], i ? pink : cyan,1)),
   dots:[...stars.map(s=>D(...projection(s.x,s.y),1.7,s.galaxy ? '#c161afa0' : '#56bbeca0')),
    ...centers.map(([x,y],i)=>D(...projection(x,y),7,i ? pink : cyan,i ? 'Companion' : 'Primary'))],
   metrics:[M('Current center separation',Math.hypot(velocity*epoch,separation),'disk units'),
    M('Farthest primary tracer',extent(0),'disk units'),M('Farthest companion tracer',extent(1),'disk units')],
   data:[{label:'Primary disk tracer positions',points:stars.filter(s=>s.galaxy===0).map(s=>[s.x,s.y])},
    {label:'Companion disk tracer positions',points:stars.filter(s=>s.galaxy===1).map(s=>[s.x,s.y])}]};
 });

add('Aperture synthesis', [
 P('Baseline orientations observed', 1, 12, 1, 5),
 P('Largest sampled baseline', 1, 4, .1, 2.5, 'relative units'),
 P('Point source separation', .15, .85, .01, .44, 'field units'),
 select('Image panel', ['Dirty sky image','Dirty beam'])
], String.raw`I_D(\ell,m)=\sum_k w_k\operatorname{Re}\{V_k e^{2\pi i(u_k\ell+v_k m)}\}`,
 'Build up observations of a two-source radio sky at different baseline orientations. Each sample in the left pane contributes a plane wave to the image. The dirty beam shows the response to one centered point. A sparse array leaves sidelobes that mimic extra sources. This synthetic narrow-field model uses equal weights, no noise and no deconvolution.',
 ([count, longest, separation, beam]) => {
  const frequencies = Array.from({length:count},(_,i)=>{
   const angle=i*Math.PI*(3-Math.sqrt(5));
   const r=longest*(1-.55*((i*.61803398875)%1));
   return [r*Math.cos(angle),r*Math.sin(angle)] as Point;
  });
  const evaluate = (x:number,y:number) => frequencies.reduce((sum,[u,v])=>{
   if (beam) return sum+Math.cos(tau*(u*x+v*y));
   return sum+(.65*Math.cos(tau*(u*(x+separation/2)+v*(y-.12)))+
    .35*Math.cos(tau*(u*(x-separation/2)+v*(y+.12))));
  },0)/count;
  const image = Array.from({length:29*37},(_,i)=>{
   const ix=i%29, iy=Math.floor(i/29), x=(ix-14)*.042, y=(iy-18)*.042;
   return [x,y,evaluate(x,y)];
  });
  const pixels = image.map(([x,y,value])=>D(.43+x*.72,y*.72,2.9,value<0 ?
   'rgba(213,108,229,'+(.05+.8*Math.abs(value))+')' : 'rgba(87,216,255,'+(.05+.95*value)+')'));
  const beamAtMidpoint = evaluate(0,0);
  const uv = (u:number,v:number):Point => [-.46+.355*u/4,.355*v/4];
  return {lines:[L([[-.82,0],[-.1,0]],muted),L([[-.46,-.35],[-.46,.35]],muted),
   L([[-.84,-.44],[-.08,-.44],[-.08,.44],[-.84,.44],[-.84,-.44]],muted)],
   dots:[...frequencies.flatMap(([u,v])=>[D(...uv(u,v),4,gold),D(...uv(-u,-v),4,gold)]),...pixels,
    D(-.78,.64,3,gold,'Baseline coverage'),D(.12,.64,3,cyan,beam ? 'Dirty beam' : 'Dirty image'),
    D(.08,-.63,3,pink,'Negative sidelobes'),D(.55,-.63,3,cyan,'Positive')],
   metrics:[M('Conjugate Fourier samples',2*count),M('Midpoint response',beamAtMidpoint),
    M('Nominal angular scale',1/longest,'field units')],
   data:[{label:'Sampled u-v coordinates',points:frequencies.flatMap(([u,v]):Point[]=>[[u,v],[-u,-v]])},
    S((beam ? 'Beam' : 'Dirty image')+' center row',.66,x=>evaluate(x,0),-.66)]};
 });

add('Yarkovsky drift concept', [
 P('Spin obliquity', 0, 180, 1, 32, '°'),
 P('Surface thermal lag', 0, 75, 1, 30, '°'),
 P('Asteroid diameter', 30, 500, 5, 100, 'm'),
 P('Elapsed drift time', 0, 10, .1, 4, 'million yr')
], String.raw`a_t\propto D^{-1}\sin\phi\cos\gamma,\qquad \dot a\simeq2a_t/n`,
 'After local noon, an asteroid surface remains warm and radiates more strongly. The recoil has an along-track component, which can slowly change the orbit. Set obliquity above 90° to reverse the diurnal effect. This circular-orbit illustration prescribes a thermal lag and arbitrary drift scale. It omits the seasonal component and does not predict a real asteroid’s path.',
 ([obliquity, lag, diameter, elapsed]) => {
  const spinProjection = obliquity===90 ? 0 : Math.cos(obliquity*rad);
  const signedLag = lag*rad*spinProjection;
  const drift = 8e-4*(100/diameter)*Math.sin(lag*rad)*spinProjection;
  const displacement = drift*elapsed;
  const x = -.46, y = .12, r = .22;
  const hot:Point = [x-r*Math.cos(signedLag),y-r*Math.sin(signedLag)];
  const recoil:Point = [hot[0]+.28*Math.cos(signedLag),hot[1]+.28*Math.sin(signedLag)];
  const trace = (time:number):Point => [.06+time*.072,-.26+4.1*drift*time];
  const heat = Array.from({length:42},(_,i)=>{
   const a=i*tau/42, t=Math.max(0,Math.cos(a-signedLag));
   const color=t>.76 ? gold : t>.3 ? '#e08455' : '#745777';
   return D(x-r*Math.cos(a),y-r*Math.sin(a),2+2*t,color);
  });
  return {lines:[{...L(circle(x,y,r),muted),fill:'#30274f'},
   ...[-.01,.1,.21].flatMap(h=>arrow([-.89,h],[-.71,h],gold)),
   ...arrow(hot,recoil,pink),...arrow([-.15,-.15],[-.15,.4],cyan),
   L([[.04,-.26],[.84,-.26]],muted),L([[.06,-.46],[.06,.04]],muted),
   L([trace(0),trace(10)],green,3)],
   dots:[...heat,D(...hot,5,gold),D(...trace(elapsed),6,white),D(-.9,.46,2,gold,'Sunlight'),
    D(-.31,.51,2,cyan,'Orbital motion'),D(-.8,-.38,2,pink,'Thermal recoil'),
    D(.14,.12,2,green,'Semimajor-axis drift'),D(.12,-.54,2,white,'0 to 10 million yr')],
   metrics:[M('Illustrative drift rate',drift,'AU/million yr'),M('Accumulated change',displacement,'AU'),
    ['Diurnal direction',Math.abs(drift)<1e-10?'Zero':drift>0?'Outward':'Inward']],
   data:[S('Illustrative change in semimajor axis (AU) vs time (million yr)',10,t=>drift*t)]};
 });

add('CMB blackbody cooling', [
 P('Redshift of earlier epoch', 0, 30, .1, 8),
 P('Inspect frequency (log₁₀ GHz)', 1, 4.6, .01, 2.7),
 select('Spectrum display', ['Physical intensity','Normalize each peak'])
], String.raw`T(z)=T_0(1+z),\qquad B_\nu=\frac{2h\nu^3}{c^2(\exp(h\nu/kT)-1)}`,
 'As the universe expands, microwave photons stretch to longer wavelengths. The thermal spectrum keeps its Planck shape while its frequency peak moves down and its physical intensity falls. Toggle normalization to compare shape, then drag the white probe to measure both epochs at the same frequency.',
 ([redshift, probe, normalize]) => {
  const today = 2.7255, earlier = today*(1+redshift);
  const h = 6.62607015e-34, k = 1.380649e-23, c = 299792458;
  const intensity = (f:number,t:number) => 2*h*(f*1e9)**3/c**2/Math.expm1(h*f*1e9/(k*t))*1e20;
  const peak = (t:number) => 2.821439*k*t/h/1e9;
  const yScale=(f:number,t:number)=>{
   const value = intensity(f,t);
   if (normalize) return -.49+1.07*value/intensity(peak(t),t);
   return -.49+1.07*clamp((Math.log10(value)+3)/11,0,1);
  };
  const px=(f:number)=>-.78+1.56*(Math.log10(f)-1)/3.6;
  const frequency=10**probe, x=px(frequency), tickMax=4.6;
  const draw=(t:number):Point[] => sample(220,u=>{const f=10**(1+u*(tickMax-1));return [px(f),yScale(f,t)];});
  return {lines:[L([[-.78,-.49],[.78,-.49]],muted),L([[-.78,-.49],[-.78,.6]],muted),
   L(draw(earlier),gold,3),L(draw(today),cyan,2),L([[x,-.49],[x,.64]],white,1)],
   dots:[D(px(peak(today)),yScale(peak(today),today),5,cyan),D(px(peak(earlier)),yScale(peak(earlier),earlier),5,gold),D(x,-.49,6,white),
    D(x,yScale(frequency,today),3,cyan),D(x,yScale(frequency,earlier),3,gold),
    D(-.71,.69,2,cyan,'Today'),D(-.27,.69,2,gold,'Earlier epoch'),D(-.61,-.69,2,white,'Frequency (log GHz)')],
   handles:[{label:'the frequency probe',at:[x,-.49],parameter:1,min:[-.78,-.49],max:[.78,-.49]}],
   metrics:[M('Earlier temperature',earlier,'K'),M('Peak today',peak(today),'GHz'),M('Peak earlier',peak(earlier),'GHz'),
    M('Earlier intensity at probe',intensity(frequency,earlier),'MJy/sr'),M('Today at probe',intensity(frequency,today),'MJy/sr')],
   data:[S('Earlier intensity (MJy/sr) by log frequency in GHz',4.6,f=>intensity(10**f,earlier),1),
    S('Present intensity (MJy/sr) by log frequency in GHz',4.6,f=>intensity(10**f,today),1)]};
 });

function eccentricAnomaly(mean:number, e:number) {
 let estimate = mean;
 for (let i=0;i<6;i++) estimate -= (estimate-e*Math.sin(estimate)-mean)/(1-e*Math.cos(estimate));
 return estimate;
}

add('Mercury orbital resonance', [
 P('Elapsed Earth days', 0, 176, .5, 27, 'd'),
 P('Orbital eccentricity', 0, .25, .001, .206),
 select('Spin rate comparison', ['3:2 Mercury','1:1 Synchronous','2:1 Fast'])
], String.raw`M=E-e\sin E,\qquad \theta_{\rm spin}=\tfrac{3}{2}M,\qquad P_{\rm solar}=176\,{\rm d}`,
 'Follow a mark painted on Mercury’s equator as it orbits. Mercury rotates three times in two 88-day years, so the same noon geometry repeats only after 176 Earth days. Its orbital speed varies and can briefly make the Sun reverse direction in the local sky near perihelion. Try a circular orbit or an alternative spin rate to isolate the effects.',
 ([days,e,mode]) => {
  const ratio = [1.5,1,2][mode], period=88, phase=days;
  const sun:Point = [-.46,.08], a=.31, b=a*Math.sqrt(1-e*e);
  const orbit = (E:number):Point => [sun[0]+a*(Math.cos(E)-e),sun[1]+b*Math.sin(E)];
  const daylight = (t:number) => {
   const mean=tau*t/period, E=eccentricAnomaly(mean,e);
   const trueAngle=Math.atan2(Math.sqrt(1-e*e)*Math.sin(E),Math.cos(E)-e);
   return -Math.cos(ratio*mean-trueAngle);
  };
  const mean=tau*phase/period, E=eccentricAnomaly(mean,e);
  const current = orbit(E), spin=mean*ratio;
  const rate=Math.sqrt(1-e*e)/(1-e*Math.cos(E))**2-ratio;
  const flag = offset(current,.078*Math.cos(spin),.078*Math.sin(spin));
  const tx = (t:number) => .02+.8*t/176, ty=(t:number)=>.03+.30*daylight(t);
  const illumination = daylight(phase);
  return {lines:[L(sample(100,u=>orbit(tau*u)),muted,2),L([sun,current],gold,1),
   L(circle(...current,.064),cyan,2),L([current,flag],cyan,2),
   L([[.02,.03],[.82,.03]],muted),L(sample(144,u=>[tx(176*u),ty(176*u)]),gold,2),
   L([[tx(phase),-.34],[tx(phase),.37]],white,1)],
   dots:[D(...sun,11,gold,'Sun'),D(...current,7,muted),D(...flag,5,cyan),
    D(tx(phase),ty(phase),5,white),D(tx(phase),-.34,6,white),D(.08,.49,2,gold,'Sun above horizon'),D(.08,-.44,2,violet,'Sun below horizon'),
    D(-.72,-.49,2,cyan,'Painted equator mark'),D(.11,-.63,2,white,'0 to 176 Earth days')],
   handles:[{label:'the day marker',at:[tx(phase),-.34],parameter:0,min:[tx(0),-.34],max:[tx(176),-.34]}],
   metrics:[M('Elapsed time',phase,'d'),M('Orbits completed',phase/period),M('Spins completed',phase/period*ratio),
    ['Mean solar day',ratio===1?'No repeating solar day':String(period/(ratio-1))+' d'],
    M('Solar elevation at equator',Math.asin(illumination)/rad,'°'),M('Apparent solar rate',rate*360/period,'°/d')],
   data:[S('Solar elevation at painted mark (deg) vs time (Earth days)',176,t=>Math.asin(daylight(t))/rad)]};
 });
