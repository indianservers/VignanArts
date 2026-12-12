import * as T from 'three';
import blueMarble from './earth-blue-marble.jpg?url';
import { buildPlateTerrain } from './earth-plate-view';
import { buildCameraProjection } from './upcoming-camera-view';
import { hydrogen,latticeCoordinates } from '../experiment-framework/phase3/chemistry';
import { apply,reduced,single } from '../numerical-engine/quantum';
import { pavilion } from '../experiment-framework/combined/architecture';
import { waveElevation,waveProperties } from '../experiment-framework/combined/water-air';
import { sedovRadius,streamStars,voidChord } from '../experiment-framework/combined/astronomy-geometry';
import { buildImpactCone } from './encounter-view';
import { buildCleavageView } from './cleavage-view';
import { buildMantleRolls,buildMoraineValley,buildWetlandShelf,buildGlacialValley,buildVolcano } from './earth-history-views';
import { buildCanopyGap,buildRadarBeam,buildRankineVortex } from './field-process-views';
import { buildImageReflections,buildReverberationRoom,buildRoomMode,buildSpeakerDirectivity,buildSquallLine } from './weather-music-views';
import { buildAmesRoom,buildAmbiguousCylinder } from './music-illusion-optics-views';
import { buildInterauralDelay } from './music-illusion-signal-views';
import { buildForcedPerspective,buildParallaxLayers,buildPenroseStaircase } from './music-illusion-spatial-views';
import { buildConcaveConvex,buildFloorAnamorphosis,buildImpossibleCube,buildMiniatureRoom,buildMirrorAnamorphosis,buildReverspective } from './illusion-next-views';
import {buildAlignedSculpture,buildAprilTag,buildCollisionEnvelope,buildDeltaArm,buildDHChain,buildInertialCubes,buildPulfrichRig,buildReversibleTunnel,buildScaraMap} from './illusion-robotics-views';
import {buildDroneBench,buildQuaternionWrist,buildStewartPose} from './robotics-completion-views';
import {buildCoastalUpwelling,buildCotidalSurface,buildEkmanColumn,buildLossLandscape,buildSoundChannel} from './ai-ocean-next-views';
import {buildApertureRoom,buildBreakwater,buildEarthworks,buildFoldedCanopy,buildGeodesicDome,buildLangmuirCells,buildRelaxedGridshell,buildRogueInterference,buildSaltWedge,buildShellMode,buildTensileCanopy} from './ocean-architecture-views';
import {buildCableSag,buildCourtyard,buildGeodesicRoute,buildInstallation,buildOrbitalTransfer,buildOrigami,buildPerspectiveSection,buildRuledCladding,buildSlopeFootprint,buildTwistedTower,buildUrbanWind,buildWarpedPanel} from './final-catalogue-views';
import {buildCriticalSlope,buildRemoteCenter,buildSagnacRing,buildStellarRotation} from './studio-expansion-views';
import {buildAstigmaticFoci,buildHelicalStair,buildLightEcho,buildOpticalApproach,buildTerrellOptical} from './studio-expansion-two-views';
import {buildCeilingCavity} from './expansion-three-ceiling';
import {buildBesselRecovery} from './expansion-three-bessel';
import {buildLaplacePlane} from './studio-expansion-planet-three-views';

const TAU=Math.PI*2;
const color={cyan:0x4ddcfa, violet:0xb77afa, gold:0xffc971, jade:0x59e7ac, white:0xe9ecff, red:0xff6b70};
type XYZ=[number,number,number];
const samples=(n:number, f:(u:number)=>XYZ)=>Array.from({length:n+1},(_,i)=>f(i/n));
const select=(glow:boolean,hex:number)=>new T.MeshStandardMaterial({color:hex,emissive:hex,emissiveIntensity:glow?.33:.04,roughness:.48});
function sphere(parent:T.Object3D,position:XYZ,r:number,hex:number,glow:boolean){
  const mesh=new T.Mesh(new T.SphereGeometry(r,32,18),select(glow,hex));
  mesh.position.set(...position);parent.add(mesh);return mesh;
}
function line(parent:T.Object3D,points:XYZ[],hex:number){
  const geometry=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));
  parent.add(new T.Line(geometry,new T.LineBasicMaterial({color:hex})));
}
function rod(parent:T.Object3D,a:XYZ,b:XYZ,r:number,hex:number,glow:boolean,type='round'){
  const first=new T.Vector3(...a),second=new T.Vector3(...b),d=second.clone().sub(first);
  const geometry=type==='square'?new T.BoxGeometry(r*2,d.length(),r*2):new T.CylinderGeometry(r,r,d.length(),12);
  const mesh=new T.Mesh(geometry,select(glow,hex));
  mesh.position.copy(first.addScaledVector(d,.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());parent.add(mesh);
}
const ring=(r:number, y=0)=>samples(100,u=>[r*Math.cos(u*TAU),y,r*Math.sin(u*TAU)]);
function molecule(o:T.Group,[m,rotation]:number[],glow:boolean){
  const a=104.5*Math.PI/360;
  const sites:XYZ[][]=[[[-Math.sin(a),-Math.cos(a),0],[Math.sin(a),-Math.cos(a),0]],[[.62,.62,.62],[-.62,-.62,.62],[-.62,.62,-.62],[.62,-.62,-.62]],Array.from({length:3},(_,i):XYZ=>[Math.cos(i*TAU/3),-.39,Math.sin(i*TAU/3)]),[[-1,0,0],[1,0,0]]];
  const ends=sites[m-1];
  for(const p of ends){rod(o,[0,0,0],p,.065,color.white,glow);sphere(o,p,.18,m===4?color.red:color.white,glow);}
  sphere(o,[0,0,0],.27,m===1?color.red:m===3?color.cyan:color.violet,glow);o.rotation.y=rotation*Math.PI/180;
}
function earth(o:T.Group,layer:number,glow:boolean){
  const radii=[1,.984,.547,.192,0];
  const hues=[0x52704d,0x955845,0xeb8e43,0xffce66];
  // Blue Marble surface data by Reto Stockli, NASA Goddard Space Flight Center.
  const texture=glow&&typeof document!=='undefined'?new T.TextureLoader().load(blueMarble,()=>{
    o.userData.onTextureReady?.();
  }):null;
  if(texture){
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    texture.wrapS=T.RepeatWrapping;
    texture.offset.x=.33;
  }
  const wedge=TAU*.745, rotation=-Math.PI/3;
  function appearance(index:number){
    return new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:index===0?.62:.94,
      emissive:hues[index],emissiveIntensity:index+1===layer?.23:.025});
  }
  function tint(geometry:T.BufferGeometry,index:number,surface:boolean){
    const positions=geometry.getAttribute('position'), colors=[];
    for(let k=0;k<positions.count;k++){
      const x=positions.getX(k), y=positions.getY(k), z=positions.getZ(k);
      const magnitude=Math.hypot(x,y,z);
      const angle=Math.atan2(y,Math.hypot(x,z));
      const grain=Math.sin(138*x+49*y)*Math.sin(121*y+96*z);
      const strata=Math.sin(magnitude*198+.74*Math.sin(32*angle)+.21*grain);
      const shade=surface?.94+.06*grain:.91+.16*strata+.11*grain;
      const color=new T.Color(index===0&&surface&&texture?0xffffff:hues[index]).multiplyScalar(shade);
      if(!surface&&glow&&index>=2)color.lerp(new T.Color(0xffe296),.45*(1-Math.min(1,magnitude/.55)));
      colors.push(color.r,color.g,color.b);
    }
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    return geometry;
  }
  for(let i=0;i<hues.length;i++){
    const r=radii[i];
    const shell=new T.Mesh(tint(new T.SphereGeometry(r,100,60,0,wedge),i,true),appearance(i));
    if(i===0&&texture){shell.material.map=texture;shell.material.userData.earthMap=texture;}
    shell.rotation.y=rotation;
    o.add(shell);
    for(const phi of [0,wedge]){
      const face=new T.Mesh(tint(new T.RingGeometry(radii[i+1],r,80,10,-Math.PI/2,Math.PI),i,false),appearance(i));
      if(glow&&i>=2){
        face.material.emissive.set(i===2?0xe16620:0xffbd50);
        face.material.emissiveIntensity=i===2?.32:.68;
      }
      face.rotation.y=phi+Math.PI+rotation;
      o.add(face);
      if(i+1===layer){
        const path=samples(64,u=>{
          const a=Math.PI*(u-.5), b=phi+Math.PI+rotation, r0=r+.001;
          return [r0*Math.cos(a)*Math.cos(b), r0*Math.sin(a), -r0*Math.cos(a)*Math.sin(b)];
        });
        line(o,path,0xffe6a6);
      }
    }
  }
}
function cell(o:T.Group,[selected,rotation]:number[],glow:boolean){
  const envelope=new T.Mesh(new T.SphereGeometry(1.06,48,28),new T.MeshPhysicalMaterial({color:color.jade,transparent:true,opacity:.12,depthWrite:false,roughness:.44}));
  envelope.scale.set(1,.77,.83);o.add(envelope);
  const locations:XYZ[]=[[0,.09,0],[-.53,.29,.1],[.46,.26,-.22],[.35,-.26,.37]];
  locations.forEach((p,i)=>{const atom=sphere(o,p,(i===0?.32:.15)*(i+1===selected?1.15:1),[color.violet,color.gold,color.cyan,color.jade][i],glow);if(i===1)atom.scale.set(1.5,.82,.74);if(i===2)atom.scale.set(1.4,.48,1.08);});
  for(let i=0;i<14;i++){const a=i*TAU/14;sphere(o,[.74*Math.cos(a),.26*Math.sin(i*4.7),.56*Math.sin(a)],.045,0xa596ff,glow);}
  o.rotation.y=rotation*Math.PI/180;
}
function binaryStars(root:T.Group,[ratio,axis,degrees]:number[],glow:boolean){
  const primaryRadius=ratio/(1+ratio),secondaryRadius=1/(1+ratio);
  line(root,ring(primaryRadius),color.gold);
  line(root,ring(secondaryRadius),color.cyan);
  sphere(root,[0,0,0],.029,color.white,glow);
  const primary=sphere(root,[0,0,0],.092,color.gold,true);
  const secondary=sphere(root,[0,0,0],.065,color.cyan,true);
  root.userData.advance=(time:number)=>{
    const angle=degrees*Math.PI/180+.65*time/Math.sqrt(axis**3/2);
    primary.position.set(primaryRadius*Math.cos(angle),0,-primaryRadius*Math.sin(angle));
    secondary.position.set(-secondaryRadius*Math.cos(angle),0,secondaryRadius*Math.sin(angle));
  };
}
function sunlitGlobe(parent:T.Group,position:XYZ,radius:number,tone:XYZ){
  const material=new T.ShaderMaterial({
    uniforms:{tone:{value:new T.Color(...tone)}},
    vertexShader:`
      varying vec3 surfaceNormal;
      varying vec2 coordinate;
      void main(){
        coordinate=uv;
        surfaceNormal=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
      }`,
    fragmentShader:`
      uniform vec3 tone;
      varying vec3 surfaceNormal;
      varying vec2 coordinate;
      void main(){
        vec3 n=normalize(surfaceNormal);
        float meridian=1.0-smoothstep(.009,.033,abs(sin(coordinate.x*37.6991)));
        float parallel=1.0-smoothstep(.009,.033,abs(sin(coordinate.y*18.8496)));
        float solar=max(0.0,n.x);
        gl_FragColor=vec4(tone*(.12+.83*solar)+(.04+.18*solar)*max(meridian,parallel),1.0);
      }`
  });
  const mesh=new T.Mesh(new T.SphereGeometry(radius,52,30),material);
  mesh.position.set(...position);parent.add(mesh);
}
function lunarOrbit(root:T.Group,[elongation]:number[],glow:boolean){
  const angle=elongation*Math.PI/180, crescent:XYZ=[.94*Math.cos(angle),0,-.94*Math.sin(angle)];
  sunlitGlobe(root,[0,0,0],.23,[.22,.65,.93]);
  sunlitGlobe(root,crescent,.105,[.82,.82,.77]);
  line(root,ring(.94),color.violet);
  line(root,[[0,0,0],crescent],color.cyan);
  for(const z of [-.65,0,.65]){
    line(root,[[1.28,.18,z],[.76,.18,z],[.86,.22,z]],color.gold);
  }
  sphere(root,[1.29,.18,0],.035,color.gold,glow);
}
function solsticeGlobes(root:T.Group,[lat,tilt,hour]:number[],glow:boolean){
  const phi=lat*Math.PI/180, longitude=(hour-12)*TAU/24, r=.48;
  for(const sign of [1,-1]){
    const globe=new T.Group();
    globe.position.x=-.72*sign;
    globe.rotation.z=-sign*tilt*Math.PI/180;
    root.add(globe);
    sunlitGlobe(globe,[0,0,0],r,[.20,.69,.84]);
    line(globe,[[0,-.68,0],[0,.68,0]],color.violet);
    const p:XYZ=[r*Math.cos(phi)*Math.cos(longitude),r*Math.sin(phi),r*Math.cos(phi)*Math.sin(longitude)];
    sphere(globe,p,.039,sign>0?color.gold:color.cyan,glow);
    line(globe,ring(r*Math.cos(phi),r*Math.sin(phi)),color.white);
  }
  line(root,[[1.46,.67,0],[.84,.67,0],[.94,.72,0]],color.gold);
}
function pulsar(root:T.Group,[magneticTilt,observerTilt,beamWidth,degrees]:number[],glow:boolean){
  const rad=Math.PI/180;
  const tilt=magneticTilt*rad,observerAngle=observerTilt*rad,width=beamWidth*rad;
  const pole=(angle:number)=>new T.Vector3(Math.sin(tilt)*Math.cos(angle),Math.cos(tilt),Math.sin(tilt)*Math.sin(angle));
  const observer=new T.Vector3(Math.sin(observerAngle),Math.cos(observerAngle),0);
  line(root,ring(Math.sin(tilt),Math.cos(tilt)),color.violet);
  line(root,[[0,-.55,0],[0,1.2,0]],0x7584aa);
  line(root,[[0,0,0],observer.toArray()],color.cyan);
  const receiver=sphere(root,observer.toArray(),.045,color.cyan,glow);
  sphere(root,[0,0,0],.155,color.violet,glow);

  const geometry=new T.ConeGeometry(Math.tan(width),1,40,1,true);
  geometry.rotateZ(Math.PI);
  geometry.translate(0,.5,0);
  const material=new T.MeshBasicMaterial({
    color:color.gold,transparent:true,opacity:.29,side:T.DoubleSide,depthWrite:false
  });
  const beam=new T.Mesh(geometry,material);
  const beamAxis=new T.Group();
  line(beamAxis,[[0,0,0],[0,1,0]],color.gold);
  beamAxis.add(beam);
  root.add(beamAxis);
  const vertical=new T.Vector3(0,1,0);
  root.userData.advance=(time:number)=>{
    const direction=pole(degrees*rad+1.3*time);
    beamAxis.quaternion.setFromUnitVectors(vertical,direction);
    const detected=direction.dot(observer)>=Math.cos(width);
    material.color.setHex(detected?color.white:color.gold);
    material.opacity=detected?.46:.29;
    receiver.material.emissive.setHex(detected?color.white:color.cyan);
    receiver.material.emissiveIntensity=detected?.9:glow?.33:.04;
  };
}
function nearEarthEncounter(root:T.Group,[minute,tilt,planOffset]:number[],glow:boolean){
  const scale=.085,offset=scale*planOffset,height=offset*Math.tan(tilt*Math.PI/180);
  const visitor:XYZ=[minute*.24*scale,height,offset];
  const planPoint:XYZ=[visitor[0],0,offset];
  const closest:XYZ=[0,height,offset];
  sphere(root,[0,0,0],scale,color.cyan,glow);
  for(const radius of [.25,.55,.85])line(root,ring(radius),0x384968);
  line(root,[[-.816,0,offset],[.816,0,offset]],0x506d91);
  line(root,[[-.816,height,offset],[.816,height,offset]],color.violet);
  line(root,[[0,0,0],closest],color.gold);
  line(root,[[0,0,0],visitor,planPoint,[0,0,0]],color.white);
  sphere(root,closest,.024,color.gold,glow);
  sphere(root,visitor,.052,color.red,glow);
}

function tidalDebris(root:T.Group,[time,offset,elevation,speed]:number[],glow:boolean){
  const plane=new T.Group();
  plane.rotation.x=(elevation-56)*Math.PI/180;
  root.add(plane);
  sphere(plane,[0,0,0],.08,color.gold,glow);
  sphere(plane,[1,0,0],.04,color.white,glow);
  line(plane,ring(1),0x455779);
  const stars=streamStars(offset,speed,time);
  for(const arm of [0,1]){
    const geometry=new T.BufferGeometry().setFromPoints(stars.filter(star=>star.arm===arm).map(({radius,angle,height})=>
      new T.Vector3(radius/24*Math.cos(angle),height,radius/24*Math.sin(angle))));
    plane.add(new T.Points(geometry,new T.PointsMaterial({
      color:arm?color.violet:color.cyan,size:glow?3.2:2.5,sizeAttenuation:false
    })));
  }
}

function expandingShock(root:T.Group,[age,energy,density,impact]:number[],glow:boolean){
  const shock=new T.Group();
  root.add(shock);
  const shell=new T.Mesh(new T.SphereGeometry(1,44,28),new T.MeshBasicMaterial({
    color:color.violet,transparent:true,opacity:.13,side:T.DoubleSide,depthWrite:false
  }));
  shock.add(shell);
  const sites=Array.from({length:620},(_,i)=>{
    const y=(i+.5)*2/620-1, r=Math.sqrt(1-y*y), a=i*2.399963;
    return new T.Vector3(r*Math.cos(a),y,r*Math.sin(a));
  });
  shock.add(new T.Points(new T.BufferGeometry().setFromPoints(sites),new T.PointsMaterial({
    color:glow?color.violet:color.white,size:1.6,sizeAttenuation:false
  })));
  line(shock,ring(1),color.violet);
  const halfOuter=voidChord(impact);
  const halfInner=Math.sqrt(Math.max(0,.89**2-impact**2));
  line(shock,[[impact,-1.15,0],[impact,1.15,0]],color.white);
  line(shock,[[impact,-halfOuter,0],[impact,-halfInner,0]],color.gold);
  line(shock,[[impact,halfInner,0],[impact,halfOuter,0]],color.gold);
  const parsecs=sedovRadius(age,energy,density)/3.08567758e16;
  shock.scale.setScalar(.45+.72*parsecs/(parsecs+9));
}

function voidTomography(root:T.Group,[radius,stretch,slice,mode,tilt]:number[],glow:boolean){
  const sites=Array.from({length:760},(_,i)=>{
    const z=(i+.5)*2/760-1, r=voidChord(z), a=i*2.399963;
    return new T.Vector3(r*Math.cos(a),r*Math.sin(a),stretch*z);
  });
  const boundary=new T.Points(new T.BufferGeometry().setFromPoints(sites),new T.PointsMaterial({
    color:color.violet,size:glow?2.4:1.8,sizeAttenuation:false
  }));
  boundary.visible=!mode;
  root.add(boundary);
  const r=voidChord(slice), z=slice*stretch;
  line(root,samples(100,u=>[r*Math.cos(u*TAU),r*Math.sin(u*TAU),z]),color.gold);
  line(root,[[0,0,z],[r,0,z]],color.gold);
  line(root,[[0,0,-stretch],[0,0,stretch]],color.white);
  const sliceDisc=new T.Mesh(new T.CircleGeometry(r,72),new T.MeshBasicMaterial({
    color:color.cyan,transparent:true,opacity:.2,side:T.DoubleSide,depthWrite:false
  }));
  sliceDisc.position.z=z;
  root.add(sliceDisc);
  root.scale.setScalar(radius/58);
  root.rotation.x=tilt*Math.PI/180;
}
export function createScientificScene(id:string,v:number[],glow:boolean){
  const root=new T.Group();
  if(id==='16.38'){
    buildCameraProjection(root,v);
  }else if(id==='6.7'){
    binaryStars(root,v,glow);
  }else if(id==='6.8'){
    lunarOrbit(root,v,glow);
  }else if(id==='6.58'){
    solsticeGlobes(root,v,glow);
  }else if(id==='6.77'){
    pulsar(root,v,glow);
  }else if(id==='6.50'){
    nearEarthEncounter(root,v,glow);
  }else if(id==='6.71'){
    expandingShock(root,v,glow);
  }else if(id==='6.75'){
    voidTomography(root,v,glow);
  }else if(id==='6.78'){
    tidalDebris(root,v,glow);
  }else if(id==='6.80'){
    buildImpactCone(root,v,glow);
  }else if(id==='7.9'){
    buildGlacialValley(root,v);
  }else if(id==='7.25'){
    buildVolcano(root,v);
  }else if(id==='7.18'){
    buildCleavageView(root,v);
  }else if(id==='7.58'){
    buildMantleRolls(root,v);
  }else if(id==='7.59'){
    buildMoraineValley(root,v);
  }else if(id==='8.54'){
    buildWetlandShelf(root,v);
  }else if(id==='8.60'){
    buildCanopyGap(root,v);
  }else if(id==='9.25'){
    buildRankineVortex(root,v);
  }else if(id==='9.51'){
    buildRadarBeam(root,v);
  }else if(id==='9.55'){
    buildSquallLine(root,v);
  }else if(id==='10.27'){
    buildRoomMode(root,v);
  }else if(id==='10.39'){
    buildImageReflections(root,v);
  }else if(id==='10.45'){
    buildSpeakerDirectivity(root,v);
  }else if(id==='10.6'){
    buildReverberationRoom(root,v);
  }else if(id==='10.75'){
    buildInterauralDelay(root,v);
  }else if(id==='11.5'){
    buildAmesRoom(root,v[0],v[1]);
  }else if(id==='11.9'){
    buildAmbiguousCylinder(root,v[0],v[1],v[2]);
  }else if(id==='11.21'){
    buildParallaxLayers(root,v);
  }else if(id==='11.25'){
    buildPenroseStaircase(root,v);
  }else if(id==='11.29'){
    buildForcedPerspective(root,v);
  }else if(id==='11.33'){
    buildImpossibleCube(root,v);
  }else if(id==='11.49'){
    buildFloorAnamorphosis(root,v);
  }else if(id==='11.54'){
    buildConcaveConvex(root,v);
  }else if(id==='11.57'){
    buildMirrorAnamorphosis(root,v);
  }else if(id==='11.69'){
    buildReverspective(root,v);
  }else if(id==='11.81'){
    buildMiniatureRoom(root,v);
  }else if(id==='11.89'){
    buildAlignedSculpture(root,v);
  }else if(id==='11.93'){
    buildPulfrichRig(root,v);
  }else if(id==='11.97'){
    buildReversibleTunnel(root,v);
  }else if(id==='16.28'){
    buildDHChain(root,v);
  }else if(id==='16.44'){
    buildAprilTag(root,v);
  }else if(id==='16.45'){
    buildCollisionEnvelope(root,v);
  }else if(id==='16.46'){
    buildScaraMap(root,v);
  }else if(id==='16.52'){
    buildDeltaArm(root,v);
  }else if(id==='16.56'){
    buildInertialCubes(root,v);
  }else if(id==='16.64'){
    buildStewartPose(root,v);
  }else if(id==='16.70'){
    buildQuaternionWrist(root,v);
  }else if(id==='16.77'){
    buildDroneBench(root,v);
  }else if(id==='17.58'){
    buildLossLandscape(root,v);
  }else if(id==='18.4'){
    buildCoastalUpwelling(root,v);
  }else if(id==='18.8'){
    buildEkmanColumn(root,v);
  }else if(id==='18.9'){
    buildSoundChannel(root,v);
  }else if(id==='18.26'){
    buildCotidalSurface(root,v);
  }else if(id==='18.29'){
    buildSaltWedge(root,v);
  }else if(id==='18.34'){
    buildBreakwater(root,v);
  }else if(id==='18.52'){
    buildRogueInterference(root,v);
  }else if(id==='18.54'){
    buildLangmuirCells(root,v);
  }else if(id==='19.5'){
    buildShellMode(root,v);
  }else if(id==='19.6'){
    buildApertureRoom(root,v);
  }else if(id==='19.8'){
    buildTensileCanopy(root,v);
  }else if(id==='19.10'){
    buildFoldedCanopy(root,v);
  }else if(id==='19.21'){
    buildEarthworks(root,v);
  }else if(id==='19.22'){
    buildGeodesicDome(root,v);
  }else if(id==='19.28'){
    buildRelaxedGridshell(root,v);
  }else if(id==='19.34'){
    buildOrigami(root,v);
  }else if(id==='19.39'){
    buildSlopeFootprint(root,v);
  }else if(id==='19.41'){
    buildCableSag(root,v);
  }else if(id==='19.45'){
    buildPerspectiveSection(root,v);
  }else if(id==='19.46'){
    buildRuledCladding(root,v);
  }else if(id==='19.52'){
    buildTwistedTower(root,v);
  }else if(id==='19.56'){
    buildCourtyard(root,v);
  }else if(id==='19.58'){
    buildWarpedPanel(root,v);
  }else if(id==='cross.6'){
    buildOrbitalTransfer(root,v);
  }else if(id==='cross.9'){
    buildUrbanWind(root,v);
  }else if(id==='cross.11'){
    buildInstallation(root,v);
  }else if(id==='cross.13'){
    buildGeodesicRoute(root,v);
  }else if(id==='6.81'){
    buildStellarRotation(root,v);
  }else if(id==='12.53'){
    buildSagnacRing(root,v);
  }else if(id==='16.81'){
    buildRemoteCenter(root,v);
  }else if(id==='18.61'){
    buildCriticalSlope(root,v);
  }else if(id==='5.64'){
    buildAstigmaticFoci(root,v);
  }else if(id==='6.85'){
    buildLightEcho(root,v);
  }else if(id==='12.54'){
    buildTerrellOptical(root,v);
  }else if(id==='16.84'){
    buildOpticalApproach(root,v);
  }else if(id==='19.64'){
    buildHelicalStair(root,v);
  }else if(id==='19.66'){
    buildCeilingCavity(root,v);
  }else if(id==='5.67'){
    buildBesselRecovery(root,v);
  }else if(id==='6.88'){
    buildLaplacePlane(root,v);
  }else if(id==='ARC-BUILDER'){
    const mesh=pavilion(v),scale=1.25/Math.max(v[0],v[1]);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(mesh.vertices.flatMap(([x,y,z])=>[x*scale,(y-v[1]/2)*scale,z*scale]),3));
    geometry.setIndex(mesh.faces.flat());geometry.computeVertexNormals();
    const material=select(glow,color.cyan);material.side=T.DoubleSide;
    root.add(new T.Mesh(geometry,material));
    root.add(new T.LineSegments(new T.WireframeGeometry(geometry),new T.LineBasicMaterial({color:color.gold,transparent:true,opacity:.3})));
  }else if(id==='EAR-TERRAIN'){
    buildPlateTerrain(root,v);
  }else if(id==='EAR-DYNAMIC'){
    earth(root,v[4]+1,glow);
    root.userData.advance=(t:number)=>{root.rotation.y=t*.2;};
  }else if(id==='OCN-SIM'){
    const [period,depth]=v;
    const primary=waveProperties(period,depth),secondary=waveProperties(period*.79,depth);
    const geometry=new T.PlaneGeometry(2.55,1.85,64,38);
    geometry.rotateX(-Math.PI/2);
    const positions=geometry.getAttribute('position');
    const material=select(glow,color.cyan);material.side=T.DoubleSide;
    root.add(new T.Mesh(geometry,material));
    const buoy=sphere(root,[0,0,0],.065,color.gold,glow);
    root.userData.advance=(t:number)=>{
      const scale=primary.length*.8;
      for(let i=0;i<positions.count;i++)positions.setY(i,.15*waveElevation(positions.getX(i)*scale,positions.getZ(i)*scale,t,v,primary.k,secondary.k));
      positions.needsUpdate=true;geometry.computeVertexNormals();
      buoy.position.y=.06+positions.getY(Math.floor(positions.count/2));
    };
  }else if(id==='CHEM-ORBITAL'||/^CHEM-03[1-6]$/.test(id)){
    const fixed=Number(id.slice(-3))-31;
    const [index,threshold,rotation]=fixed>=0&&fixed<4?[fixed,...v]:v;
    const [n,l]=[[1,0],[2,0],[2,1],[3,2]][index];
    const points:number[]=[],colors:number[]=[],limit=n===1?4:n===2?12:21;
    const source:{x:number;y:number;z:number;value:number}[]=[];
    for(let iz=-15;iz<=15;iz++)for(let iy=-15;iy<=15;iy++)for(let ix=-15;ix<=15;ix++){
      const x=ix/15,y=iy/15,z=iz/15,r=Math.hypot(x,y,z);
      const angular=l===0?1:r===0?0:l===1?z/r:2*x*y/(r*r);
      if(r<=1.35)source.push({x,y,z,value:hydrogen(n,l,r*limit)*angular});
    }
    const peak=source.reduce((largest,p)=>Math.max(largest,Math.abs(p.value)),0);
    for(const p of source){
      const weight=Math.abs(p.value)/peak;
      if(weight<threshold||weight>threshold+.13)continue;
      points.push(p.x,p.y,p.z);
      const tint=new T.Color(p.value>0?color.cyan:color.violet);colors.push(tint.r,tint.g,tint.b);
    }
    const field=new T.BufferGeometry();field.setAttribute('position',new T.Float32BufferAttribute(points,3));field.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    root.add(new T.Points(field,new T.PointsMaterial({size:.032,vertexColors:true,transparent:true,opacity:glow?.74:.95})));
    root.rotation.y=rotation*Math.PI/180;
  }
  if(id==='CHEM-CRYSTAL'||/^CHEM-07[123]$/.test(id)||id==='CHEM-077'){
    const fixed=Number(id.slice(-3))-71,[kind,edge,rotation]=fixed>=0&&fixed<3?[fixed,...v]:v;
    const size=.67+.06*(edge-4);
    const coords=latticeCoordinates(kind).map(p=>p.map(x=>(x-.5)*size*2) as XYZ);
    for(const [i,p] of coords.entries()){
      sphere(root,p,i<8?.12:.17,i<8?color.cyan:color.violet,glow);
      if(i<8)for(let j=i+1;j<8;j++)if(latticeCoordinates(kind)[i].filter((x,k)=>x!==latticeCoordinates(kind)[j][k]).length===1)line(root,[p,coords[j]],color.white);
    }
    root.rotation.y=rotation*Math.PI/180;
  }
  if(id==='BIO-CELL'||id==='BIO-002'||id==='BIO-003'){
    const [type,selected,rotation,layer]=id==='BIO-CELL'?v:[id==='BIO-002'?1:2,1,...v];
    const shell=new T.Mesh(new T.SphereGeometry(1,48,28),new T.MeshPhysicalMaterial({color:color.jade,transparent:true,opacity:.14,side:T.DoubleSide,depthWrite:false,roughness:.32}));
    shell.scale.set(1,type===2?.49:.79,.63);
    if(layer!==2)root.add(shell);else{shell.geometry.dispose();shell.material.dispose();}
    if(layer!==1){
      const count=[6,5,4,4][type];
      const positions:XYZ[]=[[-.12,.10,0],[.49,.30,.16],[.35,-.33,-.21],[-.49,-.17,.21],[-.34,-.42,-.11],[.19,.44,.22]];
      for(let i=0;i<count;i++){
        const mesh=sphere(root,positions[i],i===0?(type===2?.23:.35):.16,[color.violet,color.jade,color.cyan,color.gold,color.red,color.white][i],glow);
        if(i===1||i===2)mesh.scale.set(1.6,.72,.78);
        if(i===(selected-1)%count)mesh.material.emissiveIntensity=.63;
      }
    }
    root.rotation.y=rotation*Math.PI/180;
  }
  if(id==='QTM-BLOCH'){
    const state=apply(single(v[0]*Math.PI/180,v[1]*Math.PI/180),{gate:'Ry',target:0,angle:-v[2]*Math.PI/180}),xyz=reduced(state,0).bloch as XYZ;
    for(let i=-4;i<=4;i++){const y=i/5;line(root,ring(Math.sqrt(1-y*y),y),color.cyan);}
    for(const axis of [[1,0,0],[0,1,0],[0,0,1]] as XYZ[])line(root,[axis.map(x=>-1.12*x) as XYZ,axis.map(x=>1.12*x) as XYZ],color.white);
    const target:XYZ=[xyz[0],xyz[2],xyz[1]];rod(root,[0,0,0],target,.024,color.violet,glow);sphere(root,target,.085,color.gold,glow);
  }
  if(id==='PHY-024'||id==='PHY-028'){
    const [radius,,rate]=v;
    const size=.25+.31*radius;
    const disk=new T.Mesh(new T.CylinderGeometry(size,size,.18,64),new T.MeshStandardMaterial({color:color.violet,metalness:.62,roughness:.24,emissive:color.violet,emissiveIntensity:glow?.16:0}));
    root.add(disk);
    const marker=sphere(disk,[size*.88,.11,0],.056,color.gold,glow);
    marker.name='Rotation marker';
    rod(root,[0,-.45,0],[0,.45,0],.026,color.cyan,glow);
    line(root,ring(size,.105),color.cyan);
    root.userData.advance=(time:number)=>{disk.rotation.y=-time*rate;};
  }
  if(id==='REL-035'||id==='REL-036'||id==='REL-049'){
    const [,probe,azimuth]=v;
    const signs=id==='REL-049'?[-1,1]:[1];
    const point=(r:number,t:number,sign:number):XYZ=>[.32*r*Math.cos(t),sign*.36*(id==='REL-049'?Math.acosh(r):2*Math.sqrt(r-1))-.28,.32*r*Math.sin(t)];
    for(const sign of signs){
      for(let i=0;i<16;i++)line(root,samples(96,u=>point(1+i*.24,u*TAU,sign)),i%2?color.cyan:color.violet);
      for(let i=0;i<28;i++)line(root,samples(64,u=>point(1+3.6*u,i*TAU/28,sign)),color.violet);
    }
    line(root,samples(96,u=>point(Math.min(probe,4.6),u*TAU,1)),color.gold);
    root.rotation.y=azimuth*Math.PI/180;
  }
  if(id==='OPT-021'||id==='OPT-022'){
    const [distance,focus,height]=v,negative=id==='OPT-022';
    const surfacePoints=samples(42,u=>{const rSize=.64;return [u*rSize,negative?.045+.23*u*u:.275-.2*u*u,0];}).map(([x,y])=>new T.Vector2(x,y));
    surfacePoints.push(new T.Vector2(.64,-surfacePoints.at(-1)!.y),...surfacePoints.slice().reverse().map(p=>new T.Vector2(p.x,-p.y)));
    const optic=new T.Mesh(new T.LatheGeometry(surfacePoints,72),new T.MeshPhysicalMaterial({color:0x77c9ff,transparent:true,opacity:.43,metalness:.12,roughness:.18,ior:1.47,clearcoat:1,iridescence:.48,side:T.DoubleSide,depthWrite:false}));
    optic.rotation.z=Math.PI/2;root.add(optic);
    const scale=.021,signed=negative?-focus:focus,origin=-distance*scale;
    for(let i=-3;i<=3;i++){
      const entry=i*.145,y=height*.075;
      const slope=(entry-y)/(-origin)-entry/(signed*scale);
      line(root,[[origin,y,0],[0,entry,0],[1.1,Math.max(-.95,Math.min(.95,entry+slope*1.1)),0]],i%2?color.violet:color.cyan);
    }
    sphere(root,[origin,height*.075,0],.06,color.gold,glow);
  }
  if(id==='2.2')molecule(root,v,glow);
  if(id==='6.1'){
    const a=[.387,.723,1,1.524,5.203,9.537,19.191,30.069];
    const period=[.241,.615,1,1.881,11.86,29.46,84.0,164.8];
    const planets=a.map((d,i)=>{
      const r=.22+1.07*Math.log(1+d)/Math.log(32);
      if(v[2])line(root,ring(r),i+1===v[1]?color.cyan:0x626298);
      return {r,period:period[i],object:sphere(root,[0,0,0],i+1===v[1]?.078:.043,i%2?color.gold:color.cyan,glow)};
    });
    sphere(root,[0,0,0],.1,color.gold,true);
    root.userData.advance=(t:number)=>planets.forEach(({r,object,period},i)=>{const a=t*v[0]*TAU/period+i;object.position.set(r*Math.cos(a),0,r*Math.sin(a));});
  }
  if(id==='7.1')earth(root,v[0],glow);
  if(id==='11.2'){
    const [a]=v;
    const edges:[XYZ,XYZ][]=[[[-.67,-.55,-.5],[0,.7,-.5]],[[0,.7,.42],[.67,-.55,.42]],[[.67,-.55,0],[-.67,-.55,0]]];
    edges.forEach(([a,b],i)=>rod(root,a,b,.08,[color.violet,color.cyan,color.gold][i],glow,'square'));root.rotation.y=a*Math.PI/180;
  }
  if(id==='14.1')cell(root,v,glow);
  if(id==='14.2'){
    const [n,pattern,angle]=v;
    const bases=[[0xddff81,0xf5a564,0xe384ff,0x55eab8],[0x55eab8,0xe384ff,0xddff81,0xf5a564],[0xddff81,0xddff81,0xf5a564,0xf5a564],[0xe384ff,0x55eab8,0xe384ff,0x55eab8]][pattern-1];
    const p=(s:number,i:number):XYZ=>[.47*Math.cos(s*TAU/10.5+i*Math.PI),.91-1.82*s/(n-1),.47*Math.sin(s*TAU/10.5+i*Math.PI)];
    [0,1].forEach(i=>{const path=new T.CatmullRomCurve3(samples(140,u=>p(u*(n-1),i)).map(a=>new T.Vector3(...a)));root.add(new T.Mesh(new T.TubeGeometry(path,130,.038,8,false),select(glow,i?color.violet:color.cyan)));});
    for(let i=0;i<n;i++){rod(root,p(i,0),p(i,1),.025,bases[i%4],glow);}
    root.rotation.y=angle*Math.PI/180;
  }
  if(id==='15.1'){
    const [theta,phi]=v.map(n=>n*Math.PI/180), r=.88;
    const mesh=new T.Mesh(new T.SphereGeometry(r,32,18),new T.MeshPhysicalMaterial({color:color.violet,transparent:true,opacity:.1,depthWrite:false}));root.add(mesh);
    for(let i=-2;i<=2;i++){const angle=i*Math.PI/6;line(root,ring(r*Math.cos(angle),r*Math.sin(angle)),color.violet);}
    for(let i=0;i<4;i++){const a=i*Math.PI/4;line(root,samples(95,u=>[r*Math.cos(a)*Math.sin(u*TAU),r*Math.cos(u*TAU),r*Math.sin(a)*Math.sin(u*TAU)]),color.cyan);}
    const tip:XYZ=[r*Math.sin(theta)*Math.cos(phi),r*Math.cos(theta),r*Math.sin(theta)*Math.sin(phi)];rod(root,[0,0,0],tip,.022,color.gold,glow);sphere(root,tip,.055,color.gold,glow);
  }
  if(id==='19.1'){
    const [span,height,p,divisions]=v;
    const size=Math.max(span,height*2,7);
    const surface=(u:number,v:number):XYZ=>[(u-.5)*2.2*span/size,2.2*height*Math.sin(u*Math.PI)**p*(.76+.24*Math.cos(v*TAU))/size-.55,(v-.5)*1.5];
    for(let i=0;i<=divisions;i++){line(root,samples(76,u=>surface(u,i/divisions)),color.gold);line(root,samples(62,v=>surface(i/divisions,v)),color.cyan);}
  }
  return root;
}
export function disposeScene(root:T.Object3D){
  root.traverse(object=>{
    if(object instanceof T.Mesh||object instanceof T.Line||object instanceof T.Points){object.geometry.dispose();
      for(const material of (Array.isArray(object.material)?object.material:[object.material])){material.userData.earthMap?.dispose();material.dispose();}
    }
  });
}







