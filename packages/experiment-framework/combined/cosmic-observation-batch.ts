import {cosmic} from './space-earth-life';
import {cyan, D, gold, L, lab, M, model, P, rad, S, violet, white, type Frame, type Point} from './tools';

const tau = 2 * Math.PI;
const night = '#465875';
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const sample = (fn: (u: number) => Point, n = 100) => Array.from({length: n + 1}, (_, i) => fn(i / n));
const ring = (x: number, y: number, r: number) =>
 sample(u => [x + r * Math.cos(tau * u), y + r * Math.sin(tau * u)], 60);
const clock = (degrees: number, t: number) => degrees * rad + .38 * t;

function panel(x: [number, number], y: [number, number], bounds = [-.78, .78, -.62, .6]) {
 const [left, right, bottom, top] = bounds;
 const xp = (v: number) => left + (right - left) * (v - x[0]) / (x[1] - x[0]);
 const yp = (v: number) => bottom + (top - bottom) * (v - y[0]) / (y[1] - y[0]);
 const at = (a: number, b: number): Point => [xp(a), yp(b)];
 const grid = Array.from({length: 6}, (_, i) => {
  const ny = bottom + (top - bottom) * i / 5;
  return L([[left, ny], [right, ny]], night, 1);
 });
 return {at, grid, trace: (series: NonNullable<Frame['data']>[number], color: string) =>
  L(series.points.map(([a, b]) => at(a, b)), color, 2.5)};
}

add('Stellar Color–Magnitude Diagram', [
 P('Color index B−V', -.3, 1.8, .02, .66, 'mag'),
 P('Absolute visual magnitude', -7, 16, .1, 4.8, 'mag')
], 'M_V=m_V-5\\log_{10}(d/10\\,\\mathrm{pc})',
 'Move a candidate star through a synthetic color–magnitude diagram. Compare its color and absolute brightness with illustrative main-sequence, giant and white-dwarf loci. The points are synthetic and the loci overlap in real surveys.',
 ([color, magnitude]) => {
  const main = (x: number) => 1 + 6 * x + 1.1 * x * x;
  const chart = panel([-.3, 1.8], [16, -7]);
  const groups = [
   {color: cyan, label: 'Main sequence', from: -.27, to: 1.72, magnitude: main},
   {color: gold, label: 'Giants', from: .85, to: 1.62, magnitude: (x: number) => 2 - 5 * (x - .85)},
   {color: violet, label: 'White dwarfs', from: -.19, to: .75, magnitude: (x: number) => 10.4 + 4 * x}
  ];
  const data = groups.map(g => S(g.label + ' Mv by B−V', g.to, g.magnitude, g.from));
  const points = groups.flatMap(g => Array.from({length: 34}, (_, i) => {
   const x = g.from + (g.to - g.from) * i / 33;
   return D(...chart.at(x, g.magnitude(x) + .55 * Math.sin(i * 4.61)), 2.5, g.color);
  }));
  return {lines: [...chart.grid], dots: [...points, D(...chart.at(color, magnitude), 6, white),
    D(-.78, .71, 3, white, 'Brighter ↑  Absolute visual magnitude'),
    D(-.69, .54, 3, cyan, 'Main sequence'), D(.29, .54, 3, gold, 'Giants'),
    D(-.69, -.74, 3, violet, 'White dwarfs'), D(.08, -.74, 3, white, 'B−V color index →')],
   metrics: [M('Candidate minus main-sequence magnitude', magnitude - main(color), 'mag'),
    M('Visual luminosity vs Sun', 10 ** (.4 * (4.83 - magnitude)), 'L☉,V')], data};
 });

add('Spectroscopic radial velocity', [
 P('Orbital speed', 10, 240, 5, 95, 'km/s'),
 P('Orbital inclination', 0, 90, 1, 65, '°'),
 P('Orbital phase', 0, 360, 1, 58, '°')
], '\\Delta\\lambda/\\lambda_0\\simeq v_r/c,\\quad v_r=v\\sin i\\sin\\phi',
 'Compare a stationary hydrogen reference line with a moving star. The velocity reverses during the orbit. Positive line-of-sight velocity shifts the absorption to longer wavelengths.',
 ([speed, inclination, degrees], time) => {
  const velocity = speed * Math.sin(inclination * rad) * Math.sin(clock(degrees, time));
  const rest = 656.28, shift = rest * velocity / 299792.458;
  const profile = (center: number) => (x: number) => 1 - .76 * Math.exp(-.5 * ((x - center) / .077) ** 2);
  const chart = panel([655.56, 657], [0, 1.1]);
  const data = [S('Reference Hα intensity by wavelength (nm)', 657, profile(rest), 655.56),
   S('Observed Hα intensity by wavelength (nm)', 657, profile(rest + shift), 655.56)];
  return {lines: [...chart.grid, chart.trace(data[0], violet), chart.trace(data[1], cyan)],
   dots: [D(...chart.at(rest, .24), 4, violet, 'Rest line'), D(...chart.at(rest + shift, .12), 5, cyan, 'Shifted center')],
   metrics: [M('Radial velocity', velocity, 'km/s'), M('Wavelength shift', shift, 'nm')], data};
 });

add('Asteroid light curve rotation', [
 P('Long / short axis ratio', 1, 2.8, .05, 1.8),
 P('View from spin axis', 0, 90, 1, 72, '°'),
 P('Rotation phase', 0, 360, 1, 28, '°')
], 'F\\propto A_{proj}=\\pi abc\\sqrt{n_x^2/a^2+n_y^2/b^2+n_z^2/c^2}',
 'A uniformly reflecting prolate body shows a larger or smaller projected silhouette as it spins. View it pole-on to eliminate the modulation. Albedo markings and shadows are omitted.',
 ([ratio, aspect, degrees], time) => {
  const a = clock(degrees, time), tilt = aspect * rad;
  const width = (f: number) => Math.sqrt(1 + (ratio * ratio - 1) * (1 - (Math.sin(tilt) * Math.cos(f)) ** 2));
  const data = S('Projected brightness relative to short-axis disk', 360, x => width(x * rad));
  const chart = panel([0, 360], [.9, 2.9], [-.04, .79, -.4, .55]);
  const phase = ((a / rad) % 360 + 360) % 360;
  const shape = L(sample(u => [-.57 + .115 * width(a) * Math.cos(tau * u), .23 * Math.sin(tau * u)]), gold, 3);
  return {lines: [shape, ...chart.grid, chart.trace(data, cyan)],
   dots: [D(...chart.at(phase, width(a)), 5, cyan), D(-.64, -.35, 3, gold, 'Silhouette')],
   metrics: [M('Projected brightness', width(a)), M('Peak-to-peak modulation',
    2.5 * Math.log10(ratio / width(0)), 'mag')], data: [data]};
 });

add('Cosmological redshift', [
 P('Scale factor at emission', .22, 1, .01, .55),
 P('Emitted wavelength', 180, 650, 5, 410, 'nm')
], '1+z=a_0/a_{em}=\\lambda_{obs}/\\lambda_{em}',
 'Follow identical wave crests across an expanding grid. Their number stays constant as the grid and wavelength stretch together. The present-day scale factor is one.',
 ([emission, wavelength], time) => {
  const a = 1 - (1 - emission) * Math.exp(-Math.max(0, time) * .6);
  const strip = (scale: number, y: number, color: string) => {
   const width = 1.52 * scale, x0 = -width / 2, cycles = 750 / wavelength;
   const wave = sample(u => [x0 + width * u, y + .12 * Math.sin(tau * cycles * u)]);
   const grid = Array.from({length: 9}, (_, i) => {
    const x = x0 + width * i / 8;
    return L([[x, y - .17], [x, y + .17]], night, 1);
   });
   return [...grid, L(wave, color, 3)];
  };
  return {lines: [...strip(emission, .31, cyan), ...strip(a, -.36, gold)],
   dots: [D(-.75, .6, 3, cyan, 'At emission'), D(-.75, -.07, 3, gold, 'Expanding grid')],
   metrics: [M('Current grid scale', a), M('Observed wavelength today', wavelength / emission, 'nm'), M('Redshift today', 1 / emission - 1)],
   data: [S('Wavelength (nm) versus scale factor', 1, x => wavelength * x / emission, emission)]};
 });

add('Spectral absorption lines', [
 P('Absorbing column', 0, 5, .1, 1.8),
 P('Line width σ', .08, 1.2, .02, .35, 'nm'),
 P('Continuum slope', -.2, .2, .02, .06)
], 'I_\\lambda=I_{0,\\lambda}\\exp[-\\tau_\\lambda]',
 'Add cooler sodium-bearing material in front of a continuum source. The synthetic sodium doublet darkens and blends as you increase optical depth and line width. The line centers are fixed.',
 ([column, width, slope]) => {
  const continuum = (x: number) => 1 + slope * (x - 589.3) / 3;
  const strength = (x: number) => Math.exp(-.5 * ((x - 588.995) / width) ** 2) + .5 * Math.exp(-.5 * ((x - 589.592) / width) ** 2);
  const flux = (x: number) => continuum(x) * Math.exp(-column * strength(x));
  const data = [S('Continuum by wavelength (nm)', 592, continuum, 586.5), S('Transmitted spectrum by wavelength (nm)', 592, flux, 586.5)];
  const chart = panel([586.5, 592], [0, 1.24], [-.78, .78, -.55, .3]);
  const strip = sample(u => {
   const x = 586.5 + u * 5.5;
   return [chart.at(x, 0)[0], flux(x) / continuum(x)];
  });
  return {lines: [...chart.grid, chart.trace(data[0], violet), chart.trace(data[1], gold),
    ...strip.map(([x, transmission]) => L([[x, .43], [x, .58]], 'rgba(255,194,61,' + (.05 + .9 * transmission) + ')', 4))],
   dots: [D(-.74, .67, 3, gold, 'Synthetic sodium spectrum')],
   metrics: [M('Transmission at D₂ center', 100 * flux(588.995) / continuum(588.995), '%')], data};
 });

add('Roche limit comparison', [
 P('Primary density', .5, 8, .1, 1.4, 'g/cm³'),
 P('Satellite density', .3, 6, .1, 1, 'g/cm³'),
 P('Satellite orbital radius', 1.1, 8, .05, 2.6, 'primary radii')
], 'd_R/R=C(\\rho_p/\\rho_s)^{1/3}',
 'Move a satellite across rigid-body and fluid Roche-limit estimates. The two idealized coefficients illustrate how resistance to deformation changes the threshold. Real disruption depends on strength, spin and orbital history.',
 ([primary, satellite, distance]) => {
  const ratio = Math.cbrt(primary / satellite), rigid = 1.26 * ratio, fluid = 2.44 * ratio;
  const at = (r: number) => .095 * r, x = at(distance);
  return {lines: [L(ring(0, 0, at(1)), white, 3), L(ring(0, 0, at(rigid)), cyan, 2),
    L(ring(0, 0, at(fluid)), violet, 2), L([[0, 0], [x, 0]], gold)],
   dots: [D(0, 0, 12, white, 'Primary'), D(0, at(rigid), 4, cyan, 'Rigid estimate'),
    D(0, -at(fluid), 4, violet, 'Fluid estimate'), D(x, 0, 8, gold, 'Satellite')],
   metrics: [M('Fluid Roche limit', fluid, 'primary radii'), M('Rigid Roche limit', rigid, 'primary radii'),
    ['Orbit', distance < rigid ? 'Inside both limits' : distance < fluid ? 'Between estimates' : 'Outside both limits']],
   data: [S('Fluid limit versus satellite density', 6, rho => 2.44 * Math.cbrt(primary / rho), .3)]};
 });

add('Meteor radiant geometry', [
 P('Radiant horizontal angle', -40, 40, 1, 0, '°'),
 P('Radiant vertical angle', -25, 25, 1, 10, '°'),
 P('Trail length', .1, .65, .01, .39)
], '\\mathbf{x}(t)=\\mathbf{x}_0+t\\mathbf{v}',
 'The solid trails move away from a common radiant despite the physical meteoroid paths being nearly parallel. The dim extensions show how a perspective projection makes those paths converge backward.',
 ([azimuth, altitude, length], time) => {
  const origin: Point = [azimuth / 90, altitude / 55];
  const tracks = Array.from({length: 11}, (_, i) => {
   const angle = i * tau / 11 + .17, limit = .32 + .15 * Math.sin(i * 2.75);
   const at = (dist: number): Point => [origin[0] + Math.cos(angle) * dist, origin[1] + Math.sin(angle) * dist];
   const travel = (time * (.34 + .025 * (i % 3)) + i * .38197) % 1;
   const end = limit * (.18 + .82 * travel);
   return {guide: L([origin, at(limit)], night, 1), stroke: L([at(end * (1 - length)), at(end)], cyan, 2), tip: D(...at(end), 3, white)};
  });
  return {lines: tracks.flatMap(x => [x.guide, x.stroke]),
   dots: [...tracks.map(x => x.tip), D(...origin, 6, gold, 'Radiant')],
   metrics: [M('Radiant horizontal offset', azimuth, '°'), M('Radiant vertical offset', altitude, '°')],
   data: [{label: 'Radiant angle offsets (°)', points: [[azimuth, altitude]]}]};
 });

add('Seeing-limited imaging', [
 P('Star separation', .2, 3, .05, 1.15, '″'),
 P('Atmospheric seeing FWHM', .3, 2.6, .05, 1.35, '″'),
 P('Contrast ratio', .15, 1, .05, .7)
], '\\sigma=\\mathrm{FWHM}/\\sqrt{8\\ln 2},\\quad I=I_1+I_2',
 'Try separating a close pair through atmospheric blur. The upper image is a synthetic long exposure. The plots show the two Gaussian point-spread functions and their summed intensity.',
 ([separation, seeing, ratio]) => {
  const sigma = seeing / 2.35482, gaussian = (x: number) => Math.exp(-.5 * (x / sigma) ** 2);
  const a = (x: number) => gaussian(x + separation / 2), b = (x: number) => ratio * gaussian(x - separation / 2);
  const data = [S('Star A across image (arcsec)', 4, a, -4), S('Star B across image (arcsec)', 4, b, -4),
   S('Combined intensity across image (arcsec)', 4, x => a(x) + b(x), -4)];
  const chart = panel([-4, 4], [0, 2], [-.8, .8, -.66, .1]);
  const image = Array.from({length: 22 * 10}, (_, i) => {
   const x = i % 22 / 21 * 8 - 4, y = Math.floor(i / 22) / 9 * 3 - 1.5;
   const light = Math.min(1, (a(x) + b(x)) * gaussian(y));
   return D(.2 * x, .44 + .15 * y, 4, 'rgba(201,223,255,' + (.8 * light) + ')');
  });
  return {lines: [...chart.grid, chart.trace(data[0], violet), chart.trace(data[1], gold), chart.trace(data[2], cyan)],
   dots: image, metrics: [M('Separation / seeing width', separation / seeing), M('Intensity at geometric midpoint', a(0) + b(0))], data};
 });

function overlap(a: number, b: number, d: number) {
 if (d >= a + b) return 0;
 if (d <= Math.abs(a - b)) return Math.PI * Math.min(a, b) ** 2;
 const partA = Math.acos((d * d + a * a - b * b) / (2 * d * a));
 const partB = Math.acos((d * d + b * b - a * a) / (2 * d * b));
 return a * a * partA + b * b * partB - .5 * Math.sqrt(Math.max(0, (-d + a + b) * (d + a - b) * (d - a + b) * (d + a + b)));
}

add('Eclipsing binary light curve', [
 P('Orbital inclination', 55, 90, .5, 84, '°'),
 P('Secondary radius / primary', .25, 1, .01, .65),
 P('Secondary surface brightness', .1, 1, .05, .42),
 P('Orbital phase', 0, 360, 1, 10, '°')
], 'F/F_0=1-A_{overlap}B_{behind}/F_0',
 'Compare the stars’ projected disks with the light curve. Switch from edge-on toward face-on to make the eclipses shallower and eventually remove them. The disks have uniform brightness.',
 ([inclination, radius, brightness, degrees], time) => {
  const a = clock(degrees, time), factor = Math.cos(inclination * rad);
  const at = (f: number): Point => [3.3 * Math.sin(f), 3.3 * factor * Math.cos(f)];
  const flux = (f: number) => 1 - overlap(1, radius, Math.hypot(...at(f))) * (Math.cos(f) >= 0 ? 1 : brightness) /
   (Math.PI * (1 + brightness * radius ** 2));
  const [x, y] = at(a), chart = panel([0, 360], [0, 1.05], [-.76, .76, -.68, -.18]);
  const data = {label: 'Normalized flux by orbital phase (°)', points: sample(u => [360 * u, flux(tau * u)], 240)};
  const secondary: Point = [.15 * x, .45 + .15 * y];
  const star1 = {...L(ring(0, .45, .15), gold, 2), fill: '#da923c'};
  const star2 = {...L(ring(...secondary, .15 * radius), violet, 2), fill: '#7352ab'};
  return {lines: [...chart.grid, chart.trace(data, cyan), ...(Math.cos(a) >= 0 ? [star1, star2] : [star2, star1])],
   dots: [D(...chart.at(((a / rad) % 360 + 360) % 360, flux(a)), 5, cyan), D(-.74, .62, 3, gold, 'Projected disks')],
   metrics: [M('Instantaneous flux', 100 * flux(a), '%'), M('Primary eclipse depth', 100 * (1 - flux(0)), '%')], data: [data]};
 });

add('Blackbody stellar colors', [
 P('Star temperature', 2600, 15000, 100, 5800, 'K'),
 P('Comparison temperature', 2600, 15000, 100, 9200, 'K')
], 'B_\\lambda\\propto\\lambda^{-5}/(e^{hc/(\\lambda kT)}-1),\\quad \\lambda_{max}=b/T',
 'Compare peak-normalized thermal spectra over the same wavelength range. The marked visible interval shows why hotter stars favor shorter wavelengths. Real stellar spectra also contain absorption lines.',
 ([temperature, reference]) => {
  const wien = (t: number) => 2.8977729e6 / t;
  const intensity = (nm: number, t: number) => (wien(t) / nm) ** 5 * Math.expm1(1.4387769e7 / (wien(t) * t)) /
   Math.expm1(1.4387769e7 / (nm * t));
  const data = [S('Star normalized intensity by wavelength (nm)', 1400, x => intensity(x, temperature), 150),
   S('Comparison normalized intensity by wavelength (nm)', 1400, x => intensity(x, reference), 150)];
  const chart = panel([150, 1400], [0, 1.1]);
  return {lines: [...chart.grid,
    ...['#7761ca', '#528bff', '#50be8e', gold, '#ff785e'].map((c, i) =>
     L([chart.at(380 + 64 * i, .025), chart.at(444 + 64 * i, .025)], c, 5)),
    chart.trace(data[0], gold), chart.trace(data[1], cyan)],
   dots: [D(...chart.at(wien(temperature), 1), 5, gold, 'Star peak'), D(...chart.at(wien(reference), 1), 5, cyan, 'Comparison peak')],
   metrics: [M('Star peak wavelength', wien(temperature), 'nm'),
    M('Blue / red spectral radiance', intensity(450, temperature) / intensity(650, temperature))], data};
 });
