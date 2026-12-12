import {cosmic} from './space-earth-life';
import {arrow, cyan, D, gold, L, lab, M, model, P, rad, S, select, violet, white, type Point, type XYZ} from './tools';

const tau = 2 * Math.PI;
const ink = '#455779';
const sampled = (fn: (u: number) => Point, count = 96) =>
 Array.from({length: count + 1}, (_, i) => fn(i / count));
const orbit = (x: number, y: number, radius: number, flatten = 1) =>
 sampled(u => [x + radius * Math.cos(tau * u), y + radius * flatten * Math.sin(tau * u)]);
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const phase = (degrees: number, time: number, speed = .35) => degrees * rad + time * speed;

// Orthographic camera with an adjustable elevation above the orbital plane.
function camera(elevation: number, center: Point, scale: number) {
 const angle = elevation * rad;
 return ([x, y, z]: XYZ): Point => [
  center[0] + scale * x,
  center[1] + scale * (y * Math.sin(angle) + z * Math.cos(angle))
 ];
}

add('Comet Tails', [
 P('Orbital position', -165, 165, 1, -65, '°'),
 P('Dust curvature', .15, 1, .05, .55),
 P('Orbit viewing elevation', 12, 90, 1, 62, '°')
], 'r=a(1-e^2)/(1+e\\cos\\nu)',
 'Trace the comet through an eccentric orbit. The ion tail points directly away from the Sun. The dust tail curves back toward the orbital trail. Tail lengths and curvature are illustrative.',
 ([degrees, bend, elevation], time) => {
  const a = phase(degrees, time, .22), r = (f: number) => .66 / (1 + .48 * Math.cos(f));
  const project = camera(elevation, [-.04, 0], .44);
  const at = (f: number) => project([r(f) * Math.cos(f), r(f) * Math.sin(f), 0]);
  const tail = (u: number, curve: number, spread = 0) => {
   const out = u * .61, across = -curve * u * u * .62 + spread * u;
   return project([(r(a) + out) * Math.cos(a) - across * Math.sin(a),
    (r(a) + out) * Math.sin(a) + across * Math.cos(a), 0]);
  };
  const sun = project([0, 0, 0]);
  return {lines: [L(sampled(u => at(tau * u)), ink), L(sampled(u => tail(u, 0)), cyan, 3),
   ...[-.09, 0, .09].map(s => L(sampled(u => tail(u, bend, s)), gold, s === 0 ? 2.6 : 1))],
   dots: [D(...sun, 14, gold, 'Sun'), D(...at(a), 6, white, 'Nucleus'),
    D(...tail(.88, 0), 3, cyan, 'Ion tail'), D(...tail(.88, bend), 3, gold, 'Dust tail')],
   metrics: [M('Relative Sun distance', r(a), 'AU'), M('Dust curvature', bend)],
   data: [S('Sun distance (AU) by true anomaly (°)', 180, x => r(x * rad), -180)]};
 });

add('Binary Star Orbits', [
 P('Secondary / primary mass', .12, 1, .01, .45),
 P('Relative separation', .25, 5, .05, 2, 'AU'),
 P('Orbital position', 0, 360, 1, 32, '°'),
 P('Orbit viewing elevation', 10, 90, 1, 45, '°')
], 'm_1r_1=m_2r_2,\\quad P^2=a^3/(m_1+m_2)',
 'Two stars with circular orbits share a barycenter. The primary has one solar mass. The drawn separation is normalized so that changing the mass ratio makes the shifting barycenter easy to see.',
 ([q, separation, degrees, elevation], time) => {
  const project = camera(elevation, [0, 0], .76), a = phase(degrees, time);
  const r1 = q / (1 + q), r2 = 1 / (1 + q);
  const at = (r: number, f: number) => project([r * Math.cos(f), r * Math.sin(f), 0]);
  const primary = at(r1, a), secondary = at(r2, a + Math.PI);
  return {lines: [L(sampled(u => at(r1, tau * u)), gold), L(sampled(u => at(r2, tau * u)), cyan),
   L([primary, secondary], ink, 1)], dots: [D(...primary, 16, gold, 'Primary'), D(...secondary, 10, cyan, 'Secondary'),
    D(0, 0, 3, white, 'Barycenter')], metrics: [M('Primary orbit radius', separation * r1, 'AU'),
    M('Secondary orbit radius', separation * r2, 'AU'), M('Period', Math.sqrt(separation ** 3 / (1 + q)), 'yr')],
   data: [S('Primary orbit radius (AU) versus mass ratio', 1, m => separation * m / (1 + m), .12)]};
 });

add('Lunar Phases', [P('Sun–Earth–Moon elongation', 0, 360, 1, 68, '°')],
 'k=(1-\\cos E)/2',
 'Compare an overhead orbit and the Moon as seen from Earth. Parallel sunlight comes from the right. The projected terminator changes with elongation. Orbital inclination and eclipses are omitted.',
 ([degrees], time) => {
  const a = phase(degrees, time), lit = (1 - Math.cos(a)) / 2;
  const earth: Point = [-.49, 0], r = .29, moon: Point = [earth[0] + r * Math.cos(a), r * Math.sin(a)];
  const disk: Point = [.46, 0], size = .25, side = Math.sin(a) < 0 ? -1 : 1;
  const chords = Array.from({length: 47}, (_, i) => {
   const y = size * (2 * i / 46 - 1), half = Math.sqrt(Math.max(0, size ** 2 - y ** 2));
   return L([[disk[0] + side * half * Math.cos(a), y], [disk[0] + side * half, y]], white, 3);
  });
  return {lines: [L(orbit(...earth, r), ink), L([earth, moon], cyan, 1),
   ...arrow([-.04, .46], [-.36, .46], gold), ...arrow([-.04, -.46], [-.36, -.46], gold),
   L(orbit(...disk, size), ink), ...chords],
   dots: [D(...earth, 12, cyan, 'Earth'), D(...moon, 6, white, 'Moon'),
    D(-.04, .46, 3, gold, 'Sunlight'), D(.46, -.38, 2, white, 'Earth view')],
   metrics: [M('Illuminated fraction', 100 * lit, '%')],
   data: [S('Illuminated fraction versus elongation (°)', 360, x => (1 - Math.cos(x * rad)) / 2)]};
 });

add('Tidal Locking', [
 select('Spin state', ['Synchronous', 'No spin', 'Two spins per orbit']),
 P('Orbital position', 0, 360, 1, 44, '°')
], '\\theta_{\\rm facing}=\\theta_{\\rm spin}-\\theta_{\\rm orbit}',
 'Follow the gold landmark through a full orbit. In synchronous rotation it stays on the planet-facing side even as the moon turns relative to the background stars. This model prescribes spin rather than simulating tides.',
 ([mode, degrees], time) => {
  const a = phase(degrees, time), ratio = [1, 0, 2][mode], spin = ratio * a + Math.PI;
  const x = .58 * Math.cos(a), y = .58 * Math.sin(a);
  const mark: Point = [x + .095 * Math.cos(spin), y + .095 * Math.sin(spin)];
  const face = Math.cos(spin - a - Math.PI);
  return {lines: [L(orbit(0, 0, .58), ink), L(orbit(x, y, .095), white),
    L([[0, 0], [x, y]], cyan, 1), L([[x, y], mark], gold, 3)],
   dots: [D(0, 0, 19, cyan, 'Planet'), D(...mark, 5, gold, 'Landmark')],
   metrics: [M('Spin turns per orbit', ratio), ['Landmark', face > 1e-6 ? 'Planet-facing' : face < -1e-6 ? 'Far side' : 'At limb']],
   data: [S('Landmark alignment versus orbital angle (°)', 360, f => Math.cos((ratio - 1) * f * rad))]};
 });

add('Orbital eccentricity seasons', [
 P('Orbital eccentricity', 0, .55, .01, .25),
 P('True anomaly', 0, 360, 1, 54, '°')
], 'r/a=(1-e^2)/(1+e\\cos\\nu),\\quad F/F_a=(a/r)^2',
 'Compare distance-driven changes in sunlight with the circular reference orbit. The Sun sits at a focus. Axial tilt is omitted, so this isolates the effect of distance.',
 ([e, degrees], time) => {
  const a = phase(degrees, time, .18), distance = (f: number) => (1 - e * e) / (1 + e * Math.cos(f));
  const at = (f: number): Point => [.54 * distance(f) * Math.cos(f), .54 * distance(f) * Math.sin(f)];
  const planet = at(a);
  return {lines: [L(orbit(0, 0, .54), ink, 1), L(sampled(u => at(tau * u)), cyan, 2.8),
    L([[0, 0], planet], gold, 2)], dots: [D(0, 0, 14, gold, 'Sun'), D(...planet, 7, cyan, 'Planet')],
   metrics: [M('Sun distance', distance(a), 'a'), M('Relative irradiance', 1 / distance(a) ** 2),
    M('Perihelion / aphelion flux', ((1 + e) / (1 - e)) ** 2)],
   data: [S('Relative irradiance versus true anomaly (°)', 360, x => 1 / distance(x * rad) ** 2)]};
 });

add('Galactic differential rotation', [
 P('Rotation curve exponent', -.5, 1, .05, 0),
 P('Elapsed outer-orbit turns', 0, 1, .01, .35)
], '\\Omega(r)\\propto r^{\\beta-1}',
 'Particles initially line up along a spoke. Change the slope of the rotation curve to see the spoke shear. An exponent of one gives solid-body rotation and keeps the spoke straight.',
 ([beta, turns], time) => {
  const radii = Array.from({length: 25}, (_, i) => .25 + i / 32);
  const swept = radii.map((r): Point => {
   const f = tau * (turns + .02 * time) * r ** (beta - 1);
   return [.7 * r * Math.cos(f), .7 * r * Math.sin(f)];
  });
  return {lines: [...[.25, .5, .75, 1].map(r => L(orbit(0, 0, .7 * r), ink)),
    L([[0, 0], [.7, 0]], violet, 1), L(swept, cyan, 2.5)],
   dots: [D(0, 0, 10, white, 'Center'), ...swept.filter((_, i) => i % 4 === 0).map(p => D(...p, 4, gold))],
   metrics: [M('Inner / outer angular speed', .25 ** (beta - 1))],
   data: [S('Angular speed relative to outer orbit', 1, r => r ** (beta - 1), .25)]};
 });

add('Parallax triangulation', [
 P('Star distance', 1, 40, .5, 6, 'pc'),
 P('Half baseline', .25, 2, .05, 1, 'AU'),
 select('Observer', ['Both endpoints', 'Left endpoint', 'Right endpoint'])
], 'p\\,[\\mathrm{arcsec}]=b\\,[\\mathrm{AU}]/d\\,[\\mathrm{pc}]',
 'Switch observers to compare two sightlines across the same foreground star. The tiny angles are magnified independently from the physical scales. The two apparent background positions are separated by twice the parallax angle.',
 ([distance, baseline, mode]) => {
  const p = baseline / distance, width = .045 + .55 * p / (p + .2);
  const star: Point = [0, .04];
  const endpoints: Point[] = [[-width, -.57], [width, -.57]];
  const targets = endpoints.map(([x, y]): Point => [-x * (.55 - star[1]) / (star[1] - y), .55]);
  const observers = mode === 0 ? [0, 1] : [mode - 1];
  return {lines: [L([[-.8, .55], [.8, .55]], ink), L(endpoints, white, 1),
    ...observers.map(i => L([endpoints[i], star, targets[i]], i === 0 ? cyan : violet, 2.2))],
   dots: [D(...star, 10, gold, 'Nearby star'), ...endpoints.map((p, i) => D(...p, 6, white, i === 0 ? 'Observer A' : 'Observer B')),
    ...observers.map(i => D(...targets[i], 5, i === 0 ? cyan : violet, 'Apparent position'))],
   metrics: [M('Parallax angle', p, '″'), M('Apparent displacement', 2 * p, '″')],
   data: [S('Parallax angle (arcsec) by distance (pc)', 40, x => baseline / x, 1)]};
 });

add('Obliquity and sunlight', [
 P('Axial tilt', 0, 45, .5, 23.5, '°'),
 P('Latitude', -85, 85, 1, 45, '°'),
 P('Orbital season', 0, 360, 1, 90, '°'),
 P('Globe viewing elevation', 12, 65, 1, 28, '°')
], '\\delta=\\arcsin(\\sin\\epsilon\\sin\\lambda),\\quad h_{noon}=90^\\circ-|\\phi-\\delta|',
 'Rotate the globe view to distinguish the latitude ring, rotation axis and subsolar latitude. Changing orbital season moves the subsolar point north and south and changes the noon Sun angle.',
 ([tilt, latitude, degrees, view], time) => {
  const a = phase(degrees, time, .2), declination = Math.asin(Math.sin(tilt * rad) * Math.sin(a));
  const project = camera(view, [0, 0], .54);
  const at = (lat: number, lon: number): Point => project([Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]);
  const parallels = [-60, -30, 0, 30, 60].map(lat => L(sampled(u => at(lat * rad, tau * u)), ink, 1));
  const selected = L(sampled(u => at(latitude * rad, tau * u)), cyan, 2.5);
  const subsolar = at(declination, 0), rayStart = project([1.56 * Math.cos(declination), 0, 1.56 * Math.sin(declination)]);
  return {lines: [L(orbit(0, 0, .54), white, 1), ...parallels, selected,
    L([project([0, 0, -1.2]), project([0, 0, 1.2])], white, 1), ...arrow(rayStart, subsolar, gold)],
   dots: [D(...subsolar, 5, gold, 'Subsolar point'), D(...at(latitude * rad, 0), 5, cyan, 'Selected latitude')],
   metrics: [M('Noon Sun altitude', 90 - Math.abs(latitude - declination / rad), '°'), M('Subsolar latitude', declination / rad, '°')],
   data: [S('Noon Sun altitude (°) by season angle (°)', 360, x => 90 - Math.abs(latitude - Math.asin(Math.sin(tilt * rad) * Math.sin(x * rad)) / rad))]};
 });

add('Pulsar lighthouse', [
 P('Magnetic tilt', 5, 80, 1, 38, '°'),
 P('Observer from spin axis', 5, 90, 1, 45, '°'),
 P('Beam half-width', 1, 25, 1, 12, '°'),
 P('Rotation phase', 0, 360, 1, 22, '°')
], '\\cos\\psi=\\cos i\\cos\\alpha+\\sin i\\sin\\alpha\\cos\\phi',
 'The magnetic pole sweeps a cone in three dimensions. A pulse occurs only when the observer enters that beam. One pole and a beam with a sharp edge are shown.',
 ([tilt, observer, width, degrees], time) => {
  const a = phase(degrees, time, 1.3), t = tilt * rad, i = observer * rad;
  const cosine = (f: number) => Math.cos(i) * Math.cos(t) + Math.sin(i) * Math.sin(t) * Math.cos(f);
  const gap = Math.acos(Math.max(-1, Math.min(1, cosine(a)))) / rad, visible = gap <= width;
  const project = camera(26, [0, -.19], .7);
  const pole = (f: number) => project([Math.sin(t) * Math.cos(f), Math.sin(t) * Math.sin(f), Math.cos(t)]);
  const sight = project([Math.sin(i), 0, Math.cos(i)]), origin = project([0, 0, 0]), beam = pole(a);
  return {lines: [L(sampled(u => pole(tau * u)), violet), L([origin, project([0, 0, 1.13])], ink),
    ...arrow(origin, sight, cyan), ...arrow(origin, beam, visible ? white : gold)],
   dots: [D(...origin, 16, violet, 'Neutron star'), D(...sight, 5, cyan, 'Observer'), D(...beam, 7, visible ? white : gold, 'Beam axis')],
   metrics: [M('Beam–observer angle', gap, '°'), ['Pulse detection', visible ? 'In beam' : 'Outside beam']],
   data: [S('Synthetic pulse versus rotation phase (°)', 360, x => Number(cosine(x * rad) >= Math.cos(width * rad)))]};
 });

add('Planetary escape speed', [
 P('Planet mass', .1, 12, .1, 1, 'Earth masses'),
 P('Launch radius', .5, 8, .1, 1, 'Earth radii'),
 P('Radial launch speed', 0, 45, .25, 12, 'km/s')
], 'v_e=\\sqrt{2GM/R},\\quad \\varepsilon=v^2/2-GM/R',
 'Launch a test particle straight up without drag. The energy diagram shows whether it turns back at a finite radius or escapes. The horizontal axis is inverse radius, so the left edge represents infinity.',
 ([mass, radius, speed]) => {
  const gravitational = 62.565 * mass / radius, kinetic = speed ** 2 / 2;
  const energy = kinetic - gravitational, scale = Math.max(gravitational, Math.abs(energy), 1), y = .57 * energy / scale;
  const x0 = -.72, x1 = .74, turn = x0 + (x1 - x0) * (-energy / gravitational);
  return {lines: [L([[x0, 0], [x1, 0]], ink), L([[x0, 0], [x1, -.57 * gravitational / scale]], violet, 3),
    L([[x0, y], [x1, y]], gold, 2), L([[x1, -.57 * gravitational / scale], [x1, y]], cyan, 2)],
   dots: [D(x0, 0, 4, white, 'Infinity'), D(x1, y, 5, cyan, 'Launch energy'),
    ...(energy < 0 ? [D(turn, y, 6, gold, 'Turning point')] : [])],
   metrics: [M('Surface escape speed', Math.sqrt(2 * gravitational), 'km/s'),
    M('Specific orbital energy', energy, 'km²/s²'), ['Trajectory', energy >= 0 ? 'Unbound' : 'Bound']],
   data: [S('Specific potential (km²/s²) versus inverse radius (R/r)', 1, x => -gravitational * x)]};
 });
