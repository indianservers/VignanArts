import {angularDiameterDistance, luminosityDistance} from './astronomy-cosmology';
import {cosmic} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Point} from './tools';

const tau = 2 * Math.PI;
const grid = '#435575';
const polar = (radius: number, angle: number): Point => [radius * Math.cos(angle), radius * Math.sin(angle)];
const sample = (fn: (fraction: number) => Point, count = 96) => Array.from({length: count + 1}, (_, i) => fn(i / count));
const ring = (radius: number, center: Point = [0, 0], flatten = 1) =>
 sample(u => [center[0] + radius * Math.cos(tau * u), center[1] + flatten * radius * Math.sin(tau * u)]);
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));
const drag = (label: string, parameter: number, min: Point, max: Point, fraction: number) => ({
 label, parameter, min, max, at: [min[0] + (max[0] - min[0]) * fraction, min[1] + (max[1] - min[1]) * fraction] as Point
});

add('Spiral density waves', [P('Tracer radius', .25, .79, .01, .4, 'disk units'),
 P('Pattern speed', .6, 1.8, .02, 1.3, 'rad / time unit'), P('Elapsed time', 0, 18, .1, 3, 'time units'),
 select('Reference frame', ['Inertial galaxy', 'Follow spiral pattern'])],
 String.raw`\Delta\Omega=v_c/r-\Omega_p`,
 'Follow the gold star relative to the violet spiral crest. A prescribed two-arm wave rotates at one angular speed while circular test stars at different radii have different speeds. Find the radius where the star and arm move together, then cross that radius to reverse which one leads. This is a kinematic sketch of a long-lived pattern.',
 ([radius, pattern, elapsed, follow], time) => {
  const t = elapsed + time * .35, speed = .62;
  const arm = (r: number) => 2.25 * Math.log(r / .4) + pattern * t * (1 - follow);
  const star = (r: number) => arm(r) + (speed / r - pattern) * t;
  const corotation = speed / pattern;
  return {
   lines: [L(ring(radius), grid), L([[.25, 0], [.79, 0]], white, 2),
    ...(corotation < .84 ? [L(ring(corotation), green, 1)] : []),
    ...[0, Math.PI].flatMap(offset => [-.065, 0, .065].map((edge, i) =>
     L(sample(u => polar(.12 + .73 * u, arm(.12 + .73 * u) + offset + edge)), i === 1 ? violet : grid, i === 1 ? 3 : 2))),
    L(sample(u => polar(radius, star(radius) - u * .55 * (speed / radius - follow * pattern))), gold, 3)],
   dots: [D(0, 0, 12, white), D(...polar(radius, star(radius)), 7, gold, 'Tracer'),
    D(...polar(radius, arm(radius)), 4, violet, 'Crest at this radius')],
   handles: [drag('Tracer radius', 0, [.25, 0], [.79, 0], (radius - .25) / .54)],
   metrics: [M('Corotation radius', corotation, 'disk units'), M('Star minus pattern speed', speed / radius - pattern, 'rad / time unit')],
   data: [S('Relative angular speed by radius', .85, r => speed / r - pattern, .15)]
  };
 });

add('Equatorial mount alignment', [P('Observatory latitude', -65, 65, 1, 38, '°'),
 P('Polar-axis altitude', 0, 85, 1, 22, '°'), select('Polar axis points toward', ['North', 'South']),
 P('Tracking exposure', .5, 6, .1, 3, 'h')],
 String.raw`\epsilon=\arccos(\hat p\cdot\hat a),\quad \theta=360^\circ t/23.9345\,\mathrm{h}`,
 'Set the virtual mount’s polar axis to the altitude and compass direction of the celestial pole. A 3D projection shows the two axes above the horizon while a detector inset shows the residual trail for an equatorial guide star during ideal sidereal tracking. The guide exposure begins centered.',
 ([latitude, altitude, south, hours]) => {
  const phi = latitude * rad, mountAngle = (south ? -1 : 1) * altitude * rad;
  const epsilon = Math.abs(phi - mountAngle);
  const pole = (angle: number): Point => [-.41 + .42 * Math.cos(angle) * (latitude < 0 ? -1 : 1), .38 * Math.sin(Math.abs(angle))];
  const axis: Point = [-.41 + .42 * Math.cos(altitude * rad) * (south ? -1 : 1), .38 * Math.sin(altitude * rad)];
  const direction = latitude < 0 ? 'South' : 'North';
  const star = (hour: number): Point => {
   const angle = tau * hour / 23.9345, s = Math.sin(angle), c = Math.cos(angle);
   const mountProjection = s * Math.sin(phi - mountAngle) * (1 - c);
   const north = c * s * (Math.sin(phi) - Math.sin(mountAngle)) + mountProjection * Math.cos(mountAngle);
   const up = c * s * (Math.cos(mountAngle) - Math.cos(phi)) + mountProjection * Math.sin(mountAngle);
   return [.5 + .27 * north, .13 + .27 * up];
  };
  const finalAngle = tau * hours / 23.9345;
  const separation = Math.acos(Math.min(1, Math.cos(finalAngle) ** 2 + Math.sin(finalAngle) ** 2 * Math.cos(epsilon))) / rad;
  return {
   lines: [L(ring(.43, [-.41, 0], .35), grid), ...arrow([-.41, 0], pole(phi), cyan), ...arrow([-.41, 0], axis, gold),
    L([[-.78, -.45], [-.06, -.45]], gold, 1),
    L([[.17, -.39], [.83, -.39], [.83, .50], [.17, .50], [.17, -.39]], grid),
    L([[.5, -.35], [.5, .46]], grid, 1), L([[.19, .13], [.81, .13]], grid, 1),
    L(sample(u => star(u * hours)), violet, 3)],
   dots: [D(...pole(phi), 5, cyan, 'Celestial pole'), D(...axis, 5, gold, 'Mount axis'), D(...star(hours), 5, violet),
    D(.26, .57, 2, white, 'Guide detector'), D(-.76, -.23, 2, white, 'S'), D(-.05, -.23, 2, white, 'N'),
    D(-.75, -.60, 2, gold, 'Polar-axis altitude')],
   handles: [drag('Polar-axis altitude', 1, [-.78, -.45], [-.06, -.45], altitude / 85)],
   metrics: [M('Polar misalignment', epsilon / rad, '°'), M('Final guide displacement', separation, '°'),
    ['Target direction', direction]],
   data: [S('Guide displacement (degrees) by exposure hour', hours, h => Math.acos(Math.min(1,
    1 - Math.sin(tau * h / 23.9345) ** 2 * (1 - Math.cos(epsilon)))) / rad)]
  };
 });

add('Comet sublimation front', [P('Distance from Sun', .45, 5, .05, 1.4, 'AU'),
 P('Ice buried under dust', 0, 45, 1, 12, 'cm'), P('Surface heating duration', 1, 90, 1, 20, 'days')],
 String.raw`T(z,t)=T_i+(T_s-T_i)\,\operatorname{erfc}\!\left(z/(2\sqrt{\kappa t})\right)`,
 'Move the comet inward and watch heat diffuse below the surface. The marked front is a temperature threshold used as a classroom proxy for the onset of water-ice sublimation. Where the threshold reaches the buried ice the display lights up. The step-heating model uses a fixed threshold and omits gas flow, latent heat and retreat of ice.',
 ([distance, burial, duration]) => {
  const surface = 258 / Math.sqrt(distance), initial = 95, threshold = 175;
  const erfc = (x: number) => {
   const t = 1 / (1 + .3275911 * x);
   return ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x);
  };
  const temperature = (cm: number) => initial + (surface - initial)
   * erfc(cm / (200 * Math.sqrt(1e-8 * duration * 86400)));
  const front = surface <= threshold ? 0 : bisectDepth(temperature, threshold);
  const y = (depth: number) => .53 - Math.min(depth, 70) * .017;
  const x = (kelvin: number) => .17 + .68 * (kelvin - 85) / 305;
  return {
   lines: [
    ...Array.from({length: 41}, (_, i) => L([[-.78, y(i * 1.7)], [-.18, y(i * 1.7)]],
     i * 1.7 < burial ? (temperature(i * 1.7) >= threshold ? '#e9a669' : '#796156') :
     (temperature(i * 1.7) >= threshold ? '#e8cc84' : '#3e7e9c'), 5)),
    L([[-.82, y(front)], [.11, y(front)]], gold, 2),
    L([[-.82, y(burial)], [.14, y(burial)]], cyan, 2),
    L([[x(threshold), -.66], [x(threshold), .53]], gold, 1),
    L(sample(u => [x(temperature(u * 70)), y(u * 70)]), white, 3)],
   dots: [D(-.73, .66, 3, gold, 'Sun-facing surface'), D(.18, .66, 3, white, 'Temperature profile'),
    D(x(temperature(burial)), y(burial), 5, cyan, 'Ice interface')],
   handles: [drag('Ice interface', 1, [-.81, y(0)], [-.81, y(45)], burial / 45)],
   metrics: [M('Temperature at buried ice', temperature(burial), 'K'), M('Threshold penetration', front, 'cm'),
    ['Ice layer', temperature(burial) >= threshold ? 'Above threshold' : 'Below threshold']],
   data: [S('Temperature (K) by depth (cm)', 70, temperature)]
  };
 });

function bisectDepth(temperature: (depth: number) => number, threshold: number) {
 let low = 0, high = 150;
 for (let i = 0; i < 28; i++) {
  const mid = (low + high) / 2;
  if (temperature(mid) > threshold) low = mid;
  else high = mid;
 }
 return (low + high) / 2;
}

add('Sidereal time', [P('Hours after reference meridian transit', 0, 48, .01, 24, 'h'),
 P('Observer longitude', -180, 180, 1, 0, '°E'), P('Star right ascension', 0, 24, .1, 0, 'h')],
 String.raw`\mathrm{LST}=\left(24 t/23.9345+\lambda/15^\circ\right)\bmod 24\,\mathrm h`,
 'A star transits when its right ascension equals local sidereal time. Compare the star and mean solar dials after one mean solar day. Earth has already turned a little more than once relative to the stars, so a star transits about four minutes earlier on successive solar days. The dials start together at the reference meridian.',
 ([hours, longitude, ra], time) => {
  const t = hours + time * .4;
  const siderealHours = t * 24 / 23.9345 + longitude / 15, meanHours = t + longitude / 15;
  const wrap24 = (h: number) => (h % 24 + 24) % 24;
  const centerA: Point = [-.42, .02], centerB: Point = [.42, .02], radius = .31;
  const needle = (center: Point, h: number, scale = 1): Point => {
   const angle = h * tau / 24;
   return [center[0] + radius * scale * Math.sin(angle), center[1] + radius * scale * Math.cos(angle)];
  };
  return {
   lines: [L(ring(radius, centerA), cyan, 2), L(ring(radius, centerB), gold, 2),
    ...[centerA, centerB].flatMap(center => Array.from({length: 24}, (_, i) =>
     L([needle(center, i, i % 6 ? .93 : .84), needle(center, i)], grid, 2))),
    L([centerA, needle(centerA, siderealHours, .79)], cyan, 3),
    L([centerA, needle(centerA, ra, .61)], violet, 2),
    L([centerB, needle(centerB, meanHours, .79)], gold, 3),
    L([[-.7, -.57], [.7, -.57]], grid, 2),
    L([[-.7, -.57], [-.7 + Math.min(1.4, t / 48 * 1.4), -.57]], green, 4)],
   dots: [D(-.57, .53, 3, cyan, 'Sidereal clock'), D(.27, .53, 3, gold, 'Mean solar clock'),
    D(...needle(centerA, ra, .61), 4, violet, 'Star RA'), D(-.67, -.69, 3, green, 'Elapsed solar hours')],
   handles: [drag('Elapsed solar hours', 0, [-.7, -.57], [.7, -.57], hours / 48)],
   metrics: [M('Local sidereal time', wrap24(siderealHours), 'h'), M('Mean solar clock', wrap24(meanHours), 'h'),
    M('Star hour angle', wrap24(siderealHours - ra + 12) - 12, 'h'),
    M('Sidereal clock lead since start', 60 * (siderealHours - meanHours), 'min')],
   data: [S('Sidereal clock lead (minutes) by elapsed solar hour', 48, h => 60 * h * (24 / 23.9345 - 1))]
  };
 });

add('Angular diameter distance', [P('Source redshift', .06, 8, .01, 1.6), P('Ruler width', 5, 40, 1, 18, 'kpc'),
 P('Comparison redshift', .06, 8, .01, 4.5)],
 String.raw`D_A=D_C/(1+z),\qquad \theta=s/D_A`,
 'Compare two identical transverse rulers at different redshifts in the lower detector. In the fixed flat ΛCDM model (H₀ = 70 km/s/Mpc, Ωₘ = 0.3), angular-diameter distance eventually falls. Beyond that turnover, an identical ruler appears wider as redshift increases. The detector magnifies angular widths using the same scale for both rulers.',
 ([redshift, width, compare]) => {
  const angle = (z: number) => width / angularDiameterDistance(z) * 206.265;
  const curve = S('Angular diameter distance (Mpc) by redshift', 8, z => angularDiameterDistance(z), .06);
  const locate = (z: number, distance = angularDiameterDistance(z)): Point =>
   [-.78 + 1.56 * z / 8, .01 + distance / 1800 * .55];
  const top = curve.points.reduce((a, b) => a[1] > b[1] ? a : b);
  const widths = [angle(redshift), angle(compare)], scale = .54 / Math.max(8, ...widths);
  return {
   lines: [L([[-.78, .01], [.78, .01]], grid, 1), L(curve.points.map(([z, distance]) => locate(z, distance)), cyan, 3),
    ...[redshift, compare].map((z, i) => L([locate(z), [locate(z)[0], .01]], i ? violet : gold, 1)),
    ...widths.flatMap((value, i) => {
     const size = value * scale / 2, center = i ? .43 : -.43, color = i ? violet : gold;
     return [L([[center - size, -.39], [center + size, -.39]], color, 4),
      ...[-size, size].map(dx => L([[center + dx, -.48], [center + dx, -.30]], color, 2))];
    })],
   dots: [D(-.78, .65, 3, cyan, 'Distance vs redshift'), D(...locate(top[0]), 3, white, 'Turnover'),
    D(...locate(redshift), 6, gold), D(...locate(compare), 6, violet),
    D(-.62, -.61, 3, gold, 'Source ruler'), D(.25, -.61, 3, violet, 'Comparison ruler')],
   handles: [drag('Source redshift', 0, [locate(.06)[0], .01], [locate(8)[0], .01], (redshift - .06) / 7.94)],
   metrics: [M('Source angular width', widths[0], 'arcsec'), M('Comparison angular width', widths[1], 'arcsec'),
    M('Source angular diameter distance', angularDiameterDistance(redshift), 'Mpc')],
   data: [curve, S('Angular width (arcsec) by redshift', 8, angle, .06)]
  };
 });

add('Surface brightness profiles', [P('Disk scale length', .5, 5, .1, 2.4, 'kpc'),
 P('Bulge effective radius', .3, 3, .05, .9, 'kpc'), P('Bulge / central disk brightness', 0, 4, .1, 1.7),
 P('Photometry aperture radius', .2, 8, .05, 2.8, 'kpc')],
 String.raw`I(r)=I_d(0)e^{-r/h}+I_b(0)e^{-7.669(r/R_e)^{1/4}}`,
 'Move a circular aperture across a synthetic galaxy’s light profile. The blue disk fades exponentially and the purple bulge has a Sérsic index of four. The plot uses magnitudes per square arcsecond relative to a fixed reference, so a smaller value means brighter surface light. The rings show the radius measured on the profile.',
 ([diskLength, effective, bulge, aperture]) => {
  const disk = (r: number) => Math.exp(-r / diskLength);
  const spheroid = (r: number) => bulge * Math.exp(-7.669 * (r / effective) ** .25);
  const total = (r: number) => disk(r) + spheroid(r);
  const magnitude = (intensity: number) => -2.5 * Math.log10(Math.max(1e-12, intensity));
  const profile = (r: number, flux: number): Point => [-.04 + r * .106, Math.max(-.65, .43 - magnitude(flux) * .12)];
  const y = profile(aperture, total(aperture))[1];
  return {
   lines: [...Array.from({length: 50}, (_, i) => {
    const r = (50 - i) / 50 * 8, glow = Math.round(32 + 170 * Math.min(1, total(r)));
    return L(ring(r * .05, [-.53, .07]), 'hsl(217 80% ' + 100 * glow / 255 + '%)', 3);
   }), L(ring(aperture * .05, [-.53, .07]), gold, 2),
    L([[-.04, -.65], [-.04, .63]], grid, 1), L([[-.04, -.65], [.81, -.65]], grid, 1),
    L(sample(u => profile(u * 8, disk(u * 8))), cyan, 2),
    ...(bulge > 0 ? [L(sample(u => profile(u * 8, spheroid(u * 8))), violet, 2)] : []),
    L(sample(u => profile(u * 8, total(u * 8))), white, 3),
    L([[profile(aperture, total(aperture))[0], -.65], [profile(aperture, total(aperture))[0], y]], gold, 2)],
   dots: [D(-.83, -.53, 3, gold, 'Aperture'), D(.16, -.73, 3, white, 'Radius (kpc)'),
    D(-.03, .73, 3, white, 'Surface brightness'), D(...profile(aperture, total(aperture)), 5, gold),
    D(.66, .55, 3, cyan, 'Disk'), D(.66, .44, 3, violet, 'Bulge'), D(.66, .33, 3, white, 'Total')],
   handles: [drag('Aperture radius', 3, [profile(.2, 1)[0], -.65], [profile(8, 1)[0], -.65], (aperture - .2) / 7.8)],
   metrics: [M('Relative brightness at aperture', total(aperture)), M('Relative surface magnitude', magnitude(total(aperture)), 'mag'),
    M('Disk share of local light', 100 * disk(aperture) / total(aperture), '%')],
   data: [S('Disk intensity by radius (kpc)', 8, disk), S('Bulge intensity by radius (kpc)', 8, spheroid),
    S('Relative total surface magnitude by radius (kpc)', 8, r => magnitude(total(r)))]
  };
 });

add('Resonant asteroid families', [select('Jupiter commensurability', ['3:1', '5:2', '7:3', '2:1', '3:2 Hildas']),
 P('Asteroid semimajor axis', 2.1, 4.15, .001, 2.5, 'AU'), P('Jupiter periods to inspect', 1, 20, 1, 10)],
 String.raw`P_a/P_J=(a_a/a_J)^{3/2},\qquad a_{p:q}=a_J(q/p)^{2/3}`,
 'Tune the asteroid’s semimajor axis to a Jupiter commensurability. Each dot marks where the asteroid is when Jupiter returns to its starting direction after a full orbit. Near exact commensurability the dots repeatedly land in the same sectors. Compare the muted Kirkwood gaps with the occupied 3:2 Hilda resonance in green. The circular kinematic model shows repeated geometry. Resonance stability requires gravitational dynamics.',
 ([choice, axis, turns]) => {
  const jupiter = 5.2044, gaps = [[3, 1], [5, 2], [7, 3], [2, 1]], hildas = [3, 2];
  const resonances = [...gaps, hildas];
  const [p, q] = resonances[choice], ratio = (jupiter / axis) ** 1.5, center: Point = [0, .15];
  const toGap = ([n, d]: number[]) => jupiter * (d / n) ** (2 / 3);
  const strobe = (i: number) => tau * i * ratio;
  const project = (i: number): Point => [.39 * Math.cos(strobe(i)), center[1] + .39 * Math.sin(strobe(i))];
  const beltX = (a: number) => -.78 + 1.56 * (a - 2.1) / 2.05;
  return {
   lines: [L(ring(.56, center), grid), L(ring(.39, center), violet, 2), L([[0, .15], [.60, .15]], grid, 1),
    ...Array.from({length: 74}, (_, i) => 2.1 + i * 1.4 / 73).filter(a => gaps.every(pair => Math.abs(a - toGap(pair)) > .04))
     .map(a => L([[beltX(a), -.62], [beltX(a), -.49]], cyan, 2)),
    ...[-.05, -.03, -.01, .01, .03, .05].map(da =>
     L([[beltX(toGap(hildas) + da), -.63], [beltX(toGap(hildas) + da), -.47]], green, 2)),
    L([[beltX(axis), -.70], [beltX(axis), -.42]], gold, 3)],
   dots: [D(0, .15, 8, gold, 'Sun'), D(.56, .15, 7, cyan, 'Jupiter at each snapshot'),
    ...Array.from({length: turns + 1}, (_, i) => D(...project(i), i === turns ? 7 : 3, i === turns ? gold : violet)),
    ...resonances.map((pair, i) => D(beltX(toGap(pair)), -.75, 3, i === choice ? gold : i === 4 ? green : white, i === 4 ? '3:2 Hildas' : pair.join(':')))],
   handles: [drag('Asteroid semimajor axis', 1, [beltX(2.1), -.56], [beltX(4.15), -.56], (axis - 2.1) / 2.05)],
   metrics: [M('Asteroid revolutions per Jupiter year', ratio), M('Selected resonance location', toGap([p, q]), 'AU'),
    M('Offset from resonance', axis - toGap([p, q]), 'AU')],
   data: [S('Asteroid revolutions per Jupiter year by semimajor axis (AU)', 4.15, a => (jupiter / a) ** 1.5, 2.1),
    {label: 'Snapshot orbital phase (degrees) by Jupiter year', points: Array.from({length: turns + 1}, (_, i) => [i, (strobe(i) / rad) % 360])}]
  };
 });

add('Luminosity distance', [P('Source redshift', .01, 5, .01, .55),
 P('Candle luminosity', .2, 8, .1, 1, '10⁹ L☉'), P('Detector aperture diameter', .2, 8, .1, 3, 'm')],
 String.raw`D_L=(1+z)D_C,\qquad F=L/(4\pi D_L^2),\qquad P_{\mathrm{det}}=F\pi d^2/4`,
 'Observe a calibrated source through a virtual detector. Higher redshift dims the measured bolometric flux for the same candle. Increase the collecting aperture to gather more power, then compare the flux and inferred distance readouts. The flat ΛCDM model uses H₀ = 70 km/s/Mpc and Ωₘ = 0.3. Collector efficiency is unity.',
 ([redshift, candle, diameter]) => {
  const powerAt = (z: number) => candle * 3.828e35 / (4 * Math.PI * (luminosityDistance(z) * 3.085677581e22) ** 2);
  const flux = powerAt(redshift), detector = flux * Math.PI * diameter ** 2 / 4;
  const bars = [{value: Math.log10(flux), label: 'Received flux (W/m²)', color: cyan},
   {value: Math.log10(detector), label: 'Collected power (W)', color: violet}];
  const pupil = .06 + .028 * diameter;
  return {
   lines: [...Array.from({length: 6}, (_, i) => L([[-.65, .2], [.45, .2 + (i - 2.5) * pupil / 3]], grid, 1)),
    ...[.11, .18, .25].map(r => L(ring(r, [-.65, .2]), grid, 1)),
    L(ring(pupil, [.45, .2], 1.16), violet, 3), L([[.45, .2], [.74, .2]], violet, 1),
    ...bars.flatMap(({value, color}, i) => {
     const y = -.27 - .25 * i, progress = Math.max(0, Math.min(1, (value + 20) / 14));
     return [L([[-.63, y], [.63, y]], grid, 6), L([[-.63, y], [-.63 + progress * 1.26, y]], color, 6)];
    })],
   dots: [D(-.65, .2, 8 + 1.6 * candle, gold), D(-.80, .58, 3, gold, 'Standard candle'),
    D(.30, .58, 3, violet, 'Collecting aperture'),
    ...bars.map(({label, color}, i) => D(-.63, -.39 - .25 * i, 3, color, label))],
   handles: [drag('Collector rim', 2, [.516, .2], [.734, .2], (diameter - .2) / 7.8)],
   metrics: [M('Luminosity distance', luminosityDistance(redshift), 'Mpc'), M('Received flux', flux, 'W/m²'),
    M('Collected power', detector, 'W')],
   data: [S('Detector flux (W/m²) by redshift', 5, powerAt, .01)]
  };
 });

add('Planetary ring gaps', [select('Ring feature', ['Encke gap and Pan', 'Keeler gap and Daphnis']),
 P('Radial scan distance from moon orbit', -320, 320, 1, 60, 'km'),
 P('Occultation beam footprint', 6, 150, 1, 36, 'km'), P('Moon orbital phase', 0, 360, 1, 48, '°')],
 String.raw`\overline T=f_\mathrm{gap}T_\mathrm{gap}+(1-f_\mathrm{gap})T_\mathrm{ring}`,
 'Scan a beam across a narrow gap in Saturn’s A ring and look for higher transmission where ring material is sparse. Pan and Daphnis orbit inside their respective gaps. Compare the high-resolution scan with the footprint of a broad beam. Gap widths are approximate and transmission levels are synthetic. Ring width is exaggerated in the map.',
 ([feature, offset, beam, phase], time) => {
  const width = feature ? 42 : 325, moon = feature ? 'Daphnis' : 'Pan';
  const fraction = (x: number) => Math.max(0, Math.min(x + beam / 2, width / 2) - Math.max(x - beam / 2, -width / 2)) / beam;
  const transmission = (x: number) => .24 + .73 * fraction(x);
  const x = (km: number) => .14 + (km + 320) * .00104;
  const plot = (km: number): Point => [x(km), -.47 + .91 * transmission(km)];
  const mapRadius = (km: number) => .24 + km * .00040;
  const mapCenter: Point = [-.46, 0];
  const moonAngle = phase * rad + time * .35;
  const moonPoint: Point = [mapCenter[0] + .24 * Math.cos(moonAngle), .12 * Math.sin(moonAngle)];
  return {
   lines: [...Array.from({length: 37}, (_, i) => -320 + i * 640 / 36)
    .filter(km => Math.abs(km) >= width / 2).map(km => L(ring(mapRadius(km), mapCenter, .5), '#a78a69', 2)),
    L(ring(.24, mapCenter, .5), violet, 1), L(ring(mapRadius(offset), mapCenter, .5), gold, 2),
    L([[x(-320), -.47], [x(320), -.47]], grid, 1),
    L(sample(u => plot(-320 + u * 640), 320), cyan, 3),
    L([[x(offset), -.47], plot(offset)], gold, 2),
    L([[x(offset - beam / 2), -.56], [x(offset + beam / 2), -.56]], gold, 4)],
   dots: [D(...mapCenter, 15, '#bfa282'), D(...moonPoint, 6, violet, moon), D(...plot(offset), 6, gold),
    D(.16, .61, 3, cyan, 'Beam transmission'), D(.22, -.68, 3, gold, 'Radial scan')],
   handles: [drag('Radial scan position', 1, [x(-320), -.47], [x(320), -.47], (offset + 320) / 640)],
   metrics: [M('Approximate gap width', width, 'km'), M('Footprint inside gap', 100 * fraction(offset), '%'),
    M('Transmitted light', 100 * transmission(offset), '%')],
   data: [S('Synthetic transmission by radial offset (km)', 320, transmission, -320)]
  };
 });
