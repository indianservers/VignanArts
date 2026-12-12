import * as THREE from 'three';
import {cleavageGeometry, cleavageFaces} from '../experiment-framework/combined/cleavage-geometry';

export function buildCleavageView(root: THREE.Group, values: number[]) {
 const [mineral,,,azimuth] = values;
 const {halves,normal,family} = cleavageGeometry(values);
 const surface = [0x6f9869,0x6c9abd,0xb48ab5][mineral];
 const outer = new THREE.MeshStandardMaterial({color:surface,roughness:.55,metalness:.12});
 const split = new THREE.MeshStandardMaterial({color:0xffca80,emissive:0x744522,emissiveIntensity:.4,roughness:.46});
 const wire = new THREE.LineBasicMaterial({color:0xc9d9ef,transparent:true,opacity:.7});
 const world = ([x,y,z]:number[]) => new THREE.Vector3(.79*x,.79*z,-.79*y);
 const facePair = [[4,5],[2,3],[0,1]][family];
 const exposed = [facePair[1],facePair[0]];
 for(const [index,vertices] of halves.entries()){
  const points = vertices.map(world);
  const positions = points.flatMap(point=>point.toArray());
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(cleavageFaces.flatMap(([a,b,c,d],face)=>{
   geometry.addGroup(face*6,6,Number(face===exposed[index]));
   return [a,b,c,a,c,d];
  }));
  const mesh = new THREE.Mesh(geometry.toNonIndexed(),[outer,split]);
  mesh.geometry.computeVertexNormals();
  const edgeGeometry = new THREE.EdgesGeometry(geometry);
  root.add(mesh,new THREE.LineSegments(edgeGeometry,wire));
  geometry.dispose();
 }
 const unit = world(normal).normalize();
 const axis = new THREE.ArrowHelper(unit,unit.clone().multiplyScalar(.93),.34,0xffca80,.12,.08);
 root.add(axis);
 root.rotation.y = azimuth * Math.PI / 180;
}
