import {cosmic} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Point} from './tools';

const tau = 2 * Math.PI;
const guide = '#435575';
const sample = (fn: (u: number) => Point, count = 96) =>
 Array.from({length: count + 1}, (_, index) => fn(index / count));
const ellipse = (center: Point, width: number, height = width) =>
 sample(u => [center[0] + width * Math.cos(tau * u), center[1] + height * Math.sin(tau * u)]);
const add = (name: string, ...args: Parameters<typeof model>) => lab(cosmic, name, model(...args));

function bisect(fn: (x: number) => number, left: number, right: number) {
 let low = left;
 let high = right;
 for (let i = 0; i < 52; i++) {
  const middle = (low + high) / 2;
  if (fn(low) * fn(middle) > 0) low = middle;
  else high = middle;
 }
 return (low + high) / 2;
}

add('Lagrange Points', [
 P('Secondary mass fraction', .001, .49, .001, .025),
 select('Equilibrium to inspect', ['L1', 'L2', 'L3', 'L4', 'L5'], 3),
 P('Test particle offset', -.15, .15, .005, .065, 'separations')
], String.raw`\nabla U=0,\qquad U=\tfrac12(x^2+y^2)+(1-\mu)/r_1+\mu/r_2`,
 'Explore the five positions where gravity and centrifugal acceleration balance in the frame rotating with a circular binary. Select a point and displace the test particle to see its instantaneous acceleration when released at rest in that frame. L4 and L5 are linearly stable below a secondary mass fraction of about 0.03852. All three collinear points are unstable.',
 ([mu, selected, offset]) => {
  const force = (x: number, y: number): Point => {
   const a = Math.max(.0001, Math.hypot(x + mu, y)) ** 3;
   const b = Math.max(.0001, Math.hypot(x - 1 + mu, y)) ** 3;
   return [x - (1 - mu) * (x + mu) / a - mu * (x - 1 + mu) / b,
    y * (1 - (1 - mu) / a - mu / b)];
  };
  const onAxis = (x: number) => force(x, 0)[0];
  const points: Point[] = [
   [bisect(onAxis, -mu + .001, 1 - mu - .001), 0],
   [bisect(onAxis, 1 - mu + .001, 2), 0],
   [bisect(onAxis, -2, -mu - .001), 0],
   [.5 - mu, Math.sqrt(3) / 2], [.5 - mu, -Math.sqrt(3) / 2]
  ];
  const project = ([x, y]: Point): Point => [x * .51, y * .64];
  const primary: Point = [-mu, 0];
  const secondary: Point = [1 - mu, 0];
  const [x, y] = points[selected];
  const tracer: Point = [x, y + offset];
  const [ax, ay] = force(...tracer);
  const acceleration = Math.hypot(ax, ay);
  const scale = .24 / (acceleration + .1);
  const tip = project([tracer[0] + ax * scale, tracer[1] + ay * scale]);
  return {
   lines: [L([[-.93, 0], [.93, 0]], guide, 1),
    ...points.slice(3).map(point => L([primary, point, secondary].map(project), guide)),
    L([points[selected], tracer].map(project), violet),
    ...(acceleration > .00001 ? arrow(project(tracer), tip, green) : [])],
   dots: [D(...project(primary), 12, gold, 'Primary'), D(...project(secondary), 8, cyan, 'Secondary'),
    ...points.map((point, i) => D(...project(point), i === selected ? 7 : 4, i === selected ? violet : white, 'L' + (i + 1))),
    D(...project(tracer), 4, green, 'Test particle')],
   handles: [{label: 'the test particle', parameter: 2, at: project(tracer),
    min: project([x, y - .15]), max: project([x, y + .15])}],
   metrics: [M('Secondary mass fraction', mu), M('Release acceleration', acceleration, 'aΩ²'),
    ['Selected equilibrium', selected < 3 || mu >= .0385209 ? 'Unstable' : 'Linearly stable']],
   data: [{label: 'Lagrange points (separations)', points},
    S('Release acceleration versus offset', .15, dy => Math.hypot(...force(x, y + dy)), -.15)]
  };
 });

add('Transit timing variations', [
 P('Mean orbital period', 2, 30, .1, 8, 'days'),
 P('Timing variation amplitude', 0, 45, 1, 18, 'min'),
 P('Perturbation cycle', 4, 32, 1, 15, 'transits'),
 P('Transit number', 0, 23, 1, 7)
], String.raw`t_n=t_0+nP+A\sin(2\pi n/N),\qquad O-C=t_n-(t_0+nP)`,
 'An unperturbed planet transits on a regular schedule. Nearby planets can tug it ahead of or behind that schedule. Inspect a transit and compare its markers on the magnified clock, then look for the repeating pattern in observed minus calculated arrival times. A sinusoid prescribes the timing signal here.',
 ([period, amplitude, cycle, current]) => {
  const residual = (index: number) => amplitude * Math.sin(tau * index / cycle);
  const timing = Array.from({length: 24}, (_, i): Point => [i, residual(i)]);
  const chart = ([index, minutes]: Point): Point => [-.82 + 1.64 * index / 23, -.31 + minutes * .0068];
  const clock: Point = [.08, .44];
  const hands = (minutes: number): Point => [clock[0] + .17 * Math.sin(minutes * rad * 2.4), clock[1] + .17 * Math.cos(minutes * rad * 2.4)];
  const observed = residual(current);
  return {
   lines: [L(ellipse(clock, .20, .22), guide, 2), L([clock, hands(0)], cyan, 3), L([clock, hands(observed)], gold, 4),
    L([chart([0, 0]), chart([23, 0])], guide, 1),
    L(sample(u => chart([u * 23, residual(u * 23)])), violet, 2),
    L([chart([current, 0]), chart([current, observed])], gold, 3)],
   dots: [D(...hands(0), 4, cyan, 'Scheduled'), D(...hands(observed), 5, gold, 'Observed'),
    D(-.80, -.69, 2, white, 'Transit number'), D(-.8, .03, 2, white, 'O − C (minutes)'),
    ...timing.map((point, i) => D(...chart(point), i === current ? 6 : 3, i === current ? gold : violet))],
   handles: [{label: 'the highlighted transit', parameter: 3, at: chart([current, observed]),
    min: chart([0, 0]), max: chart([23, 0])}],
   metrics: [M('Scheduled arrival', current * period, 'days'), M('Observed arrival', current * period + observed / 1440, 'days'),
    M('Observed minus calculated', observed, 'min')],
   data: [{label: 'Timing residual (minutes) by transit number', points: timing}]
  };
 });

add('Altazimuth sky tracking', [
 P('Observer latitude', -75, 75, 1, 28, '°'),
 P('Star declination', -75, 75, 1, 43, '°'),
 P('Hour angle', -12, 12, .1, -2.7, 'h'),
 select('View', ['Horizon dome', 'Overhead sky map'])
], String.raw`\sin h=\sin\phi\sin\delta+\cos\phi\cos\delta\cos H`,
 'An altazimuth mount must change both altitude and compass heading to follow a star. Scrub the hour angle to trace one sidereal rotation, then change latitude or declination to see when the path intersects the horizon. The model omits refraction.',
 ([latitude, declination, hour, mode]) => {
  const phi = latitude * rad;
  const delta = declination * rad;
  const sky = (h: number): [number, number, number] => {
   const angle = h * Math.PI / 12;
   return [-Math.cos(delta) * Math.sin(angle),
    Math.cos(phi) * Math.sin(delta) - Math.sin(phi) * Math.cos(delta) * Math.cos(angle),
    Math.sin(phi) * Math.sin(delta) + Math.cos(phi) * Math.cos(delta) * Math.cos(angle)];
  };
  const project = ([east, north, up]: [number, number, number]): Point => mode
   ? [.67 * east, .67 * north]
   : [.72 * east, .27 * north + .53 * up];
  const horizon = (bearing: number): [number, number, number] => [Math.sin(bearing), Math.cos(bearing), 0];
  const [east, north, up] = sky(hour);
  const azimuth = (Math.atan2(east, north) / rad + 360) % 360;
  const altitude = Math.asin(Math.max(-1, Math.min(1, up))) / rad;
  const horizontal = project(horizon(azimuth * rad));
  const target = project([east, north, up]);
  const trail = Array.from({length: 96}, (_, i) => {
   const start = -12 + i / 4;
   const end = start + .25;
   const left = sky(start);
   const right = sky(end);
   return L([project(left), project(right)], sky((start + end) / 2)[2] >= 0 ? cyan : guide, 2);
  });
  const labels = ['N', 'E', 'S', 'W'].map((name, i) => D(...project(horizon(i * Math.PI / 2)), 3, white, name));
  return {
   lines: [L(sample(u => project(horizon(tau * u))), white, 1),
    ...trail, ...arrow([0, 0], horizontal, violet), L([horizontal, target], gold, 2),
    L([[-.69, -.75], [.69, -.75]], guide, 2)],
   dots: [...labels, D(...project([0, 0, 1]), 4, white, 'Zenith'), D(...target, 8, gold, 'Star')],
   handles: [{label: 'Hour angle', parameter: 2, min: [-.69, -.75], max: [.69, -.75], at: [.69 * hour / 12, -.75]}],
    metrics: [M('Altitude', altitude, '°'), Math.hypot(east, north) > 1e-8 ? M('Azimuth', azimuth, '°') : ['Azimuth', 'Undefined at zenith or nadir'],
    ['Visibility', up >= 0 ? 'Above horizon' : 'Below horizon']],
   data: [S('Altitude (degrees) versus hour angle (hours)', 12, h => Math.asin(Math.max(-1, Math.min(1, sky(h)[2]))) / rad, -12)]
  };
 });

function normal(seed: number) {
 const fractionalPart = (x: number) => x - Math.floor(x);
 const uniform = (n: number) => fractionalPart(Math.sin(n * 127.1 + 311.7) * 43758.5453123);
 return Math.sqrt(-2 * Math.log(Math.max(1e-9, uniform(seed)))) * Math.cos(tau * uniform(seed + 17011));
}

add('Signal stacking', [
 P('Aligned frames', 1, 64, 1, 16),
 P('Source strength', .3, 3, .1, 1.2, 'noise units'),
 P('Registration error', 0, 2.5, .1, .2, 'pixels')
], String.raw`\sigma_{\bar{x}}=\sigma/\sqrt{N}\quad\text{for independent frames}`,
 'Compare one noisy exposure with the average of many exposures. The stationary source adds coherently while independent random noise averages down. Add registration error to see how a visibly smoother stack can still blur the source. These synthetic pixels use independent Gaussian noise.',
 ([count, source, jitter]) => {
  const widths = 15;
  const x0 = -.47;
  const shifts = Array.from({length: count - 1}, (_, i): Point =>
   [jitter * normal(i + 83002), jitter * normal(i + 108002)]);
  const pixels = Array.from({length: widths ** 2}, (_, i) => {
   const x = i % widths - 7;
   const y = Math.floor(i / widths) - 7;
   const signal = (dx: number, dy: number) => source * Math.exp(-((x - dx) ** 2 + (y - dy) ** 2) / 2.8);
   const first = signal(0, 0) + normal(i + 1);
   let sum = first;
   for (let frame = 0; frame < shifts.length; frame++) {
    sum += signal(...shifts[frame]) + normal(i + 1 + (frame + 1) * widths ** 2);
   }
   return {x, y, first, average: sum / count};
  });
  const shade = (value: number) => {
   const light = Math.round(Math.max(0, Math.min(1, .21 + value * .27)) * 100);
   return 'hsl(218 82% ' + light + '%)';
  };
  const pixel = (x: number, y: number, value: number) => ({
   ...L([[x - .025, y - .036], [x + .025, y - .036], [x + .025, y + .036],
    [x - .025, y + .036], [x - .025, y - .036]], '#192238', .1),
   fill: shade(value)
  });
  return {
   lines: [L([[0, -.64], [0, .64]], guide), ...pixels.flatMap(({x, y, first, average}) => [
    pixel(x0 + x * .055, y * .077, first), pixel(-x0 + x * .055, y * .077, average)])],
   dots: [D(x0, -.67, 3, white, 'Single frame'), D(-x0, -.67, 3, cyan, 'Aligned average')],
   metrics: [M('Frames averaged', count), M('Noise in averaged pixels', 1 / Math.sqrt(count), 'noise units'),
    M('Ideal aligned peak SNR', source * Math.sqrt(count)), M('Registration RMS per axis', jitter, 'px')],
   data: [S('Noise of the mean by frame count', 64, n => 1 / Math.sqrt(n), 1)]
  };
 });

add('Oort cloud perturbations', [
 P('Initial semimajor axis', 10000, 50000, 500, 25000, 'AU'),
 P('Initial perihelion', 30, 250, 1, 110, 'AU'),
 P('Tangential stellar impulse', -30, 30, .25, -9, 'm/s'),
 P('Out-of-plane impulse', -30, 30, .25, 0, 'm/s')
], String.raw`\varepsilon=\tfrac12v^2-\mu/r,\quad e=\sqrt{1+2\varepsilon h^2/\mu^2},\quad q=h^2/[\mu(1+e)]`,
 'Very distant comets move slowly near aphelion. A passing star can change their angular momentum enough to send their next perihelion inside the planetary region. Apply an instantaneous velocity kick at aphelion, then compare the old and new orbits and the magnified neighborhood around the Sun. The model omits continued stellar and Galactic tides.',
 ([axis, perihelion, tangent, vertical]) => {
  const mu = 1.32712440018e20 / 149597870700;
  const aphelion = 2 * axis - perihelion;
  const original = Math.sqrt(mu * (2 / aphelion - 1 / axis));
  const fullVelocity = Math.hypot(original + tangent, vertical);
  const energy = fullVelocity ** 2 / 2 - mu / aphelion;
  const momentum = aphelion * fullVelocity;
  const eccentricity = Math.sqrt(Math.max(0, 1 + 2 * energy * momentum ** 2 / mu ** 2));
  const next = momentum ** 2 / (mu * (1 + eccentricity));
  const projectedAngle = Math.atan2(vertical, original + tangent);
  const scale = .95 / aphelion;
  const fromElements = (q: number, flatten: number) => {
   const a = (q + aphelion) / 2;
   const e = 1 - q / a;
   return sample(u => [-.49 + scale * a * (e + Math.cos(tau * u)),
    .26 + scale * a * Math.sqrt(1 - e * e) * Math.sin(tau * u) * flatten]);
  };
  const mark = (q: number): Point => [.08 + .65 * Math.min(1, q / 1200), -.38];
  const impulseTip: Point = [.46, .26 + .20 * tangent / 30];
  return {
   lines: [L(fromElements(perihelion, 1), cyan, 3), L(fromElements(next, Math.cos(projectedAngle)), violet, 2),
    ...arrow([.46, .26], impulseTip, gold), L([mark(0), mark(1200)], guide, 2),
    L([mark(30), [mark(30)[0], -.61]], gold), L([mark(perihelion), [mark(perihelion)[0], -.13]], cyan),
    L([mark(next), [mark(next)[0], -.28]], violet)],
   dots: [D(-.49, .26, 9, gold, 'Sun'), D(.46, .26, 6, white, 'Aphelion'), D(...impulseTip, 5, gold, 'Velocity kick'),
    D(mark(30)[0], -.62, 3, gold, 'Neptune (30 AU)'), D(mark(perihelion)[0], -.12, 3, cyan, 'Original perihelion'),
    D(mark(next)[0], -.27, 4, violet, 'New perihelion'), D(.76, -.43, 3, white, '1200 AU')],
   handles: [{label: 'the velocity kick', parameter: 2, at: impulseTip, min: [.46, .06], max: [.46, .46]}],
   metrics: [M('Original aphelion speed', original, 'm/s'), M('New perihelion', next, 'AU'),
    M('Plane rotation', projectedAngle / rad, '°'), ['Planetary region', next < 30 ? 'Crosses Neptune’s orbital distance' : 'Continues outside Neptune’s orbit']],
   data: [{label: 'Perihelion (AU) before and after impulse', points: [[0, perihelion], [1, next]]}]
  };
 });

add('Gravitational instability growth', [
 P('Wavelength / Jeans length', .35, 3, .01, 1.45),
 P('Elapsed time / gravitational time', 0, 3.5, .02, 2.1),
 P('Initial density contrast', .003, .03, .001, .016)
], String.raw`\omega^2=c_s^2 k^2-4\pi G\rho_0,\qquad t_g=(4\pi G\rho_0)^{-1/2}`,
 'Scrub time and compare two density bands in a uniform gas. Below the Jeans wavelength, pressure restores and reverses the ripple. Above it, gravity amplifies the original peaks. The reference band always shows the initial ripple. The linear calculation is suitable for small density contrasts.',
 ([ratio, elapsed, initial]) => {
  const balance = 1 / ratio ** 2 - 1;
  const contrast = (t: number) => initial * (balance < 0 ? Math.cosh(Math.sqrt(-balance) * t) : Math.cos(Math.sqrt(balance) * t));
  const final = contrast(elapsed);
  const ripple = (x: number) => Math.cos(2.5 * Math.PI * x / ratio);
  const timeMarker: Point = [-.82 + 1.64 * elapsed / 3.5, -.73];
  const show = (amplitude: number, y: number): Point[] => sample(u => [-.82 + 1.64 * u, y + amplitude * ripple(2 * u - 1) * .85]);
  const density = (amplitude: number, height: number) => Array.from({length: 180}, (_, i) => {
   const x = -1 + 2 * ((i * .618034) % 1);
   const y = 2 * ((i * .754878) % 1) - 1;
   const delta = amplitude * ripple(x);
   return D(.82 * x, height + y * (.08 + Math.max(0, delta) * .22), 1 + Math.max(0, delta) * 11, delta < 0 ? '#506091' : cyan);
  });
  return {
   lines: [L([[-.82, .24], [.82, .24]], guide), L([[-.82, -.42], [.82, -.42]], guide), L([[-.82, -.73], [.82, -.73]], guide),
    L(show(initial, .24), white, 2), L(show(final, -.42), gold, 3)],
   dots: [...density(initial, .44), ...density(final, -.22),
    D(-.81, .68, 4, white, 'Initial perturbation'), D(-.81, -.04, 4, gold, 'Evolved perturbation'),
    D(...timeMarker, 6, violet, 'Elapsed time')],
   handles: [{label: 'the elapsed-time marker', parameter: 1, at: timeMarker, min: [-.82, -.73], max: [.82, -.73]}],
   metrics: [M('Normalized frequency squared', balance), M('Current signed contrast', 100 * final, '%'),
    ['Regime', balance < 0 ? 'Gravity-driven growth' : balance > 0 ? 'Pressure-supported oscillation' : 'Marginal balance']],
   data: [S('Signed density contrast by gravitational time', 3.5, contrast)]
  };
 });
