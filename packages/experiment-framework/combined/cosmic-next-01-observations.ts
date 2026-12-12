import {integrate} from '../../numerical-engine';
import {D, L, M, P, S, cyan, gold, green, lab, model, rad, select, violet, white, type Bank, type Frame, type Point} from './tools';

const tau = 2 * Math.PI;
const guide = '#4a5e84';
const dim = '#2c3f62';
export const cosmicNextObservations: Bank = {};
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmicNextObservations, name, model(...args));
const sample = (count: number, at: (fraction: number) => Point) => Array.from({length: count + 1}, (_, i) => at(i / count));
const ring = ([x, y]: Point, rx: number, ry = rx) => sample(72, u => [x + rx * Math.cos(tau * u), y + ry * Math.sin(tau * u)]);
const track = (label: string, parameter: number, u: number, min: Point, max: Point): NonNullable<Frame['handles']>[number] =>
 ({label, parameter, min, max, at: [min[0] + (max[0] - min[0]) * u, min[1] + (max[1] - min[1]) * u]});

let pairedTransits: number[] | undefined;
function interactingTransitTimes() {
 if (pairedTransits) return pairedTransits;
 const outerRadius = 2.08 ** (2 / 3);
 const masses = [1, .00009, .0011];
 const rate = (state: number[]) => state.map((_, i) => {
  const field = i % 4;
  const offset = i - field;
  if (field < 2) return state[i + 2];
  return masses.reduce((sum, mass, body) => {
   const j = 4 * body;
   if (j === offset) return sum;
   const dx = state[j] - state[offset], dy = state[j + 1] - state[offset + 1];
   return sum + mass * (field === 2 ? dx : dy) / Math.hypot(dx, dy) ** 3;
  }, 0);
 });
 const out = [0], dt = .018;
 let s = [0, 0, 0, 0, 1, 0, 0, Math.sqrt(1 + masses[1]), 0, outerRadius, -Math.sqrt((1 + masses[2]) / outerRadius), 0];
 for (let i = 0; i < 12000 && out.length < 30; i++) {
  const next = integrate(s, dt, rate, dt);
  const before = s[5] - s[1], after = next[5] - next[1];
  if (before < 0 && after >= 0 && next[4] > next[0]) out.push((i - before / (after - before)) * dt);
  s = next;
 }
 pairedTransits = out;
 return out;
}

add('Transit timing variations', [
 select('Gravitational model', ['Planet pair', 'Isolated inner planet']),
 P('Second ephemeris anchor', 2, 29, 1, 27),
 P('Inspect transit number', 0, 29, 1, 9)
], String.raw`O-C=t_n-(t_0+nP_{fit})`,
 'Set the second anchor of an ephemeris and compare the expected cadence with the observed transit dips. The planet-pair preset integrates synthetic coplanar orbits near 2:1 and the isolated preset has a constant period. The line of sight lies in the orbital plane.',
 ([mode, anchor, current]) => {
  const times = mode === 0 ? interactingTransitTimes().map(t => t * 8 / tau) : Array.from({length: 30}, (_, i) => 8 * i);
  const residual = (i: number) => 1440 * (times[i] - i * times[anchor] / anchor);
  const data = times.map((_, i): Point => [i, residual(i)]);
  const range = Math.max(20, ...data.map(([, y]) => Math.abs(y)));
  const chart = ([i, y]: Point): Point => [-.78 + 1.52 * i / 29, -.29 + .23 * y / range];
  const handle = track('Fit ephemeris through a transit', 1, (anchor - 2) / 27, chart([2, 0]), chart([29, 0]));
  const dip = (x: number) => .38 - .17 * Math.exp(-((x - .36 * residual(current) / range) ** 2) / .018);
  return {lines: [L([[-.78, .38], [.74, .38]], dim, 1), L([[-.78, .1], [.74, .1]], dim, 1),
   L(sample(94, u => {const x = -.78 + 1.52 * u; return [x, dip(x)];}), cyan, 3),
   L([[0, .15], [0, .51]], violet, 1), L([chart([0, 0]), chart([29, 0])], guide, 2),
   L(data.map(chart), violet, 2), L([chart([current, 0]), chart(data[current])], gold, 2)],
   dots: [...data.map((p, i) => D(...chart(p), i === current ? 7 : 2.5, i === current ? gold : violet)),
    D(0, .51, 2, violet, 'Predicted mid-transit'), D(-.77, .52, 2, cyan, 'Observed flux dip'),
    D(-.78, -.61, 2, white, 'Transit number →'), D(-.78, -.01, 2, white, 'Timing residual'),
    D(...chart([0, 0]), 5, white), D(.36 * residual(current) / range, dip(.36 * residual(current) / range), 4, gold)],
   handles: [handle], metrics: [M('Fitted orbital period', times[anchor] / anchor, 'days'), M('Observed mid-transit', times[current], 'days'),
    M('Observed minus predicted', residual(current), 'min')], data: [{label: 'Mid-transit residual (minutes)', points: data}]};
 });

add('Spectroscopic radial velocity', [
 P('Stellar reflex speed', .02, .32, .01, .15, 'km/s'),
 P('Orbital inclination', 0, 90, 1, 65, '°'),
 P('Orbital phase', 0, 360, 1, 65, '°'),
 P('Measured line offset', -.75, .75, .01, 0, 'pm')
], String.raw`\Delta\lambda/\lambda_0\simeq v_r/c,\quad v_r=V\sin i\sin\phi`,
 'Move the reticle to the center of the absorption dip. Compare the inferred velocity with the model’s line-of-sight speed. Turn the orbit face-on to remove the signal. The spectrum uses a deliberately magnified wavelength-offset axis.',
 ([speed, inclination, degrees, reading = 0]) => {
  const rest = 656.28;
  const pmPerSpeed = rest * 1000 / 299792.458;
  const velocity = (f: number) => speed * Math.sin(inclination * rad) * Math.sin(f * rad);
  const offset = pmPerSpeed * velocity(degrees);
  const x = (pm: number) => -.46 + .43 * pm;
  const y = (flux: number) => -.15 + .68 * flux;
  const profile = (pm: number, center: number) => 1 - .73 * Math.exp(-.5 * ((pm - center) / .14) ** 2);
  const handle = track('Measure the absorption line', 3, (reading + .75) / 1.5, [x(-.75), -.26], [x(.75), -.26]);
  const wave = (f: number): Point => [.07 + .68 * f / 360, .03 + 1.46 * velocity(f)];
  const at = (f: number): Point => [.41 + .22 * Math.cos(f), -.46 + .105 * Math.sin(f) * Math.cos(inclination * rad)];
  return {lines: [L([handle.min, handle.max], guide, 3), L([[x(0), -.17], [x(0), .5]], guide, 1),
   L(sample(100, u => {const p = -.75 + 1.5 * u; return [x(p), y(profile(p, offset))];}), cyan, 3),
   L([[x(reading), -.26], [x(reading), .49]], gold, 1), L([[.07, .03], [.75, .03]], guide, 1),
   L(sample(96, u => wave(u * 360)), violet, 2), L(sample(96, u => at(tau * u)), dim, 2),
   L([at(degrees * rad), [.41, -.46]], white, 1)],
   dots: [D(-.77, .64, 2, cyan, 'Hα absorption'), D(.07, .58, 2, violet, 'Reflex velocity'), D(...wave(degrees), 6, gold),
    D(...at(degrees * rad), 5, cyan), D(.41, -.46, 3, white), D(.15, -.63, 2, white, 'Orbit projection')],
   handles: [handle], metrics: [M('Radial velocity', velocity(degrees), 'km/s'), M('Wavelength offset', offset, 'pm'),
    M('Measured radial velocity', reading / pmPerSpeed, 'km/s'), M('Reticle error', Math.abs(reading - offset), 'pm')],
   data: [S('Reflex radial velocity (km/s) by phase (°)', 360, velocity),
    S('Relative intensity by offset from H-alpha (pm)', .75, p => profile(p, offset), -.75)]};
 });

add('Altazimuth sky tracking', [
 P('Observer latitude', -65, 65, 1, 22, '°'),
 P('Star declination', -65, 65, 1, 42, '°'),
 P('End hour angle', -8, 8, .1, 2, 'h'),
 P('Exposure length', .1, 4, .1, 2, 'h')
], String.raw`\sin h=\sin\varphi\sin\delta+\cos\varphi\cos\delta\cos H`,
 'Follow the target in altitude and azimuth, then compare matched detector exposures. An instrument rotator cancels the change of field orientation, keeping the comparison stars sharp. The geometric horizon clips the tracked exposure and the model omits refraction.',
 ([latitude, declination, hours, duration]) => {
  const phi = latitude * rad, dec = declination * rad;
  const sky = (h: number) => {
   const a = h * tau / 24;
   return [-Math.cos(dec) * Math.sin(a), Math.cos(phi) * Math.sin(dec) - Math.sin(phi) * Math.cos(dec) * Math.cos(a),
    Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(a)] as const;
  };
  const angle = (h: number) => {
   const a = h * tau / 24;
   const qy = Math.cos(phi) * Math.sin(a);
   const qx = Math.sin(phi) * Math.cos(dec) - Math.cos(phi) * Math.sin(dec) * Math.cos(a);
   return Math.hypot(qx, qy) < 1e-9 ? undefined : Math.atan2(qy, qx);
  };
  const times = Array.from({length: 75}, (_, i) => hours - duration + i * duration / 74);
  const relevant = times.filter(h => sky(h)[2] >= 0 && angle(h) !== undefined);
  const start = relevant.length ? angle(relevant[0]) ?? 0 : 0;
  const end = relevant.length ? angle(relevant[relevant.length - 1]) ?? start : start;
  const rotation = Math.atan2(Math.sin(end - start), Math.cos(end - start));
  const drawSky = (h: number): Point => {
   const [east, north, up] = sky(h);
   return [-.47 + .35 * east, .08 + .12 * north + .42 * up];
  };
  const stars: Point[] = [[.069, .063], [-.085, .097], [.04, -.13], [-.112, -.051], [.123, -.029]];
  const image = ([x, y]: Point, q: number, cx: number): Point => [cx + x * Math.cos(q) - y * Math.sin(q), .13 + x * Math.sin(q) + y * Math.cos(q)];
  const centers = [.12, .56];
  const trails = relevant.length ? stars.map(p => L(relevant.map(h => image(p, (angle(h) ?? start) - start, centers[0])), violet, 2)) : [];
  const alt = Math.asin(sky(hours)[2]) / rad;
  const handle = track('Scrub the target hour angle', 2, (hours + 8) / 16, [-.73, -.66], [.73, -.66]);
  return {lines: [L([handle.min, handle.max], guide, 3), L(ring([-.47, .08], .35, .12), guide, 1),
   L(ring([-.47, .08], .35, .42).slice(0, 37), guide, 1),
   ...times.slice(0, -1).map((h, i) => L([drawSky(h), drawSky(times[i + 1])], sky(h)[2] >= 0 ? cyan : dim, 2)),
   ...centers.map(x => L(ring([x, .13], .17), guide, 1)), ...trails],
   dots: [D(...drawSky(hours), 5, sky(hours)[2] >= 0 ? cyan : guide, 'Target'),
    D(-.79, .5, 2, white, 'Local horizon dome'), D(.01, .37, 2, violet, 'Uncompensated'), D(.45, .37, 2, green, 'Derotated'),
    ...centers.map(x => D(x, .13, 4, gold)), ...(relevant.length ? stars.map(p => D(...image(p, 0, centers[1]), 3, green)) : [])],
   handles: [handle], metrics: [M('End altitude', alt, '°'), angle(hours) === undefined ? ['Field angle', 'Undefined at zenith or nadir'] : M('Detector angle change', rotation / rad, '°'),
    M('Visible exposure', relevant.length / times.length * 100, '%')],
   data: [{label: 'Altitude (°) by hour angle (h)', points: times.map(h => [h, Math.asin(sky(h)[2]) / rad])},
    {label: 'Uncompensated field angle (°) by hour angle (h)', points: relevant.map(h => [h, ((angle(h) ?? start) - start) / rad])}]};
 });

add('Asteroid light curve rotation', [
 P('Long / short axis ratio', 1, 2.8, .05, 2),
 P('View from spin axis', 0, 90, 1, 90, '°'),
 P('Elapsed rotation', 0, 16, .1, 2.2, 'h'),
 P('Fold samples by trial period', 2, 12, .1, 8, 'h')
], String.raw`F\propto A_{proj},\qquad\Delta m=2.5\log_{10}(F_{max}/F_{min})`,
 'Rotate an ellipsoid and compare its projected cross-section with folded photometry. The asteroid completes a spin in eight hours in this preset. Its symmetry produces two identical brightness peaks and exposes why half the true period can also appear to fit.',
 ([ratio, aspect, elapsed, trial = 8]) => {
  const width = (time: number) => Math.sqrt(1 + (ratio ** 2 - 1) * (1 - (Math.sin(aspect * rad) * Math.cos(time * tau / 8)) ** 2));
  const max = width(2);
  const data = Array.from({length: 65}, (_, i): Point => [i / 4, width(i / 4)]);
  const fold = (t: number) => (t % trial) / trial;
  const point = (t: number): Point => [-.02 + .75 * fold(t), -.27 + .64 * (width(t) - 1) / 1.8];
  const center: Point = [-.51, .07];
  const rx = .119 * width(elapsed);
  const handle = track('Rotate the asteroid', 2, elapsed / 16, [-.77, -.67], [.73, -.67]);
  return {lines: [L([handle.min, handle.max], guide, 3), L(ring(center, rx, .215), gold, 3),
   ...[-.67, -.32, 0, .32, .67].map(f => L(ring([center[0], center[1] + f * .215], rx * Math.sqrt(1 - f ** 2), .042), guide, 1)),
   L(ring(center, rx * .49, .215), guide, 1), L([[-.02, -.28], [.73, -.28]], guide, 1),
   L([[-.02, -.28], [-.02, .39]], guide, 1)],
   dots: [D(-.77, .46, 2, gold, 'Projected cross-section'), D(-.02, .47, 2, cyan, 'Folded photometry'),
    ...data.map(([t]) => D(...point(t), 3, t < 8 ? cyan : violet)), D(...point(elapsed), 6, gold),
    D(-.02, -.38, 2, white, 'Trial phase →')],
   handles: [handle], metrics: [M('Projected relative flux', width(elapsed)), M('Peak-to-peak modulation', 2.5 * Math.log10(max / width(0)), 'mag'),
    M('Folded phase', fold(elapsed))],
   data: [{label: 'Model flux by elapsed time (h)', points: data}, {label: 'Model flux by folded phase', points: data.map(([t, f]) => [fold(t), f])}]};
 });

add('Cosmological redshift', [
 P('Scale factor at emission', .25, 1, .01, .5),
 P('Template stretch', 1, 4, .01, 1.6),
 P('Travel through expanding grid', 0, 100, 1, 65, '%')
], String.raw`1+z=\frac{a_0}{a_e}=\frac{\lambda_{obs}}{\lambda_{emit}}`,
 'Fit a common stretch to three absorption lines. Light propagating through a homogeneous expanding universe stretches in wavelength in proportion to the scale factor. The diagram normalizes today’s scale factor to one and uses a linear illustrative expansion while the light is in flight.',
 ([emission, stretch, travel]) => {
  const wavelengths = [400, 500, 600];
  const currentScale = emission + (1 - emission) * travel / 100;
  const observed = wavelengths.map(w => w / emission);
  const template = wavelengths.map(w => w * stretch);
  const project = (w: number) => -.76 + (w - 350) * 1.51 / 2100;
  const handle = track('Fit the rest-line template stretch', 1, (stretch - 1) / 3, [-.72, -.66], [.73, -.66]);
  const waveWidth = .83 * currentScale / (emission * 4);
  const deviation = Math.max(...observed.map((w, i) => Math.abs(w - template[i])));
  return {lines: [L([handle.min, handle.max], guide, 3), L([[-.76, .16], [.75, .16]], guide, 1),
   L([[-.76, -.12], [.75, -.12]], guide, 1), L([[project(740), .26], [project(740), -.25]], guide, 1),
   ...Array.from({length: 9}, (_, i) => {
    const x = -.7 + waveWidth * i / 8;
    return L([[x, .35], [x, .58]], dim, 1);
   }),
   L(sample(96, u => [-.7 + waveWidth * u, .465 + .061 * Math.sin(6 * tau * u)]), white, 2),
   ...observed.map(w => L([[project(w), .16], [project(w), .011]], cyan, 3)),
   ...template.map(w => L([[project(w), -.12], [project(w), .009]], deviation <= 6 ? green : gold, 2))],
   dots: [D(-.77, .28, 2, cyan, 'Observed lines'), D(-.77, -.27, 2, gold, 'Stretched template'), D(-.77, .65, 2, white, 'Wavelength stretches in flight'),
    D(project(740) + .02, .28, 2, white, 'Infrared →'), D(.44, -.47, 2, deviation <= 6 ? green : gold, deviation <= 6 ? 'Lines aligned' : 'Adjust stretch')],
   handles: [handle], metrics: [M('Cosmological redshift', 1 / emission - 1), M('Template redshift', stretch - 1),
    M('Largest template error', deviation, 'nm'), M('Received line at 500 nm rest', observed[1], 'nm')],
   data: [{label: 'Observed wavelengths (rest nm, received nm)', points: wavelengths.map((w, i) => [w, observed[i]])},
    {label: 'Template wavelengths (rest nm, fitted nm)', points: wavelengths.map((w, i) => [w, template[i]])}]};
 });
