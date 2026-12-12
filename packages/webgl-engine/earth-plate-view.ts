import * as T from 'three';
import { finishEarthSurface, type EarthFinish } from './earth-materials';
import { earthProfile } from '../experiment-framework/earth-section';

const front = .72;
const xPosition = (x: number) => (x / 900 - .5) * 2.9;
const level = (y: number) => (187 - y) * .0044;

function sheet(root: T.Group, columns: number, rows: number, color: number,
  project: (u: number, v: number) => readonly [number, number, number], opacity = 1, finish?: EarthFinish, time = {value:0}) {
  const uv: number[] = [], positions: number[] = [], colors: number[] = [], faces: number[] = [];
  const paint = new T.Color(color);
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= columns; col++) {
      uv.push(col / columns,row / rows);
      positions.push(...project(col / columns, row / rows));
      const shade = .82 + .1 * Math.sin(col * 2.19 + row * .32) + .07 * Math.cos(row * 2.6 + col * .11);
      colors.push(paint.r * shade, paint.g * shade, paint.b * shade);
      if (row < rows && col < columns) {
        const i = row * (columns + 1) + col, next = i + columns + 1;
        faces.push(i, next, i + 1, i + 1, next, next + 1);
      }
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    side: T.DoubleSide, vertexColors: true, roughness: opacity < 1 ? .26 : .87,
    opacity, transparent: opacity < 1, depthWrite: opacity === 1
  });
  if(finish)finishEarthSurface(material,finish,time);
  const mesh = new T.Mesh(geometry, material);
  root.add(mesh);
  mesh.userData.reshape = () => {
    const vertices = geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const [x, y, z] = project(i % (columns + 1) / columns, Math.floor(i / (columns + 1)) / rows);
      vertices.setXYZ(i, x, y, z);
    }
    vertices.needsUpdate = true;
    geometry.computeVertexNormals();
  };
  return mesh;
}

export function buildPlateTerrain(root: T.Group, [mode, speed, offset, dip]: number[]) {
  const initialTime = 0;
  const scene = new T.Group();
  const clock={value:0};
  root.add(scene);
  const displacement = 10 * speed * (initialTime + offset);
  let profile = earthProfile(mode, displacement);
  const terrain = (x: number) => profile.terrain(x);
  const crust = (x: number) => profile.crust(x);
  const lithosphere = (x: number) => profile.lithosphere(x);
  const rock = [0xb6987c, 0x66594f, 0x635053];
  if (mode === 2) {
    const relief = (u: number, v: number, side: number, motion: number) =>
      .06 * Math.sin(u * 12 + v * 16 + motion) + .04 * Math.sin(v * 31 + side * 1.3 + motion);
    const blocks = [-1, 1].map(side => sheet(scene, 52, 24, side < 0 ? 0x859371 : 0xb49c79, (u, v) =>
      [side * (.014 + 1.45 * u), relief(u, v, side, displacement * .018 * side), front * (2 * v - 1)]));
    root.userData.advance = (time: number) => {
      blocks.forEach((mesh, i) => {
        mesh.position.z = (i === 0 ? 1 : -1) * .22 * (1 - Math.exp(-10 * speed * (offset + time) / 200));
      });
    };
    return;
  }
  const columnHeight = (x: number, z: number) => terrain(x) +
    (1 - z / front) * (
      Math.sin(z * 13 + x * .019) * 4 + profile.jagged(x + 42 * Math.sin(z * 5), z * 5) * 7
      + Math.exp(-(((x - 676) / 138) ** 2)) * Math.sin(9 * z + x * .036) * 13
    );
  const boundaries = [terrain, crust, lithosphere, () => 415];
  sheet(scene, 120, 30, mode === 0 ? 0x897f65 : 0x697075, (u, v) => {
    const x = 900 * u, z = front * (1 - 2 * v);
    return [xPosition(x), level(columnHeight(x, z)), z];
  },1,'terrain',clock);
  for (let layer = 0; layer < rock.length; layer++) {
    sheet(scene, 135, 11, rock[layer], (u, v) => {
      const x = 900 * u;
      return [xPosition(x), level(T.MathUtils.lerp(boundaries[layer](x), boundaries[layer + 1](x), v)), front];
    },1,'strata',clock);
    for (const x of [0, 900]) {
      const surface = (z: number) => layer === 0 ? columnHeight(x, z) : boundaries[layer](x);
      sheet(scene, 40, 11, rock[layer], (u, v) => {
        const z = front * (1 - 2 * u);
        return [xPosition(x), level(T.MathUtils.lerp(surface(z), boundaries[layer + 1](x), v)), z];
      },1,'strata',clock);
    }
  }
  if (mode === 0 || mode === 3) {
    sheet(scene, 145, 5, 0x416888, (u, v) => {
      const { trench, depthScale, kmPerPixel } = profile;
      const slope = Math.tan(dip * Math.PI / 180) * depthScale * kmPerPixel;
      const slab = (x: number) => x < trench ? terrain(x) + 4 : terrain(trench) + 4 + (x - trench) * slope;
      const end = Math.min(900, trench + Math.max(0, 413 - slab(trench)) / slope);
      const x = end * u;
      return [xPosition(x), level(Math.min(419, slab(x) + v * 21)), front + .003];
    },1,'slab',clock);
  }
  if(mode===0||mode===1||mode===3){
    const vent=mode===1?profile.ridge:mode===3?620:646;
    // These localized conduits illustrate melt transport. The surrounding mantle stays solid.
    const color=mode===1?0xff8f3c:0xffa045;
    const origin=mode===1?337:301;
    const summit=()=>terrain(vent)+4;
    const meltPath=(u:number,branch:number):[number,number,number]=>{
      const fraction=branch===0?u:.32+.65*u;
      const lateral=(1-fraction)*(-31+Math.sin(fraction*16)*19)+branch*Math.sin(u*Math.PI*.75)*37;
      return [xPosition(vent+lateral),level(T.MathUtils.lerp(origin,summit(),fraction)),front+.012];
    };
    for(const branch of [-1,0,1]){
      const curve=new T.CatmullRomCurve3(Array.from({length:30},(_,i)=>new T.Vector3(...meltPath(i/29,branch))));
      const material=new T.MeshStandardMaterial({color,emissive:0xff3a08,emissiveIntensity:branch===0?2.35:1.25,roughness:.4});
      const tube=new T.Mesh(new T.TubeGeometry(curve,34,branch===0?.009:.0045,6,false),material);
      const baseline=summit();
      tube.userData.reshape=()=>{tube.scale.y=(origin-summit())/(origin-baseline);tube.position.y=level(origin)*(1-tube.scale.y);};
      scene.add(tube);
    }
  }
  function coastline() {
    if (mode === 4) return 0;
    if (mode === 1 || mode === 3) return 900;
    for (let x = Math.ceil(profile.trench); x <= 900; x++) if (terrain(x) < 114) return x;
    return 500;
  }
  let shore = coastline(), lastTime = initialTime;
  const wave = (u: number, v: number, time: number) =>
    level(114) + .009 * Math.sin(u * 40 + v * 21 - 3 * time) + .004 * Math.sin(v * 49 + 5 * time);
  const water = mode === 4 ? null : sheet(scene, 54, 29, 0x267d99, (u, v) =>
    [xPosition(shore * u), wave(u, v, initialTime), front * (1 - 2 * v)], .87,'water',clock);
  if (water) sheet(scene, 100, 4, 0x26778d, (u, v) => {
    const x = shore * u;
    return [xPosition(x), level(T.MathUtils.lerp(114, Math.max(114, terrain(x)), v)), front + .004];
  }, .77,'water',clock);
  root.userData.advance = (time: number) => {
    time = Math.round(time * 15) / 15;
    if (time === lastTime) return;
    lastTime = time;
    clock.value=time;
    profile = earthProfile(mode, 10 * speed * (offset + time));
    shore = coastline();
    for (const item of scene.children) if (item !== water) item.userData.reshape?.();
    if (!water) return;
    const vertices = water.geometry.getAttribute('position');
    for (let i = 0; i < vertices.count; i++) {
      const u = i % 55 / 54, v = Math.floor(i / 55) / 29;
      vertices.setXYZ(i, xPosition(shore * u), wave(u, v, time), front * (1 - 2 * v));
    }
    vertices.needsUpdate = true;
  };
}





