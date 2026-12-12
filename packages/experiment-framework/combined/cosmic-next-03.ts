import {cosmic} from './space-earth-life';
import {D, L, M, P, S, arrow, cyan, gold, lab, model, pink, rad, select, violet, white, type Point} from './tools';

const tau = 2 * Math.PI;
const ink = '#52617d';
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const add2 = (a: Point, b: Point): Point => [a[0] + b[0], a[1] + b[1]];
const mul2 = (p: Point, s: number): Point => [p[0] * s, p[1] * s];
const dot2 = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1];
const norm = (p: Point) => Math.hypot(...p);
const fromAngle = (angle: number, size = 1): Point => [size * Math.cos(angle), size * Math.sin(angle)];
const path = (f: (u: number) => Point, n = 96) => Array.from({length: n + 1}, (_, i) => f(i / n));
const ring = (c: Point, r: number, flatten = 1) => path(u => add2(c, [r * Math.cos(tau * u), r * flatten * Math.sin(tau * u)]));
const handle = (label: string, parameter: number, min: Point, max: Point, u: number) => ({
 label, parameter, min, max, at: add2(min, mul2(add2(max, mul2(min, -1)), u))
});
const square = (x: number, y: number, w: number, h = w): Point[] =>
 [[x - w, y - h], [x + w, y - h], [x + w, y + h], [x - w, y + h], [x - w, y - h]];

add('Parallax triangulation', [
 P('Star distance', 1, 40, .5, 6, 'pc'), P('Half baseline', .25, 2, .05, 1, 'AU'),
 select('Exposure', ['Both exposures', 'Observer A', 'Observer B']),
 P('Measured sky separation', 0, 4, .01, .4, '″')
], 'p[\\mathrm{arcsec}]=b[\\mathrm{AU}]/d[\\mathrm{pc}],\\quad \\Delta\\theta=2p',
 'Capture the foreground star from two opposite vantage points. Its position shifts against the registered background stars. Drag the white separation marker to match the two colored exposures and compare the inferred distance with the actual distance. The sightline triangle is exaggerated.',
 ([distance, baseline, exposure, measured = .4]) => {
  const gap = 2 * baseline / distance;
  const rail = (angle: number): Point => [.39 + .21 * angle, .33];
  const star: Point = [-.45, .13];
  const ends: Point[] = [[-.45 - .12 * baseline, -.52], [-.45 + .12 * baseline, -.52]];
  const observers = exposure === 0 ? [0, 1] : [exposure - 1];
  const labels = ['Observer A', 'Observer B'];
  const colors = [cyan, violet];
  return {
   lines: [L(ends, white), L([rail(-2), rail(2)], white), L([[.06, -.17], [.81, -.17]], ink),
    L([rail(-gap / 2), [.39 - .105 * gap, -.17]], cyan, 1),
    L([rail(gap / 2), [.39 + .105 * gap, -.17]], violet, 1),
    ...observers.map(i => L([ends[i], star, [-.45 + (1 - 2 * i) * .12 * baseline * .58 / .65, .71]], colors[i]))],
   dots: [D(...star, 7, gold, 'Foreground star'), ...observers.flatMap(i => [
    D(...ends[i], 5, colors[i], labels[i]), D(...rail((2 * i - 1) * gap / 2), 6, colors[i])]),
    ...[-1.8, -1.25, .95, 1.68].map((x, i) => D(...rail(x), 2 + i % 2, white)),
    D(.39, .63, 1, white, 'Registered sky strip'), D(.06, -.30, 1, white, 'Measured gap')],
   handles: [handle('Measured sky separation', 3, [.06, -.17], [.81, -.17], measured / 4)],
   metrics: [M('Parallax angle', gap / 2, '″'), M('Apparent separation', gap, '″'),
    measured > 0 ? M('Distance inferred from ruler', 2 * baseline / measured, 'pc') : ['Distance inferred from ruler', 'Unresolved']],
   data: [S('Apparent separation (arcsec) vs distance (pc)', 40, d => 2 * baseline / d, 1)]
  };
 });

const luminosityBins = Array.from({length: 18}, (_, i) => 10 ** (-2 + (i + .5) / 6));
add('Luminosity function', [
 P('Survey depth', 10, 1000, 10, 450, 'Mpc'), P('Flux threshold', 0, 5, .05, .7, 'relative'),
 P('Faint-end slope', -1.8, -.2, .05, -1.15), P('Inspect luminosity bin', 1, 18, 1, 6)
], 'dN/dL\\propto (L/L_*)^\\alpha e^{-L/L_*}',
 'Sweep the detection limit across a synthetic galaxy population. The outlined count bars include all galaxies, the blue bars are detected counts, and gold bars show each bin’s share of emitted light. A flux limit preferentially loses faint objects at large distances.',
 ([depth, limit, slope, selected]) => {
  const total = luminosityBins.map(l => l ** (slope + 1) * Math.exp(-l));
  const detected = luminosityBins.map((l, i) => {
   const horizon = limit ? 300 * Math.sqrt(l / limit) : depth;
   return total[i] * Math.min(1, (horizon / depth) ** 3);
  });
  const light = total.map((n, i) => n * luminosityBins[i]);
  const countPeak = Math.max(...total), lightPeak = Math.max(...light);
  const xAt = (i: number) => -.76 + i * .089;
  return {
   lines: [L([[-.82, -.12], [.81, -.12]], white), L([[-.82, -.74], [.81, -.74]], white),
    ...total.flatMap((n, i) => {
     const x = xAt(i), count = .68 * n / countPeak, seen = .68 * detected[i] / countPeak;
     return [L(square(x, -.12 + count / 2, .037, count / 2), i + 1 === selected ? white : ink, 1),
      L([[x, -.12], [x, -.12 + seen]], cyan, 9),
      L([[x, -.74], [x, -.74 + .39 * light[i] / lightPeak]], gold, 9)];
    })],
   dots: [D(-.74, .68, 1, white, 'Survey counts'), D(-.74, -.28, 1, gold, 'Emitted light'),
    D(xAt(selected - 1), -.19, 4, white)],
   handles: [handle('Inspect luminosity bin', 3, [-.76, -.25], [.753, -.25], (selected - 1) / 17)],
   metrics: [M('Selected luminosity', luminosityBins[selected - 1], 'L/L*'),
    M('Detected fraction', 100 * detected.reduce((a, b) => a + b) / total.reduce((a, b) => a + b), '%'),
    M('Selected bin completeness', 100 * detected[selected - 1] / total[selected - 1], '%')],
   data: [{label:'All model counts by luminosity (L/L*)', points: total.map((n, i) => [luminosityBins[i], n])},
    {label:'Detected counts by luminosity (L/L*)', points: detected.map((n, i) => [luminosityBins[i], n])},
    {label:'Light by luminosity (L/L*)', points: light.map((n, i) => [luminosityBins[i], n])}]
  };
 });

add('Radio interferometer baseline', [
 P('Projected baseline', 25, 250, 1, 100, 'm'), P('Baseline bearing', -90, 90, 1, 0, '°'),
 P('Wavelength', 1, 8, .1, 3, 'mm'), P('Source east offset', -8, 8, .05, 2, '″'),
 P('Source north offset', -8, 8, .05, 0, '″')
], 'V=I e^{-2\\pi i\\,\\mathbf{B}_{\\perp}\\cdot\\boldsymbol\\theta/\\lambda}',
 'A longer projected dish baseline samples a finer angular pattern. Drag the source east across the fringe bands and watch its phase turn. Changing bearing rotates the fringes. Offset perpendicular to the baseline contributes no phase.',
 ([baseline, bearing, wavelength, east, north]) => {
  const dir = fromAngle(bearing * rad), cross: Point = [-dir[1], dir[0]];
  const spacing = 206264.806 * wavelength / 1000 / baseline;
  const phase = -tau * dot2(dir, [east, north]) / spacing;
  const sky: Point = [.30, .12], phasor: Point = [-.61, -.38], dish: Point = [-.61, .45];
  const dishEnd = add2(dish, mul2(dir, .15 + .001 * baseline));
  const map = (dx: number, dy: number) => add2(sky, [.052 * dx, .052 * dy]);
  const lines = [];
  const bandCount = Math.min(24, Math.floor(9 / spacing));
  for(let i = -bandCount; i <= bandCount; i++) {
   const center = mul2(dir, spacing * i);
   const half = Math.sqrt(Math.max(0, 81 - (i * spacing) ** 2));
   for(const [offset, color] of [[0, cyan], [spacing / 2, ink]] as const) {
    const shift = add2(center, mul2(dir, offset));
    const a = add2(shift, mul2(cross, half)), b = add2(shift, mul2(cross, -half));
    lines.push(L([map(...a), map(...b)], color, 1));
   }
  }
  return {
   lines: [...lines, L([dish, dishEnd], gold), L(ring(phasor,.18), ink), L(ring(sky,.5), white,1),
    ...arrow(phasor, add2(phasor, fromAngle(phase, .18)), pink)],
   dots: [D(...dish, 6, gold),D(...dishEnd, 6, gold), D(...map(east,north), 6, white),
    D(-.73,.73,1,white,'Dish pair'),D(-.73,-.67,1,white,'Visibility phase')],
   handles: [handle('Source east offset', 3, map(-8,north), map(8,north), (east + 8) / 16)],
   metrics: [M('Fringe spacing', spacing, '″'), M('Visibility real part', Math.cos(phase)), M('Visibility imaginary part', Math.sin(phase))],
   data: [S('Visibility real part vs east offset (arcsec)', 8, x => Math.cos(tau * dot2(dir,[x,north]) / spacing), -8)]
  };
 });

add('Light pressure on dust', [
 P('Grain radius', .4, 4, .01, 1.2, 'µm'), P('Release age', 0, 1.75, .01, .8, 'orbits'),
 select('Grains on display', ['Selected grain and comparison grains','Selected grain only'])
], '\\beta=F_{\\mathrm{rad}}/F_{\\mathrm{grav}},\\quad E=GM(\\beta-1/2)/R',
 'Release grains with the circular speed of their parent. Sunlight reduces effective solar gravity more strongly for small grains of the same material. The white track marks the parent orbit and the colored tracks grow from the shared release point. The model fixes radiation efficiency and omits drag.',
 ([grain, age, mode]) => {
  const release: Point = [1, 0], scale = .19;

  const sizes = mode ? [grain] : [4, 2.2, .7, grain];
  const grains = sizes.map((size, i) => {
   const beta = .5 / size;
   const dt = tau * age / 220;
   const accel = (p: Point) => mul2(p, -(1 - beta) / norm(p) ** 3);
   let p = release, v: Point = [0, 1];
   const samples: Point[] = [p];
   for(let t = 0; t < 220; t++) {
    v = add2(v, mul2(accel(p), dt / 2));
    p = add2(p, mul2(v, dt));
    v = add2(v, mul2(accel(p), dt / 2));
    samples.push(p);
   }
   return {beta, points: samples, color: i + 1 === sizes.length ? gold : [cyan,violet,pink][i]};
  });
  const fit = Math.min(scale, .89 / Math.max(1, ...grains.flatMap(g => g.points.map(norm))));
  const position = (p: Point) => mul2(p, fit);
  const last = grains.at(-1)!;
  const selected = position(last.points.at(-1)!);
  const forceDirection = mul2(selected, 1 / norm(selected));
  const grainControl = handle('Grain radius',0,[-.78,-.76],[.78,-.76],(grain-.4)/3.6);
  return {
   lines: [L([grainControl.min,grainControl.max],ink,1),L(ring([0,0],fit),white,1), ...grains.map(g => L(g.points.map(position),g.color,2)),
    ...arrow(selected, add2(selected,mul2(forceDirection,-.13)), cyan),
    ...arrow(selected, add2(selected,mul2(forceDirection,.13 * last.beta)), gold)],
   dots: [D(0,0,13,gold,'Sun'),D(...position(release),4,white,'Release'),
    ...grains.map(g => D(...position(g.points.at(-1)!),5,g.color)),
    D(-.78,-.70,2,gold,'Grain radius')],
   handles:[grainControl],
   metrics: [M('Radiation-to-gravity force ratio', last.beta), M('Specific energy',last.beta -.5,'GM/R'),
    ['Orbit class', last.beta < .5 ? 'Bound' : last.beta > .5 ? 'Unbound' : 'Escape threshold']],
   data: [{label:'Selected grain radius (R) vs time (orbits)',points:last.points.map((p,i) => [age*i/220,norm(p)])}]
  };
 });

add('Matter–radiation equality', [
 P('Scale factor exponent', -5, -1, .01, -3.53, 'log₁₀(a)'),
 P('Matter density today', .15, .5, .005, .315, 'Ωₘ'),
 P('Radiation density today', 6, 13, .05, .315 / 3401 * 1e5, '10⁻⁵ Ωᵣ')
], '\\rho_m\\propto a^{-3},\\quad\\rho_r\\propto a^{-4},\\quad a_{eq}=\\Omega_r/\\Omega_m',
 'Pull the scale-factor marker to expand a comoving box. Matter markers spread apart, and radiation waves stretch. Follow the linked density curves to their crossing, where the extra loss of photon energy gives radiation the steeper slope.',
 ([logA, matter, radiationUnits]) => {
  const radiation = radiationUnits / 1e5, eq = radiation / matter;
  const a = 10 ** logA, ratio = eq / a;
  const size = .14 + .068 * (logA + 5), c: Point = [.52, .32];
  const wave = (y: number) => path(u => [c[0] + size * (u - .5),
   c[1] + y + .018 * Math.sin(tau * u * (5.2 - (logA + 5)))]);
  const coords = (x: number, y: number): Point => [-.8 + .23 * (x + 5), -.41 + y * .053];
  const matterLog = (x: number) => Math.log10(matter) - 3 * x;
  const radiationLog = (x: number) => Math.log10(radiation) - 4 * x;
  const eqLog = Math.log10(eq), cEq = coords(eqLog,matterLog(eqLog));
  return {
   lines: [L(square(...c,size,size * .86),white),L(wave(-.12),gold), L(wave(.1),gold),
    L([coords(-5,0),coords(-1,0)],white,1),L([coords(-5,0),coords(-5,17)],white,1),
    L(path(u => coords(-5 + 4*u,matterLog(-5+4*u))),cyan,3),
    L(path(u => coords(-5 + 4*u,radiationLog(-5+4*u))),gold,3),
    L([coords(logA,0),coords(logA,17)],ink,1)],
   dots: [D(...cEq,5,white,'Equal density'),
    ...[[-.69,-.53],[.56,-.38],[-.39,.58],[.12,.03],[.56,.59]].map(([x,y]) => D(c[0]+x*size,c[1]+y*size,4,cyan)),
    D(.31,.76,1,white,'Comoving box'),D(-.76,.67,1,white,'Log density')],
   handles: [handle('Scale factor exponent',0,[-.8,-.5],[.12,-.5],(logA+5)/4)],
   metrics: [M('Scale factor',a),M('Radiation / matter',ratio),M('Equality redshift',1/eq-1)],
   data: [S('Matter density relative to present critical density vs log10(a)',-1,x => 10 ** matterLog(x),-5),
    S('Radiation density relative to present critical density vs log10(a)',-1,x => 10 ** radiationLog(x),-5)]
  };
 });

add('Three-body slingshot', [
 P('Signed aim offset', -8, 8, .05, 2.5, 'planet radii'),
 P('Incoming excess speed', 3, 18, .25, 8, 'km/s'),
 P('Planet orbital speed', 0, 24, .25, 13, 'km/s'),
 select('Reference frame', ['Planet frame','Sun frame'],1)
], '\\delta=2\\tan^{-1}(\\mu/(|b|v_\\infty^2)),\\quad\\mathbf v_\\odot=\\mathbf v_\\infty+\\mathbf v_p',
 'Aim to either side of the planet. Gravity bends the inbound velocity by the flyby angle. Switch frames to compare arrows at the same scale: the planet-frame speed is conserved while heliocentric energy can increase or decrease. For paths that strike the planet, the flyby terminates.',
 ([aim,speed,planetSpeed,frame]) => {
  const k = 112 / speed ** 2;
  const periapsis = Math.sqrt(aim ** 2 + k ** 2) - k;
  const impact = periapsis < 1;
  const turn = -Math.sign(aim) * 2 * Math.atan2(k, Math.abs(aim));
  const planet: Point = [0,planetSpeed];
  const incoming: Point = [speed,0];
  const outgoing = fromAngle(turn, speed);
  const actualIn = add2(incoming, planet), actualOut = add2(outgoing, planet);
  const origin: Point = [.51, -.26], body: Point = [-.42,.15];
  const scale = .018;
  const speedIn = frame ? actualIn : incoming, speedOut = frame ? actualOut : outgoing;
  const eccentricity = Math.hypot(1, aim / k);
  const semilatus = aim ** 2 / k;
  const thetaAt = (r: number) => Math.acos(Math.max(-1, Math.min(1, (semilatus / r - 1) / eccentricity)));
  const window = 9;
  const start = -thetaAt(window);
  const end = thetaAt(impact ? 1 : window) * (impact ? -1 : 1);
  const orientation = thetaAt(Infinity) - Math.PI;
  const track = Math.abs(aim) < .001 ? [[body[0] - .49, body[1]], [body[0] - .055, body[1]]] as Point[] :
    path(u => {
   const theta = start + (end - start) * u;
   const r = semilatus / (1 + eccentricity * Math.cos(theta));
   const [x,y] = fromAngle(theta + orientation, .055 * r);
   return add2(body, [x, -Math.sign(aim) * y]);
  });
  const near = impact ? track.at(-1)! :
    add2(body, [.055 * periapsis * Math.cos(orientation), -.055 * Math.sign(aim) * periapsis * Math.sin(orientation)]);
  return {
   lines: [L(track,impact ? pink : cyan,3), L(ring(body,.055),gold,2),
    ...arrow(origin,add2(origin,mul2(speedIn,scale)),cyan),
    ...(impact ? [] : arrow(origin,add2(origin,mul2(speedOut,scale)),gold)),
    ...(frame ? arrow(origin,add2(origin,mul2(planet,scale)),violet) : [])],
   dots: [D(...body,8,gold,'Planet'),D(...near,4,white,impact?'Impact':'Periapsis'),
    D(.19,.56,1,white,frame?'Sun frame':'Planet frame'),D(.19,.42,1,cyan,'Inbound'),
    ...(impact ? [] : [D(.19,.30,1,gold,'Outbound')]), ...(frame ? [D(.19,.18,1,violet,'Planet motion')] : [])],
   handles: [handle('Signed aim offset',0,[-.83,-.21],[-.83,.51],(aim+8)/16)],
   metrics: [M('Periapsis',periapsis,'planet radii'),M('Inbound speed',norm(speedIn),'km/s'),
    ...(impact ? [['Result','Surface impact'] as [string,string]] :
    [M('Outbound speed',norm(speedOut),'km/s'),M('Heliocentric specific energy change',(dot2(actualOut,actualOut)-dot2(actualIn,actualIn))/2,'km²/s²')])],
   data: [S('Periapsis (planet radii) by aim offset (planet radii)',8,b => Math.sqrt(b*b+k*k)-k,-8)]
  };
 });


add('Distance modulus', [
 P('Detector distance', 0, 3, .01, 1.7, 'log₁₀(pc)'), P('Absolute magnitude', -5, 10, .1, 4.8, 'mag'),
 P('Target apparent magnitude', 0, 25, .1, 9, 'mag'), P('Extinction screen', 0, 4, .05, .7, 'mag')
], 'm-M=5\\log_{10}(d/10\\,\\mathrm{pc})+A',
 'Move the detector until its measured exposure matches the target. The 10 pc mark defines the absolute magnitude. Set the extinction screen to zero and match again to see how an unmodeled dust screen biases the inferred distance.',
 ([exponent,absolute,target,extinction]) => {
  const d = 10**exponent;
  const apparent = absolute + 5*(exponent-1) + extinction;
  const flux = 10**(-.4*(apparent-absolute)), targetFlux = 10**(-.4*(target-absolute));
  const left: Point = [-.63,-.16], right: Point = [.77,-.16];
  const detector = -.63 + 1.4 * exponent/3;
  const dial = (f: number) => .15 * Math.log10(Math.max(1e-9,Math.min(1e3,f)))+.16;
  return {
   lines:[L([left,right],white,2), L([[-.163,-.24],[-.163,-.08]],violet,2),
    ...[-1,0,1].map(i => L([[-.82,0],[detector,i*.36]],gold,1)),
    L([[detector,-.39],[detector,.43]],cyan,3),
    ...(extinction > 0 ? [L([[-.57,-.11],[-.57,.40]],violet,2 + 2*extinction)] : []),
    L([[dial(flux),.57],[dial(targetFlux),.57]],ink,4)],
   dots:[D(-.82,0,14,gold,'Standard star'),D(-.163,-.35,3,violet,'10 pc'),
    D(detector,-.49,2,cyan,'Detector'), D(dial(flux),.57,6,cyan),D(dial(targetFlux),.57,4,gold),
    D(-.67,.73,1,white,'Log exposure comparison')],
   handles:[handle('Detector distance',0,left,right,exponent/3)],
   metrics:[M('Detector distance',d,'pc'),M('Apparent magnitude',apparent,'mag'),M('Residual vs target',apparent-target,'mag'),
    M('Distance inferred with screen',10*10**((target-absolute-extinction)/5),'pc'),
    M('Distance inferred without screen',10*10**((target-absolute)/5),'pc')],
   data:[S('Apparent magnitude vs log10(distance in pc)',3,x => absolute+5*(x-1)+extinction)]
  };
 });

type V3 = [number, number, number];
function plus3(a: V3,b: V3): V3 {return [a[0]+b[0],a[1]+b[1],a[2]+b[2]];}
function scale3(a: V3,s: number): V3 {return [a[0]*s,a[1]*s,a[2]*s];}
function delta3(a: V3,b: V3): V3 {return plus3(a,scale3(b,-1));}
function softened(p: V3, center: V3, mass: number): V3 {
 const delta = delta3(center,p);
 return scale3(delta,mass/(Math.hypot(...delta)**2+.028)**1.5);
}
const tracerSeed = Array.from({length: 144}, (_,i) => ({
 radius:.22+.43*Math.sqrt((i+.5)/144), angle:i*2.399963229728653
}));
function flybyTracers(mass: number, distance: number, tilt: number, end: number) {
 const position = (t: number): V3 => [1.24*t,distance*Math.cos(tilt),distance*Math.sin(tilt)];
 const initialTime = -2.25;
 const dt = (initialTime*-1+end)/120;
 const initial: V3 = position(initialTime);
 const particles = tracerSeed.flatMap(({radius,angle}, i) => {
  const galaxy = i % 2;
  if(galaxy && mass === 0) return [];
  const m = galaxy ? mass : 1;
  const orbitSpeed = Math.sqrt(m*radius**2/(radius**2+.028)**1.5);
  const p: V3 = [radius*Math.cos(angle),radius*Math.sin(angle),0];
  const v: V3 = [-orbitSpeed*Math.sin(angle),orbitSpeed*Math.cos(angle),0];
  return [{galaxy,radius,start:phaseAt(radius,angle,orbitSpeed,end-initialTime,0),
   p:galaxy ? plus3(p,initial) : p, v:galaxy ? plus3(v,[1.24,0,0]) : v}];
 });
 for(let i = 0; i < 120; i++) {
  const center = position(initialTime+i*dt), after = position(initialTime+(i+1)*dt);
  const acceleration = (p: V3,c: V3) => plus3(softened(p,[0,0,0],1),softened(p,c,mass));
  const differential = (p: V3,c: V3) => delta3(acceleration(p,c),softened([0,0,0],c,mass));
  for(const particle of particles) {
   particle.v = plus3(particle.v,scale3(differential(particle.p,center),dt/2));
   particle.p = plus3(particle.p,scale3(particle.v,dt));
   particle.v = plus3(particle.v,scale3(differential(particle.p,after),dt/2));
  }
 }
 return {particles,center:position(end)};
}
function phaseAt(radius: number, phase: number, speed: number, seconds: number, z: number): V3 {
 return [radius*Math.cos(phase+speed/radius*seconds),radius*Math.sin(phase+speed/radius*seconds),z];
}

add('Galaxy merger flyby', [
 P('Companion mass', 0, 1.8, .05, .75, 'primary masses'), P('Closest separation', .45, 3, .05, .85, 'model units'),
 P('Passage inclination', 0, 90, 1, 28, '°'), P('Time from closest passage', -2.25, 2.25, .025, 1.125, 'model units'),
 P('Camera elevation', 0, 90, 1, 52, '°'), P('Mark stars beyond', .22, .63, .01, .52, 'model units')
], '\\mathbf a=\\sum_i-GM_i(\\mathbf r-\\mathbf R_i)/(\\lvert\\mathbf r-\\mathbf R_i\\rvert^2+\\epsilon^2)^{3/2}',
 'Tilt a companion flyby and follow selected outer-disk stars through closest passage. Different regions of each disk receive different gravitational pulls. The softened test-particle model prescribes the companion trajectory and omits gas, self-gravity of the disks and dynamical friction.',
 ([mass,distance,tilt,t,elevation,threshold]) => {
  const result = flybyTracers(mass,distance,tilt*rad,t);
  const scale=.35/Math.max(1,distance/1.6,Math.abs(t)/1.6);
  const c = Math.cos(elevation*rad), s = Math.sin(elevation*rad);
  const project = ([x,y,z]:V3):Point => [scale*x, scale*(s*y+c*z)];
  const outer = result.particles.filter(p => !p.galaxy && p.radius >= threshold);
  const sizes = outer.map(p => Math.hypot(...delta3(p.p,p.start))).sort((a,b)=>a-b);
  return {
   lines:[L(path(u => project([5.5*(u-.5),distance*Math.cos(tilt*rad),distance*Math.sin(tilt*rad)])),ink,1),
    ...outer.filter((_,i)=>i%3===0).map(p => L([project(p.start),project(p.p)],violet,1))],
   dots:[D(0,0,11,gold,'Primary core'),
    ...(mass ? [D(...project(result.center),9,cyan,'Companion core')] : []),
    ...result.particles.map(p => D(...project(p.p),p.radius>=threshold?3.8:1.9,
      p.galaxy?cyan:p.radius>=threshold?pink:gold))],
   handles:[handle('Time from closest passage',3,[-.78,-.65],[.78,-.65],(t+2.25)/4.5)],
   metrics:[M('Marked primary stars', outer.length),
    M('Median marked-star displacement',sizes.length?(mass?sizes[Math.floor(sizes.length/2)]:0):0,'model units')],
   data:[{label:'Marked-star displacement (model units) by tracer number',points:sizes.map((v,i)=>[i,mass?v:0])}]
  };
 });

const dishPads: Point[] = [[-.86,-.14],[-.68,-.08],[-.78,.13],[-.46,.16],[-.72,.35],[-.42,.41],[-.25,.26]];
const synthesisPalette = ['#0d193b','#1f3374','#5743a5','#9276de','#eecb9e','#fff2d9'];
add('Aperture synthesis', [
 P('Active dishes', 2, 7, 1, 5), P('Hour-angle coverage', 0, 90, 1, 47, '°'),
 P('Source separation', .04, .65, .01, .36, 'field widths'), select('Image plane', ['Dirty image', 'Dirty beam'])
], 'I_D(l,m)=\\sum_k w_k V_k\\exp[2\\pi i(u_k l+v_k m)]',
 'Build the interferometer by adding dishes, then widen the observation window. Each dish pair traces an arc of measurements as Earth turns. The reconstructed brightness carries the missing-frequency pattern shown in the dirty beam. This synthetic direct Fourier inversion uses no deconvolution.',
 ([count,coverage,separation,mode]) => {
  const dishes = dishPads.slice(0,count);
  const samples: {uv:Point; visibility:number}[] = [];
  const lines = [];
  for(let i=0;i<dishes.length;i++) {
   for(let j=i+1;j<dishes.length;j++) {
    const [x,y] = mul2(add2(dishes[j],mul2(dishes[i],-1)),12);
    const track = path(u => {
     const a = coverage*(2*u-1)*rad;
     return [x*Math.cos(a)-y*Math.sin(a),.75*(x*Math.sin(a)+y*Math.cos(a))];
    },coverage ? 20 : 1);
    for(const uv of track) {
     samples.push({uv,visibility:Math.cos(Math.PI*uv[0]*separation)});
    }
    lines.push(L(track.map(([u,v])=>[-.57+.026*u,-.43+.026*v]),cyan,1));
    lines.push(L(track.map(([u,v])=>[-.57-.026*u,-.43-.026*v]),violet,1));
   }
  }
  const power = (x:number,y:number) => samples.reduce((sum,{uv,visibility}) =>
   sum + (mode ? 1 : visibility)*Math.cos(tau*(uv[0]*x+uv[1]*y)),0)/samples.length;
  const cells = Array.from({length:29*29},(_,i) => {
   const x = (i%29-14)/28, y = (Math.floor(i/29)-14)/28, flux = power(x,y);
   const level = Math.min(5,Math.max(0,Math.floor((flux+.23)*5.4)));
   return D(.37+.86*x,-.01+1.12*y,4.3,synthesisPalette[level]);
  });
  return {
   lines:[...lines,L(square(.37,-.01,.46,.59),white,1),L([[-.87,-.18],[-.23,-.18]],ink,1),
    ...dishes.slice(1).map(p => L([dishes[0],p],ink,1))],
   dots:[...cells,...dishPads.map((p,i)=>D(...p,5,i<count?gold:ink)),
    D(-.82,.64,1,white,'Dish pads'),D(-.84,-.24,1,white,'u,v tracks'),
    D(.0,.68,1,white,mode?'Dirty beam':'Dirty image')],
   handles:[handle('Active dishes',0,[-.85,.54],[-.25,.54],(count-2)/5),
    handle('Hour-angle coverage',1,[-.85,-.71],[-.30,-.71],coverage/90)],
   metrics:[M('Active dish pairs',count*(count-1)/2),M('Sampled hour-angle range',2*coverage,'°'),
    M(mode?'Beam center':'Image center',power(0,0))],
   data:[S(mode?'Dirty beam central slice':'Dirty image central slice',.5,x=>power(x,0),-.5)]
  };
 });

add('Yarkovsky drift concept', [
 select('Spin direction',['Prograde','Retrograde']), P('Afternoon thermal lag',0,65,1,28,'°'),
 P('Recoil acceleration', .01, 1, .01, .3, 'nm/s²'), P('Orbital radius', .7, 3, .01, 1.3, 'AU'),
 P('Elapsed time',0,2000,10,750,'yr')
], 'A_t=\\pm A_0\\sin\\delta,\\qquad da/dt=2A_t/n',
 'Move the hot spot into the afternoon hemisphere. Delayed infrared emission recoils on the asteroid and the tangential component does work on its orbit. Reverse the spin to reverse the diurnal drift. The current lag and recoil magnitude are prescribed, and the drift panel is magnified.',
 ([spin,lag,accel,radius,t]) => {
  const sign=spin?-1:1;
  const n=tau/(365.256*86400*radius**1.5);
  const drift=2*sign*accel*1e-9*Math.sin(lag*rad)/n*(365.256*86400)/1000;
  const center:Point=[-.44,.18];
  const hot=add2(center,fromAngle(Math.PI+sign*lag*rad,.28));
  const domainScale=2200;
  const ghost = path(u=>[-.02+.79*u,-.25+.35*Math.max(-1,Math.min(1,-drift*2000*u/domainScale))]);
  const trace = path(u=>[-.02+.79*u,-.25+.35*Math.max(-1,Math.min(1,drift*2000*u/domainScale))]);
  const marker:Point=[-.02+.79*t/2000,-.25+.35*Math.max(-1,Math.min(1,drift*t/domainScale))];
  return {
   lines:[L(ring(center,.28),white),L(ring(center,.28,.40),ink,1),
    L(path(u=>add2(center,[.084*Math.sin(tau*u),.28*Math.cos(tau*u)])),ink,1),
    ...arrow(hot,add2(hot,fromAngle(Math.PI+sign*lag*rad,.16)),pink),
    ...arrow(center,add2(center,[0,sign*.18*Math.sin(lag*rad)]),cyan),
    ...arrow([-.83,.45],[-.69,.45],gold),L(ghost,ink,2),L(trace,cyan,3),
    L([[-.02,-.25],[.77,-.25]],white,1)],
   dots:[D(...hot,16,gold,'Afternoon hot spot'),D(-.83,.60,1,gold,'Sunlight'),
    D(...marker,5,white),D(.02,.42,1,white,'Semimajor-axis drift'),D(.02,.27,1,cyan,'Current spin'),
    D(.02,.15,1,ink,'Opposite spin')],
   handles:[handle('Elapsed time',4,[-.02,-.70],[.77,-.70],t/2000)],
   metrics:[M('Tangential acceleration',sign*accel*Math.sin(lag*rad),'nm/s²'),M('Semimajor-axis drift',drift,'km/yr'),
    M('Semimajor-axis change',drift*t,'km')],
   data:[S('Semimajor-axis change (km) vs years',2000,x=>drift*x)]
  };
 });

function planck(ghz: number, temp: number) {
 const frequency = ghz*1e9;
 return 2*6.62607015e-34*frequency**3/(299792458**2*Math.expm1(6.62607015e-34*frequency/(1.380649e-23*temp)));
}
add('CMB blackbody cooling', [
 P('Expansion exponent',-2.6,0,.01,-.65,'log₁₀(a)'),
 P('Pinned expansion exponent',-2.6,0,.01,0,'log₁₀(a)'),
 select('Spectrum axes',['Physical frequency','Frequency and radiance scaled by temperature'])
], 'B_\\nu(T)=\\frac{2h\\nu^3}{c^2(e^{h\\nu/kT}-1)},\\quad T=2.725/a',
 'Drag the expansion ruler. Stretched photon wavelengths move the peak of the blackbody curve to lower frequencies as the Universe expands. Pin another epoch and switch to temperature-scaled axes to see the two curves share a shape. The physical view uses log intensity.',
 ([logA,pinned,mode]) => {
  const temperatures=[2.725*10**(-logA),2.725*10**(-pinned)];
  const colors=[cyan,violet];
  const xmin=mode?.5:1.3,xmax=mode?3:5.35;
  const ymin=mode?-23:-22.5,ymax=mode?-17.9:-9.1;
  const chart=(x:number,y:number):Point=>[-.79+1.58*(x-xmin)/(xmax-xmin),-.47+.95*(y-ymin)/(ymax-ymin)];
  const data=temperatures.map((T,i)=>S((i?'Pinned':'Current')+' spectral radiance by log10(frequency in GHz)',5.35,x=>planck(10**x,T),1.3));
  const lines=temperatures.map((T,i)=>L(path(u=>{
   const x=xmin+(xmax-xmin)*u;
   const logIntensity=Math.log10(planck(10**x*(mode?T:1),T)/(mode?T**3:1));
   return chart(x,Math.max(ymin,logIntensity));
  }),colors[i],i===0?3.2:2));
  const wave=path(u=>[-.78+1.55*u,.65+.04*Math.sin(tau*u*(3.5-logA*3))]);
  return {
   lines:[...lines,L(wave,cyan,2),L([chart(xmin,ymin),chart(xmax,ymin)],white,1),
    L([chart(xmin,ymin),chart(xmin,ymax)],white,1)],
   dots:[D(-.77,.78,1,white,'Comoving wavelength ruler'),D(-.68,.42,1,cyan,'Current'),
    D(.46,.42,1,violet,'Pinned'),D(-.72,-.58,1,white,mode?'Log frequency / temperature':'Log frequency (GHz)')],
   handles:[handle('Expansion exponent',0,[-.78,-.72],[.78,-.72],(logA+2.6)/2.6)],
   metrics:[M('Current CMB temperature',temperatures[0],'K'),M('Pinned CMB temperature',temperatures[1],'K'),
    M('Current frequency peak',58.7893*temperatures[0],'GHz')],
   data
  };
 });

const mercuryEccentricity=.20563;
function mercuryAt(orbitCount: number):Point {
 const mean=tau*orbitCount;
 let E=mean;
 for(let i=0;i<6;i++) E-=(E-mercuryEccentricity*Math.sin(E)-mean)/(1-mercuryEccentricity*Math.cos(E));
 return [Math.cos(E)-mercuryEccentricity,Math.sqrt(1-mercuryEccentricity**2)*Math.sin(E)];
}
const wrapAngle = (r:number) => Math.atan2(Math.sin(r), Math.cos(r));
add('Mercury orbital resonance',[
 P('Time along Mercury orbit',0,2,.01,1,'orbital periods'), P('Flag longitude',-180,180,1,0,'°'),
 select('Spin–orbit ratio',['Mercury 3:2','Comparison 1:1']), P('Camera elevation',20,90,1,60,'°')
], '\\theta_{\\rm spin}=\\tfrac32 nt,\\quad \\ell_\\odot=\\arg(-\\mathbf r)-\\theta_{\\rm spin}',
 'Mark a longitude and step between perihelia. Every Mercury orbit adds one and a half spins relative to the stars, so opposite longitudes face the Sun at successive perihelia. The flag’s Sun direction repeats after two orbits. The alternate 1:1 ratio holds the same longitude at each perihelion.',
 ([time,longitude,mode,elevation]) => {
  const ratio=mode?1:1.5;
  const real=mercuryAt(time), phase=ratio*tau*time;
  const relative=wrapAngle(Math.atan2(-real[1],-real[0])-phase);
  const view=(p: Point):Point=>[-.32+.41*p[0],.14+.55*Math.sin(elevation*rad)*p[1]];
  const sun=view([0,0]), planet=view(real);
  const yaw=phase+longitude*rad;
  const flag=add2(planet,[.105*Math.cos(yaw),.105*Math.sin(yaw)*Math.sin(elevation*rad)]);
  const altitude=90-Math.abs(wrapAngle(relative-longitude*rad))/rad;
  const horizon:Point=[.53,-.1];
  const altDot:Point=[.53,.18+altitude*.0055];
  return {
   lines:[L(path(mercuryAt).map(view),ink,2),L([sun,planet],gold,1),
    L(ring(planet,.11),white,1),L([planet,flag],pink,3),L([[.27,.18],[.79,.18]],cyan,2),
    L([horizon,[.53,.69]],ink,1),...arrow([-.7,.73],[-.43,.73],white)],
   dots:[D(...sun,13,gold,'Sun'),D(...planet,7,white),D(...flag,4,pink,'Flag'),
    D(...view(mercuryAt(0)),3,violet,'Perihelion'),D(...altDot,7,altitude>=0?gold:ink),
    D(.32,.73,1,white,'Local Sun altitude'),D(-.68,.86,1,white,'Fixed star direction')],
   handles:[handle('Time along Mercury orbit',0,[-.8,-.69],[.8,-.69],time/2)],
   metrics:[M('Orbital periods',time),M('Inertial spins',ratio*time),M('Subsolar longitude',relative/rad,'°'),
    M('Sun altitude at flag',altitude,'°'),M('Time since first perihelion',time*87.969,'d')],
   data:[S('Subsolar longitude (degrees) vs orbit count',2,t=>{
    const p=mercuryAt(t);
    return wrapAngle(Math.atan2(-p[1],-p[0])-ratio*tau*t)/rad;
   })]
  };
 });


