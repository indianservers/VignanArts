import {cosmic, earth} from './space-earth-life';
import {debrisRunout, diskIntersectionProbability, encounterScale, encounterSpread} from './encounter-geometry';
import {arrow, cyan, D, gold, L, lab, M, model, P, rad, S, violet, white, type Point} from './tools';

const tau = 2 * Math.PI;
const quiet = '#455773';
const hit = '#ff9672';
const sample = (fn: (u: number) => Point, n = 96) => Array.from({length: n + 1}, (_, i) => fn(i / n));
const circle = (x: number, y: number, r: number) => sample(u => [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u)], 64);

lab(cosmic, 'Barycentric velocity correction', model([
 P('Earth orbital longitude', 0, 360, 1, 28, '°'),
 P('Target ecliptic longitude', 0, 360, 1, 110, '°'),
 P('Target ecliptic latitude', -90, 90, 1, 24, '°'),
 P('Star barycentric velocity', -45, 45, .5, 17, 'km/s')
], String.raw`v_{\rm measured}=v_\star-\mathbf v_\oplus\cdot\hat{\mathbf n},\qquad v_{\rm corrected}=v_{\rm measured}+\mathbf v_\oplus\cdot\hat{\mathbf n}`,
 'Change orbital date or target direction to see how Earth’s motion shifts an otherwise constant stellar velocity. The orbit view shows the tangent velocity and its projection toward the target. The synthetic observation subtracts that projection; the barycentric correction adds it back. This circular-orbit example omits Earth’s spin and relativistic terms.',
 ([longitude, target, latitude, stellar], time) => {
  const date = longitude * rad + tau * time / 12, direction = target * rad;
  const orbitalSpeed = 29.78, projectedTarget = Math.cos(latitude * rad);
  const correctionAt = (a: number) => orbitalSpeed * projectedTarget * Math.sin(direction - a);
  const correction = correctionAt(date);
  const sun: Point = [-.49, .04];
  const earthPosition: Point = [sun[0] + .25 * Math.cos(date), sun[1] + .25 * Math.sin(date)];
  const velocity: Point = [-Math.sin(date), Math.cos(date)];
  const targetDirection: Point = [Math.cos(direction), Math.sin(direction)];
  const endpoint = ([x,y]: Point, length: number): Point => [earthPosition[0] + x * length, earthPosition[1] + y * length];
  const targetTip = endpoint(targetDirection, .19 * projectedTarget);
  const velocityTip = endpoint(velocity, .19);
  const projectionTip = endpoint(targetDirection, .19 * correction / orbitalSpeed);
  const chart = (phase: number, speed: number): Point => [.01 + .72 * phase, -.08 + .006 * speed];
  const phase = ((date / tau) % 1 + 1) % 1;
  const observed = (f: number) => stellar - correctionAt(f);
  const boundaries = [-60,-30,0,30,60].map(v => L([chart(0,v),chart(1,v)],quiet,1));
  return {lines: [L(circle(...sun,.25),quiet), ...arrow(earthPosition,velocityTip,cyan),
   L([earthPosition,targetTip],violet,2), L([earthPosition,projectionTip],gold,3),
   ...boundaries, L(sample(u => chart(u,observed(tau*u))), cyan, 2.6), L([chart(0,stellar),chart(1,stellar)], gold, 2),
   L([[.01,-.61],[.73,-.61]],quiet,1)],
   dots: [D(...sun,10,gold,'Sun'), D(...earthPosition,6,white,'Earth'), D(...targetTip,3,violet),
    D(-.76,.58,3,cyan,'Orbital velocity'), D(-.76,.46,3,violet,'Target projection'),
    D(.01,.55,3,cyan,'Observed'), D(.01,.45,3,gold,'Corrected'),
    D(...chart(phase,observed(date)),5,cyan),D(.01,-.70,3,white,'Orbital date')],
   handles: [{label:'orbital date',parameter:0,at:[.01+.72*longitude/360,-.61],min:[.01,-.61],max:[.73,-.61]}],
   metrics: [M('Barycentric correction',correction,'km/s'),M('Measured stellar velocity',stellar-correction,'km/s'),
    M('Corrected stellar velocity',stellar,'km/s')],
   data: [S('Measured velocity (km/s) versus orbital longitude (°)',360,x=>observed(x*rad)),
    S('Corrected velocity (km/s) versus orbital longitude (°)',360,()=>stellar),
    S('Velocity correction (km/s) versus orbital longitude (°)',360,x=>correctionAt(x*rad))]};
 }));

// The curve depends only on sigma. Reuse it while the timeline advances.
let lastSigma: number | undefined;
let lastProbabilityCurve: ReturnType<typeof S>;
function probabilityCurve(sigma: number) {
 if (lastSigma !== sigma) {
  lastSigma = sigma;
  lastProbabilityCurve = S('Impact probability by nominal separation (Earth radii)',3,d=>diskIntersectionProbability(d,sigma));
 }
 return lastProbabilityCurve;
}

lab(cosmic, 'Impact probability cone', model([
 P('Nominal miss distance', 0, 3, .025, 1.175, 'Earth radii'),
 P('Encounter uncertainty σ', .22, 1.15, .01, .46, 'Earth radii'),
 P('Approach progress', 0, 100, 1, 70, '%')
], String.raw`P_{\rm hit}=\int_{x^2+y^2\leq 1}\frac{\exp[-((x-b)^2+y^2)/(2\sigma^2)]}{2\pi\sigma^2}\,dx\,dy`,
 'Change the nominal miss and uncertainty separately. The approach fan shows how trajectory uncertainty can widen, while the encounter-plane view shows how much of the final probability distribution overlaps Earth. The synthetic Gaussian model uses Earth’s geometric radius and omits gravitational focusing and orbital covariance.',
 ([offset,sigma,progress],time) => {
  const r = .115, center: Point = [.32,-.01], nominal: Point = [center[0]+offset*r,center[1]];
  const fraction = Math.min(1,progress/100+time/12);
  const reach = (u: number) => -.78 + .56*u;
  const spread = (u: number) => r*encounterSpread(encounterScale.entryZ*(1-u),sigma);
  const spreadEdges = (multiple: number) => [
   L(sample(u=>[reach(u),.12+multiple*spread(u)]),violet,1),
   L(sample(u=>[reach(u),.12-multiple*spread(u)]),violet,1)
  ];
  const cloud = Array.from({length:140},(_,i)=>{
   const d = sigma * Math.sqrt(-2*Math.log(1-(i+.5)/140)), a = i*2.39996322973;
   const x = offset+d*Math.cos(a), y = d*Math.sin(a);
   return D(center[0]+r*x,center[1]+r*y,2,Math.hypot(x,y)<=1 ? hit : violet);
  });
  return {lines: [L([[-.78,.12],[-.22,.12]],gold,2),L([[-.22,-.26],[-.22,.48]],cyan,1),
   ...spreadEdges(1),...spreadEdges(2),L(circle(...center,r),cyan,2),
   ...[1,2].map(k=>L(circle(...nominal,r*k*sigma),violet,1))],
   dots: [...cloud,D(reach(fraction),.12,5,gold),D(...center,3,cyan),D(...nominal,4,gold),
    D(-.78,.54,3,violet,'Approach fan'),D(.25,.54,3,cyan,'Encounter plane'),
    D(.24,-.49,3,hit,'Paths through Earth')],
   handles: [{label:'the nominal trajectory',parameter:0,at:nominal,min:center,max:[center[0]+3*r,center[1]]}],
   metrics: [M('Integrated impact probability',100*diskIntersectionProbability(offset,sigma),'%'),
    M('Nominal separation',offset,'Earth radii'),M('Encounter spread σ',sigma,'Earth radii')],
   data: [probabilityCurve(sigma)]};
 }));

lab(earth, 'Debris flow runout', model([
 P('Effective basal friction angle', 10, 42, .5, 19, '°'),
 P('Source slope', 22, 58, .5, 37, '°'),
 P('Vertical drop', 40, 650, 5, 270, 'm'),
 P('Fraction of travel time', 0, 100, 1, 33, '%')
], String.raw`E_k/m=g(\Delta h-x\tan\phi),\qquad x_{\rm stop}=H/\tan\phi\quad(\theta>\phi)`,
 'Release a frictional parcel on a slope that ends at a flat apron. It gains speed downhill and loses the remaining kinetic energy to friction on the apron. Increase friction past the source slope to prevent motion. The vertically exaggerated profile shows a rigid parcel with constant friction and excludes water, entrainment, and spreading.',
 ([friction,slope,drop,progress],time) => {
  const result = debrisRunout(drop,slope*rad,friction*rad);
  const runout = result.mobilized ? result.downhill+result.apronLength : 0;
  const fraction = Math.min(1,progress/100+time/12);
  const current = result.position(fraction*result.stopTime);
  const length = Math.max(result.downhill*1.42,runout*1.12);
  const map = (x: number,y: number): Point => [-.72+1.42*x/length,-.33+.80*y/drop];
  const toe = map(result.downhill,0), deposit = map(runout,0);
  const surface = [map(0,drop),toe,map(length,0)];
  const rollingPath = sample(u=>{
   const x = u*runout, y = Math.max(0,drop-x*Math.tan(slope*rad));
   return map(x,y+.034*drop);
  },60);
  const kinetic = result.kineticAt(current.x), lost = 9.80665*current.x*Math.tan(friction*rad);
  const potential = 9.80665*current.y;
  const energyScale = 9.80665*drop;
  const energyBars = [[potential,cyan],[kinetic,gold],[lost,violet]] as const;
  const layers = Array.from({length:7},(_,i)=>L(surface.map(([x,y]):Point=>[x,y-(i+1)*.034]),quiet,1));
  const stopMark = result.mobilized ? [D(...deposit,5,violet,'Stop')] : [];
  return {lines: [{...L([...surface,[.70,-.61],[-.72,-.61],surface[0]],'#667853',2),fill:'#293a32'},
   ...layers,L(surface,'#96cf9a',2.5),...(result.mobilized?[L(rollingPath,gold,2)]:[]),L([[-.72,-.73],[.70,-.73]],quiet),
   ...energyBars.map(([value,color],i)=>L([[.02,.64-.12*i],[.02+.52*value/energyScale,.64-.12*i]],color,6))],
   dots: [D(...map(current.x,current.y+.035*drop),8,gold),D(...toe,4,cyan,'Slope break'),...stopMark,
    D(-.39,.64,3,cyan,'Potential'),D(-.39,.52,3,gold,'Kinetic'),D(-.39,.40,3,violet,'Friction')],
   handles: [{label:'the release timeline',parameter:3,at:[-.72+1.42*progress/100,-.73],min:[-.72,-.73],max:[.70,-.73]}],
   metrics: [M('Apron runout',result.apronLength,'m'),M('Speed at slope break',result.speedAtToe,'m/s'),
    M('Current speed',current.speed,'m/s'),['Source state',result.mobilized?'Mobilized':'Held by friction']],
   data: [S('Parcel speed (m/s) by horizontal distance (m)',length,x=>Math.sqrt(2*result.kineticAt(x)))]};
 }));
