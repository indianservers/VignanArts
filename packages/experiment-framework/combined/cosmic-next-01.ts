import {integrate} from '../../numerical-engine';
import {gaiaSample} from './cosmic-next-01-gaia';
import {cosmicNextObservations} from './cosmic-next-01-observations';
import {D, L, M, P, S, arrow, cyan, gold, green, lab, model, rad, select, violet, white, type Bank, type Frame, type Point} from './tools';

export const cosmicNext01: Bank = {...cosmicNextObservations};
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmicNext01, name, model(...args));
const tau = 2 * Math.PI;
const guide = '#506386';
const dim = '#2a3d60';
const sample = (count: number, at: (fraction: number) => Point) => Array.from({length: count + 1}, (_, i) => at(i / count));
const ring = ([x, y]: Point, rx: number, ry = rx) => sample(72, u => [x + rx * Math.cos(tau * u), y + ry * Math.sin(tau * u)]);
const track = (label: string, parameter: number, fraction: number, min: Point, max: Point): NonNullable<Frame['handles']>[number] =>
 ({label, parameter, min, max, at: [min[0] + (max[0] - min[0]) * fraction, min[1] + (max[1] - min[1]) * fraction]});

function potentialContours(mu: number) {
 const potential = ([x, y]: Point) =>
  (x ** 2 + y ** 2) / 2 + (1 - mu) / Math.max(.022, Math.hypot(x + mu, y)) + mu / Math.max(.022, Math.hypot(x - 1 + mu, y));
 const steps = 31;
 const grid = Array.from({length: (steps + 1) ** 2}, (_, i) => {
  const point: Point = [-1.65 + 3.3 * (i % (steps + 1)) / steps, -1.07 + 2.14 * Math.floor(i / (steps + 1)) / steps];
  return {point, value: potential(point)};
 });
 const segments: Point[][] = [];
 for (const level of [1.51, 1.55, 1.62, 1.75, 1.93, 2.25]) {
  for (let j = 0; j < steps; j++) {
   for (let i = 0; i < steps; i++) {
    const k = j * (steps + 1) + i;
    const corners = [grid[k], grid[k + 1], grid[k + steps + 2], grid[k + steps + 1]];
    const crossings: Point[] = corners.flatMap((a, corner) => {
     const b = corners[(corner + 1) % 4];
     if ((a.value < level) === (b.value < level)) return [];
     const fraction = (level - a.value) / (b.value - a.value);
     return [[a.point[0] + fraction * (b.point[0] - a.point[0]), a.point[1] + fraction * (b.point[1] - a.point[1])]];
    });
    if (crossings.length >= 2) segments.push(crossings.slice(0, 2));
    if (crossings.length === 4) segments.push(crossings.slice(2, 4));
   }
  }
 }
 return segments;
}

const families = [
 {name: 'Main sequence region', color: cyan},
 {name: 'Red giant region', color: gold},
 {name: 'White dwarf region', color: violet}
];
const stars = gaiaSample.map(rows => rows.split('\n').map(row => {
  const [sourceId, parallax, magnitude, color] = row.split(',');
  const distance = 1000 / Number(parallax);
  const apparent = Number(magnitude);
  return {sourceId, colorIndex: Number(color), apparent, absolute: apparent - 5 * Math.log10(distance / 10), distance};
 }));
add('Stellar Color–Magnitude Diagram', [
 P('Correction toward 10 pc', 0, 100, 1, 0, '%'),
 select('Inspect diagram region', families.map(family => family.name)),
 P('Star in region', 1, 64, 1, 24)
], String.raw`M_G=m_G-5\log_{10}(d/10\,\mathrm{pc})`,
 'Drag the distance correction from apparent magnitude to the common 10 pc reference. See how removing the effect of distance brings the stellar sequences into focus. The ESA Gaia DR3 sample was selected to show three diagram regions, and dust extinction is omitted.',
 ([correction, family, index]) => {
  const selected = stars[family][index - 1];
  const magnitudeAt = (star: typeof selected) => star.apparent + (star.absolute - star.apparent) * correction / 100;
  const at = (x: number, y: number): Point => [-.81 + (x + .3) * .46, .47 - (y + 3) * .038];
  const handle = track('Place stars at 10 pc', 0, correction / 100, [-.71, -.68], [.68, -.68]);
  const starPoint = at(selected.colorIndex, magnitudeAt(selected));
  return {lines: [L([handle.min, handle.max], guide, 3), ...[-2, 3, 8, 13, 18, 23].map(m => L([at(-.3, m), at(3.1, m)], dim, 1)),
   L([at(selected.colorIndex, selected.apparent), at(selected.colorIndex, selected.absolute)], white, 1)],
   dots: [...stars.flatMap((group, i) => group.map(star => D(...at(star.colorIndex, magnitudeAt(star)), 2, i === family ? families[i].color : guide))),
    D(...starPoint, 5, white), D(-.81, .62, 2, white, 'Brighter magnitude ↑'), D(-.1, .62, 2, gold, 'Redder color →'),
    D(-.71, -.56, 2, white, 'Apparent'), D(.61, -.56, 2, white, '10 pc')],
   handles: [handle],
   metrics: [['Gaia DR3 source ID', selected.sourceId], ['Selected region', families[family].name], M('Distance', selected.distance, 'pc'), M('BP−RP', selected.colorIndex, 'mag'),
    M('Apparent G', selected.apparent, 'mag'), M('Absolute G', selected.absolute, 'mag')],
   data: families.map((group, i) => ({label: group.name + ' (BP−RP, magnitude)', points: stars[i].map(star => [star.colorIndex, magnitudeAt(star)])}))};
 });

function kepler(mean: number, e: number) {
 let eccentric = mean;
 for (let i = 0; i < 14; i++) eccentric -= (eccentric - e * Math.sin(eccentric) - mean) / (1 - e * Math.cos(eccentric));
 const yScale = Math.sqrt(1 - e ** 2);
 return {position: [Math.cos(eccentric) - e, yScale * Math.sin(eccentric)] as Point,
  velocity: [-Math.sin(eccentric) / (1 - e * Math.cos(eccentric)), yScale * Math.cos(eccentric) / (1 - e * Math.cos(eccentric))] as Point};
}
add('Comet Tails', [
 P('Orbital position', -170, 170, 1, 12, '°'),
 P('Radiation pressure β', .02, .95, .01, .53),
 P('Pin dust release age', .02, .7, .01, .38, 'orbital radians'),
 P('Orbit viewing elevation', 20, 90, 1, 48, '°')
], String.raw`\ddot{\mathbf r}_{dust}=-(1-\beta)\mathbf r/r^3`,
 'Scrub the comet past perihelion. The ion strand follows the antisolar direction. Dust follows separately integrated orbits after release, so its curvature changes with the grains’ radiation pressure and motion at release.',
 ([degrees, beta, age, elevation]) => {
  const mean = degrees * rad;
  const comet = kepler(mean, .55);
  const dustAt = (lookback: number, pressure: number): Point => {
   const released = kepler(mean - lookback, .55);
   const [x, y] = integrate([...released.position, ...released.velocity], lookback, ([x, y, vx, vy]) => {
    const k = -(1 - pressure) / Math.max(.05, Math.hypot(x, y)) ** 3;
    return [vx, vy, k * x, k * y];
   }, .017);
   return [x, y];
  };
  const project = ([x, y]: Point): Point => [.31 * x + .12, .72 * y * Math.sin(elevation * rad)];
  const nucleus = project(comet.position);
  const radius = Math.hypot(...comet.position);
  const ion: Point = project([comet.position[0] * (1 + .67 / radius), comet.position[1] * (1 + .67 / radius)]);
  const speed = Math.hypot(...comet.velocity);
  const velocityTip = project([comet.position[0] + comet.velocity[0] * .28 / speed, comet.position[1] + comet.velocity[1] * .28 / speed]);
  const trail = sample(48, u => dustAt(.72 * u, beta));
  const handle = track('Scrub through perihelion', 0, (degrees + 170) / 340, [-.77, -.7], [.76, -.7]);
  return {lines: [L(sample(120, u => project(kepler(tau * u, .55).position)), dim),
   L([handle.min, handle.max], guide, 3), ...arrow(nucleus, ion, cyan), ...arrow(nucleus, velocityTip, white),
   ...[.76, .88, 1, 1.12].map((scale, i) => L(sample(38, u => project(dustAt(.72 * u, Math.min(.99, scale * beta)))), i === 2 ? gold : '#9a6e57', i === 2 ? 3 : 1)),
   L([nucleus, project(dustAt(age, beta))], gold, 1)],
   dots: [D(...project([0, 0]), 13, gold, 'Sun'), D(...nucleus, 7, white, 'Nucleus'), D(...ion, 3, cyan, 'Ion tail'),
    D(...project(dustAt(age, beta)), 5, gold, 'Pinned dust')],
   handles: [handle], metrics: [M('Sun distance', radius, 'a'), M('Pinned release age', age, 'orbital radians'),
    M('Antisolar and velocity angle', Math.acos((comet.position[0] * comet.velocity[0] + comet.position[1] * comet.velocity[1]) / radius / speed) / rad, '°')],
   data: [{label: 'Dust packet positions (x/a, y/a)', points: trail}]};
 });

add('Lagrange Points', [
 P('Secondary mass fraction', .001, .12, .001, .01),
 P('Matched tangential kick', .001, .045, .001, .012, 'aΩ'),
 P('Time since kick', 0, 15, .1, 8, 'Ω⁻¹')
], String.raw`\ddot x=U_x+2\dot y,\qquad\ddot y=U_y-2\dot x`,
 'Give identical velocity kicks to L1 and L4 probes in the rotating frame. L1 is a saddle. Near L4, the Coriolis terms can keep small perturbations bounded when the secondary mass fraction is below about 0.03852.',
 ([mu, kick, duration]) => {
  const force = (x: number, y: number): Point => {
   const a = Math.max(.022, Math.hypot(x + mu, y)) ** 3;
   const b = Math.max(.022, Math.hypot(x - 1 + mu, y)) ** 3;
   return [x - (1 - mu) * (x + mu) / a - mu * (x - 1 + mu) / b, y * (1 - (1 - mu) / a - mu / b)];
  };
  const solve = (left: number, right: number) => {
   for (let i = 0; i < 46; i++) {
    const middle = (left + right) / 2;
    if (Math.sign(force(left, 0)[0]) === Math.sign(force(middle, 0)[0])) left = middle;
    else right = middle;
   }
   return (left + right) / 2;
  };
  const points: Point[] = [[solve(-mu + .025, 1 - mu - .025), 0], [solve(1 - mu + .025, 2), 0],
   [solve(-2, -mu - .025), 0], [.5 - mu, Math.sqrt(3) / 2], [.5 - mu, -Math.sqrt(3) / 2]];
  const follow = (start: Point) => {
   const data = [{position: start, velocity: [0, kick] as Point}];
   let state = [...start, 0, kick];
   for (let i = 0; i < 96; i++) {
    state = integrate(state, duration / 96, ([x, y, vx, vy]) => {
     const [ax, ay] = force(x, y);
     return [vx, vy, ax + 2 * vy, ay - 2 * vx];
    }, .015);
    data.push({position: [state[0], state[1]], velocity: [state[2], state[3]]});
   }
   return data;
  };
  const trails = [follow(points[0]), follow(points[3])];
  const scale = Math.max(1.7, ...trails.flatMap(trail => trail.map(({position}) => Math.hypot(...position))));
  const project = ([x, y]: Point): Point => [.85 * x / scale, .75 * y / scale];
  const handle = track('Set matched probe kick', 1, (kick - .001) / .044, [-.73, -.68], [.74, -.68]);
  return {lines: [...potentialContours(mu).map(segment => L(segment.map(project), dim, 1)), L([handle.min, handle.max], guide, 3),
   ...points.slice(3).map(p => L([[-mu, 0], p, [1 - mu, 0], [-mu, 0]].map(p => project(p as Point)), dim, 1)),
   ...trails.map((trail, i) => L(trail.map(({position}) => project(position)), i ? cyan : gold, 3)),
   ...trails.flatMap((trail, i) => {
    const {position: [x, y], velocity: [vx, vy]} = trail.at(-1)!;
    const normalization = .21 / (Math.hypot(vx, vy) + .02);
    return arrow(project([x, y]), project([x + normalization * vy, y - normalization * vx]), i ? cyan : gold);
   })],
   dots: [D(...project([-mu, 0]), 12, white, 'Primary'), D(...project([1 - mu, 0]), 8, violet, 'Secondary'),
    ...points.map((p, i) => D(...project(p), 4, i === 0 ? gold : i === 3 ? cyan : white, 'L' + (i + 1))),
    D(-.77, .57, 2, dim, 'Effective potential contours'),
    ...trails.map((trail, i) => D(...project(trail.at(-1)!.position), 6, i ? cyan : gold))],
   handles: [handle],
   metrics: [['L4 linear stability', mu < .03852 ? 'Stable for small perturbations' : 'Unstable'],
    ...trails.map((trail, i) => M(i ? 'L4 greatest departure' : 'L1 greatest departure',
     Math.max(...trail.map(({position: p}) => Math.hypot(p[0] - trail[0].position[0], p[1] - trail[0].position[1]))), 'a')),
    M('Largest equilibrium force residual', Math.max(...points.map(p => Math.hypot(...force(...p)))), 'aΩ²')],
   data: trails.map((trail, i) => ({label: i ? 'L4 trajectory (x/a, y/a)' : 'L1 trajectory (x/a, y/a)', points: trail.map(p => p.position)}))};
 });

add('Binary Star Orbits', [
 P('Secondary / primary mass', .1, 1, .01, .33),
 P('Relative semimajor axis', .25, 5, .05, 2, 'AU'),
 P('Elapsed orbital phase', 0, 360, 1, 32, '°'),
 P('Orbit viewing elevation', 12, 90, 1, 53, '°')
], String.raw`a_1/a_2=m_2/m_1,\qquad P^2=a^3/(m_1+m_2)`,
 'Set the mass ratio on the balance scale and follow both stars around their common center. The total mass is fixed at two solar masses. Changing the ratio redistributes the two orbital radii while a fixed relative semimajor axis preserves the period.',
 ([ratio, axis, degrees, elevation], time) => {
  const period = Math.sqrt(axis ** 3 / 2);
  const at = (r: number, f: number): Point => [.78 * r * Math.cos(f), .57 * r * Math.sin(f) * Math.sin(elevation * rad) + .13];
  const r1 = ratio / (1 + ratio);
  const r2 = 1 / (1 + ratio);
  const phase = degrees * rad + .65 * time / period;
  const primary = at(r1, phase + Math.PI), secondary = at(r2, phase);
  const handle = track('Shift the mass balance', 0, (ratio - .1) / .9, [-.7, -.63], [.69, -.63]);
  return {lines: [L(sample(96, u => at(r1, tau * u)), gold, 2), L(sample(96, u => at(r2, tau * u)), cyan, 2),
   L([primary, [0, .13], secondary], white, 2), L([handle.min, handle.max], guide, 3),
   L([[-.71, -.49], [.71, -.49]], dim, 1)],
   dots: [D(...primary, 13, gold, 'Primary'), D(...secondary, 9, cyan, 'Secondary'), D(0, .13, 4, white, 'Barycenter'),
    D(-.71, -.49, 3, gold, 'Unequal masses'), D(.47, -.49, 3, cyan, 'Equal masses')],
   handles: [handle], metrics: [M('Primary semimajor axis', r1 * axis, 'AU'), M('Secondary semimajor axis', r2 * axis, 'AU'),
    M('Orbital period', period, 'yr'), M('Elapsed phase', (phase / rad) % 360, '°')],
   data: [S('Primary semimajor axis (AU) by mass ratio', 1, q => axis * q / (1 + q), .1), S('Secondary semimajor axis (AU) by mass ratio', 1, q => axis / (1 + q), .1)]};
 });

const phases = ['New', 'First quarter', 'Full', 'Last quarter'];
function lunarDisk(center: Point, size: number, angle: number) {
 const side = Math.sin(angle) < 0 ? -1 : 1;
 return [L(ring(center, size), guide, 2), ...Array.from({length: 61}, (_, i) => {
  const y = size * (2 * i / 60 - 1);
  const half = Math.sqrt(Math.max(0, size ** 2 - y ** 2));
  return L([[center[0] + side * half * Math.cos(angle), center[1] + y],
   [center[0] + side * half, center[1] + y]], white, 2.8);
 })];
}
add('Lunar Phases', [
 P('Sun–Earth–Moon elongation', 0, 360, 1, 68, '°'),
 select('Match target phase', phases, 1)
], String.raw`k=(1-\cos E)/2`,
 'Match the small reference disk by moving the Moon around Earth. The right-hand disk tracks the fraction of the dayside visible from Earth. The orbital plane is shown at an angle and the model omits eclipses.',
 ([degrees, target = 1]) => {
  const angle = degrees * rad;
  const earth: Point = [-.46, .09];
  const moon: Point = [earth[0] + .29 * Math.cos(angle), earth[1] + .22 * Math.sin(angle)];
  const handle = track('Move the Moon through its phases', 0, degrees / 360, [-.76, -.67], [.74, -.67]);
  const deviation = Math.min(Math.abs(degrees - target * 90), 360 - Math.abs(degrees - target * 90));
  return {lines: [L([handle.min, handle.max], guide, 3), L(ring(earth, .29, .22), guide), L([earth, moon], cyan, 1),
   ...arrow([-.11, .39], [-.44, .39], gold), ...arrow([-.11, -.21], [-.44, -.21], gold),
   ...lunarDisk([.36, .11], .24, angle), ...lunarDisk([.69, -.37], .096, target * Math.PI / 2)],
   dots: [D(...earth, 12, cyan, 'Earth'), D(...moon, 6, white, 'Moon'), D(-.15, .4, 3, gold, 'Sunlight'),
    D(.23, .46, 2, white, 'Earth view'), D(.45, -.36, 2, deviation < 3 ? green : gold, deviation < 3 ? 'Matched' : 'Target')],
   handles: [handle], metrics: [M('Illuminated fraction', (1 - Math.cos(angle)) * 50, '%'), ['Target phase', phases[target]], M('Angular error', deviation, '°')],
   data: [S('Illuminated fraction vs elongation (°)', 360, x => (1 - Math.cos(x * rad)) / 2)]};
 });

add('Tidal Locking', [
 select('Comparison moon spin', ['Synchronous', 'No spin', 'Two spins per orbit'], 1),
 P('Step around orbit', 0, 360, 1, 90, '°'),
 P('Landmark offset', -75, 75, 1, 0, '°')
], String.raw`\theta_{seen}=\theta_{spin}-\theta_{orbit}`,
 'Compare a tidally locked moon with a second moon that you can leave inertially fixed or rotate twice per orbit. Both start facing Earth. The planet-view snapshots show when the selected landmark is behind the limb. The experiment prescribes spin and uses circular orbits.',
 ([mode, degrees, offset = 0]) => {
  const angles = [0, 90, 180, 270];
  const phase = degrees * rad;
  const handle = track('Step through orbital quadrants', 1, degrees / 360, [-.74, -.66], [.74, -.66]);
  const spinRatio=[1,0,2][mode];
  const worlds = [{center: [-.46, .25] as Point, spin: 1, color: cyan, label: 'Synchronous'},
   {center: [.44, .25] as Point, spin: spinRatio, color: violet, label: 'Comparison'}];
  const bearing = (spin: number, f: number) => (spin - 1) * f + offset * rad;
  const alignment=Math.cos(bearing(spinRatio,phase));
  return {lines: [L([handle.min, handle.max], guide, 3), ...worlds.flatMap(({center, spin, color}) => {
    const moon: Point = [center[0] + .25 * Math.cos(phase), center[1] + .25 * Math.sin(phase)];
    const direction = spin * phase + Math.PI + offset * rad;
    return [L(ring(center, .25), guide), L([center, moon], dim), L(ring(moon, .055), color),
     L([moon, [moon[0] + .055 * Math.cos(direction), moon[1] + .055 * Math.sin(direction)]], gold, 3),
     ...angles.map((_, i) => L(ring([center[0] + (i - 1.5) * .145, -.29], .058), color, 1))];
   })],
   dots: worlds.flatMap(({center, spin, color, label}) => [D(...center, 10, color), D(center[0] - .24, .6, 2, color, label),
    ...angles.flatMap((f, i) => Math.cos(bearing(spin, f * rad)) < -1e-8 ? [] :
     [D(center[0] + (i - 1.5) * .145 - .05 * Math.sin(bearing(spin, f * rad)), -.29, 4, gold)]),
    ...angles.map((f, i) => D(center[0] + (i - 1.5) * .145 - .025, -.38, 1, white, f + '°'))]),
   handles: [handle], metrics: [M('Spin turns per orbit',spinRatio),['Landmark',alignment>1e-6?'Planet-facing':alignment< -1e-6?'Far side':'At limb'],...worlds.map(({spin, label}) => M(label + ' landmark alignment', Math.cos(bearing(spin, phase))))],
   data: worlds.map(({spin, label}) => S(label + ' landmark alignment by orbital position (°)', 360, f => Math.cos(bearing(spin, f * rad))))};
 });

add('Galactic differential rotation', [
 select('Rotation profile', ['Flat outer curve', 'Rigid rotation']),
 P('Elapsed outer-orbit turns', 0, 1, .01, .31),
 P('Paint spoke angle', 0, 360, 1, 22, '°'),
 P('Trace ring radius', .22, 1, .01, .48, 'R')
], String.raw`\phi(t,r)=\phi_0+t\,v_c(r)/r`,
 'Paint a spoke, then drag elapsed time to wind the disk. Compare a flat outer speed curve with rigid rotation. Inner stars advance through more angle when two rings have the same circular speed.',
 ([mode, turns, degrees, chosen]) => {
  const omega = (r: number) => mode ? 1 : 1 / Math.max(.22, r);
  const at = (r: number, a: number): Point => [-.31 + .54 * r * Math.cos(a), .05 + .54 * r * Math.sin(a)];
  const initial = degrees * rad;
  const spoke = (r: number) => at(r, initial + tau * turns * omega(r));
  const handle = track('Wind the galactic disk', 1, turns, [-.73, -.68], [.75, -.68]);
  const angular = S('Angular speed relative to disk edge', 1, omega, .22);
  return {lines: [L([handle.min, handle.max], guide, 3), ...[.22, .4, .6, .8, 1].map(r => L(ring([-.31, .05], .54 * r), dim, 1)),
   L([at(.22, initial), at(1, initial)], violet, 2), L(sample(140, u => spoke(.22 + .78 * u)), cyan, 3),
   L(sample(99, u => at(chosen, initial + u * tau * turns * omega(chosen))), gold, 2),
   L([[.37, -.3], [.37, .45]], guide, 1), L([[.37, -.3], [.77, -.3]], guide, 1),
   L(angular.points.map(([r, o]) => [.37 + .4 * (r - .22) / .78, -.3 + .14 * o]), cyan, 2)],
   dots: [D(...spoke(chosen), 6, gold, 'Selected ring'), D(.38, .48, 2, white, 'Angular speed'), D(.53, -.42, 2, white, 'Radius →')],
   handles: [handle], metrics: [M('Selected / outer angular speed', omega(chosen)), M('Selected ring turns', turns * omega(chosen)), M('Inner / outer angular speed', omega(.22))],
   data: [angular]};
 });

add('Orbital eccentricity seasons', [
 P('Orbital eccentricity', 0, .62, .01, .27),
 P('Axial tilt', 0, 40, 1, 23, '°'),
 P('Northern solstice from perihelion', 0, 360, 1, 166, '°'),
 P('Elapsed year', 0, 100, 1, 37, '%')
], String.raw`F\propto r^{-2},\quad \bar F\propto (H_0\sin\phi\sin\delta+\cos\phi\cos\delta\sin H_0)/(\pi r^2)`,
 'Move the northern solstice relative to perihelion. Equal-time orbit marks reveal the faster perihelion passage, while daily mean sunlight at ±55° separates distance from tilt. The model computes incoming sunlight above the atmosphere.',
 ([e, tilt, solstice, year]) => {
  const state = (fraction: number) => {
   const p = kepler(tau * fraction, e).position;
   const distance = Math.hypot(...p);
   const declination = Math.asin(Math.sin(tilt * rad) * Math.cos(Math.atan2(p[1], p[0]) - solstice * rad));
   const daily = (latitude: number) => {
    const phi = latitude * rad;
    const h = Math.acos(Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(declination))));
    return 1361 * (h * Math.sin(phi) * Math.sin(declination) + Math.cos(phi) * Math.cos(declination) * Math.sin(h)) / (Math.PI * distance ** 2);
   };
   return {p, distance, declination, north: daily(55), south: daily(-55)};
  };
  const now = state(year / 100);
  const at = ([x, y]: Point): Point => [-.4 + .3 * x, .14 + .44 * y];
  const handle = track('Advance the planet by equal time', 3, year / 100, [-.74, -.67], [.72, -.67]);
  const north = S('55° north daily insolation (W/m²)', 1, f => state(f).north);
  const south = S('55° south daily insolation (W/m²)', 1, f => state(f).south);
  const ymax = Math.max(1, ...north.points.map(p => p[1]), ...south.points.map(p => p[1]));
  const plot = ([t, f]: Point): Point => [.08 + .68 * t, -.33 + .71 * f / ymax];
  const solsticeRadius = (1 - e ** 2) / (1 + e * Math.cos(solstice * rad));
  return {lines: [L([handle.min, handle.max], guide, 3), L(sample(96, u => at(state(u).p)), white, 2),
   L([at([0, 0]), at(now.p)], gold, 1), L([plot([0, 0]), plot([1, 0])], guide, 1),
   L(north.points.map(plot), cyan, 2.5), L(south.points.map(plot), violet, 2.5),
   L([plot([year / 100, 0]), plot([year / 100, ymax])], gold, 1)],
   dots: [D(...at([0, 0]), 10, gold, 'Sun'),
    ...sample(16, u => at(state(u).p)).slice(0, -1).map(p => D(...p, 2, white)),
    D(...at([solsticeRadius * Math.cos(solstice * rad), solsticeRadius * Math.sin(solstice * rad)]), 5, violet, 'Solstice'),
    D(...at(now.p), 7, cyan), D(...plot([year / 100, now.north]), 5, cyan), D(...plot([year / 100, now.south]), 5, violet),
    D(.1, .5, 2, cyan, '55° north'), D(.49, .5, 2, violet, '55° south')],
   handles: [handle], metrics: [M('Sun distance', now.distance, 'a'), M('55° north daily sunlight', now.north, 'W/m²'),
    M('55° south daily sunlight', now.south, 'W/m²'), M('Perihelion / aphelion flux', ((1 + e) / (1 - e)) ** 2)],
   data: [north, south]};
 });

