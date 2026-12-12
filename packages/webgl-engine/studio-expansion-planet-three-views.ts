import * as T from 'three';
import {laplacePlane} from '../experiment-framework/expansion/planet-sound-three';
import type {XYZ} from '../experiment-framework/combined/tools';

const tau=2*Math.PI,scale=.48;

function orbit(root:T.Group,point:(angle:number)=>XYZ,color:number,opacity=1){
 const points=Array.from({length:113},(_,i)=>new T.Vector3(...point(tau*i/112)).multiplyScalar(scale));
 root.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color,opacity,transparent:opacity<1})));
}

function direction(root:T.Group,unit:T.Vector3,length:number,color:number){
 root.add(new T.ArrowHelper(unit,new T.Vector3(),length,color,.08,.045));
}

export function buildLaplacePlane(root:T.Group,[radius,obliquity]:number[]){
 const g=laplacePlane(radius,obliquity);
 const planet=new T.Mesh(new T.SphereGeometry(.138,26,16),new T.MeshStandardMaterial({color:0xe7a38c,roughness:.73}));
 const spin=new T.Vector3(0,Math.cos(g.tilt),-Math.sin(g.tilt));
 planet.scale.y=.87;
 planet.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),spin);
 root.add(planet);
 for(const r of [.38,.55,.74,.92,1.12,1.36,1.66,1.94,2.2]){
  orbit(root,a=>g.ring(r,a),0x7cc5d4,.61);
 }
 orbit(root,a=>g.ring(radius,a),0xffd287);
 orbit(root,a=>[2.2*Math.cos(a),0,2.2*Math.sin(a)],0xaa96e0,.55);
 const satellite=new T.Mesh(new T.SphereGeometry(.043,16,10),new T.MeshStandardMaterial({color:0xffd08c,emissive:0x684019}));
 satellite.position.set(...g.ring(radius,Math.PI*.38)).multiplyScalar(scale);
 root.add(satellite);
 direction(root,spin,1.01,0xf29b86);
 direction(root,new T.Vector3(0,1,0),.89,0xaa96e0);
 direction(root,new T.Vector3(0,Math.cos(g.mid),-Math.sin(g.mid)),.74,0xffd287);
}
