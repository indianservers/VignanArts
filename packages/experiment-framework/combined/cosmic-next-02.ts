import {angularDiameterDistance, comovingDistance, luminosityDistance} from './astronomy-cosmology';
import {cosmic} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Frame, type Point} from './tools';

const tau = 2 * Math.PI;
const grid = '#435575';
const coral = '#ff917d';

const sample = (fn: (fraction: number) => Point, count = 96) =>
 Array.from({length: count + 1}, (_, index) => fn(index / count));
const ring = (center: Point, rx: number, ry = rx) =>
 sample(u => [center[0] + rx * Math.cos(tau * u), center[1] + ry * Math.sin(tau * u)], 64);
const polar = (angle: number, radius: number, center: Point = [0, 0]): Point =>
 [center[0] + radius * Math.cos(angle), center[1] + radius * Math.sin(angle)];

const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const rect = (left: number, bottom: number, right: number, top: number) =>
 L([[left, bottom], [right, bottom], [right, top], [left, top], [left, bottom]], grid, 1.4);
const track = (parameter: number, label: string, u: number, min: Point, max: Point) => ({
 parameter, label, min, max, at: [min[0] + u * (max[0] - min[0]), min[1] + u * (max[1] - min[1])] as Point
});
const signal = (label: string, points: Point[]) => ({label, points});
const wrap = (a: number, cycle: number) => ((a % cycle) + cycle) % cycle;
const map = (v: number, min: number, max: number, start: number, end: number) =>
 start + (end - start) * (v - min) / (max - min);

const hydrogen = [486.13, 656.28], sodium = [588.995, 589.592];

add('Spectral absorption lines', [
 P('Hydrogen cell column', 0, 3, .05, .85), P('Sodium cell column', 0, 3, .05, 1.4),
 select('Spectroscope view', ['Visible spectrum', 'Sodium doublet']),
 P('Wavelength cursor', 0, 100, .1, 52, '% of displayed range')
], String.raw`I/I_0=e^{-\tau_\mathrm H-\tau_\mathrm{Na}}`,
 'Insert hydrogen and sodium by raising their gas-cell columns, then sweep the cursor across the transmitted beam. A cooler gas absorbs light at specific atomic transitions. The coarse visible scan uses deliberately widened teaching lines. The doublet view resolves the two sodium lines separately.',
 ([h, na, zoom, cursor]) => {
  const [lo, hi] = zoom ? [586.5, 592] : [450, 680];
  const width = zoom ? .14 : 1.4;
  const wavelength = map(cursor, 0, 100, lo, hi);
  const absorb = (x: number, lines: number[], column: number) => lines.reduce(
   (depth, center, i) => depth + column * (i ? .65 : 1) * Math.exp(-.5 * ((x - center) / width) ** 2), 0);
  const transmission = (x: number) => Math.exp(-absorb(x, hydrogen, h) - absorb(x, sodium, na));
  const x = (nm: number) => map(nm, lo, hi, -.80, .80);
  const data = signal('Normalized flux by wavelength (nm)', sample(u => [lo + u * (hi - lo), transmission(lo + u * (hi - lo))], 320));
  const coloredStrip = Array.from({length: 161}, (_, i) => {
   const nm = lo + (hi - lo) * i / 160;
   return L([[x(nm), .40], [x(nm), .57]], 'hsla(' + Math.max(0, (660 - nm) * 1.16) + ',90%,57%,' + transmission(nm) + ')', 5);
  });
  const notes: Frame['dots'] = zoom
   ? [D(x(sodium[0]), .20, 3, gold, 'Na D₂'), D(x(sodium[1]), .11, 3, gold, 'Na D₁')]
   : [D(x(hydrogen[0]), .17, 3, cyan, 'Hβ'), D(x(sodium[0]), .17, 3, gold, 'Na'), D(x(hydrogen[1]), .17, 3, cyan, 'Hα')];
  return {
   lines: [...coloredStrip, rect(-.80, -.63, .80, -.02),
    L(data.points.map(([nm, flux]) => [x(nm), -.63 + .59 * flux]), white, 2.7),
    L([[x(wavelength), -.65], [x(wavelength), .61]], cyan, 1.5), L([[-.8, -.75], [.8, -.75]], grid)],
   dots: [...notes, D(-.76, .67, 4, white, 'Transmitted spectrum')],
   handles: [track(3, 'Sweep wavelength cursor', cursor / 100, [-.8, -.75], [.8, -.75])],
   metrics: [M('Wavelength sampled', wavelength, 'nm'), M('Transmitted fraction', transmission(wavelength) * 100, '%'),
    M('Hydrogen Hα transmission', transmission(hydrogen[1]) * 100, '%'), M('Sodium D₂ transmission', transmission(sodium[0]) * 100, '%')],
   data: [data]
  };
 });

add('Spiral density waves', [
 P('Inner tracer radius', .16, .76, .01, .32, 'disk units'), P('Outer tracer radius', .22, .84, .01, .74, 'disk units'),
 P('Pattern speed', .65, 2.4, .025, 1.2, 'rad / time unit'), P('Elapsed time', 0, 18, .1, 1.4, 'time units'),
 select('Reference frame', ['Follow spiral pattern', 'Galaxy frame'])
], String.raw`\Omega_\mathrm{star}=v_c/r,\qquad r_\mathrm{cor}=v_c/\Omega_p`,
 'Pin two tracer stars and follow them in the spiral frame. The disk follows a flat circular speed, and the prescribed two-arm pattern rotates at one angular speed. Inside corotation a tracer overtakes an arm. Outside corotation the arm overtakes it.',
 ([first, second, patternSpeed, elapsed, inertial], time) => {
  const vc = .6, corotation = vc / patternSpeed, t = elapsed + .35 * time;
  const center: Point = [-.17, .02];
  const crest = (r: number) => 2.55 * Math.log(r / .4) + inertial * patternSpeed * t;
  const relative = (r: number) => vc / r - patternSpeed;
  const star = (r: number, lookback = 0) => crest(r) + relative(r) * t - (relative(r) + inertial * patternSpeed) * lookback;
  const plotX = (r: number) => map(r, .16, .94, .49, .89);
  const plotY = (w: number) => map(w, -2, 3.2, -.41, .46);
  return {
   lines: [
    ...[.16, .32, .48, .64, .81].map(r => L(ring(center, r, .8 * r), grid, .8)),
    ...[0, Math.PI].flatMap(offset => [-.115, -.055, 0, .055, .115].map((width, i) => L(sample(u => {
     const r = .11 + .69 * u, a = crest(r) + offset + width;
     return [center[0] + r * Math.cos(a), center[1] + .8 * r * Math.sin(a)];
    }), ['#414379', '#6762b1', violet, '#6762b1', '#414379'][i], i === 2 ? 3 : 1.6))),
    ...(corotation <= .84 ? [L(ring(center, corotation, .8 * corotation), green, 1.5)] : []),
    ...[first, second].map((r, i) => L(sample(u => [center[0] + r * Math.cos(star(r, u)), center[1] + .8 * r * Math.sin(star(r, u))]), i ? cyan : gold, 2)),
    L([[.49, plotY(0)], [.89, plotY(0)]], grid), L(sample(u => [plotX(.16 + .78 * u), plotY(relative(.16 + .78 * u))]), violet, 2),
    L([[-.89, -.74], [-.26, -.74]], grid), L([[.18, -.74], [.84, -.74]], grid)
   ],
   dots: [D(...center, 9, white), ...[first, second].flatMap((r, i) => {
    const point: Point = [center[0] + r * Math.cos(star(r)), center[1] + .8 * r * Math.sin(star(r))];
    return [D(...point, 5, i ? cyan : gold, i ? 'B' : 'A'), D(plotX(r), plotY(relative(r)), 4, i ? cyan : gold)];
   }), D(.49, .56, 3, violet, 'Star − arm speed'), D(-.76, -.64, 3, gold, 'Tracer A radius'), D(.24, -.64, 3, cyan, 'Tracer B radius')],
   handles: [track(0, 'Move tracer A radially', (first - .16) / .60, [-.89, -.74], [-.26, -.74]),
    track(1, 'Move tracer B radially', (second - .22) / .62, [.18, -.74], [.84, -.74])],
   metrics: [M('Corotation radius', corotation, 'disk units'), M('Tracer A relative speed', relative(first), 'rad / time unit'),
    M('Tracer B relative speed', relative(second), 'rad / time unit')],
   data: [S('Relative angular speed by radius', .94, relative, .16)]
  };
 });

type Vector = [number, number, number];
const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const product = (a: Vector, b: Vector): Vector => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const latitudeAxis = (altitude: number, azimuth: number): Vector =>
 [Math.cos(altitude) * Math.sin(azimuth), Math.cos(altitude) * Math.cos(azimuth), Math.sin(altitude)];
function rotate(v: Vector, axis: Vector, angle: number): Vector {
 const vCross = product(axis, v), parallel = dot(v, axis), s = Math.sin(angle), c = Math.cos(angle);
 const component = (i: number) => v[i] * c + vCross[i] * s + axis[i] * parallel * (1 - c);
 return [component(0), component(1), component(2)];
}

add('Equatorial mount alignment', [
 P('Observatory latitude', -65, 65, 1, 30, '°'), P('Polar-axis altitude', 0, 85, 1, 21, '°'),
 P('Polar-axis heading', 0, 360, 1, 14, '° clockwise of N'), P('Tracking exposure', 0, 6, .05, 2.4, 'h')
], String.raw`\theta=2\pi t/(23.9345\,\mathrm h)`,
 'Adjust altitude and compass heading until the gold polar shaft meets the visible celestial pole. During the exposure the telescope rotates at the sidereal rate. When the axes agree the guide star stays centered. The detector inset magnifies drift.',
 ([latitude, altitude, azimuth, exposure], time) => {
  const hemi = latitude < 0 ? -1 : 1;
  const pole = latitudeAxis(Math.abs(latitude) * rad, hemi < 0 ? Math.PI : 0);
  const mount = latitudeAxis(altitude * rad, azimuth * rad);
  const initial: Vector = [1, 0, 0], northInFinder: Vector = [0, 0, 1];
  const localToFinder = (h: number) => {
   const ang = -hemi * tau * h / 23.9345;
   return rotate(rotate(initial, pole, ang), mount, -ang);
  };
  const elapsed = Math.min(6, exposure + time * .05);
  const miss = (h: number) => Math.acos(Math.max(-1, Math.min(1, localToFinder(h)[0]))) / rad;
  const dome = ([x, y, z]: Vector): Point => [-.5 + .35 * (y + .34 * x), -.08 + .35 * (z - .29 * x)];
  const finder = (h: number): Point => {
   const relative = localToFinder(h);
   return [.50 + .28 * relative[1], .16 + .28 * dot(relative, northInFinder)];
  };
  const start = dome([0, 0, 0]);
  return {
   lines: [L(sample(u => dome([Math.sin(tau * u), Math.cos(tau * u), 0])), white, 2),
    ...[0, Math.PI / 4, Math.PI / 2].map(a => L(sample(u => dome(latitudeAxis(u * Math.PI, a))), grid)),
    ...arrow(start, dome(pole), cyan), ...arrow(start, dome(mount), gold),
    rect(.16, -.17, .84, .48), L([[.2, .16], [.80, .16]], grid), L([[.5, -.13], [.5, .44]], grid),
    L(sample(u => finder(elapsed * u)), violet, 2.5), L([[-.84, -.63], [-.23, -.63]], grid), L([[.19, -.63], [.80, -.63]], grid)],
   dots: [D(...start, 6, white), D(...dome(pole), 5, cyan), D(...dome(mount), 5, gold), D(...finder(elapsed), 5, violet),
    D(-.76, .57, 3, cyan, 'Celestial pole'), D(-.76, .45, 3, gold, 'Mount axis'), D(.24, .57, 4, violet, 'Guide-star trail'),
    D(-.77, -.50, 3, gold, 'Axis altitude'), D(.25, -.50, 3, gold, 'Compass heading')],
   handles: [track(1, 'Raise the polar shaft', altitude / 85, [-.84, -.63], [-.23, -.63]),
    track(2, 'Turn to the celestial pole', azimuth / 360, [.19, -.63], [.80, -.63])],
   metrics: [M('Polar-axis separation', Math.acos(Math.max(-1, Math.min(1, dot(pole, mount)))) / rad, '°'),
    M('Guide-star displacement', miss(elapsed), '°'), ['Visible pole', hemi < 0 ? 'South celestial pole' : 'North celestial pole']],
   data: [S('Guide displacement (degrees) by exposure hour', 6, miss)]
  };
 });

const coreTemperature = 95;
function cometState(distance: number, burial: number, duration: number) {
 const diffusion = 1e-8, heatConductivity = .035, iceDensity = 180, latentHeat = 2.83e6;
 const flux = (1 - .04) * 1361 / (2 * distance ** 2);
 const surface = (flux / (.95 * 5.670374419e-8)) ** .25;
 let front = burial;
 let mass = 0, vapor = 0;
 const seconds = duration * 86400, step = seconds / 180;
 const history: Point[] = [[0, front * 100]];
 const profileAt = (depth: number, t: number) => {
  const x = depth / (2 * Math.sqrt(diffusion * Math.max(1, t)));
  const p = 1 / (1 + .3275911 * x);
  const erfc = p * (.254829592 + p * (-.284496736 + p * (1.421413741 + p * (-1.453152027 + p * 1.061405429)))) * Math.exp(-(x ** 2));
  return coreTemperature + (surface - coreTemperature) * erfc;
 };
 for(let i = 0; i < 180; i++) {
  const elapsed = (i + 1) * step;
  const noSublimation = profileAt(front, elapsed);
  const availableFlux = heatConductivity * Math.max(0, noSublimation - coreTemperature) / Math.max(.012, front);
  const transport = (temperature: number) => Math.exp(9.550426 - 5723.265 / temperature + 3.53068 * Math.log(temperature) - .00728332 * temperature)
    * Math.sqrt(.018015 / (2 * Math.PI * 8.314 * temperature)) / (1 + 110 * front);
  const energyLimit = (temperature: number) => availableFlux * (noSublimation - temperature) / Math.max(1, noSublimation - coreTemperature) / latentHeat;
  let lo = coreTemperature, hi = noSublimation;
  for (let k = 0; k < 16; k++) {
   const mid = (lo + hi) / 2;
   if (transport(mid) > energyLimit(mid)) hi = mid;
   else lo = mid;
  }
  vapor = Math.min(transport((lo + hi) / 2), Math.max(0, energyLimit((lo + hi) / 2)));
  mass += vapor * step;
  front += vapor * step / iceDensity;
  history.push([elapsed / 86400, 100 * front]);
 }
 return {front, mass, vapor, history, profile: (depth: number) => profileAt(depth, seconds)};
}

add('Comet sublimation front', [
 P('Distance from Sun', .6, 5, .05, 1.25, 'AU'), P('Deep ice starts at', 5, 50, 1, 18, 'cm'),
 P('Days under constant illumination', 1, 90, 1, 22, 'days'), P('Depth probe', 0, 62, 1, 12, 'cm')
], String.raw`\Delta z=\Delta m/\rho_\mathrm{ice},\qquad \mathcal F_\mathrm{absorbed}\propto R^{-2}`,
 'Hold the comet at one distance and extend the heating duration. Compare shallow ice with ice under a thicker dust layer. Heat diffuses downward, ice escapes as vapor, and the dry layer grows. The educational model estimates transient heating and balances vapor loss with available heat at the ice front. The probe reports the diffusion-only temperature before sublimation cooling.',
 ([distance, burial, duration, probe]) => {
  const shallow = cometState(distance, .04, duration), deep = cometState(distance, burial / 100, duration);
  const depthY = (cm: number) => .51 - cm * .017;
  const columns = [shallow, deep].map((state, i) => {
   const x = i ? .13 : -.75;
   const cutaway = Array.from({length: 44}, (_, j) => {
    const depth = 1.4 * j, ice = depth >= 100 * state.front;
    const temperature = state.profile(depth / 100), heat = Math.min(1, Math.max(0, (temperature - 95) / 210));
    return L([[x, depthY(depth)], [x + .52, depthY(depth)]], ice ? 'hsl(195,48%,' + (27 + 35 * heat) + '%)' : 'hsl(25,46%,' + (26 + 37 * heat) + '%)', 6);
   });
   const frontY = depthY(Math.min(62, 100 * state.front));
   return {lines: [...cutaway, L([[x - .02, frontY], [x + .55, frontY]], cyan, 2),
    L([[x - .02, depthY(probe)], [x + .55, depthY(probe)]], white, 1)], dots: [
    D(x, -.69, 3, cyan, i ? 'Deep column' : 'Shallow column'),
    ...Array.from({length: Math.min(24, Math.floor(state.vapor * 2e7))}, (_, j) =>
     D(x + .04 + .44 * wrap(j * .618, 1), .55 + .22 * wrap(j * .379, 1), 1.4, '#f7d4a4'))]};
  });
  return {
   lines: [...columns.flatMap(c => c.lines), L([[.79, .51], [.79, depthY(62)]], grid)],
   dots: columns.flatMap(c => c.dots),
   handles: [track(3, 'Lower the temperature probe', probe / 62, [.79, .51], [.79, depthY(62)])],
   metrics: [M('Shallow front depth', shallow.front * 100, 'cm'), M('Deep front depth', deep.front * 100, 'cm'),
    M('Shallow escaped mass', shallow.mass, 'kg/m²'), M('Deep escaped mass', deep.mass, 'kg/m²'),
    M('Diffusion-only probe temperature', deep.profile(probe / 100), 'K')],
   data: [signal('Shallow front depth (cm) by day', shallow.history), signal('Deep front depth (cm) by day', deep.history),
    S('Diffusion-only temperature (K) by depth (cm)', 62, depth => deep.profile(depth / 100))]
  };
 });

add('Roche limit comparison', [
 P('Primary density', .4, 6, .05, 1.4, 'g/cm³'), P('Satellite density', .35, 6, .05, 1.4, 'g/cm³'),
 P('Satellite orbital radius', 1.05, 8, .05, 2, 'primary radii')
], String.raw`d_R=C R_p(\rho_p/\rho_s)^{1/3}`,
 'Drag the same orbital separation across both panels. Tides are the difference in gravitational acceleration across a satellite. The elementary spherical estimate gives a smaller limit than the deformable fluid approximation. Distortion and breakup sketches illustrate the thresholds.',
 ([primary, satellite, distance]) => {
  const ratio = Math.cbrt(primary / satellite), spherical = 1.26 * ratio, fluid = 2.44 * ratio;
  const toX = (r: number) => map(r, 1.05, 8, -.55, .86);
  const scene = (y: number, limit: number, deform: boolean) => {
   const body: Point = [toX(distance), y], boundary = toX(limit), broken = distance < limit;
   const tidal = Math.min(1.4, (limit / distance) ** 2);
   const stretch = deform ? 1 + .7 * tidal : 1;
   const color = deform ? violet : cyan;
   return {lines: [L([[-.55, y], [.86, y]], grid), L([[-.55, y], [boundary, y]], color, 3),
    L([[boundary, y - .12], [boundary, y + .14]], color, 1.5), L(ring([-.70, y], .10), white, 2),
    ...(!broken ? [L(ring(body, .072 * stretch, .085 / Math.sqrt(stretch)), gold, 2)] : []),
    ...arrow([body[0] - .08 * stretch, y], [body[0] - .13 - .045 * tidal, y], coral),
    ...arrow([body[0] + .08 * stretch, y], [body[0] + .13 + .045 * tidal, y], coral)],
    dots: [D(-.75, y + .21, 3, color, deform ? 'Deformable fluid' : 'Spherical estimate'),
     ...(broken ? [-.08, -.03, .025, .095].map((dx, i) => D(body[0] + dx, y + Math.sin(i * 2.8) * .10, 3 + (i % 2), gold)) : [])]};
  };
  const panels = [scene(.35, spherical, false), scene(-.17, fluid, true)];
  return {
   lines: [...panels.flatMap(p => p.lines), L([[toX(1.05), -.65], [toX(8), -.65]], grid)],
   dots: [...panels.flatMap(p => p.dots), D(-.53, -.53, 3, gold, 'Orbital separation')],
   handles: [track(2, 'Move the satellite inward or outward', (distance - 1.05) / 6.95, [toX(1.05), -.65], [toX(8), -.65])],
   metrics: [M('Spherical Roche limit', spherical, 'primary radii'), M('Fluid Roche limit', fluid, 'primary radii'),
    ['Separation regime', distance < spherical ? 'Inside both estimates' : distance < fluid ? 'Inside fluid estimate' : 'Outside both estimates']],
   data: [S('Fluid limit (primary radii) by satellite density (g/cm³)', 6, rho => 2.44 * Math.cbrt(primary / rho), .35),
    S('Spherical limit (primary radii) by satellite density (g/cm³)', 6, rho => 1.26 * Math.cbrt(primary / rho), .35)]
  };
 });

add('Sidereal time', [
 P('Mean solar days since reference transit', 0, 12, .02, 1, 'days'), P('Observer longitude', -180, 180, 1, 0, '° east'),
 P('Star right ascension', 0, 24, .05, 0, 'h')
], String.raw`H=\mathrm{LST}-\alpha,\qquad\mathrm{LST}=\left(24t/T_{sid}+\lambda/15^\circ\right)\bmod24\,\mathrm h`,
 'At local sidereal time equal to its right ascension, a star crosses the upper meridian. Turn the longitude ring using the lower control and replay one mean solar day. Earth makes a little more than one turn relative to the stars, advancing the sidereal clock by about four minutes beyond a full turn.',
 ([days, lon, ra], time) => {
  const hours = days * 24 + time / 20, lonHours = lon / 15;
  const solar = hours + lonHours, sidereal = hours * 24 / 23.9344696 + lonHours;
  const hourAngle = wrap(sidereal - ra + 12, 24) - 12;
  const c: Point = [-.31, .02], clock = (h: number, r: number) => polar(Math.PI / 2 - tau * h / 24, r, c);
  const horizonX = map(hourAngle, -12, 12, .23, .87);
  return {
   lines: [L(ring(c, .57), grid, 1.5), L(ring(c, .47), cyan, 1.6), L(ring(c, .35), gold, 1.6),
    ...Array.from({length: 24}, (_, i) => L([clock(i, i % 6 ? .48 : .50), clock(i, .56)], grid)),
    L([c, clock(solar, .34)], gold, 3), L([c, clock(sidereal, .46)], cyan, 3),
    L([[.22, -.12], [.88, -.12]], white, 1.5), L([[.55, -.24], [.55, .30]], violet, 2), L([[horizonX, -.12], [horizonX, .12]], green, 2),
    L([[-.85, -.68], [.81, -.68]], grid)],
   dots: [D(...clock(ra, .54), 5, green), D(.23, .52, 3, cyan, 'Sidereal hand'), D(.23, .41, 3, gold, 'Mean solar hand'),
    D(.48, -.29, 3, violet, 'Meridian'), D(horizonX, .13, 5, green, 'Star'), D(-.76, -.57, 3, white, 'Observer longitude')],
   handles: [track(1, 'Rotate observer longitude', (lon + 180) / 360, [-.85, -.68], [.81, -.68])],
   metrics: [M('Local sidereal time', wrap(sidereal, 24), 'h'), M('Mean solar clock', wrap(solar, 24), 'h'),
    M('Star hour angle', hourAngle, 'h'), M('Sidereal lead since reference transit', (sidereal - solar) * 60, 'min')],
   data: [S('Sidereal lead (minutes) by elapsed mean solar day', 12, day => 1440 * day * (24 / 23.9344696 - 1))]
  };
 });

add('Meteor radiant geometry', [
 P('Radiant azimuth offset', -26, 26, 1, 13, '°'), P('Radiant altitude offset', -22, 22, 1, 7, '°'),
 P('Detected shower trails', 2, 10, 1, 5), select('Sky layers', ['Meteor streaks', 'Extend streaks backward', 'Parallel paths in space']),
 P('Candidate radiant azimuth', -34, 34, 1, 0, '°'), P('Candidate radiant altitude', -34, 34, 1, 0, '°')
], String.raw`(u,v)=(x/z,y/z),\qquad \mathbf r\parallel-\mathbf v_\mathrm{meteor}`,
 'Find the common direction from which the shower streaks emerge. Drag the two candidate coordinates, then reveal the backward extensions. The stars and airglow are illustrative. The meteor tracks are computed by projecting parallel space paths toward an observer.',
 ([azimuth, altitude, count, view, guessAz, guessAlt]) => {
  const ax = Math.tan(azimuth * rad), ay = Math.tan(altitude * rad);
  const project = ([x, y, z]: Vector): Point => [-.16 + .74 * x / z, .10 + .76 * y / z];
  const overhead = ([x, y, z]: Vector): Point => [-.45 + .21 * x + .11 * y + .12 * z, -.42 + .12 * y + .18 * z];
  const paths = Array.from({length: count}, (_, i) => {
   const phase = tau * i / count + .21, distance = .51 + .13 * Math.cos(i * 2.3);
   const offset = polar(phase, distance);
   const inSpace = (z: number): Vector => [offset[0] + ax * z, offset[1] + ay * z, z];
   return {start: inSpace(.98 + .09 * (i % 3)), end: inSpace(.74 + .09 * (i % 3))};
  });
  const radiant = project([ax, ay, 1]);
  const guess = project([Math.tan(guessAz * rad), Math.tan(guessAlt * rad), 1]);
  const normalized = (v: Vector) => Math.sqrt(dot(v, v));
  const a: Vector = [ax, ay, 1], b: Vector = [Math.tan(guessAz * rad), Math.tan(guessAlt * rad), 1];
  const error = Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (normalized(a) * normalized(b))))) / rad;
  const actual = view === 2 ? overhead : project;
  return {
   lines: [L(ring([-.16, .10], .73, .65), grid, 1.6),
    ...paths.flatMap(({start,end}) => [
     ...(view === 1 ? [L([radiant, project(start)], grid, 1.5)] : []), L([actual(start), actual(end)], cyan, 2.5)]),
    ...(view === 2 ? paths.map(({start}) => L([overhead([0, 0, 0]), overhead(start)], grid, 1)) :
     [L([[guess[0] - .029, guess[1]], [guess[0] + .029, guess[1]]], gold), L([[guess[0], guess[1] - .035], [guess[0], guess[1] + .035]], gold)]),
    L([[-.78, -.70], [.71, -.70]], grid), L([[.73, -.45], [.73, .52]], grid)],
   dots: [...paths.map(({end}) => D(...actual(end), 2.5, white)),
    ...(view === 1 ? [D(...radiant, 5, cyan, 'Shower radiant')] : []),
    ...(view === 2 ? [D(...overhead([0, 0, 0]), 5, gold, 'Observer')] : [])],
   handles: [track(4, 'Set candidate radiant azimuth', (guessAz + 34) / 68, [-.78, -.70], [.71, -.70]),
    track(5, 'Set candidate radiant altitude', (guessAlt + 34) / 68, [.73, -.45], [.73, .52])],
   metrics: [M('Visible meteor trails', count), M('Candidate error', error, '°')],
   data: [signal('Trail endpoint offsets in gnomonic sky coordinates', paths.map(({end}) => [end[0] / end[2], end[1] / end[2]]))]
  };
 });


const distanceCurve = Array.from({length: 301}, (_, i): Point => {
 const redshift = .2 + 5.8 * i / 300;
 return [redshift, angularDiameterDistance(redshift)];
});
const turnover = distanceCurve.reduce((peak, point) => point[1] > peak[1] ? point : peak);
const arcsecondsPerRadian = 206264.806;

add('Angular diameter distance', [
 P('Test ruler redshift', .2, 6, .01, 3.5), P('Reference ruler redshift', .2, 6, .01, .85), P('Transverse ruler size', 15, 70, 1, 35, 'kpc')
], String.raw`D_A=D_C/(1+z),\qquad\theta\simeq s/D_A`,
 'Compare identical rulers at different redshifts. Move the test ruler to match the reference on the other side of the curve. In this flat expanding model, apparent size bottoms out near redshift 1.6, then grows again. The compared rulers have the same physical length at emission.',
 ([redshift, reference, size]) => {
  const angle = (z: number) => size / 1000 / angularDiameterDistance(z) * arcsecondsPerRadian;
  const data = distanceCurve.map(([z]) => [z, angle(z)] as Point);
  const lo = angle(turnover[0]), hi = angle(.2), x = (z: number) => map(z, .2, 6, -.80, .82);
  const y = (arcseconds: number) => map(arcseconds, lo, hi, -.60, -.12);
  const ruler = (cx: number, z: number, color: string) => {
   const spread = .055 + .16 * angle(z) / hi;
   return [L([[cx - .13, .49], [cx + .13, .49]], white, 4), L([[cx - spread, .26], [cx + spread, .26]], color, 5),
    L([[cx - .13, .49], [cx - spread, .26]], grid), L([[cx + .13, .49], [cx + spread, .26]], grid)];
  };
  return {
   lines: [...ruler(-.44, reference, cyan), ...ruler(.44, redshift, gold),
    rect(-.8, -.65, .82, -.11), L(data.map(([z, a]) => [x(z), y(a)]), violet, 2.5),
    L([[x(turnover[0]), -.65], [x(turnover[0]), -.13]], grid), L([[-.80, -.73], [.82, -.73]], grid)],
   dots: [D(-.57, .62, 3, cyan, 'Reference ruler'), D(.31, .62, 3, gold, 'Test ruler'),
    D(x(turnover[0]), y(lo), 4, white, 'Smallest angle'), D(x(reference), y(angle(reference)), 5, cyan), D(x(redshift), y(angle(redshift)), 5, gold)],
   handles: [track(0, 'Move test ruler through redshift', (redshift - .2) / 5.8, [-.80, -.73], [.82, -.73])],
   metrics: [M('Test angular diameter distance', angularDiameterDistance(redshift), 'Mpc'),
    M('Reference apparent size', angle(reference), '″'), M('Test apparent size', angle(redshift), '″'), M('Smallest-angle redshift', turnover[0])],
   data: [signal('Angular size (arcsec) by redshift', data), signal('Angular diameter distance (Mpc) by redshift', distanceCurve)]
  };
 });

function sersic(index: number) {
 const a = 2 * index;
 // Wilson–Hilferty approximation for the median of a unit-scale gamma distribution.
 const b = a * (1 - 1 / (9 * a)) ** 3;
 const intensity = (r: number) => Math.exp(-b * r ** (1 / index));
 // Integrate in t = b (R/Re)^(1/n); the transformed area density is proportional to t^(2n-1) exp(-t).
 const pdf = (t: number) => t ** (a - 1) * Math.exp(-t);
 const integrate = (limit: number) => {
  let result = 0;
  const step = limit / 256;
  for (let k = 0; k < 256; k++) result += pdf((k + .5) * step);
  return result * step;
 };
 const norm = integrate(55);
 const fraction = (r: number) => integrate(Math.min(55, b * r ** (1 / index))) / norm;
 return {intensity: (r: number) => intensity(r) * b ** a / (tau * index * norm), fraction};
}

add('Surface brightness profiles', [
 P('Comparison Sérsic index', 1, 5, .1, 4), P('Aperture radius', .15, 3.3, .05, 1, 'effective radii'),
 select('Profile view', ['Surface brightness', 'Enclosed light'])
], String.raw`I(R)\propto e^{-b_n(R/R_e)^{1/n}}`,
 'Sweep the aperture ring across two synthetic galaxies with the same total light and effective radius. The index changes the shape of their brightness profile. Compare their centers and outer wings, then switch to enclosed light to locate the half-light radius.',
 ([index, aperture, enclosed]) => {
  const models = [sersic(1), sersic(index)];
  const positions: Point[] = [[-.46, .28], [.46, .28]], colors = [cyan, gold];
  const plotX = (r: number) => map(r, 0, 3.6, -.8, .81);
  const display = (i: number, r: number) => enclosed ? models[i].fraction(r) : 1 + Math.log10(models[i].intensity(r)) / 5;
  const plotY = (v: number) => map(v, 0, 1.5, -.64, -.13);
  const images = positions.flatMap((center, i) => Array.from({length: 48}, (_, band) => {
   const r = (48 - band) / 14.5, iPixel = models[i].intensity(r);
   return L(ring(center, r * .104, r * .109), 'rgba(231,235,255,' + Math.min(.88, .19 * Math.log1p(iPixel * 450)) + ')', 4);
  }));
  return {
   lines: [...images, ...positions.map((center, i) => L(ring(center, aperture * .104, aperture * .109), colors[i], 2)),
    rect(-.8, -.64, .81, -.12), ...(enclosed ? [L([[-.8, plotY(.5)], [.81, plotY(.5)]], grid)] : []),
    ...models.map((_, i) => L(sample(u => [plotX(3.6 * u), plotY(display(i, 3.6 * u))]), colors[i], 2.4)),
    L([[plotX(aperture), -.64], [plotX(aperture), -.13]], white, 1), L([[-.8, -.75], [.81, -.75]], grid)],
   dots: [D(-.62, .70, 3, cyan, 'Exponential disk'), D(.28, .70, 3, gold, 'Comparison galaxy'),
    D(0, -.155, 2.5, white, enclosed ? 'Fraction enclosed' : 'Log surface brightness')],
   handles: [track(1, 'Expand the sampling aperture', (aperture - .15) / 3.15, [-.8, -.75], [.81, -.75])],
   metrics: [M('Disk light inside the aperture', 100 * models[0].fraction(aperture), '%'),
    M('Comparison light inside the aperture', 100 * models[1].fraction(aperture), '%')],
   data: models.flatMap((profile, i) => [S((i ? 'Comparison' : 'Disk') + ' normalized surface brightness by R/Re', 3.6, profile.intensity),
    S((i ? 'Comparison' : 'Disk') + ' enclosed light fraction by R/Re', 3.6, profile.fraction)])
  };
 });

add('Seeing-limited imaging', [
 P('Atmospheric seeing FWHM', 0, 2.6, .05, 1.4, '″'), P('Comparison telescope diameter', .15, 2.4, .05, .8, 'm'),
 P('Star separation', .2, 3.4, .05, 1.1, '″'), P('Detector row', -1.6, 1.6, .05, 0, '″')
], String.raw`w^2\simeq w_\mathrm{seeing}^2+(1.03\lambda/D)^2`,
 'Compare long exposures through a 0.4 m telescope and a larger telescope observing the same double star. The images use display-normalized contrast for comparing resolution. The count metric separately shows light collection. In poor seeing a larger aperture gathers more light with little improvement in image width.',
 ([seeing, aperture, stars, row]) => {
  const sigma = (d: number) => Math.hypot(seeing, 1.03 * 550e-9 * arcsecondsPerRadian / d) / 2.35482;
  const centers: Point[] = [[-.46, .29], [.46, .29]];
  const diameters = [.4, aperture], widths = diameters.map(sigma), colors = [cyan, gold];
  const intensity = (x: number, y: number, sigmaX: number) =>
   (Math.exp(-.5 * ((x + stars / 2) / sigmaX) ** 2) + .67 * Math.exp(-.5 * ((x - stars / 2) / sigmaX) ** 2)) *
    Math.exp(-.5 * (y / sigmaX) ** 2);
  const splice = (i: number) => S((i ? 'Comparison telescope' : 'Reference telescope') + ' row intensity by sky offset (arcsec)', 3.5, x => intensity(x, row, widths[i]), -3.5);
  const traces = [splice(0), splice(1)];
  const images = centers.flatMap(([cx, cy], i) => {
   return Array.from({length: 38 * 23}, (_, j) => {
    const ux = (j % 38) / 37, uy = Math.floor(j / 38) / 22;
    const raw = intensity(map(ux, 0, 1, -3.5, 3.5), map(uy, 0, 1, -1.6, 1.6), widths[i]);
    return D(cx - .35 + .70 * ux, cy - .25 + .50 * uy, 3.5, 'rgba(216,231,255,' + Math.min(.96, raw ** .62) + ')');
   });
  });
  const rowY = map(row, -1.6, 1.6, .04, .54);
  return {
   lines: [...centers.map(([x]) => rect(x - .38, .017, x + .38, .56)),
    ...centers.map(([x], i) => L([[x - .38, rowY], [x + .38, rowY]], colors[i], 1.3)),
    rect(-.80, -.71, .80, -.14),
    ...traces.map((data, i) => L(data.points.map(([x,y]) => [x * .2286, -.71 + .32 * y]), colors[i], 2.45)),
    L([[.91, .04], [.91, .54]], grid)],
   dots: [...images, D(-.78, .68, 3, cyan, '0.4 m reference telescope'), D(.12, .68, 3, gold, 'Comparison telescope')],
   handles: [track(3, 'Sweep the detector row', (row + 1.6) / 3.2, [.91, .04], [.91, .54])],
   metrics: [M('Reference image width (FWHM)', widths[0] * 2.35482, '″'), M('Comparison image width (FWHM)', widths[1] * 2.35482, '″'),
    M('Comparison/reference photon count', (aperture / .4) ** 2, '×')],
   data: traces
  };
 });

function resonanceTrack(initialAngle: number, initialSpeed: number) {
 let angle = initialAngle, speed = initialSpeed;
 const samples: Point[] = [[0, angle]];
 for (let i = 1; i <= 720; i++) {
  speed -= .026 * Math.sin(angle) / 24;
  angle += speed / 24;
  samples.push([i / 24, angle]);
 }
 return samples;
}

add('Resonant asteroid families', [
 select('Population', ['Librating Hilda-type resonance', 'Circulating comparison']), P('Jupiter periods sampled', 1, 30, 1, 10, 'orbits'),
 P('Initial angular offset', 5, 100, 1, 38, '°'), select('Display mode', ['Jupiter-return snapshots', 'Snapshots and continuous trail'])
], String.raw`\phi=3\lambda_J-2\lambda_a-\varpi,\qquad\phi''=-K\sin(\phi-\pi)`,
 'Take one snapshot per Jupiter orbit. Compare the bounded resonant angle of a Hilda-type asteroid with the turning angle of a neighboring circulation case. This averaged pendulum approximation fixes the apsis and eccentricity. It shows repeated conjunction geometry, without predicting the stability of individual asteroids.',
 ([circulating, periods, initialAngle, showTrail]) => {
  const trackData = resonanceTrack(initialAngle * rad, circulating ? .40 : 0).slice(0, periods * 24 + 1);
  const center: Point = [-.40, .04], rJ = .47, rA = rJ * (2 / 3) ** (2 / 3), e = .16;
  const orbitPoint = ([t, offset]: Point) => {
   const meanLongitude = (3 * tau * t - (Math.PI + offset)) / 2;
   const x = meanLongitude + 2 * e * Math.sin(meanLongitude), orbitRadius = rA * (1 - e * Math.cos(meanLongitude));
   return polar(x, orbitRadius, center);
  };
  const markers = trackData.filter(([t]) => t % 1 === 0).map(orbitPoint);
  const z = trackData.at(-1)!;
  const chartY = (degrees: number) => map(degrees, -115, 815, -.32, .52);
  const chartX = (t: number) => map(t, 0, 30, .15, .82);
  return {
   lines: [L(ring(center, rJ), grid, 2), L(ring([center[0] - e * rA, center[1]], rA, rA * Math.sqrt(1 - e ** 2)), white, 1.3),
    rect(.15, -.32, .82, .53), ...[0, 180, 360, 540, 720].map(a => L([[.15, chartY(a)], [.82, chartY(a)]], grid, 1)),
    ...(showTrail ? [L(trackData.map(orbitPoint), violet, 1.1)] : []),
    L(trackData.map(([t,a]) => [chartX(t), chartY(a / rad)]), cyan, 2.5),
    L([[-.74, -.66], [.8, -.66]], grid)],
   dots: [D(...center, 9, white, 'Sun'), D(...polar(0, rJ, center), 7, gold, 'Jupiter'),
    ...markers.map(([x,y], i) => D(x, y, i === markers.length - 1 ? 5.5 : 2.3, cyan)),
    D(.15, .63, 3, cyan, 'Unwrapped angle'), D(-.73, -.54, 3, white, 'Sample at Jupiter’s return')],
   handles: [track(1, 'Record one more Jupiter return', (periods - 1) / 29, [-.74, -.66], [.8, -.66])],
   metrics: [['Resonant-angle behavior', circulating ? 'Circulation preset' : 'Libration preset'],
    M('Latest unwrapped offset from 180°', z[1] / rad, '°'), M('Jupiter returns recorded', periods)],
   data: [signal('Unwrapped resonant offset (degrees) by Jupiter orbit', trackData.map(([t,a]) => [t, a / rad]))]
  };
 });

const mpcMeters = 3.0856775814913673e22;

add('Luminosity distance', [
 P('Test beacon redshift', .05, 4, .025, 1.1), P('Reference beacon redshift', .05, 4, .025, .5),
 P('Intrinsic luminosity', .5, 4, .05, 1, '×10³⁷ W'), select('Shutter', ['Open', 'Closed'])
], String.raw`D_L=(1+z)D_C,\qquad F=L/(4\pi D_L^2)`,
 'Match the detector signal from the reference beacon with the same intrinsic source luminosity. A higher redshift reduces photon energy and lengthens the spacing between arrivals. The packet display illustrates these two factors. The measured bolometric flux also includes geometric spreading.',
 ([z, reference, luminosity, closed], time) => {
  const flux = (redshift: number) => 1e37 * luminosity / (4 * Math.PI * (luminosityDistance(redshift) * mpcMeters) ** 2);
  const scenes = [reference, z].map((redshift, i) => {
   const y = i ? -.31 : .35, color = i ? gold : cyan, rate = 1 / (1 + redshift);
   const packets = closed ? [] : Array.from({length: Math.ceil(9 * rate)}, (_, j) => {
    const x = -.68 + 1.31 * wrap(.20 * time * rate + j / (9 * rate), 1);
    return D(x, y, 1.8 + 5.2 * rate, color);
   });
   const gain = closed ? 0 : Math.max(.02, Math.min(1, map(Math.log10(flux(redshift)), -18, -12, 0, 1)));
   return {
    lines: [L([[-.69, y], [.64, y]], grid, 1.25), rect(.65, y - .10, .84, y + .10), L([[.66, y - .06], [.66 + .16 * gain, y - .06]], color, 4)],
    dots: [D(-.75, y, 10, color), ...packets, D(-.75, y + .15, 3, color, i ? 'Test beacon' : 'Reference beacon')]
   };
  });
  return {
   lines: [...scenes.flatMap(s => s.lines), L([[-.78, -.69], [.82, -.69]], grid)],
   dots: [...scenes.flatMap(s => s.dots), D(.49, .61, 3, white, 'Detector flux')],
   handles: [track(0, 'Reposition test beacon in redshift', (z - .05) / 3.95, [-.78, -.69], [.82, -.69])],
   metrics: [M('Test luminosity distance', luminosityDistance(z), 'Mpc'), M('Test comoving distance', comovingDistance(z), 'Mpc'),
    M('Photon energy / emitted energy', 1 / (1 + z)), M('Photon arrival rate / emitted rate', 1 / (1 + z)),
    M('Test detector flux', closed ? 0 : flux(z), 'W/m²'), M('Reference detector flux', closed ? 0 : flux(reference), 'W/m²')],
   data: [S('Predicted bolometric flux (W/m²) by redshift', 4, flux, .05)]
  };
 });

add('Planetary ring gaps', [
 P('Moon orbital radius', 155000, 230000, 100, 185500, 'km'), P('Occultation probe radius', 92000, 146000, 50, 117550, 'km'),
 P('Moon orbits advanced', 0, 20, 1, 4, 'orbits'), select('Ring profile', ['Saturn-inspired opacity', 'Resonance guide only'])
], String.raw`r_\mathrm{res}=a_m,2^{-2/3},\qquad P(r)/P_m=(r/a_m)^{3/2}`,
 'Drag the occultation probe across the rings, then step forward by one moon period. At the 2:1 resonance a particle makes exactly two turns and returns to the same longitude every time the moon does. Neighboring particles slip in phase. The Saturn-inspired opacity band is schematic and marks where the Cassini Division sits. It stays fixed when you change the moon’s distance.',
 ([moon, probe, revolutions, guide]) => {
  const resonance = moon * 2 ** (-2 / 3), c: Point = [-.21, .27];
  const scale = (r: number) => r / 210000;
  const period = (r: number) => (r / moon) ** 1.5;
  const chartX = (r: number) => map(r, 92000, 146000, -.81, .82);
  const opacity = (r: number) => guide ? .25 : r > 117500 && r < 122150 ? .12 : r < 117500 ? .76 : .54;
  const sceneRings = Array.from({length: 65}, (_, i) => {
   const r = 92000 + 54000 * i / 64;
   return L(ring(c, scale(r), scale(r) * .39), 'rgba(217,196,154,' + opacity(r) + ')', 1.55);
  });
  const sceneR = scale(resonance);
  const phase = (r: number) => tau * wrap(revolutions / period(r), 1);
  const markers = [probe - 1500, probe, probe + 1500];
  const opacityTrace = sample(u => {
   const r = 92000 + u * 54000;
   return [chartX(r), -.62 + opacity(r) * .36];
  });
  const annulus = (radius: number) => L(ring(c, scale(radius), scale(radius) * .39), gold, 1.6);
  return {
   lines: [...sceneRings, L(ring(c, sceneR, sceneR * .39), cyan, 2), annulus(probe),
    rect(-.81, -.67, .82, -.27), L(opacityTrace, violet, 2), L([[chartX(probe), -.67], [chartX(probe), -.27]], gold, 1.5),
    L([[-.81, -.75], [.82, -.75]], grid),
    ...(resonance >= 92000 && resonance <= 146000 ? [L([[chartX(resonance), -.67], [chartX(resonance), -.27]], cyan, 1.5)] : [])],
   dots: [D(...c, 15, white, 'Saturn'), D(-.75, .67, 3, cyan, 'Computed 2:1 radius'),
    D(-.74, -.20, 3, violet, 'Radial opacity'), ...markers.map((r, i) => {
     const a = phase(r), rr = scale(r);
     return D(c[0] + rr * Math.cos(a), c[1] + rr * Math.sin(a) * .39, i === 1 ? 5 : 3, i === 1 ? gold : green);
    })],
   handles: [track(1, 'Move the occultation probe across the rings', (probe - 92000) / 54000, [-.81, -.75], [.82, -.75])],
   metrics: [M('Computed 2:1 radius', resonance, 'km'), M('Particle orbits per moon orbit at probe', 1 / period(probe)),
    M('Probe particle phase after stepping', phase(probe) / rad, '°')],
   data: [S('Schematic opacity by ring radius (km)', 146000, opacity, 92000),
    S('Particle turns per moon orbit by radius (km)', 146000, r => 1 / period(r), 92000)]
  };
 });
