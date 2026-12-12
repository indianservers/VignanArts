import {cosmic} from './space-earth-life';
import {comovingDistance} from './astronomy-cosmology';
import {arrow, cyan, D, gold, L, lab, M, model, P, rad, S, select, violet, white, type Frame, type Point, type XYZ} from './tools';

const tau = 2 * Math.PI;
const grid = '#5b668b';
const heat = '#ff9c6b';
const sample = (point: (u: number) => Point, count = 64) =>
 Array.from({length: count + 1}, (_, i) => point(i / count));
const ring = (x: number, y: number, rx: number, ry = rx) =>
 sample(u => [x + rx * Math.cos(u * tau), y + ry * Math.sin(u * tau)]);
const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const mark = (x: number, y: number, label: string, color = white) => D(x, y, 2.5, color, label);
const fill = (points: Point[], color: string, outline = color, width = 1) => ({points, color: outline, width, fill: color});
const dot = (a: XYZ, b: XYZ) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: XYZ, b: XYZ): XYZ =>
 [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function rotate(vector: XYZ, axis: XYZ, angle: number): XYZ {
 const c = Math.cos(angle), s = Math.sin(angle), axial = dot(vector, axis) * (1 - c);
 const perpendicular = cross(axis, vector);
 return [
  vector[0] * c + perpendicular[0] * s + axis[0] * axial,
  vector[1] * c + perpendicular[1] * s + axis[1] * axial,
  vector[2] * c + perpendicular[2] * s + axis[2] * axial
 ];
}
add('Dark matter halo models', [
 P('Probe radius', .25, 30, .25, 6, 'kpc'),
 P('Halo scale radius', 2, 15, .5, 7, 'kpc'),
 P('Matching radius', 10, 30, 1, 20, 'kpc'),
 select('Compare', ['Circular speed', 'Enclosed mass', 'Density']),
 select('Stellar contribution', ['Dark matter only', 'Include visible mass'])
], '\\rho_{\\rm NFW}\\propto[x(1+x)^2]^{-1},\\quad\\rho_{\\rm core}\\propto(1+x^2)^{-1},\\quad v_c=\\sqrt{GM(<r)/r}',
 'A cusp concentrates matter toward the center. A core has finite central density. Both halos are scaled to 100 billion solar masses inside the matching radius. Drag the radius probe below the chart, then switch between density, enclosed mass, and circular speed to see which measurements distinguish the halos.',
 ([selected, scale, match, mode, visible]) => {
  const cuspMass = (x: number) => Math.log1p(x) - x / (1 + x);
  const coreMass = (x: number) => x - Math.atan(x);
  const normalization = [cuspMass(match / scale), coreMass(match / scale)];
  const enclosed = (r: number, i: number) => 1e11 * (i ? coreMass : cuspMass)(r / scale) / normalization[i];
  const stellarMass = (r: number) => 6e9 * (r / (r + 2)) ** 2;
  const speed = (r: number, i: number) => Math.sqrt(4.30091e-6 * (enclosed(r, i) + visible * stellarMass(r)) / r);
  const density = (r: number, i: number) => {
   const x = r / scale, factor = 1e11 / (4 * Math.PI * scale ** 3 * normalization[i]);
   return factor / (i ? 1 + x * x : x * (1 + x) ** 2);
  };
  const title = ['Circular speed (km/s)', 'Enclosed mass (solar masses)', 'Log₁₀ density (solar masses/kpc³)'][mode];
  const ordinate = (r: number, i: number) => mode === 0 ? speed(r, i) : mode === 1 ? enclosed(r, i) : Math.log10(density(r, i));
  const curves = [0, 1].map(i => S(title + (i ? ' · core' : ' · cusp'), 30, r => ordinate(r, i), .25));
  const max = Math.max(...curves.flatMap(s => s.points.map(p => p[1])));
  const min = mode === 2 ? Math.min(...curves.flatMap(s => s.points.map(p => p[1]))) : 0;
  const chart = (r: number, value: number): Point => [-.79 + 1.58 * (r - .25) / 29.75, -.70 + .56 * (value - min) / (max - min)];
  const colors = [gold, cyan];
  const center = (i: number) => i ? .43 : -.43;
  const halo = colors.flatMap((color, i) => Array.from({length: 12}, (_, k) => {
   const r = .025 + k * .025, physicalRadius = 30 * r / .3;
   const opacity = clamp((Math.log10(density(physicalRadius, i)) - 4) / 6, .07, .65);
   return L(ring(center(i), .38, r, r * .72), color + Math.round(opacity * 255).toString(16).padStart(2, '0'), 2.3);
  }));
  const x = chart(selected, min)[0], matchX = chart(match, min)[0];
  return {
   lines: [...halo, ...colors.map((c, i) => L([[center(i), .38], [center(i) + .3 * selected / 30, .38]], c, 2)),
    L([[-.82, -.70], [.81, -.70]], grid), L([[matchX, -.70], [matchX, -.14]], grid, 1),
    L([[x, -.70], [x, -.14]], white, 1),
    ...curves.map((s, i) => L(s.points.map(([r, y]) => chart(r, y)), colors[i], 2.5))],
   dots: [mark(-.67, .77, 'NFW cusp', gold), mark(.22, .77, 'Isothermal core', cyan),
    mark(-.80, -.055, title), mark(-.80, -.79, 'Radius (kpc)'),
    ...colors.map((c, i) => D(...chart(selected, ordinate(selected, i)), 5, c))],
   handles: [{label: 'the radius probe', at: [x, -.71], parameter: 0, min: [-.79, -.71], max: [.79, -.71]}],
   metrics: [M('Probe radius', selected, 'kpc'), M('Cusp circular speed', speed(selected, 0), 'km/s'),
    M('Core circular speed', speed(selected, 1), 'km/s'), M('Shared circular speed at matching radius', speed(match, 0), 'km/s')],
   data: curves
  };
 });

add('Polar alignment error', [
 P('Azimuth screw', -4, 4, .1, 1.5, '°'),
 P('Elevation screw', -4, 4, .1, -1, '°'),
 P('Guide exposure', 1, 20, 1, 8, 'min'),
 P('Site latitude', 18, 65, 1, 36, '°')
], '\\mathbf{s}_{\\rm detector}=R_{\\rm mount}(\\omega t)R_{\\rm pole}(-\\omega t)\\mathbf{s}_0',
 'A sidereal-speed motor can still leave the image drifting when its axis misses the pole. Compare a star on the meridian to one low in the east. Turn the azimuth and elevation screws until the paired detector trails collapse onto their crosshairs. The detector scale is magnified and fixed.',
 ([azimuth, elevation, exposure, latitude], time) => {
  const phi = latitude * rad, a = azimuth * rad, e = (latitude + elevation) * rad;
  const pole: XYZ = [0, Math.cos(phi), Math.sin(phi)];
  const mount: XYZ = [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
  const meridian: XYZ = [0, -Math.sin(phi), Math.cos(phi)];
  const east: XYZ = [1, 0, 0];
  const easternStar = rotate(east, pole, -30 * rad);
  const displacement = (target: XYZ, minutes: number): Point => {
   const angle = tau * minutes / 1436.068;
   const star = rotate(rotate(target, pole, -angle), mount, angle);
   const along = dot(star, cross(pole, target));
   const across = dot(star, pole);
   return [Math.atan2(along, dot(star, target)) / rad * 3600, Math.asin(clamp(across, -1, 1)) / rad * 3600];
  };
  const names = ['Meridian guider', 'Eastern guider'];
  const current = Math.min(1, time / 12) * exposure;
  const lines: Frame['lines'] = [], dots: Frame['dots'] = [];
  [meridian, easternStar].forEach((target, i) => {
   const center = i ? .45 : -.45, color = i ? gold : cyan;
   const project = ([x, y]: Point): Point => [center + clamp(x / 430, -.36, .36), .02 + clamp(y / 430, -.47, .47)];
   const border: Point[] = [[center - .38, -.47], [center + .38, -.47], [center + .38, .51], [center - .38, .51], [center - .38, -.47]];
   lines.push(fill(border, i ? '#44334a55' : '#243f6e55', grid), L([[center, -.46], [center, .5]], grid, 1),
    L([[center - .37, .02], [center + .37, .02]], grid, 1),
    L(sample(u => project(displacement(target, u * exposure))), color + '75', 2),
    L(sample(u => project(displacement(target, u * current))), color, 3));
   dots.push(mark(center - .24, .61, names[i], color), D(...project(displacement(target, current)), 5, color),
    D(...project(displacement(target, exposure)), 3, white));
  });
  const angle = Math.acos(clamp(dot(mount, pole), -1, 1)) / rad;
  return {
   lines, dots,
   metrics: [M('Polar axis miss', angle, '°'),
    M('Meridian declination drift at exposure end', displacement(meridian, exposure)[1], 'arcsec'),
    M('Eastern declination drift at exposure end', displacement(easternStar, exposure)[1], 'arcsec')],
   data: [meridian, easternStar].map((target, i) => S(names[i] + ' declination drift (arcsec) by exposure minute', exposure, t => displacement(target, t)[1]))
  };
 });

type EntrySample = {altitude: number; speed: number; mass: number; power: number};
function entry(initialSpeed: number, initialMass: number, angle: number): EntrySample[] {
 const heatOfAblation = 6e6, materialDensity = 3300, step = 125;
 let speed = initialSpeed * 1000, mass = initialMass;
 const samples: EntrySample[] = [];
 for (let i = 0; i <= 120000 / step; i++) {
  const altitude = 120000 - i * step;
  const density = 1.2 * Math.exp(-altitude / 7400);
  const area = Math.PI * (3 * mass / (4 * Math.PI * materialDensity)) ** (2 / 3);
  const power = .12 * .5 * density * area * speed ** 3;
  samples.push({altitude: altitude / 1000, speed: speed / 1000, mass, power});
  if (speed < 350 || mass < .001 * initialMass) break;
  const elapsed = step / (speed * Math.sin(angle * rad));
  const drag = .5 * density * area * speed ** 2;
  speed = Math.max(0, speed - drag / mass * elapsed);
  mass = Math.max(0, mass - power / heatOfAblation * elapsed);
 }
 return samples;
}

add('Meteoroid entry heating', [
 P('Entry speed', 11, 50, 1, 22, 'km/s'),
 P('Entry angle to horizon', 15, 80, 1, 38, '°'),
 P('Initial stony mass', .5, 20, .5, 8, 'kg'),
 P('Altitude probe', 0, 120, 1, 66, 'km')
], '\\dot Q=C_h\\rho A v^3/2,\\qquad \\dot m=-\\dot Q/L',
 'Follow a stony meteoroid into denser air. The heating rate depends strongly on speed, so it can peak and fall while the air keeps getting denser. The entry cross-section grows warmer with deposited heat. The model uses drag, ablation and an exponential atmosphere. Distance and altitude use different scales, and the calculation ends at 350 m/s or 0.1% remaining mass.',
 ([speed, angle, mass, altitude], time) => {
  const track = entry(speed, mass, angle);
  const last = track.at(-1)!;
  const index = clamp(Math.round((120 - altitude) / .125 + time * 15), 0, track.length - 1);
  const current = track[index];
  const peak = track.reduce((a, b) => a.power > b.power ? a : b);
  const y = (h: number) => -.69 + 1.40 * h / 120;
  const x = (h: number) => -.80 + (120 - h) / 120 * (.46 / Math.tan(angle * rad) + .2) / 2;
  const traceX = (power: number) => .15 + .64 * power / peak.power;
  const strips = Array.from({length: 15}, (_, i) => {
   const h = i * 8;
   return fill([[-.86, y(h)], [-.05, y(h)], [-.05, y(h + 8)], [-.86, y(h + 8)]],
    '#627ee5' + Math.round(42 * Math.exp(-h / 34) + 5).toString(16).padStart(2, '0'), '#00000000');
  });
  return {
   lines: [...strips, L([[.15, y(120)], [.15, y(last.altitude)]], grid, 1),
    ...track.filter((_, i) => i % 8 === 0).slice(1).map((s, i) => {
     const previous = track[i * 8], glow = Math.sqrt(s.power / peak.power);
     return L([[x(previous.altitude), y(previous.altitude)], [x(s.altitude), y(s.altitude)]],
      'hsl(' + (30 + 207 * (1 - glow)) + ' 92% ' + (57 + 22 * glow) + '%)', 1.8 + 2.4 * glow);
    }),
    L(track.map(s => [traceX(s.power), y(s.altitude)]), gold, 3),
    L([[-.86, y(current.altitude)], [.81, y(current.altitude)]], white, 1)],
   dots: [mark(-.81, .79, 'Entry cross-section'), mark(.16, .79, 'Heat input vs altitude', gold),
    D(traceX(peak.power), y(peak.altitude), 5, gold, 'Peak heating'),
    D(x(current.altitude), y(current.altitude), 4 + 7 * Math.cbrt(current.mass / mass), heat),
    D(traceX(current.power), y(current.altitude), 4, white)],
   handles: [{label: 'the altitude marker', at: [.15, y(current.altitude)], parameter: 3, min: [.15, y(0)], max: [.15, y(120)]}],
   metrics: [M('Probe altitude', current.altitude, 'km'), M('Speed', current.speed, 'km/s'),
    M('Deposited power', current.power / 1000, 'kW'), M('Remaining mass', current.mass, 'kg'),
    M('Peak heating altitude', peak.altitude, 'km')],
   data: [{label: 'Power (W) by altitude (km)', points: track.map(s => [s.altitude, s.power])},
    {label: 'Mass (kg) by altitude (km)', points: track.map(s => [s.altitude, s.mass])},
    {label: 'Speed (km/s) by altitude (km)', points: track.map(s => [s.altitude, s.speed])}]
  };
 });

const hubbleTime = 3.085677581e19 / 70 / 3.15576e16;
function cosmicAge(z: number, matter: number) {
 const lambda = 1 - matter;
 return (2 * hubbleTime / (3 * Math.sqrt(lambda))) * Math.asinh(Math.sqrt(lambda / matter) / (1 + z) ** 1.5);
}
add('Cosmic lookback time', [
 P('Emitter A redshift', 0, 12, .1, 1),
 P('Emitter B redshift', 0, 12, .1, 6),
 P('Matter density Ωm', .15, .50, .01, .30)
], 't_L(z)=H_0^{-1}\\int_0^z\\frac{du}{(1+u)\\sqrt{\\Omega_m(1+u)^3+1-\\Omega_m}}',
 'Redshift and elapsed time use different scales. Drag two emitters along the linear redshift ruler and follow their ribbons to a lookback-time ruler. Closely spaced times can correspond to widely separated redshifts. The model assumes flat matter–Λ cosmology with H₀ = 70 km/s/Mpc and omits radiation.',
 ([first, b, matter], time) => {
  const age = cosmicAge(0, matter);
  const ago = (z: number) => age - cosmicAge(z, matter);
  const zx = (z: number) => -.76 + 1.52 * z / 12;
  const tx = (t: number) => -.76 + 1.52 * t / age;
  const connect = (z: number, t: number) => sample(u => {
   const bend = u * u * (3 - 2 * u);
   return [zx(z) * (1 - bend) + tx(t) * bend, .47 - u * .91];
  });
  const ticks = [0, 2, 4, 6, 8, 10, 12];
  const ribbons = [first, b].map(z => connect(z, ago(z)));
  return {
   lines: [L([[-.8, .47], [.80, .47]], grid, 2), L([[-.8, -.44], [.8, -.44]], grid, 2),
    ...ticks.map(z => L(connect(z, ago(z)), '#65749b60', 1)),
    ...ribbons.map((line, i) => L(line, i ? violet : cyan, 3))],
   dots: [mark(-.8, .79, 'Redshift z'), mark(-.8, -.77, 'Lookback time (Gyr)'),
    ...ticks.map(z => mark(zx(z), .55, String(z))),
    ...[0, 3, 6, 9, 12].filter(t => t < age).map(t => mark(tx(t), -.57, String(t))),
    ...ribbons.flatMap((line, i) => {
     const color = i ? violet : cyan;
     return [D(...line[0], 5, color, i ? 'B' : 'A'), D(...line.at(-1)!, 5, color),
      D(...line[Math.round(time / 12 * (line.length - 1))], 3, white)];
    })],
   handles: [first, b].map((z, i) => ({label: i ? 'emitter B' : 'emitter A', at: [zx(z), .47],
    parameter: i, min: [-.76, .47], max: [.76, .47]})),
   metrics: [M('Emitter A lookback', ago(first), 'Gyr'), M('Emitter B lookback', ago(b), 'Gyr'),
    M('Separation on the time ruler', Math.abs(ago(b) - ago(first)), 'Gyr'), M('Model age today', age, 'Gyr')],
   data: [S('Lookback time (Gyr) versus redshift', 12, ago)]
  };
 });

add('Galaxy inclination correction', [
 P('Disk inclination', 0, 85, 1, 56, '°'),
 P('Intrinsic disk thickness q₀', .1, .4, .01, .2),
 P('True circular speed', 80, 340, 5, 215, 'km/s'),
 P('Measured speed uncertainty', 1, 35, 1, 10, 'km/s')
], '\\cos^2 i=\\frac{q^2-q_0^2}{1-q_0^2},\\qquad v_c=v_{\\rm los}/\\sin i',
 'Tilt a rotating disk and watch its minor axis narrow. Red and blue indicate receding and approaching motion. Tap the Doppler map to sample the nearest projected patch. Dividing a major-axis velocity by sin i recovers the circular speed, but amplifies measurement uncertainty as the disk approaches face-on.',
 ([inclination, thickness, speed, uncertainty], _, points) => {
  const sine = Math.sin(inclination * rad), cosine = Math.cos(inclination * rad);
  const q = Math.hypot(cosine, thickness * sine);
  const center: Point = [-.32, -.04], width = .51, height = .57 * q;
  const projected = (r: number, theta: number): Point =>
   [center[0] + width * r * Math.cos(theta), center[1] + height * r * Math.sin(theta)];
  const clicked = points.at(-1);
  const sx = clicked ? ((clicked[0] - .5) / .43 - center[0]) / width : .78;
  const sy = clicked ? ((.5 - clicked[1]) / .43 - center[1]) / height : 0;
  const angle = Math.atan2(sy, sx), radius = Math.min(1, Math.hypot(sx, sy));
  const local = radius < .02 ? 0 : speed * sine * Math.cos(angle);
  const cells = Array.from({length: 48}, (_, i) => {
   const a = i * tau / 48, b = (i + 1) * tau / 48;
   const mean = Math.cos((a + b) / 2) * sine;
   const color = mean < 0 ? cyan : heat;
   const alpha = Math.round(26 + 110 * Math.abs(mean)).toString(16).padStart(2, '0');
   return fill([center, projected(1, a), projected(1, b)], color + alpha, '#00000000');
  });
  const vx = .54, observedLength = .41 * sine * speed / 340, trueLength = .41 * speed / 340;
  return {
   lines: [...cells, L(ring(...center, width, height), white, 2),
    L([[center[0] - width, center[1]], [center[0] + width, center[1]]], white, 1),
    L([[center[0], center[1] - height], [center[0], center[1] + height]], white, 1),
    L([[vx, -.56], [vx, -.56 + observedLength]], heat, 16),
    L([[vx + .17, -.56], [vx + .17, -.56 + trueLength]], cyan, 16),
    L([[vx - .08, -.56], [vx + .27, -.56]], grid)],
   dots: [mark(-.83, .70, 'Doppler map'), D(...projected(radius, angle), 7, gold),
    mark(.34, .48, 'Major-axis speed'), mark(vx - .12, -.67, 'Observed', heat), mark(.62, -.78, 'True', cyan)],
   metrics: [M('Apparent minor / major axis', q), M('Probe line-of-sight speed', local, 'km/s'),
    M('Major-axis line-of-sight speed', speed * sine, 'km/s'),
    sine > 1e-8 ? M('Deprojected major-axis speed', speed, 'km/s') : ['Deprojected major-axis speed', 'Undefined face-on'],
    sine > 1e-8 ? M('Deprojected speed uncertainty', uncertainty / sine, 'km/s') : ['Deprojected speed uncertainty', 'Undefined face-on']],
   data: [S('Major-axis line-of-sight speed (km/s) versus inclination (degrees)', 90, i => speed * Math.sin(i * rad))]
  };
 });

const pseudo = (index: number) => {
 const n = Math.sin(index * 12.9898 + 19.542) * 43758.5453;
 return n - Math.floor(n);
};
const noise = (index: number) =>
 Math.sqrt(-2 * Math.log(Math.max(1e-10, pseudo(index)))) * Math.cos(tau * pseudo(index + 827));

add('CCD dark current and read noise', [
 P('Exposure duration', 1, 180, 1, 60, 's'),
 P('Detector temperature', -30, 20, 1, -5, '°C'),
 P('Read noise', 1, 20, .5, 5, 'e⁻ rms'),
 select('Shutter / calibration', ['Open shutter', 'Dark frame', 'Open · subtract mean dark'])
], '\\sigma^2=N_{\\rm star}+I_d t+\\sigma_r^2,\\qquad I_d=I_0 2^{(T-T_0)/6^\\circ C}',
 'Close the shutter to isolate thermal electrons and read noise. Cooling reduces the thermal contribution. Subtracting the mean dark signal removes its offset but leaves dark shot noise. The chip uses a fixed-color scale, synthetic Gaussian noise, and an illustrative doubling temperature. The subtraction removes the exact model mean.',
 ([exposure, temperature, readNoise, mode], time) => {
  const darkRate = .24 * 2 ** ((temperature + 5) / 6), dark = darkRate * exposure;
  const starRate = .5, peak = starRate * exposure, noiseFloor = Math.sqrt(dark + readNoise ** 2);
  const frame = Math.floor(time * 2);
  const rows = 13, columns = 15, side = .079;
  const cells: Frame['lines'] = [];
  const pixelValues: Point[] = [];
  for (let row = 0; row < rows; row++) {
   for (let column = 0; column < columns; column++) {
    const i = row * columns + column;
    const r2 = (row - 6) ** 2 + (column - 7) ** 2;
    const signal = mode === 1 ? 0 : peak * Math.exp(-r2 / 5);
    const electrons = (mode === 2 ? 0 : dark) + signal + Math.sqrt(dark + signal + readNoise ** 2) * noise(i + frame * 217);
    const value = clamp(electrons / 110, -.2, 1);
    const color = value < 0 ? '#6351a3' : 'hsl(' + (239 - value * 205) + ' 84% ' + (19 + value * 56) + '%)';
    const x = -.89 + column * side, y = -.60 + row * side * 1.14;
    cells.push(fill([[x, y], [x + side * .93, y], [x + side * .93, y + side * 1.07], [x, y + side * 1.07]], color));
    pixelValues.push([i, electrons]);
   }
  }
  const budget = [readNoise, Math.sqrt(dark), mode === 1 ? 0 : Math.sqrt(peak)];
  const colors = [violet, heat, cyan];
  return {
   lines: [...cells, ...budget.map((v, i) => L([[.43, .31 - .30 * i], [.43 + .36 * Math.min(1, v / 35), .31 - .30 * i]], colors[i], 11))],
   dots: [mark(-.88, .73, mode === 1 ? 'Shutter closed' : mode === 2 ? 'Dark baseline removed' : 'Shutter open'),
    mark(.41, .60, 'Noise budget (e⁻ rms)'),
    ...['Read', 'Dark shot', 'Star shot'].map((label, i) => mark(.42, .42 - .30 * i, label, colors[i]))],
   metrics: [M('Mean dark charge per pixel', dark, 'e⁻'), M('Dark shot noise', Math.sqrt(dark), 'e⁻ rms'),
    M('Background noise', noiseFloor, 'e⁻ rms'),
    ...(mode === 1 ? [] : [M('Peak pixel signal / noise', peak / Math.sqrt(peak + noiseFloor ** 2))])],
   data: [{label: 'Synthetic measured electrons by pixel index', points: pixelValues}]
  };
 });

function eccentricPosition(meanAnomaly: number, eccentricity: number, axis: number): Point {
 let eccentricAnomaly = meanAnomaly;
 for (let i = 0; i < 6; i++) {
  eccentricAnomaly -= (eccentricAnomaly - eccentricity * Math.sin(eccentricAnomaly) - meanAnomaly)
   / (1 - eccentricity * Math.cos(eccentricAnomaly));
 }
 return [axis * (Math.cos(eccentricAnomaly) - eccentricity), axis * Math.sqrt(1 - eccentricity ** 2) * Math.sin(eccentricAnomaly)];
}
add('Kuiper belt resonance', [
 select('Neptune resonance', ['3:2 · Plutino', '2:1 · Twotino']),
 select('Phase behavior', ['Resonant · libration', 'Detuned · circulation']),
 P('Libration amplitude', 10, 150, 5, 55, '°'),
 P('Eccentricity', .1, .35, .01, .25)
], '\\phi=(p+q)\\lambda-p\\lambda_N-q\\varpi,\\qquad a/a_N=[(p+q)/p]^{2/3}',
 'Over repeated orbits, a resonant Kuiper belt object comes into conjunction with Neptune at preferred parts of its orbit. Follow the gold resonant angle on the dial, then switch to circulation to let it sweep through every angle. This planar illustration prescribes the angle evolution and does not predict orbital stability.',
 ([ratio, circulate, amplitude, eccentricity], time) => {
  const p = ratio ? 1 : 2, q = 1;
  const axis = 30.1 * ((p + q) / p) ** (2 / 3);
  const phase = (t: number) => Math.PI + (circulate ? t * .66 : amplitude * rad * Math.sin(t * .62));
  const neptune = (t: number): Point => [30.1 * Math.cos(t * 1.55), 30.1 * Math.sin(t * 1.55)];
  const planet = (t: number) => eccentricPosition((p * t * 1.55 + phase(t)) / (p + q), eccentricity, axis);
  const screen = ([x, y]: Point): Point => [-.35 + x * .0077, y * .010];
  const dial: Point = [.49, -.05], dialAt = (a: number): Point => [dial[0] + .23 * Math.cos(a), dial[1] + .31 * Math.sin(a)];
  const arc = sample(u => dialAt(Math.PI + (2 * u - 1) * (circulate ? 180 : amplitude) * rad));
  const separation = Math.hypot(planet(time)[0] - neptune(time)[0], planet(time)[1] - neptune(time)[1]);
  return {
   lines: [L(sample(u => screen(neptune(u * tau / 1.55))), cyan, 1.7),
    L(sample(u => screen(eccentricPosition(tau * u, eccentricity, axis))), violet, 2),
    L([screen(neptune(time)), screen(planet(time))], grid, 1),
    L(ring(...dial, .23, .31), grid, 1), L(arc, gold, 4), ...arrow(dial, dialAt(phase(time)), gold)],
   dots: [D(...screen([0, 0]), 9, gold, 'Sun'), D(...screen(neptune(time)), 7, cyan),
    D(...screen(planet(time)), 6, violet), mark(-.86, .71, 'Heliocentric orbital plane'),
    mark(.22, .50, 'Resonant angle φ', gold), mark(.23, -.51, '180°'), mark(.72, -.51, '0°')],
   metrics: [M('Nominal semimajor axis', axis, 'AU'), M('Resonant angle', ((phase(time) / rad) % 360 + 360) % 360, '°'),
    M('Current separation', separation, 'AU'), ['Angle behavior', circulate ? 'Circulates' : 'Librates around 180°']],
   data: [S('Unwrapped resonant angle (degrees) versus demonstration time', 12, t => phase(t) / rad)]
  };
 });

add('Comoving volume', [
 P('Near redshift', 0, 5, .1, .8),
 P('Redshift interval', .05, 1, .05, .40),
 P('Field half-angle', 2, 42, 1, 20, '°'),
 P('Matter density Ωm', .15, .50, .01, .30)
], '\\Delta V_c=\\frac{\\Delta\\Omega}{3}(D_{C,2}^3-D_{C,1}^3),\\qquad\\Delta\\Omega=2\\pi(1-\\cos\\theta)',
 'An astronomical survey samples the volume between two curved redshift boundaries. Change the field opening or drag the near edge on the redshift ruler to slide the shell outward. The curved caps are constant-distance surfaces. Volume is in comoving units, which factor out the expansion of space. This model assumes flat matter–Λ cosmology.',
 ([z, dz, angle, matter], time) => {
  const farZ = z + dz;
  const near = comovingDistance(z, matter) / 1000, far = comovingDistance(farZ, matter) / 1000;
  const radians = angle * rad, solid = tau * (1 - Math.cos(radians));
  const volume = (r1: number, r2: number) => solid * (r2 ** 3 - r1 ** 3) / 3;
  const max = comovingDistance(6, matter) / 1000;
  const rotateAngle = .60 + .20 * Math.sin(time * .42);
  const origin: Point = [-.78, -.04];
  const project = (x: number, y: number, depth: number): Point =>
   [origin[0] + (x * Math.cos(rotateAngle) + depth * Math.sin(rotateAngle)) * 1.48 / max, origin[1] + 1.14 * y / max];
  const shell = (r: number, polar: number, a: number) =>
   project(r * Math.cos(polar), r * Math.sin(polar) * Math.cos(a), r * Math.sin(polar) * Math.sin(a));
  const perimeter = (r: number) => sample(u => shell(r, radians, u * tau));
  const trace = (r: number, a: number) => sample(u => shell(r, u * radians, a), 18);
  const t = (v: number) => -.80 + 1.60 * v / 6;
  const capRings = [near, far].flatMap((r, i) => [.25, .50, .75, 1].map(frac =>
   L(sample(u => shell(r, frac * radians, u * tau), 34), i ? '#50ddfa88' : '#a481ff80', 1)));
  return {
   lines: [fill(perimeter(far), '#50ddfa27', cyan), fill(perimeter(near), '#a481ff32', violet),
    ...capRings,
    ...[0, Math.PI / 2, Math.PI, 3 * Math.PI / 2].flatMap(a => [
     L([origin, shell(near, radians, a)], grid, 1),
     L([shell(near, radians, a), shell(far, radians, a)], gold, 2),
     L(trace(near, a), violet, 1), L(trace(far, a), cyan, 1)
    ]),
    L([[-.8, -.60], [.8, -.60]], grid, 2), L([[t(z), -.60], [t(farZ), -.60]], gold, 5)],
   dots: [D(...origin, 6, white, 'Observer'), mark(-.83, .75, 'Survey shell', gold),
    mark(-.8, -.82, 'Redshift ruler'),
    ...[0, 1, 2, 3, 4, 5, 6].map(v => mark(t(v), -.71, String(v))),
    D(t(z), -.60, 5, violet), D(t(farZ), -.60, 5, cyan)],
   handles: [{label: 'the near redshift edge', at: [t(z), -.60], parameter: 0, min: [t(0), -.60], max: [t(5), -.60]}],
   metrics: [M('Near redshift', z), M('Solid angle', solid, 'sr'), M('Survey area', solid / rad ** 2, 'deg²'), M('Comoving shell depth', far - near, 'Gpc'),
    M('Survey comoving volume', volume(near, far), 'Gpc³')],
   data: [S('Survey volume (Gpc³) versus near redshift for fixed interval', 5, redshift =>
    volume(comovingDistance(redshift, matter) / 1000, comovingDistance(redshift + dz, matter) / 1000))]
  };
 });

function craterDiameter(energy: number, strength: number, gravity: number) {
 const liftedDensity = 2600;
 const target = (d: number) => (Math.PI / 8) * .22 * d ** 3 * (strength + .11 * liftedDensity * gravity * d);
 let low = 0, high = Math.cbrt(energy / ((Math.PI / 8) * .22 * strength));
 for (let i = 0; i < 40; i++) {
  const middle = (low + high) / 2;
  if (target(middle) < energy) low = middle;
  else high = middle;
 }
 return (low + high) / 2;
}

add('Crater scaling', [
 P('Impactor diameter', 5, 200, 5, 40, 'm'),
 P('Impact speed', 5, 35, 1, 17, 'km/s'),
 select('Target material', ['Loose regolith', 'Fractured rock', 'Strong rock'], 1),
 select('Surface gravity', ['Moon', 'Mars', 'Earth'], 2)
], '\\eta E_{\\rm kin}=\\tfrac{\\pi}{8}D^2h(Y+\\rho gh/2),\\qquad h=0.22D',
 'Excavating a crater requires work to deform the ground and lift debris. Compare two target materials and inspect which part of the energy budget dominates. The projectile and bowl share a display scale across trials. This illustrative energy balance uses a fixed 3% coupling and a simple bowl without ejecta, collapse, or a calibrated impact law.',
 ([diameter, speed, target, world], time) => {
  const strength = [2e4, 5e5, 1e7][target], gravity = [1.62, 3.71, 9.81][world];
  const energy = (projectile: number) => .03 * .5 * 3000 * Math.PI / 6 * projectile ** 3 * (speed * 1000) ** 2;
  const width = craterDiameter(energy(diameter), strength, gravity);
  const depth = .22 * width;
  const strengthFraction = strength / (strength + .5 * 2600 * gravity * depth);
  const physicalScale = .49 / 9000;
  const cx = -.34, cy = .16, half = width * physicalScale, depthDisplay = depth * physicalScale * 3.1;
  const bowl = sample(u => {
   const x = 2 * u - 1;
   return [cx + x * half, cy - depthDisplay * (1 - x * x)];
  });
  const profile: Point[] = [[-.86, cy], ...bowl, [.17, cy], [.17, -.43], [-.86, -.43], [-.86, cy]];
  const pulse = Math.sin(Math.min(1, time / 12) * Math.PI);
  const barX = .37, barWidth = .41, budgetY = .02;
  return {
   lines: [fill(profile, '#8d635b65', heat, 2), L([[-.86, cy], [.17, cy]], grid, 1),
    L([[cx - half, cy + .08], [cx + half, cy + .08]], white, 1),
    L([[cx, cy], [cx, cy - depthDisplay]], cyan, 1),
    L([[barX, budgetY], [barX + barWidth * strengthFraction, budgetY]], violet, 17),
    L([[barX + barWidth * strengthFraction, budgetY], [barX + barWidth, budgetY]], gold, 17)],
   dots: [mark(-.86, .69, 'Target cross-section'), mark(.33, .49, 'Excavation work'),
    mark(.32, -.20, 'Deform ground', violet), mark(.32, -.40, 'Lift debris', gold),
    D(cx, .52 - .26 * pulse, Math.max(2, diameter * .043), white, 'Impactor')],
   metrics: [M('Bowl diameter', width, 'm'), M('Bowl depth', depth, 'm'), M('Deformation share of excavation work', strengthFraction * 100, '%'),
    ['Larger work term', strengthFraction > .5 ? 'Target strength' : 'Surface gravity']],
   data: [S('Illustrative crater diameter (m) versus impactor diameter (m)', 200, d => craterDiameter(energy(d), strength, gravity), 5)]
  };
 });

const maximumWhiteDwarfMass = 1.44;
function whiteDwarfRadius(mass: number) {
 const x = mass / maximumWhiteDwarfMass;
 return .0112 * 695700 * Math.sqrt(x ** (-2 / 3) - x ** (2 / 3));
}
add('White dwarf radius trend', [
 P('White dwarf mass', .25, 1.40, .01, 1, 'M☉'),
 P('Comparison mass', .25, 1.40, .01, .60, 'M☉'),
 select('Radius model', ['Cold relativistic', 'Low-mass approximation'])
], 'R=0.0112R_\\odot\\sqrt{(M_{\\rm Ch}/M)^{2/3}-(M/M_{\\rm Ch})^{2/3}}',
 'A heavier white dwarf packs more matter into a smaller radius. Electron degeneracy pressure supports the star, while relativistic effects steepen the curve near the Chandrasekhar mass. Drag the mass marker to change the cyan star and compare it with the gold one on the same radius scale. This relation describes an ideal cold white dwarf.',
 ([m, reference, approximate]) => {
  const radius = (s: number) => approximate ? .0112 * 695700 * (maximumWhiteDwarfMass / s) ** (1 / 3) : whiteDwarfRadius(s);
  const stars = [m, reference].map(radius), colors = [cyan, gold];
  const radiusScale = .0112 * 695700 * (maximumWhiteDwarfMass / .25) ** (1 / 3);
  const plot = (s: number, r: number): Point => [-.78 + (s - .25) * 1.56 / 1.15, -.66 + .42 * r / radiusScale];
  const starLines = stars.flatMap((r, i) => {
   const center = i ? .38 : -.38, radius = .30 * r / radiusScale;
   return Array.from({length: 8}, (_, k) => {
    const f = (8 - k) / 8, opacity = Math.round(16 + 30 * (1 - f)).toString(16);
    return fill(ring(center, .33, f * radius, f * radius * 1.12), colors[i] + opacity, k ? '#00000000' : colors[i], 2);
   });
  });
  return {
   lines: [...starLines, L([[-.78, -.66], [.80, -.66]], grid),
    L(sample(u => {
     const s = .25 + 1.15 * u;
     return plot(s, radius(s));
    }), violet, 2), ...[m, reference].map((s, i) => L([plot(s, 0), plot(s, stars[i])], colors[i], 1))],
   dots: [mark(-.68, .76, 'Radius comparison · same scale'), mark(-.79, -.83, 'White dwarf mass (M☉)'),
    D(...plot(m, stars[0]), 5, cyan), D(...plot(reference, stars[1]), 5, gold)],
   handles: [{label: 'the selected mass', at: plot(m, 0), parameter: 0, min: plot(.25, 0), max: plot(1.40, 0)}],
   metrics: [M('Selected mass', m, 'M☉'), M('Selected radius', stars[0], 'km'), M('Comparison radius', stars[1], 'km'),
    M('Selected radius / Earth radius', stars[0] / 6371)],
   data: [S('White dwarf radius (km) versus mass (solar masses)', 1.40, radius, .25)]
  };
 });

const forkNames = ['Elliptical', 'Lenticular', 'Spiral', 'Barred spiral'];
const forkNodes: Point[] = [[.23, .02], [.48, .02], [.75, .34], [.75, -.31]];
add('Hubble classification', [
 select('Synthetic sky image', ['Field 1', 'Field 2', 'Field 3', 'Field 4', 'Field 5', 'Field 6'], 0),
 P('Viewing inclination', 0, 88, 1, 22, '°'),
 select('Morphology guess', ['Choose a class', ...forkNames])
], 'E_n:\ n\\simeq10(1-b/a),\\qquad E\\;\\longrightarrow\\;S0\\;\\begin{cases}S\\\\SB\\end{cases}',
 'Classify each synthetic galaxy from its shape. Look for a smooth spheroid, a disk without spiral arms, a spiral disk, or a central bar that feeds the arms. Tap a node on the Hubble fork to guess. Tilt the image to see how viewing angle can hide structure. The fork organizes observed shapes and carries no time axis.',
 ([field, inclination, guess], _, points) => {
  const classes = [3, 0, 2, 1, 0, 2], actual = classes[field];
  const latest = points.at(-1);
  const point: Point | undefined = latest && [(latest[0] - .5) / .43, (.5 - latest[1]) / .43];
  const nearest = point && forkNodes.findIndex(([x, y]) => Math.hypot(x - point[0], y - point[1]) < .19);
  const picked = nearest !== undefined && nearest >= 0 ? nearest : guess - 1;
  const ellipticity = field === 4 ? .56 : .23;
  const cos = Math.cos(inclination * rad), sin = Math.sin(inclination * rad);
  const project = (x: number, y: number, z: number): Point =>
   [-.43 + x * .37, (y * cos + z * sin) * .52 -.01];
  const dotCloud = Array.from({length: 350}, (_, i) => {
   const u = pseudo(i + field * 846), v = pseudo(i + field * 846 + 4510);
   const angle = tau * v;
   const central = i < 58 || actual === 0;
   const r = central ? u ** 1.5 * (actual === 0 ? 1.06 : .37) : u ** .85;
   const planar = actual >= 2 && !central ? (r * (field === 5 ? 7.9 : 4.8) + (i % 2) * Math.PI + .70 * noise(i)) : angle;
   const x = actual === 3 && i < 34 ? (u - .5) * .76 : r * Math.cos(planar);
   const y = actual === 3 && i < 34 ? .032 * noise(i + 3) : r * Math.sin(planar) * (actual === 0 ? 1 - ellipticity : 1);
   const z = (central ? .14 : .04) * noise(i + 271);
   return D(...project(x, y, z), central ? 2.25 : 1.8 + v * .7,
    central ? '#ffd1738c' : actual === 1 ? '#e2e8ff77' : '#50ddfaa0');
  });
  const limb = actual === 0 ? [] : Array.from({length: 4}, (_, i) => L(sample(u => {
   const angle = tau * u, radius = .45 + i * .155;
   return project(radius * Math.cos(angle), radius * Math.sin(angle), 0);
  }), '#7688c455', 1));
  const status = picked < 0 ? 'Awaiting classification' : picked === actual ? 'Match · ' + forkNames[actual] : 'Look for more features';
  return {
   lines: [...limb, L([forkNodes[0], forkNodes[1], forkNodes[2]], grid, 2),
    L([forkNodes[1], forkNodes[3]], grid, 2)],
   dots: [...dotCloud, mark(-.80, .71, 'Synthetic sky field ' + (field + 1)), mark(.22, .72, 'Hubble fork · choose a class'),
    ...forkNodes.map(([x, y], i) => D(x, y, picked === i ? 10 : 6, picked === i ? gold : violet, ['E', 'S0', 'S', 'SB'][i])),
    mark(.22, -.71, picked >= 0 ? forkNames[picked] : 'E · S0 · S · SB', picked >= 0 ? gold : white)],
   metrics: [['Classification', status],
    ['Look for', picked < 0 ? 'Bulge, disk, arms, or bar' : actual === 0 ? 'Smooth light distribution' :
     actual === 1 ? 'Disk and bulge without arms' : actual === 2 ? 'Spiral arms around a bulge' : 'Arms ending at a central bar']],
   data: [{label: 'Synthetic star-light point positions (projected x, y)', points: dotCloud.map(d => d.point)}]
  };
 });
