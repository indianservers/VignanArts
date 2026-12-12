import type { Point } from '../geometry-engine';

type PaintOptions = {
  scientific: boolean;
  grid: boolean;
  labels: boolean;
  zoom: number;
  background: boolean;
  vectors?: boolean;
};

let grain: HTMLCanvasElement | undefined;
function noise(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function rockGrain(c: CanvasRenderingContext2D) {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = grain.height = 192;
    const pen = grain.getContext('2d')!;
    const image = pen.createImageData(192, 192);
    for (let y = 0; y < 192; y++) {
      for (let x = 0; x < 192; x++) {
        const i = (y * 192 + x) * 4;
        const n = noise(x, y) * .52 + noise(Math.floor(x / 4), Math.floor(y / 2)) * .31
          + noise(Math.floor(x / 16), Math.floor(y / 8)) * .17;
        image.data.set([n > .53 ? 238 : 9, n > .53 ? 212 : 8, n > .53 ? 174 : 13, Math.abs(n - .53) * 128], i);
      }
    }
    pen.putImageData(image, 0, 0);
  }
  return c.createPattern(grain, 'repeat')!;
}

export function earthProfile(mode: number, displacement: number) {
  const shift = 1 - Math.exp(-displacement / 200);
  const ridge = 452, trench = 408 - shift * 38;
  const depthScale = 1.14, kmPerPixel = 2;
  const gaussian = (x: number, center: number, spread: number) => Math.exp(-(((x - center) / spread) ** 2));
  const jagged = (x: number, seed = 0) => Math.sin(x * .082 + seed) * .5 + Math.sin(x * .243 + seed) * .27
    + Math.sin(x * .64 + seed) * .12;
  const terrain = (x: number) => {
    if (mode === 1) {
      const split = 14 + shift * 22;
      return 165 - (22 + shift * 12) * gaussian(Math.abs(x - ridge), split, 72)
        + 12 * gaussian(x, ridge, split / 2) + jagged(x) * 4;
    }
    if (mode === 4) {
      const fold = gaussian(x, trench + 35, 121);
      return 118 - (42 + shift * 50) * fold + jagged(x) * (5 + 15 * fold);
    }
    if (mode === 3 && x >= trench) {
      const island = gaussian(x, 620, 36);
      return 158 + 20 * gaussian(x, trench, 54) - (88 + shift * 24) * island + jagged(x) * (2 + 12 * island);
    }
    if (x < trench) return 151 + 26 * gaussian(x, trench, 51) + jagged(x) * 2.5;
    const margin = Math.exp(-(x - trench) / 61);
    const peaks = gaussian(x, 646, 40) * .85 + gaussian(x, 730, 56) + gaussian(x, 827, 38) * .78;
    return 113 + 64 * margin - peaks * (61 + shift * 34) + jagged(x) * (3 + peaks * 17);
  };
  const crust = (x: number) => terrain(x) + (mode === 4 ? 35 + (27 + shift * 20) * gaussian(x, trench + 35, 130)
    : mode === 0 && x > trench ? 12 + 38 * (1 - Math.exp(-(x - trench) / 117)) : 11);
  const lithosphere = (x: number) => crust(x) + (mode === 1 ? 37 - 24 * gaussian(x, ridge, 98) : 53);
  return { ridge, trench, depthScale, kmPerPixel, terrain, crust, lithosphere, jagged };
}

export function drawEarthSection(c: CanvasRenderingContext2D, width: number, height: number,
  values: number[], time: number, options: PaintOptions, demonstration = false) {
  const { scientific, grid, labels, zoom, background } = options;
  const mode = demonstration ? values[0] - 1 : values[0];
  const displacement = demonstration ? values[1] * time * 20 : 10 * values[1] * (values[2] + time);
  const dip = demonstration ? 35 : values[3];
  const shift = 1 - Math.exp(-displacement / 200);
  const w = 900, h = 430, sea = 114;
  function ramp(top: number, bottom: number, stops: string[]) {
    const gradient = c.createLinearGradient(0, top, 0, bottom);
    stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color));
    return gradient;
  }
  function path(points: Point[], fill?: string | CanvasGradient, stroke?: string, weight = 1) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (const point of points.slice(1)) c.lineTo(...point);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = weight; c.strokeStyle = stroke; c.stroke(); }
  }
  function sample(fn: (x: number) => number, start = 0, end = w, count = 140): Point[] {
    return Array.from({ length: count + 1 }, (_, i) => {
      const x = start + (end - start) * i / count;
      return [x, fn(x)];
    });
  }
  function band(upper: Point[], lower: Point[], fill: string | CanvasGradient, texture = true) {
    path([...upper, ...lower.slice().reverse()], fill);
    if (!scientific && texture) {
      c.save();
      c.clip();
      c.fillStyle = rockGrain(c);
      c.fillRect(0, 0, w, h);
      c.restore();
    }
  }
  function caption(text: string, x: number, y: number, pin?: Point) {
    if (!labels) return;
    const font = width < 430 ? 19 : 14;
    c.font = '600 ' + font + 'px Inter Variable, sans-serif';
    const size = c.measureText(text).width + 18;
    const left = Math.max(4, Math.min(w - size - 4, x - size / 2));
    if (pin) path([[left + size / 2, y + 11], pin], undefined, '#f1f4ffbc', 1.2);
    c.fillStyle = scientific ? '#f7f9fded' : '#11172de6';
    c.beginPath();
    c.roundRect(left, y - font, size, font + 10, 5);
    c.fill();
    c.fillStyle = scientific ? '#182840' : '#f3f6ff';
    c.textAlign = 'left';
    c.fillText(text, left + 9, y + 2);
  }
  function arrow(x: number, y: number, direction: number, slope = 0) {
    if (options.vectors === false) return;
    c.save();
    c.translate(x, y);
    c.rotate(slope);
    c.scale(direction, 1);
    path([[-20, -2], [9, -2], [9, -6], [21, 0], [9, 6], [9, 2], [-20, 2]], '#f4f7ff');
    c.restore();
  }
  c.save();
  c.scale(width / w, height / h);
  if (background) {
    c.fillStyle = scientific ? '#f0f5fb' : ramp(0, h, ['#0b264b', '#3d8db7', '#a2cfda', '#c1b198']);
    c.fillRect(0, 0, w, h);
  }
  c.translate(w / 2, h / 2);
  c.scale(zoom, zoom);
  c.translate(-w / 2, -h / 2);
  if (mode === 2) {
    const fault = (y: number) => 452 + Math.sin(y / 47) * 11 + Math.sin(y / 12) * 4;
    const edge = Array.from({ length: 82 }, (_, i): Point => [fault(i * h / 81), i * h / 81]);
    for (const side of [-1, 1]) {
      const border = side < 0 ? 0 : w;
      path([...edge, [border, h], [border, 0]], scientific ? side < 0 ? '#a8baba' : '#d1bd9f' :
        ramp(0, h, side < 0 ? ['#263938', '#67734d', '#302e28'] : ['#3f452e', '#846f4f', '#434230']));
      c.save();
      c.clip();
      if (!scientific) {
        c.fillStyle = rockGrain(c);
        c.fillRect(0, 0, w, h);
      }
      for (let i = 0; i < 33; i++) {
        const y = i * 18 - 90 + side * shift * 73;
        path(sample(x => y + 19 * Math.sin(x / 102 + i * .15) + 7 * Math.sin(x / 39), 0, w, 80),
          undefined, i % 3 ? '#efd1a042' : '#231d1770', i % 3 ? 1 : 3);
      }
      c.restore();
    }
    path(edge, undefined, '#1d1513', 6);
    path(edge, undefined, '#fed49c', 1.5);
    arrow(370, 198 + shift * 42, 1, Math.PI / 2);
    arrow(532, 233 - shift * 42, 1, -Math.PI / 2);
    caption('Transform fault · plan view', 450, 48, [fault(106), 106]);
    caption('Offset surface features', 255, 348, [fault(294), 294]);
    c.restore();
    return;
  }

  const { ridge, trench, depthScale, kmPerPixel, terrain, crust, lithosphere, jagged } = earthProfile(mode, displacement);
  const bottom = sample(() => h);
  const crustTop = sample(terrain);
  const crustBottom = sample(crust);
  const lithBottom = sample(lithosphere);
  if (!scientific && background) {
    for (let i = 0; i < 13; i++) {
      const x = 20 + noise(i, 4) * 860, y = 23 + noise(i, 6) * 67;
      const cloud = c.createRadialGradient(x, y, 1, x, y, 28 + noise(i, 9) * 54);
      cloud.addColorStop(0, '#effcff85');
      cloud.addColorStop(1, '#d9f4ff00');
      c.save();
      c.translate(x, y);
      c.scale(1, .22);
      c.translate(-x, -y);
      c.fillStyle = cloud;
      c.fillRect(x - 90, y - 90, 180, 180);
      c.restore();
    }
  }
  band(lithBottom, bottom, scientific ? '#ba897e' : ramp(160, h, ['#503833', '#764736', '#33232d']));
  band(crustBottom, lithBottom, scientific ? '#a58c80' : ramp(135, 275, ['#a47855', '#55403a', '#29242b']));
  band(crustTop, crustBottom, scientific ? '#c5ae80' : ramp(46, 220, ['#c6c0af', '#9c8869', '#7f5940', '#533c33']));
  if (!scientific) {
    for (let i = 0; i < 36; i++) {
      const a = i / 35;
      path(sample(x => terrain(x) * (1 - a) + a * lithosphere(x) + jagged(x, a * 5) * 2.2),
        undefined, i % 4 ? '#f3b47b26' : '#241b1ace', i % 4 ? .8 : 1.8);
    }
    path(crustTop, undefined, '#d0af80', 1.8);
    if (mode === 0 || mode === 4) {
      const land = crustTop.filter(([x]) => x > trench + 67);
      path(land, undefined, '#4f633d', 3);
      for (const [x, y] of land) {
        if (y > 63) continue;
        path([[x - 3, y + 3], [x, y], [x + 4, y + 8]], undefined, '#e6edf0', 2.5);
      }
    }
  }
  const wet = mode === 4 ? 0 : mode === 1 || mode === 3 ? w : crustTop.find(([x, y]) => x > trench && y <= sea)?.[0] ?? trench + 95;
  if (wet) band(sample(() => sea, 0, wet), sample(x => Math.max(sea, terrain(x)), 0, wet),
    scientific ? '#9ccce2' : ramp(sea, 184, ['#3eb2c8', '#145677', '#122d48']), false);
  if (!scientific && wet) {
    for (let i = 0; i < 100; i++) {
      const x = noise(i, 11) * wet, y = sea + noise(i, 16) * 30;
      const length = 2 + noise(i, 13) * 25;
      if (y > terrain(x) - 2) continue;
      const wave = Math.sin(time * 3 + x * .09 + i);
      path([[x, y + wave], [Math.min(wet, x + length), y + wave]], undefined, i % 4 ? '#70d6e955' : '#d2fcffab');
    }
    path(sample(x => sea + Math.sin(x * .17 - time * 2) * 1.1, 0, wet), undefined, '#c4f4f8', 2);
  }

  if (mode === 0 || mode === 3) {
    const slope = Math.tan(dip * Math.PI / 180) * depthScale * kmPerPixel;
    const slab = (x: number) => x < trench ? terrain(x) + 4 : terrain(trench) + 4 + (x - trench) * slope;
    const end = Math.min(w, trench + (h + 30 - slab(trench)) / slope);
    band(sample(slab, 0, end), sample(x => slab(x) + 21, 0, end),
      scientific ? '#568cb5' : ramp(144, h, ['#5e7580', '#344454', '#26333b']));
    path(sample(slab, 0, end), undefined, '#96c4d7', 1.8);
    path(sample(x => slab(x) + 9, 0, end), undefined, '#284a65', 3);
    band(sample(terrain, trench, trench + 76), sample(x => terrain(x) + 17 * Math.sin((x - trench) * Math.PI / 76), trench, trench + 76),
      scientific ? '#e4c390' : '#96704f');
    for (let i = 0; i < 10; i++) {
      const x = trench + 7 + (end - trench - 9) * ((i + .3) / 11);
      c.fillStyle = i % 3 === 0 ? '#ffca83' : '#df8065';
      c.beginPath();
      c.arc(x, slab(x) + 2 + 6 * noise(i, 23), i % 3 === 0 ? 2.8 : 1.7, 0, Math.PI * 2);
      c.fill();
    }
    for (const x of [85, 170, 250, trench + (end - trench) * .35]) {
      arrow(x + (x < 260 ? shift * 20 : 0), slab(x) + 10, 1, x >= trench ? Math.atan(slope) : 0);
    }
    arrow(808 - shift * 22, crust(808) + 19, -1);
    const volcano = mode === 3 ? 620 : 646;
    const melt = [[volcano - 34, 294], [volcano - 15, 264], [volcano - 21, 222],
      [volcano + 9, 175], [volcano - 2, 142], [volcano, terrain(volcano) + 7]] as Point[];
    if (!scientific) {
      c.save();
      c.shadowColor = '#ff6a21';
      c.shadowBlur = 15;
      path(melt, undefined, '#db3a14', 8);
      c.restore();
    }
    path(melt, undefined, scientific ? '#bd4c32' : '#ffc270', 2.6);
    caption('Oceanic plate', 150, 103, [158, slab(158)]);
    caption('Ocean trench', trench - 41, 67, [trench, terrain(trench)]);
    caption(mode === 3 ? 'Volcanic island arc' : 'Volcanic arc', 640, 29, [volcano, terrain(volcano)]);
    caption(mode === 3 ? 'Overriding oceanic crust' : 'Continental crust', 777, mode === 3 ? 106 : 158, [792, crust(792) - 8]);
    caption('Lithospheric mantle', 778, 221, [784, lithosphere(784) - 6]);
    caption('Subducting slab · ' + dip + '°', 230, 300, [trench + (end - trench) * .35, slab(trench + (end - trench) * .35)]);
  } else if (mode === 4) {
    arrow(282 + shift * 22, crust(282) + 15, 1);
    arrow(646 - shift * 22, crust(646) + 15, -1);
    caption('Collision mountain belt', 450, 30, [trench + 35, terrain(trench + 35)]);
    caption('Thickened continental crust', 578, 190, [trench + 80, crust(trench + 80) - 10]);
  } else {
    const plume = (x: number) => terrain(ridge) + 21 + Math.abs(x - ridge) * 1.9;
    band(sample(plume, ridge - 75, ridge + 75), sample(() => h, ridge - 75, ridge + 75),
      scientific ? '#e8a07f' : ramp(140, h, ['#ffde93', '#f36c32', '#70393b']));
    arrow(340 - shift * 22, 170, -1);
    arrow(565 + shift * 22, 170, 1);
    caption('Mid-ocean ridge', 455, 66, [ridge, terrain(ridge)]);
    caption('New oceanic crust', 630, 105, [ridge + 60, crust(ridge + 60)]);
    caption('Mantle upwelling', 455, 290, [ridge, 237]);
  }

  if (grid) {
    const ink = scientific ? '#23314b' : '#e6efff';
    c.font = '12px Inter Variable, sans-serif';
    for (let km = 0; km <= 1600; km += 200) {
      const x = 42 + km / kmPerPixel;
      path([[x, sea], [x, 395]], undefined, scientific ? '#25384c1c' : '#dfeaff2c');
      c.fillStyle = ink;
      c.textAlign = 'center';
      c.fillText(String(km), x, 413);
    }
    for (let km = 0; km <= 225; km += 25) {
      const y = sea + km * depthScale;
      path([[42, y], [842, y]], undefined, scientific ? '#25384c1c' : '#dfeaff32');
      c.fillStyle = ink;
      c.textAlign = 'right';
      c.fillText(String(km), 36, y + 4);
    }
    c.textAlign = 'left';
    c.fillText('Depth (km)', 9, sea - 14);
    c.textAlign = 'center';
    const scale = depthScale * kmPerPixel * (height / h) / (width / w);
    c.fillText('Distance (km) · vertical scale ' + scale.toFixed(1) + '× horizontal', w / 2, 428);
  }
  caption('Asthenosphere · solid mantle', 733, 348);
  c.restore();
}


/** Shade computed surfaces while retaining the model's original geometry and colors. */
export function shadeEarthSurface(c: CanvasRenderingContext2D, points: Point[], color: string, w: number) {
  let top = Infinity, bottom = -Infinity;
  for (const [, y] of points) {
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (bottom - top < 5 || !/^#[\da-f]{6}$/i.test(color)) return;
  const [red, green, blue] = [1, 3, 5].map(i => Number.parseInt(color.slice(i, i + 2), 16));
  const wet = blue > 1.3 * red && green > 1.14 * red;
  c.save();
  c.clip();
  const gradient = c.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, wet ? '#67f3ff80' : '#ffe6b467');
  gradient.addColorStop(.25, '#ffffff00');
  gradient.addColorStop(1, '#04091867');
  c.fillStyle = gradient;
  c.fillRect(0, top, w, bottom - top);
  if (!wet && red > blue * .78) {
    c.fillStyle = rockGrain(c);
    c.fillRect(0, top, w, bottom - top);
  }
  c.restore();
}

export function drawEarthInterior(c: CanvasRenderingContext2D, width: number, height: number,
  selected: number, time: number, options: PaintOptions) {
  const { scientific, labels, zoom, background } = options;
  const r = Math.min(width, height) * .38 * zoom;
  const x = width / 2, y = height / 2;
  const sizes = [1, .986, .547, .192];
  const names = ['Crust', 'Mantle', 'Liquid outer core', 'Solid inner core'];
  const colors = [
    ['#b7c8a6', '#334f4a'], ['#c78854', '#69413c'], ['#ffbf6e', '#b54e28'], ['#fff5b0', '#ff9b37']
  ];
  const flat = ['#648e70', '#aa7655', '#e39d61', '#ffdb81'];
  function gradient(radius: number, light: string, dark: string) {
    const result = c.createRadialGradient(x - radius * .27, y - radius * .3, 0, x, y, radius);
    result.addColorStop(0, light);
    result.addColorStop(1, dark);
    return result;
  }
  c.save();
  if (background) {
    c.fillStyle = gradient(Math.max(width, height) * .68, scientific ? '#ffffff' : '#244364',
      scientific ? '#dbe6f4' : '#080f23');
    c.fillRect(0, 0, width, height);
  }
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = gradient(r, '#69beee', '#08264f');
  c.fill();
  if (!scientific) {
    c.save();
    c.clip();
    // Terrain colors are procedural. The longitude shifts deterministically with the timeline.
    const step = Math.max(1, r / 75);
    for (let dy = -r; dy < r; dy += step) {
      for (let dx = -r; dx <= 0; dx += step) {
        const u = dx / r, v = dy / r;
        if (u * u + v * v >= 1) continue;
        const z = Math.sqrt(1 - u * u - v * v);
        const lon = Math.atan2(u, z) + time * .2, lat = Math.asin(-v);
        const terrain = Math.sin(4 * lon + Math.cos(4 * lat)) * Math.cos(5 * lat)
          + .55 * Math.sin(8 * lon - 10 * lat) + .19 * Math.sin(29 * lon + 17 * lat);
        const cloud = Math.sin(19 * lat + Math.sin(7 * lon)) * Math.sin(13 * lon + 8 * lat);
        const sun = Math.max(.28, .72 * z - .23 * u - .32 * v + .28);
        if (Math.abs(lat) > 1.31 || cloud > .89) c.fillStyle = 'rgba(230,245,250,' + sun * .71 + ')';
        else if (terrain > .44) {
          const palette = [102 + terrain * 27, 139 + terrain * 12, 74 + terrain * 9];
          c.fillStyle = 'rgb(' + palette.map(channel => Math.round(channel * sun)).join(',') + ')';
        } else continue;
        c.fillRect(x + dx, y + dy, step + .35, step + .35);
      }
    }
    c.restore();
  }
  for (let i = 0; i < sizes.length; i++) {
    const radius = r * sizes[i], [light, dark] = colors[i];
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, radius, -Math.PI / 2, Math.PI / 2);
    c.closePath();
    c.fillStyle = scientific ? flat[i] : gradient(radius, light, dark);
    c.fill();
    if (!scientific && i < 2) shadeEarthSurface(c, [[x, y-radius], [x+radius, y+radius]], dark, width);
  }
  const highlight = r * sizes[selected - 1];
  c.beginPath();
  c.arc(x, y, highlight, -Math.PI / 2, Math.PI / 2);
  c.lineWidth = 2.5;
  c.strokeStyle = scientific ? '#303d52' : '#fff0ae';
  c.stroke();
  if (labels) {
    c.textAlign = 'center';
    c.fillStyle = scientific ? '#25374f' : '#eaf3ff';
    c.font = '600 15px Inter Variable, sans-serif';
    c.fillText(names[selected - 1], x, Math.max(18, y - r - 15));
    c.font = '11px Inter Variable, sans-serif';
    c.fillText('Procedural surface · crust exaggerated', x, Math.min(height - 7, y + r + 20), width - 16);
  }
  c.restore();
}





const sectionRegions: Record<string,string> = {
  'Ocean water':'The water column ends at the seabed. Waves show qualitative surface motion.',
  'Oceanic crust':'Dense basaltic and gabbroic crust forms the top of an oceanic plate.',
  'Continental crust':'Buoyant continental crust supports topography and thickens beneath collision mountain belts.',
  'Subducting slab':'The upper surface follows the prescribed planar dip from the trench.',
  'Lithospheric mantle':'Relatively rigid upper mantle moves with the crust as part of the lithospheric plate.',
  'Asthenosphere':'Hot solid mantle that can flow over geological time.',
  'Transform fault':'The rock masses slide laterally across this boundary.',
  'Plate surface':'Parallel line features illustrate relative offset across the transform fault.'
};

export function inspectEarthSection(
  relativeX: number, relativeY: number, zoom: number, values: number[], time: number
) {
  const x = (.5 + (relativeX - .5) / zoom) * 900;
  const y = (.5 + (relativeY - .5) / zoom) * 430;
  const [mode, velocity, offset, dip] = values;
  if (mode === 2) {
    const fault = 452 + Math.sin(y / 47) * 11 + Math.sin(y / 12) * 4;
    const name = Math.abs(x - fault) < 18 ? 'Transform fault' : 'Plate surface';
    return {name, description:sectionRegions[name]};
  }
  const {terrain, crust, lithosphere, trench, depthScale, kmPerPixel} = earthProfile(mode,10*velocity*(offset+time));
  const top = terrain(x);
  if (y < Math.min(114,top)) return null;
  const slabTop = terrain(trench) + 4 + (x-trench) * Math.tan(dip*Math.PI/180) * depthScale * kmPerPixel;
  const ocean = mode===1 || mode===3 || mode===0 && x<trench;
  const name = y<top?'Ocean water'
    :(mode===0||mode===3)&&x>=trench&&y>=slabTop&&y<slabTop+21?'Subducting slab'
    :y<crust(x)?ocean?'Oceanic crust':'Continental crust'
    :y<lithosphere(x)?'Lithospheric mantle':'Asthenosphere';
  return {name, description:sectionRegions[name]};
}

