import {earth} from './space-earth-life';
import {arrow, cyan, D, gold, green, L, lab, M, model, P, rad, S, select, violet, white, type Point} from './tools';

const add = (name: string, ...args: Parameters<typeof model>) => lab(earth, name, model(...args));
const sample = (count: number, at: (u: number) => Point) =>
 Array.from({length: count + 1}, (_, i) => at(i / count));
const bound = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x));
const muted = '#486277';
const slate = '#22394f';
const tan = '#d59c70';
const rust = '#ed805f';
const aqua = '#499ba9';
const tau = Math.PI * 2;
const gravity = 9.80665;
const field = (points: Point[], color: string, fill: string) => ({...L(points, color, 1.7), fill});
const rect = (left: number, right: number, bottom: number, top: number, color: string, fill: string) =>
 field([[left, bottom], [left, top], [right, top], [right, bottom], [left, bottom]], color, fill);
const oval = (x: number, y: number, a: number, b: number) =>
 sample(64, u => [x + a * Math.cos(tau * u), y + b * Math.sin(tau * u)]);

add('Lithostatic pressure', [
 P('Sample depth', 0, 16, .1, 7.4, 'km'), P('Upper sediment thickness', .4, 7, .1, 3.2, 'km'),
 P('Sediment density', 1400, 2900, 25, 2200, 'kg/m³'), P('Basement density', 2350, 3500, 25, 2800, 'kg/m³')
], String.raw`P(z)=g[\rho_s\min(z,H)+\rho_b\max(z-H,0)]`,
 'Lower the sample through sediment and basement. Pressure is the weight of the overburden per unit area, so the pressure-versus-depth trace bends where density changes. Gravity and the density in each layer are constant. Pore pressure is excluded.',
 ([depth, thickness, sediment, basement]) => {
  const pressure = (z: number) => .001 * gravity * (sediment * Math.min(z, thickness) + basement * Math.max(z - thickness, 0));
  const y = (z: number) => .61 - .078 * z;
  const x = (p: number) => -.02 + .77 * p / 560;
  const value = pressure(depth);
  return {lines: [rect(-.79, -.25, y(thickness), y(0), tan, '#755042'),
   rect(-.79, -.25, y(16), y(thickness), rust, '#5e3b47'),
   ...[0, 4, 8, 12, 16].map(z => L([[-.21, y(z)], [.78, y(z)]], muted, 1)),
   L([[x(0), y(0)], [x(pressure(thickness)), y(thickness)]], gold, 3),
   L([[x(pressure(thickness)), y(thickness)], [x(pressure(16)), y(16)]], rust, 3),
   L([[-.78, y(depth)], [x(value), y(depth)]], cyan, 2)],
   dots: [D(-.56, y(depth), 5, cyan, 'Sample'), D(x(value), y(depth), 6, cyan),
    D(.19, .71, 3, gold, 'Pressure →'), D(-.72, .72, 3, tan, 'Rock column')],
   handles:[{label:'the depth probe',parameter:0,at:[-.56,y(depth)],min:[-.56,y(0)],max:[-.56,y(16)]}],
   metrics: [M('Lithostatic pressure', value, 'MPa'), M('Sample depth', depth, 'km'),
    M('Local pressure gradient', .001 * gravity * (depth < thickness ? sediment : basement), 'MPa/km')],
   data: [S('Lithostatic pressure (MPa) by depth (km)', 16, pressure)]};
 });

add('Tsunami arrival by bathymetry', [
 P('Shelf width', 20, 175, 5, 85, 'km'), P('Deep basin depth', 1800, 6500, 100, 4400, 'm'),
 P('Shelf depth', 30, 190, 5, 90, 'm'), P('Travel progress', 0, 100, 1, 57, '% of arrival time')
], String.raw`c=\sqrt{gh},\quad t=x/c_1\quad\text{or}\quad t=L_1/c_1+(x-L_1)/c_2`,
 'Follow one crest from the deep ocean onto a continental shelf. Compare the width of the shelf with the fraction of the trip spent there. This two-depth synthetic transect uses the long-wave speed, ignoring reflection, amplitude change and inundation.',
 ([shelf, oceanDepth, shelfDepth, progress], time) => {
  const total = 500, edge = total - shelf;
  const oceanSpeed = 3.6 * Math.sqrt(gravity * oceanDepth), shelfSpeed = 3.6 * Math.sqrt(gravity * shelfDepth);
  const arrival = (km: number) => 60 * (Math.min(km, edge) / oceanSpeed + Math.max(0, km - edge) / shelfSpeed);
  const end = arrival(total);
  const t = end * Math.min(1, progress / 100 + .035 * time);
  const km = t <= arrival(edge) ? t * oceanSpeed / 60 : edge + (t - arrival(edge)) * shelfSpeed / 60;
  const x = (d: number) => -.8 + 1.6 * d / total;
  const seabed: Point[] = [[-.8, -.6], [-.8, .21 - .72 * oceanDepth / 6500], [x(edge) - .018, .21 - .72 * oceanDepth / 6500],
   [x(edge) + .018, .21 - .72 * shelfDepth / 6500], [.8, .21 - .72 * shelfDepth / 6500], [.8, -.6], [-.8, -.6]];
  const crest = sample(42, u => [x(km) + .11 * (u - .5), .23 + .15 * Math.sin(Math.PI * u) ** 3]);
  return {lines: [rect(-.8, .8, -.6, .23, aqua, '#142d4a'), field(seabed, tan, '#6a493f'),
   L([[-.8, .23], [.8, .23]], aqua, 2), L(crest, cyan, 3), L([[x(km), .24], [x(km), -.57]], cyan, 1)],
   dots: [D(-.72, -.13, 4, aqua, 'Deep basin'), D(x(edge) - .08, .46, 4, gold, 'Shelf break'), D(.73, .4, 4, white, 'Coast')],
   metrics: [M('Arrival at the coast', end, 'min'), M('Time on shelf', end - arrival(edge), 'min'),
    M('Crest speed', km < edge ? oceanSpeed : shelfSpeed, 'km/h')],
   data: [S('Arrival time (min) by distance (km)', total, arrival)]};
 });

add('Watershed runoff hydrograph', [
 P('Rain intensity', 2, 65, 1, 28, 'mm/h'), P('Storm duration', .5, 8, .1, 2.8, 'h'),
 P('Effective runoff fraction', .05, .95, .01, .46), P('Catchment routing time', .3, 8, .1, 2.2, 'h'),
 P('Elapsed storm time', 0, 24, .1, 4.5, 'h')
], String.raw`\frac{dS}{dt}=i_e-Q,\quad Q=S/K,\quad Q(t\leq D)=i_e(1-e^{-t/K})`,
 'Send the same effective rainfall through catchments with different routing times. The storm bars stop at the same time, while downstream flow peaks lower and recedes more slowly when the catchment stores water longer. The lumped linear reservoir covers 10 km².',
 ([rain, duration, fraction, routing, timeOffset], time) => {
  const incoming = rain * fraction * 10 / 3.6;
  const start = (h: number) => incoming * (-Math.expm1(-h / routing));
  const q = (h: number) => h < duration ? start(h) : start(duration) * Math.exp(-(h - duration) / routing);
  const maxFlow = 65 * 10 / 3.6;
  const x = (h: number) => -.8 + 1.6 * h / 24;
  const y = (f: number) => -.61 + .86 * Math.sqrt(f / maxFlow);
  const probe = Math.min(24, timeOffset + time * .42);
  const curve = sample(96, u => [x(u * 24), y(q(u * 24))]);
  return {lines: [rect(-.8, x(duration), .6 - .36 * rain / 65, .6, violet, '#5a4576'),
   rect(-.8, x(duration), .6 - .36 * rain * fraction / 65, .6, cyan, '#36778a'),
   field([[-.8, y(0)], ...curve, [.8, y(0)], [-.8, y(0)]], cyan, '#193c51'),
   L([[-.8, y(0)], [.8, y(0)]], muted, 1), L([[x(probe), y(0)], [x(probe), .6]], gold, 1)],
   dots: [D(x(probe), y(q(probe)), 6, gold, 'Flow probe'), D(x(duration), y(q(duration)), 5, cyan, 'Peak'),
    D(-.76, .69, 3, violet, 'Rain & effective rain'), D(-.77, -.72, 3, cyan, 'Outlet flow → time')],
   metrics: [M('Peak discharge', q(duration), 'm³/s'), M('Discharge at probe', q(probe), 'm³/s'), M('Storm runoff volume', incoming * duration * 3600, 'm³')],
   data: [S('Outlet flow (m³/s) by time (h)', 24, q), S('Effective rainfall (mm/h) by time (h)', 24, h => h < duration ? rain * fraction : 0)]};
 });

add('Paleomagnetic latitude', [
 P('Rock inclination', -85, 85, 1, 48, '°'), P('Modern site latitude', -75, 75, 1, 38, '°'),
 select('Polarity correction', ['Normal', 'Reverse'])
], String.raw`\tan I=2\tan\lambda,\qquad \lambda=\arctan(\tfrac12\tan I)`,
 'Tilt the remanent magnetization arrow in the rock and compare the inferred ancient latitude with the modern site. The calculation assumes a time-averaged axial dipole. Flip the polarity correction for a reversed specimen. Rock tilt and inclination shallowing are omitted.',
 ([inclination, modern, polarity]) => {
  const corrected = inclination * (polarity === 0 ? 1 : -1);
  const ancient = Math.atan(.5 * Math.tan(corrected * rad)) / rad;
  const x = -.39, radius = .43;
  const latitude = (d: number): Point => [x + radius * Math.cos(d * rad), radius * Math.sin(d * rad)];
  const specimen: Point = [.51, -.04];
  const tip: Point = [specimen[0] + .29 * Math.cos(inclination * rad), specimen[1] - .29 * Math.sin(inclination * rad)];
  const bands = [-60, -30, 0, 30, 60].map(d => {
   const [right, y] = latitude(d); return L([[2 * x - right, y], [right, y]], d === 0 ? white : muted, 1);
  });
  return {lines: [field(oval(x, 0, radius, radius), aqua, '#1e384d'), ...bands,
   L([[x, -.52], [x, .52]], muted, 1), rect(.32, .75, -.16, .065, tan, '#664f47'),
   L([[.23, -.04], [.84, -.04]], white, 1), ...arrow(specimen, tip, gold),
   L([[x, 0], latitude(ancient)], gold, 2), L([[x, 0], latitude(modern)], cyan, 2)],
   dots: [D(...latitude(ancient), 5, gold), D(...latitude(modern), 5, cyan), D(.32, .38, 3, gold, 'Remanent vector'),
    D(-.65, -.61, 3, gold, 'Ancient site'), D(-.65, -.73, 3, cyan, 'Modern site')],
   metrics: [M('Inferred paleolatitude', ancient, '°'), M('Modern latitude', modern, '°'),
    M('Latitude difference', modern - ancient, '°')],
   data: [S('Inferred latitude (°) by measured inclination (°)', 85, i => Math.atan(.5 * Math.tan(i * (polarity === 0 ? 1 : -1) * rad)) / rad, -85)]};
 });

const stripeAge = [0, .78, .99, 1.07, 1.78, 1.95, 2.15, 2.58, 3.12, 3.33, 3.62, 4.2];

add('Magnetic polarity stripes', [
 P('Half-spreading rate', 1, 8, .1, 4, 'cm/yr'), P('Probe position across ridge', -340, 340, 2, 85, 'km'),
 P('Map rotation', -55, 55, 1, 26, '°')
], String.raw`a(x)=\frac{|x|}{10v},\qquad w=10v\Delta a`,
 'Unfold the ridge map and move the probe through the paired polarity bands. New basalt records the field at formation and moves outward on both sides. Wider bands can mean a longer polarity interval or faster spreading. The reversal chronology is schematic.',
 ([rate, distance, angle]) => {
  const rotate = angle * rad;
  const view = (km: number, along: number): Point => {
   const x = km / 440, z = along / 440;
   return [x * Math.cos(rotate) - z * Math.sin(rotate), .72 * (x * Math.sin(rotate) + z * Math.cos(rotate)) + .15];
  };
  const history = (km: number) => {
   const band = stripeAge.findIndex(a => a > Math.abs(km) / (10 * rate)) - 1;
   return band < 0 ? 0 : band % 2 === 0 ? 1 : -1;
  };
  const bands = [-1, 1].flatMap(side => stripeAge.slice(1).map((end, i) => {
   const start = stripeAge[i] * 10 * rate * side, stop = end * 10 * rate * side;
   return field([view(start, -81), view(start, 81), view(stop, 81), view(stop, -81), view(start, -81)],
    i % 2 ? violet : cyan, i % 2 ? '#625086' : '#287381');
  }));
  return {lines: [field([view(-340,-81), view(-340,81), view(340,81), view(340,-81), view(-340,-81)], muted, slate),
   ...bands, L([view(0, -92), view(0, 92)], gold, 3), ...arrow(view(0,-111), view(-110,-111), white),
   ...arrow(view(0,-111), view(110,-111), white)],
   dots: [D(...view(distance, 0), 6, gold, 'Probe'), D(...view(0, 102), 4, gold, 'Ridge'),
    D(-.71, -.58, 3, cyan, 'Normal'), D(-.08, -.58, 3, violet, 'Reversed')],
   metrics: [M('Basalt age at probe', Math.abs(distance) / (10 * rate), 'Ma'),
    ['Recorded polarity', history(distance) === 1 ? 'Normal' : history(distance) === -1 ? 'Reversed' : 'Beyond mapped sequence'],
    M('Separation speed', 2 * rate, 'cm/yr')],
   data: [S('Schematic polarity sign by signed distance (km)', 340, history, -340)]};
 });

add('Coastal cliff erosion', [
 P('Wave-driven notch rate', .05, .8, .01, .32, 'm/yr'), P('Critical overhang', .5, 4, .1, 1.7, 'm'),
 P('Years of wave attack', 0, 12, .1, 4.5, 'yr'), P('Tide level', -1, 2, .1, .4, 'm')
], String.raw`n=vt\bmod n_c,\qquad R=n_c\lfloor vt/n_c\rfloor`,
 'Advance time through repeated undercutting and block falls. Waves carve at the tide line until the prescribed notch threshold is reached, then the cliff face retreats as a step. The sketch uses constant abrasion and one uniform rock type, with no feedback from debris.',
 ([rate, threshold, years, tide], time) => {
  const t = Math.min(12, years + .32 * time), count = Math.floor(rate * t / threshold);
  const notch = rate * t - count * threshold, retreat = count * threshold;
  const face = -.24 + .105 * retreat, cut = face + .105 * notch, y = -.27 + tide * .115;
  const contour: Point[] = [[face, .54], [face, y + .095], [cut, y + .04], [cut, y - .05],
   [face, y - .10], [face, -.62], [.87, -.62], [.87, .54], [face, .54]];
  const swell = sample(90, u => [face - 1.27 * (1-u), y + .025 * Math.sin(24*u - time*2) * (1-u*.66)]);
  const debris = Array.from({length: Math.min(8, count)}, (_, i) => {
   const x = face - .06 - .043 * i, bottom = -.41 - .022 * i;
   return field([[x, bottom], [x + .065, bottom], [x + .047, bottom + .062], [x + .013, bottom + .05], [x, bottom]], rust, '#725162');
  });
  return {lines: [rect(-.86, .87, -.62, y, aqua, '#1f4055'), L(swell.filter(([x]) => x >= -.86), cyan, 2),
   field(contour, tan, '#684a45'), ...debris, L([[-.24, .58], [-.24, .73]], muted, 1),
   L([[face, y], [cut, y]], gold, 3)],
   dots: [D(-.72, y + .09, 3, cyan, 'Tide line'), D(cut, y, 5, gold, 'Notch'), D(-.24, .71, 3, muted, 'Original face')],
   metrics: [M('Notch depth', notch, 'm'), M('Cliff retreat', retreat, 'm'), M('Block falls', count)],
   data: [S('Cliff retreat (m) by elapsed time (yr)', 12, n => threshold * Math.floor(rate*n/threshold))]};
 });

const faciesFields = [
 {name: 'Zeolite field', color: '#646aa5', fill: '#293452', polygon: [[.1,0],[.38,0],[.38,.37],[.1,.46]]},
 {name: 'Greenschist field', color: '#70bc9e', fill: '#234b4d', polygon: [[.38,0],[.54,0],[.55,.9],[.44,.78],[.38,.37]]},
 {name: 'Amphibolite field', color: '#e3a466', fill: '#655140', polygon: [[.54,0],[.72,0],[.7,1.25],[.55,.9]]},
 {name: 'Granulite field', color: '#e78176', fill: '#693f48', polygon: [[.72,0],[.9,0],[.9,1.65],[.7,1.25]]},
 {name: 'Blueschist field', color: '#70a7e9', fill: '#303f77', polygon: [[.1,.46],[.38,.37],[.44,.78],[.55,.9],[.49,1.45],[.1,1.12]]},
 {name: 'Eclogite field', color: '#cc8be8', fill: '#563955', polygon: [[.1,1.12],[.49,1.45],[.55,.9],[.7,1.25],[.9,1.65],[.9,2.3],[.1,2.3]]}
];
function inside(point: Point, polygon: number[][]) {
 const [x, y] = point;
 return polygon.reduce((hit, [bx, by], j) => {
  const [ax, ay] = polygon.at(j - 1)!;
  return (by > y) !== (ay > y) && x < (ax - bx) * (y - by) / (ay - by) + bx ? !hit : hit;
 }, false);
}

add('Metamorphic facies', [
 P('Burial depth', 1, 73, 1, 34, 'km'), P('Thermal gradient', 7, 34, .5, 16, '°C/km'),
 P('Crustal density', 2350, 3200, 25, 2750, 'kg/m³')
], String.raw`T=T_0+Gz,\qquad P=\rho gz`,
 'Move a mafic rock along a pressure–temperature path. A cold burial path can enter the blueschist field, while hotter burial at the same depth can reach another assemblage. Facies boundaries are schematic. The rock does not follow a single universal classification near a boundary or outside the plotted diagram.',
 ([depth, gradient, density]) => {
  const pressure = (z: number) => density * gravity * z / 1e6;
  const temperature = (z: number) => (16 + gradient * z) / 1000;
  const point: Point = [temperature(depth), pressure(depth)];
  const x = (t: number) => -.8 + .76 * t / .5, y = (p: number) => -.65 + 1.24 * p / 2.3;
  const at = ([temp, stress]: Point): Point => [x(temp), y(stress)];
  const clippedDepth = Math.min(73, (900-16)/gradient, 2.3e6/(density*gravity));
  const onChart = point[0] >= .1 && point[0] < .9 && point[1] < 2.3;
  const facies = faciesFields.find(f => inside(point, f.polygon));
  const projectedPoint = at([bound(point[0], 0, .9), bound(point[1], 0, 2.3)]);
  return {lines: [...faciesFields.map(f => {
    const p = f.polygon.map(([a,b]) => at([a,b])); return field([...p,p[0]], f.color, f.fill);
   }), L([[x(0), y(2.3)], [x(0), y(0)], [x(.9), y(0)]], muted, 1),
   L([at([temperature(0), pressure(0)]), at([temperature(clippedDepth), pressure(clippedDepth)])], white, 2.5)],
   dots: [...[[.20,.20],[.43,.28],[.62,.46],[.80,.52],[.24,.704],[.37,1.72]].map(([a,b],i) =>
    D(...at([a,b]), 3, faciesFields[i].color, faciesFields[i].name.replace(' field',''))),
    D(...projectedPoint, 6, gold), D(-.77,.68,3,white,'Pressure ↑'), D(.20,-.75,3,white,'Temperature →')],
   metrics: [['Schematic mineral field', onChart ? facies?.name ?? 'Transition' : 'Outside diagram'],
    M('Temperature', 1000 * point[0], '°C'), M('Pressure', point[1], 'GPa')],
   data: [S('Temperature (°C) by depth (km)', 73, z => temperature(z) * 1000),
    S('Lithostatic pressure (GPa) by depth (km)', 73, pressure)]};
 });

add('Earthquake amplification in sediment', [
 P('Soft-layer thickness', 10, 160, 2, 45, 'm'), P('Sediment shear speed', 160, 600, 5, 240, 'm/s'),
 P('Sediment / bedrock impedance', .08, .95, .01, .27), P('Input frequency', .3, 13, .05, 1.3, 'Hz')
], String.raw`f_0=V_s/(4H),\qquad A(f)=[\cos^2(kH)+Z_r^2\sin^2(kH)]^{-1/2}`,
 'Tune the shaking toward the soft layer’s quarter-wavelength resonance. Compare rock input with the modeled surface motion and watch the layer thickness move its fundamental frequency. The model is a one-dimensional, linear, undamped, vertically incident shear wave over deeper rock.',
 ([thickness, speed, impedance, frequency], time) => {
  const phase = (f: number) => tau * f * thickness / speed;
  const amplification = (f: number) => 1 / Math.hypot(Math.cos(phase(f)), impedance * Math.sin(phase(f)));
  const gain = amplification(frequency), f0 = speed / (4 * thickness);
  const y = (displacement: number, center: number) => center + .24 * displacement / 12.5;
  const fx = (f: number) => .15 + .66 * f / 15;
  const fy = (a: number) => -.63 + .51 * a / 12.5;
  const h = .18 + .48 * thickness / 160;
  const argument = (u: number) => tau * frequency * (time*.28 - u*1.7);
  const lag = Math.atan2(impedance * Math.sin(phase(frequency)),Math.cos(phase(frequency)));
  const baseline = (center: number) => L([[-.8, center], [-.05, center]], muted, 1);
  const response = sample(140, u => [-.8 + .75*u, y(gain * Math.sin(argument(u)-lag), .45)]);
  const input = sample(140, u => [-.8 + .75*u, y(Math.sin(argument(u)), -.39)]);
  return {lines: [baseline(.45), baseline(-.39), L(response, gold, 2), L(input, cyan, 2),
   rect(.16, .8, .17, .17+h*.6, tan, '#644d4f'), rect(.16, .8, .07, .17, muted, '#364053'),
   L([[fx(0),fy(13)],[fx(0),fy(0)],[fx(15),fy(0)]], muted, 1),
   L(sample(280, u => [fx(15*u),fy(amplification(15*u))]), violet, 2),
   L([[fx(frequency),fy(0)],[fx(frequency),fy(gain)]], gold, 1)],
   dots: [D(-.76, .62, 3, gold, 'Surface motion'), D(-.76, -.54, 3, cyan, 'Rock input'),
    D(.19,.72,3,tan,'Soft sediment'), D(fx(frequency),fy(gain),5,gold), D(.15,-.73,3,violet,'Amplification → frequency')],
   metrics: [M('Surface / rock motion', gain, '×'), M('Fundamental frequency', f0, 'Hz'),
    M('Input wavelength in sediment', speed/frequency, 'm')],
   data: [S('Surface amplification by frequency (Hz)', 15, amplification)]};
 });

add('Soil moisture profile', [
 P('Rain actually infiltrated', 0, 175, 1, 58, 'mm'), P('Initial water content', .05, .27, .01, .12, 'm³/m³'),
 P('Water content behind front', .30, .49, .01, .34, 'm³/m³'), P('Probe depth', 0, 90, 1, 40, 'cm')
], String.raw`F=z_f(\theta_w-\theta_i)`,
 'Add infiltrated water and lower the probe through the wetting front. A smaller change in water content lets the same water volume advance deeper. This sharp-front volume balance assumes uniform soil and omits drainage, redistribution and surface runoff.',
 ([rain, initial, wetted, centimeters]) => {
  const front = rain / (10 * (wetted - initial));
  const plotDepth = 90, y = (z: number) => .62 - 1.25 * z / plotDepth;
  const probe = y(centimeters), boundary = y(Math.min(front, plotDepth));
  const x = (theta: number) => -.05 + 1.55 * theta;
  const profile = (z: number) => z < front ? wetted : initial;
  const now = profile(centimeters);
  const guide: Point[] = front >= plotDepth ? [[x(wetted),y(0)],[x(wetted),y(plotDepth)]] : front <= 0 ?
   [[x(initial),y(0)],[x(initial),y(plotDepth)]] :
   [[x(wetted),y(0)],[x(wetted),boundary],[x(initial),boundary],[x(initial),y(plotDepth)]];
  const grains = Array.from({length:40}, (_,i)=>{
   const depth=(i * 31 % 89) + .5, dx = -.76 + .46*(i * 41 % 53)/53;
   return D(dx, y(depth), 2, depth<front?cyan:tan);
  });
  return {lines: [rect(-.82,-.22,y(plotDepth),y(0),tan,'#655043'),
   rect(-.82,-.22,boundary,y(0),aqua,'#284e59'), L([[-.82,boundary],[-.17,boundary]], cyan, 2),
   L([[x(initial),y(0)],[x(initial),y(plotDepth)]], tan, 1), L(guide, cyan, 3),
   L([[-.79,probe],[x(now),probe]], gold, 1)],
   dots: [...grains, D(x(now),probe,6,gold,'Probe'),D(-.77,.72,3,tan,'Soil column'),D(.13,.72,3,cyan,'Water content →')],
   handles:[{label:'the soil probe',parameter:3,at:[-.52,probe],min:[-.52,y(0)],max:[-.52,y(plotDepth)]}],
   metrics: [M('Front depth', front, 'cm'), M('Water content at probe', now, 'm³/m³'), M('Water stored above 90 cm', Math.min(rain, 900 * (wetted - initial)), 'mm')],
   data: [S('Volumetric soil moisture by depth (cm)', plotDepth, profile)]};
 });

add('Ancient seafloor spreading rate', [
 P('Young band age', .5, 4, .1, 1.5, 'Ma'), P('Old band age', 5, 12, .1, 7.6, 'Ma'),
 P('Recent half-rate', 1, 6, .1, 3.1, 'cm/yr'), P('Earlier half-rate', .8, 5, .1, 2.3, 'cm/yr')
], String.raw`\overline{v}_{1/2}=\frac{x_2-x_1}{10(a_2-a_1)}`,
 'Mark two dated bands on a synthetic ridge flank and estimate the average half-spreading rate from their separation. When the points straddle the change at 4 Ma, the secant hides both individual rates. This is a distance–age reconstruction with no ridge jumps or asymmetric spreading.',
 ([young, old, recent, early]) => {
  const midpoint = 4;
  const distance = (age: number) => 10 * (recent * Math.min(age, midpoint) + early * Math.max(0, age - midpoint));
  const separation = distance(old)-distance(young);
  const gx = (age: number) => -.78 + 1.52 * age / 12, gy = (km: number) => -.67 + .82 * km / 640;
  const mx = (km: number) => .75 * km / 640;
  const ridge = [-1,1].flatMap(side => Array.from({length:12}, (_,i) => {
   const a = mx(side * distance(i)), b = mx(side * distance(i+1));
   return rect(Math.min(a,b),Math.max(a,b),.40,.63,i%2?muted:aqua,i%2?'#324663':'#235469');
  }));
  return {lines: [...ridge, L([[0,.34],[0,.67]],gold,3), L([[gx(0),gy(640)],[gx(0),gy(0)],[gx(12),gy(0)]],muted,1),
   L(sample(60,u=>[gx(12*u),gy(distance(12*u))]),cyan,3),
   L([[gx(young),gy(distance(young))],[gx(old),gy(distance(old))]],gold,2)],
   dots: [D(mx(distance(young)),.51,5,cyan),D(mx(distance(old)),.51,5,gold),D(0,.72,4,gold,'Ridge'),
    D(gx(young),gy(distance(young)),5,cyan,'Young'),D(gx(old),gy(distance(old)),5,gold,'Old'),
    D(-.75,.23,3,white,'Distance ↑'),D(.32,-.75,3,white,'Crust age →')],
   metrics: [M('Average half-spreading rate', separation / (10 * (old-young)), 'cm/yr'),
    M('Band separation', separation, 'km'), M('Age difference',old-young,'Ma')],
   data: [S('Distance from ridge (km) by crust age (Ma)',12,distance)]};
 });

add('Earth heat-flow profile', [
 P('Surface heat flow', 45, 125, 1, 76, 'mW/m²'), P('Upper crust heat production', .2, 2.8, .1, 1.5, 'µW/m³'),
 P('Upper crust conductivity', 1.4, 4.1, .1, 2.4, 'W/(m·K)'), P('Depth probe', 0, 24, .2, 12, 'km')
], String.raw`q(z)=q_s-A\min(z,H),\qquad dT/dz=q(z)/k(z)`,
 'Lower a temperature probe through two layers. Uniform heat production in the upper crust bends the conductive temperature profile and decreases upward heat flux with depth. The lower layer has conductivity 3.4 W/(m·K) and no heat sources. The upper boundary is 15 °C and the layer boundary is 12 km deep.',
 ([surface, production, conductivity, depth]) => {
  const split = 12, flux = (z: number) => surface - production * Math.min(z,split);
  const temp = (z: number) => {
   const upper = Math.min(z,split);
   return 15 + (surface*upper - .5*production*upper*upper)/conductivity +
    Math.max(0,z-split)*flux(split)/3.4;
  };
  const y = (z: number) => .6 - 1.22*z/24, hx = (t: number) => -.03 + .82*t/1650;
  const qx = (f: number) => -.03 + .82*f/125;
  const warm = sample(96, u=>[hx(temp(24*u)),y(24*u)]);
  const heat=sample(96,u=>[qx(flux(24*u)),y(24*u)]);
  const arrows = [2,7,12,17,22].map(z => L([[-.53,y(z)-.055],[-.53,y(z)+.08*flux(z)/surface]], gold, 3));
  return {lines:[rect(-.78,-.25,y(split),y(0),rust,'#624752'),
   rect(-.78,-.25,y(24),y(split),tan,'#54404c'), ...arrows,
   L([[-.19,y(split)],[.8,y(split)]],muted,1),L(warm,rust,3),L(heat,gold,2),
   L([[-.76,y(depth)],[.8,y(depth)]],cyan,1)],
   dots:[D(hx(temp(depth)),y(depth),5,rust),D(qx(flux(depth)),y(depth),5,gold),
    D(-.74,.72,3,tan,'Conductive layers'),D(.04,.72,3,rust,'Temperature'),D(.49,.72,3,gold,'Heat flux')],
   metrics:[M('Temperature at probe',temp(depth),'°C'),M('Upward heat flux at probe',flux(depth),'mW/m²'),
    M('Local gradient',flux(depth)/(depth<split?conductivity:3.4),'°C/km')],
   data:[S('Temperature (°C) by depth (km)',24,temp),S('Upward heat flux (mW/m²) by depth (km)',24,flux)]};
 });

add('Karst sinkhole concept', [
 P('Dissolution progress', 0, 100, 1, 56, '%'), P('Cover thickness', 1, 8, .1, 3, 'm'),
 P('Maximum cavity span', 2, 13, .1, 9, 'm'), P('Cutaway viewing angle', 0, 58, 1, 32, '°')
], String.raw`w=w_{max}f,\qquad \xi=w/h`,
 'Rotate the cutaway while water enlarges a schematic cavity in soluble rock. Thick cover can bridge the same span that cracks thinner cover. Collapse occurs at a chosen span-to-cover ratio of two for this lesson. Actual collapse depends on material, joints, groundwater and loading.',
 ([progress, cover, maxSpan, angle], time) => {
  const fraction=progress/100, span=maxSpan*fraction, index=span/cover, collapsed=index>=2;
  const tilt=angle*rad, projection=(x:number,y:number,z:number):Point=>[x+.28*z*Math.sin(tilt),y+.20*z*Math.cos(tilt)-.06*z*tilt];
  const surface=.37, roof=surface-.061*cover, floor=roof-.25;
  const land = (u:number) => surface - (collapsed ? .24 * Math.exp(-28*u*u) : .042* fraction * Math.exp(-22*u*u));
  const contour=(z:number)=>sample(60,u=>projection(-.71+1.42*u,land(-.71+1.42*u),z));
  const cavity=(z:number)=>sample(64,u=>{
   const f=tau*u;return projection(.048*span*Math.cos(f),roof-.12+.13*Math.sin(f),z);
  });
  const face=(z:number)=>{const top=contour(z);return [...top,projection(.71,-.56,z),projection(-.71,-.56,z),top[0]];};
  const water = Array.from({length:6},(_,i)=>{
   const v=(time*.42+i*.183)%1;
   const lane=(i%3-1)*.055;return D(...projection(lane-.045*Math.sin(v*8),land(lane)-v*(land(lane)-floor),-.52),2,cyan);
  });
  const front=-.61, back=.8, surfaceFront=contour(front), surfaceBack=contour(back);
  return {lines:[field(face(back),tan,'#514052'),field([...surfaceBack,...[...surfaceFront].reverse(),surfaceBack[0]],green,'#345555'),
   field(face(front),tan,'#785744'),L(sample(48,u=>projection(-.70+1.4*u,roof+.028,front)),tan,1),
   L(sample(48,u=>projection(-.70+1.4*u,roof-.034,front)),tan,1),
   field(cavity(front),aqua,'#14233b'),L(cavity(.31),aqua,1),
   ...[-1,1].map(sign=>L([projection(sign*.048*span,roof-.12,front),projection(sign*.048*span,roof-.12,.31)],aqua,1)),
   L([projection(-.048*span,floor-.04,front),projection(.048*span,floor-.04,front)],gold,2)],
   dots:[...water,D(...projection(-.37,surface+.11,front),4,green,'Ground cover'),
    D(...projection(-.1,floor-.075,front),4,aqua,'Cavity span')],
   metrics:[M('Cavity span',span,'m'),M('Span / cover',index),
    ['Schematic state',collapsed?'Cover collapse':index>=1?'Enlarged cavity':'Bridged cavity']],
   data:[S('Cavity span (m) by dissolution progress (%)',100,p=>maxSpan*p/100)]};
 });

add('Radiometric half-life dating', [
 P('Elapsed half-lives', 0, 6, .05, 2.2), select('Clock isotope', ['Carbon-14','Potassium-40','Uranium-238'],1),
 P('Sample particle count', 24, 160, 4, 96)
], String.raw`N_p/N_0=2^{-t/t_{1/2}},\qquad t=-t_{1/2}\log_2(N_p/N_0)`,
 'Move time forward and count the remaining parent particles. A half-life halves the remaining parent population on each interval. The purple particles represent an ideal decay-product equivalent, not a measured isotope count. This closed-system illustration omits background daughter atoms and branching corrections.',
 ([elapsed, isotope, count], time) => {
  const years=[5730,1.248e9,4.468e9][isotope];
  const clock=Math.min(6,elapsed+.2*time), fraction=2**(-clock);
  const cols=10, insetY=.66, panelH=1.23, maxRows=16;
  const atoms=Array.from({length:count},(_,i)=>{
   const survivor=(.5+((i*113)%count))/count < fraction;
   return D(-.77 + .066*(i%cols),insetY-panelH*(Math.floor(i/cols)+.5)/maxRows,3.5,survivor?gold:violet);
  });
  const gx=(u:number)=>.08+.73*u/6, gy=(u:number)=>-.59+1.17*u;
  const death = sample(95,u=>[gx(6*u),gy(2**(-6*u))]);
  return {lines:[rect(-.82,-.13,-.62,.63,muted,'#25334c'),
   L([[gx(0),gy(1)],[gx(0),gy(0)],[gx(6),gy(0)]],muted,1),
   ...[.25,.5,.75].map(y=>L([[gx(0),gy(y)],[gx(6),gy(y)]],slate,1)),
   L(death,gold,3),L([[gx(clock),gy(0)],[gx(clock),gy(fraction)]],white,1)],
   dots:[...atoms,D(gx(clock),gy(fraction),5,white),D(-.77,-.69,3,gold,'Parent'),D(-.41,-.69,3,violet,'Decay product'),
    D(.15,.69,3,gold,'Parent fraction')],
   metrics:[M('Time elapsed',clock*years,'yr'),M('Parent fraction',100*fraction,'%'),M('Expected parent particles',count*fraction)],
   data:[S('Parent fraction by elapsed time (yr)',6*years,t=>2**(-t/years))]};
 });

add('Slow slip episodes', [
 P('Event duration', 4, 28, .5, 12, 'days'), P('Total fault displacement', 2, 45, 1, 21, 'mm'),
 P('Station distance from fault', 3, 90, 1, 31, 'km'), P('Measurement day', 0, 45, .5, 21, 'days')
], String.raw`d(t)=D(1+e^{-(t-t_c)/k})^{-1},\qquad d_{GPS}=\frac{d(t)}{1+(x/x_0)^2}`,
 'Scrub through a gradual slip episode and compare positions of surface stations on both sides of the fault. The slip increases smoothly across days, and the distant stations move less in this prescribed attenuation model. It illustrates an aseismic transient and does not solve elastic fault mechanics.',
 ([duration,total,distance,day],time) =>{
  const logistic=(t:number)=>1/(1+Math.exp(-(t-21)/(duration/4)));
  const displacement=(t:number)=>total*(logistic(t)-logistic(0))/(logistic(45)-logistic(0));
  const fade=(sep:number)=>1/(1+(sep/25)**2);
  const relative=(t:number)=>displacement(t)*fade(distance);
  const current=Math.min(45,day+time*.72), x=(d:number)=>-.78+1.56*d/45;
  const y=(mm:number)=>-.26+.40*mm/45;
  const wiggle=(sep:number,sign:number)=>sign*.23*displacement(current)*fade(sep)/45;
  const faultU = (v:number)=>.05*Math.sin(tau*v*1.12);
  const station = .067 + .69 * distance/90;
  return {lines:[rect(-.79,.78,.28,.65,slate,'#253c55'),
   L(sample(72,u=>[faultU(u),.27+.43*u]),rust,3),
   L([[x(0),y(45)],[x(0),y(0)],[x(45),y(0)]],muted,1),
   L(sample(100,u=>[x(45*u),y(displacement(45*u))]),muted,2),
   L(sample(100,u=>[x(45*u),y(relative(45*u))]),cyan,3),L(sample(100,u=>[x(45*u),y(-relative(45*u))]),violet,3),
   L([[x(current),y(-45)],[x(current),y(45)]],gold,1)],
   dots:[D(-station,.44+wiggle(distance,1),6,cyan,'Station A'),D(station,.44+wiggle(distance,-1),6,violet,'Station B'),
    D(x(current),y(relative(current)),5,cyan),D(x(current),y(-relative(current)),5,violet),D(-.75,-.73,3,white,'GPS displacement → day')],
   metrics:[M('Fault slip to date',displacement(current),'mm'),M('Station offset magnitude',relative(current),'mm'),
    M('Slip accumulated in last day',displacement(current)-displacement(Math.max(0,current-1)),'mm')],
   data:[S('Fault slip (mm) by day',45,displacement),S('Station A shift (mm) by day',45,relative),
    S('Station B shift (mm) by day',45,t=>-relative(t))]};
 });

add('Groundwater recharge balance', [
 P('Annual natural recharge', 40, 480, 5, 230, 'mm/yr'), P('Pumping', 0, 360, 5, 165, 'mm/yr'),
 P('Discharge to streams', 0, 210, 5, 108, 'mm/yr'), P('Specific yield', .05, .35, .01, .20),
 P('Years elapsed', 0, 6, .1, 3, 'yr')
], String.raw`\Delta h=\frac{(R-Q_\mathrm{pump}-Q_\mathrm{stream})\,t}{1000S_y}`,
 'Balance recharge, pumping and discharge, then compare the water table with its starting level. Specific yield determines how much level rise or fall corresponds to a given change in storage. This lumped aquifer uses constant fluxes and shows relative level changes without modeling limits on well or stream flow.',
 ([recharge,pumping,stream,yieldFraction,years],time) => {
  const net=recharge-pumping-stream, level=(t:number)=>net*t/(1000*yieldFraction);
  const elapsed=Math.min(6,years+time*.15), change=level(elapsed), waterY=-.14+.45*Math.tanh(change/6);
  const basin=rect(-.77,.77,-.67,.55,tan,'#604857');
  const arrowFor = (x:number,flux:number,out:boolean,color:string) => {
   if(flux===0)return [];
   const origin:Point=[x,waterY+.15], end:Point=[x,.62+.10*flux/480];
   return out?arrow(origin,end,color):arrow(end,origin,color);
  };
  return {lines:[basin,rect(-.77,.77,-.67,waterY,aqua,'#244e64'),
   L(sample(72,u=>[-.77+1.54*u,waterY+.014*Math.sin(u*8*tau+time*2)]),cyan,2.5),
   L([[-.78,-.14],[.78,-.14]],white,1),L([[.05,.5],[.05,-.45]],tan,3),
   ...arrowFor(-.5,recharge,false,green),...arrowFor(.05,pumping,true,gold),...arrowFor(.54,stream,true,violet)],
   dots:[D(-.70,.72,3,green,'Recharge'),D(-.05,.72,3,gold,'Pumping'),D(.43,.72,3,violet,'Stream discharge'),
    D(-.74,waterY,5,cyan, 'Water table')],
   metrics:[M('Net annual storage',net,'mm/yr'),M('Water-table change',change,'m'),M('Water-table trend',level(1),'m/yr')],
   data:[S('Water-table change (m) by time (yr)',6,level)]};
 });
