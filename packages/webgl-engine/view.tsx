import { useEffect, useRef } from 'react';
import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createScientificScene, disposeScene } from './scenes';

export default function ScientificView({id,values,time,mode,onFallback}:{id:string;values:number[];time:number;mode:string;onFallback:()=>void}){
 const container=useRef<HTMLDivElement>(null),timeRef=useRef(time);
 const engine=useRef<{root:T.Group;render:()=>void}|null>(null);
 useEffect(()=>{timeRef.current=time;engine.current?.render();},[time]);
 useEffect(()=>{
   const host=container.current!;
   const canvas=document.createElement('canvas');
   const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'});
   if(!context){onFallback();return;}
   let renderer:T.WebGLRenderer;
   try{renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false,powerPreference:'low-power'});}catch{onFallback();return;}
   renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
   const plate=id==='EAR-TERRAIN';
   const globe=id==='7.1'||id==='EAR-DYNAMIC';
   renderer.setClearColor(plate?'#172e43':'#0c0c28');
   renderer.domElement.setAttribute('aria-label','Interactive three-dimensional scientific model');
   renderer.domElement.setAttribute('role','img');
   host.append(renderer.domElement);
   const scene=new T.Scene();
   const camera=new T.OrthographicCamera(-1.6,1.6,1.42,-1.42,.01,50);
   if(id==='6.7'){
     const elevation=Math.min(89.9,values[3])*Math.PI/180;
     camera.position.set(0,4*Math.sin(elevation),4*Math.cos(elevation));
   }else if(id==='11.2'||id==='11.33')camera.position.set(0,0,6);
   else if(id==='11.57'||id==='11.93'||id==='16.46'||id==='18.4'||id==='18.8'||id==='18.26')camera.position.set(1.7,3.3,4);
   else if(id==='11.81')camera.position.set(.9,2.7,4.1);
   else if(id==='17.58')camera.position.set(1.25,3.8,3.25);
   else if(id==='6.81')camera.position.set(0,0,5.4);
   else if(id==='12.53'||id==='18.61')camera.position.set(1.6,3.15,4.15);
   else if(['18.29','18.34','18.52','18.54','19.6','19.8','19.10','19.21','19.28'].includes(id))camera.position.set(1.9,3.4,4.1);
   else if(plate)camera.position.set(2.9,2.4,4.7);
   else if(id==='11.25')camera.position.set(3,3,3);
   else if(globe)camera.position.set(2.8,1.18,-3.7);
   else camera.position.set(2.25,1.7,3.85);
   const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minZoom=.55;controls.maxZoom=4;
   scene.add(new T.HemisphereLight(0xbdd8ff,plate?0x695a4d:0x4e287e,plate?1.65:2.15));
   const key=new T.DirectionalLight(0xffffff,2.15);key.position.set(3,5,3);scene.add(key);
   if(globe){
     key.position.set(2.9,4,-5);
     key.intensity=2.45;
   }
   if(plate){
     key.color.set(0xffe3be);
     key.position.set(-3,5,4);
     const rim=new T.DirectionalLight(0x80cfff,1.65);
     rim.position.set(0,2,-4);
     scene.add(rim);
     const floor=new T.Mesh(new T.PlaneGeometry(18,18),new T.ShaderMaterial({
       uniforms:{},
       vertexShader:'varying vec2 floorUV; void main(){floorUV=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
       fragmentShader:`varying vec2 floorUV;
         void main(){
           vec2 p=(floorUV-.5)*vec2(8.,13.);
           float shadow=exp(-dot(p,p)*1.8);
           float light=exp(-dot(p,p)*.26);
           gl_FragColor=vec4(mix(vec3(.09,.18,.26),vec3(.20,.32,.40),light)*(1.-.68*shadow),1.);
         }`
     }));
     floor.rotation.x=-Math.PI/2;
     floor.position.y=-1.055;
     scene.add(floor);
   }
   const root=createScientificScene(id,values,mode!=='Scientific');
   scene.add(root);
   let composer:EffectComposer|undefined;
   let bloom:UnrealBloomPass|undefined;
   if(mode==='Cinematic'){composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new T.Vector2(1,1),.7,.48,.35);composer.addPass(bloom);}
   const render=()=>{root.userData.advance?.(timeRef.current);if(composer)composer.render();else renderer.render(scene,camera);};
   root.userData.onTextureReady=render;
   engine.current={root,render};
   const resize=()=>{
     const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;
     renderer.setSize(w,h);composer?.setSize(w,h);
     camera.left=-1.42*w/h;camera.right=1.42*w/h;camera.updateProjectionMatrix();render();
   };
   const observer=new ResizeObserver(resize);observer.observe(host);
   controls.addEventListener('change',render);
   const lost=(e:Event)=>{e.preventDefault();onFallback();};renderer.domElement.addEventListener('webglcontextlost',lost);
   controls.update();resize();
   return()=>{delete root.userData.onTextureReady;engine.current=null;observer.disconnect();controls.dispose();disposeScene(scene);bloom?.dispose();composer?.dispose();renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.domElement.remove();};
 },[id,values,mode,onFallback]);
 return <div className="webgl-scene" ref={container}/>;
}




