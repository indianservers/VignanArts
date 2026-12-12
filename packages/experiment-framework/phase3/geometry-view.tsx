import { useEffect,useRef,useState } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Atom,Bond } from './chemistry';
import { atomColor } from './chemistry';

export default function GeometryView({atoms,bonds,selected,style='sticks',onSelect}:{atoms:Atom[];bonds:Bond[];selected:number;style?:string;onSelect?:(index:number)=>void}){
 const host=useRef<HTMLDivElement>(null),[failed,setFailed]=useState(false),cameraState=useRef<[number,number,number]>([3.2,2.5,5.5]),handler=useRef(onSelect);
 handler.current=onSelect;
 useEffect(()=>{
   const target=host.current!;
   const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{antialias:true});
   if(!context){setFailed(true);return;}
   const renderer=new T.WebGLRenderer({canvas,context,antialias:true});
   renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));
   const scene=new T.Scene();scene.background=new T.Color('#0b102c');
   scene.add(new T.HemisphereLight(0xdfe9ff,0x463471,2.4));
   const key=new T.DirectionalLight(0xe6e8ff,3.1);key.position.set(4,7,4);scene.add(key);
   const camera=new T.PerspectiveCamera(44,1,.02,80);
   camera.position.set(...cameraState.current);target.appendChild(canvas);
   const orbit=new OrbitControls(camera,canvas);
   orbit.enableDamping=false;
   const globe=new T.SphereGeometry(1,28,18),rod=new T.CylinderGeometry(1,1,1,14),materials:T.Material[]=[],markers:T.Mesh[]=[];
   const center=new T.Vector3();
   if(atoms.length)for(const {point} of atoms)center.add(new T.Vector3(...point).divideScalar(atoms.length));
   const positions=atoms.map(({point})=>new T.Vector3(...point).sub(center));
   for(const [i,atom] of atoms.entries()){
     const color=new T.Color(atomColor[atom.symbol]??'#be8efb');
     const material=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:i===selected?.58:.20,roughness:.24,metalness:.20});
     materials.push(material);
     const dot=new T.Mesh(globe,material);
     const radius=style==='space filling'?(atom.symbol==='H'?.44:.63):style==='wireframe'?.09:atom.symbol==='H'?.19:.30;
     dot.scale.setScalar(radius);dot.position.copy(positions[i]);dot.userData.index=i;
     markers.push(dot);scene.add(dot);
   }
   if(style!=='space filling'){
     const metal=new T.MeshStandardMaterial({color:0xb7c7f8,metalness:.56,roughness:.36,emissive:0x23274a});
     materials.push(metal);
     for(const b of bonds){
       const a=positions[b.a],z=positions[b.b];if(!a||!z)continue;
       const vector=z.clone().sub(a);if(vector.lengthSq()<1e-8)continue;
       const unit=vector.clone().normalize(),side=new T.Vector3(0,1,0).cross(unit);
       if(side.lengthSq()<1e-8)side.set(1,0,0);else side.normalize();
       for(let k=0;k<b.order;k++){
         const tube=new T.Mesh(rod,metal);tube.position.copy(a).lerp(z,.5).addScaledVector(side,(k-(b.order-1)/2)*.12);
         tube.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),unit);
         const r=style==='wireframe'?.018:.058;tube.scale.set(r,vector.length(),r);scene.add(tube);
       }
     }
   }
   const render=()=>renderer.render(scene,camera);
   const observer=new ResizeObserver(()=>{
     camera.aspect=target.clientWidth/Math.max(1,target.clientHeight);camera.updateProjectionMatrix();renderer.setSize(target.clientWidth,target.clientHeight);render();
   });observer.observe(target);
   orbit.addEventListener('change',render);
   const ray=new T.Raycaster();
   let origin=[0,0];
   const down=(e:PointerEvent)=>{origin=[e.clientX,e.clientY];};
   const up=(e:PointerEvent)=>{
     if(Math.hypot(e.clientX-origin[0],e.clientY-origin[1])>6)return;
     const box=canvas.getBoundingClientRect();
     ray.setFromCamera(new T.Vector2(2*(e.clientX-box.left)/box.width-1,1-2*(e.clientY-box.top)/box.height),camera);
     const hit=ray.intersectObjects(markers)[0];if(hit)handler.current?.(hit.object.userData.index);
   };
   const lost=(event:Event)=>{event.preventDefault();setFailed(true);};
   canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('webglcontextlost',lost);
   render();
   return ()=>{
     cameraState.current=camera.position.toArray();
     observer.disconnect();orbit.dispose();globe.dispose();rod.dispose();materials.forEach(m=>m.dispose());
     canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);canvas.removeEventListener('webglcontextlost',lost);
     renderer.dispose();renderer.forceContextLoss();canvas.remove();
   };
 },[atoms,bonds,selected,style]);
 return <div className="p3-geometry" role="img" aria-label="Orbitable molecular geometry" ref={host}>{failed&&<p>WebGL is unavailable. Use the 2D projection.</p>}</div>;
}
