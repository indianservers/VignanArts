import * as THREE from 'three';
import {encounterScale, encounterSpread} from '../experiment-framework/combined/encounter-geometry';

const tau = Math.PI * 2;
const earthBlue = 0x5ddbee;
const trajectoryGold = 0xffc675;
const uncertaintyViolet = 0xa488ff;

function path(parent: THREE.Group, vertices: THREE.Vector3[], color: number, opacity = 1) {
 const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
 const material = new THREE.LineBasicMaterial({color, transparent: opacity < 1, opacity});
 parent.add(new THREE.Line(geometry, material));
}

export function buildImpactCone(root: THREE.Group, [miss, sigma, progress]: number[], glow: boolean) {
 const {earthRadius: radius, entryZ} = encounterScale;
 const center = miss * radius;
 const earth = new THREE.Mesh(new THREE.SphereGeometry(radius, 40, 24),
  new THREE.MeshStandardMaterial({color: 0x27507f, emissive: 0x10254a, roughness: .85, transparent: true, opacity: .67}));
 root.add(earth);
 const orbit = (x: number,y: number,z: number,r: number) => Array.from({length:73},(_,i)=>{
  const angle = tau*i/72;
  return new THREE.Vector3(x+r*Math.cos(angle),y+r*Math.sin(angle),z);
 });
 path(root,orbit(0,0,0,radius),earthBlue);
 const box = [
  new THREE.Vector3(-.5,-.68,0),new THREE.Vector3(1.48,-.68,0),
  new THREE.Vector3(1.48,.68,0),new THREE.Vector3(-.5,.68,0),new THREE.Vector3(-.5,-.68,0)
 ];
 path(root,box,0x687e9e,.65);
 for(const z of [entryZ,.75*entryZ,.5*entryZ,.25*entryZ,0]){
  for(const n of [1,2])path(root,orbit(center,0,z,n*radius*encounterSpread(z,sigma)),uncertaintyViolet,n===1?.92:.56);
 }
 for(let i=0;i<10;i++){
  const a = tau*i/10, point = (z:number) => {
   const r = 2*radius*encounterSpread(z,sigma);
   return new THREE.Vector3(center+r*Math.cos(a),r*Math.sin(a),z);
  };
  path(root,[point(entryZ),point(0)],uncertaintyViolet,.45);
 }
 path(root,[new THREE.Vector3(center,0,entryZ),new THREE.Vector3(center,0,0)],trajectoryGold);
 const marker = new THREE.Mesh(new THREE.SphereGeometry(.042,24,14),new THREE.MeshStandardMaterial({
  color:trajectoryGold,emissive:trajectoryGold,emissiveIntensity:glow?.65:.24
 }));
 root.add(marker);
 root.userData.advance = (time:number)=>{
  const u = Math.min(1,progress/100+time/12);
  marker.position.set(center,0,entryZ*(1-u));
 };
}
