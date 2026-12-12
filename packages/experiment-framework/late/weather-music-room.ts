import type {Point} from '../combined/tools';

export const roomModes = [
 {label:'Length (1,0,0)', order:[1,0,0]},
 {label:'Width (0,1,0)', order:[0,1,0]},
 {label:'Height (0,0,1)', order:[0,0,1]},
 {label:'Length harmonic (2,0,0)', order:[2,0,0]},
 {label:'Length + width (1,1,0)', order:[1,1,0]},
 {label:'Oblique (1,1,1)', order:[1,1,1]},
] as const;

export function roomModeFrequency(length:number,width:number,height:number,mode:number){
 const [nx,ny,nz]=roomModes[mode].order;
 return 343/2*Math.hypot(nx/length,ny/width,nz/height);
}

export function roomModePressure(mode:number,x:number,y:number,z:number){
 const [nx,ny,nz]=roomModes[mode].order;
 return Math.cos(Math.PI*nx*x)*Math.cos(Math.PI*ny*y)*Math.cos(Math.PI*nz*z);
}

export const roomProbe = {y:.29,z:.31} as const;

export function earlyReflections(length:number,width:number,listenerFraction:number,reflection:number,sourceFraction:number){
 const source:Point=[.23*length,sourceFraction*width], listener:Point=[listenerFraction*length,.68*width];
 const paths=[
  {label:'Direct',image:source, bounce:null, index:0},
  ...[
   {label:'Left wall',axis:0,wall:0},
   {label:'Right wall',axis:0,wall:length},
   {label:'Near wall',axis:1,wall:0},
   {label:'Far wall',axis:1,wall:width},
  ].map(({label,axis,wall},i)=>{
   const image:Point=[...source];
   image[axis]=2*wall-image[axis];
   const fraction=(wall-listener[axis])/(image[axis]-listener[axis]);
   const bounce:Point=[listener[0]+fraction*(image[0]-listener[0]),listener[1]+fraction*(image[1]-listener[1])];
   return {label,image,bounce,index:i+1};
  }),
 ].map(path=>{
  const distance=Math.hypot(path.image[0]-listener[0],path.image[1]-listener[1]);
  // Display and audition use a finite near-source pressure reference.
  return {...path, distance,seconds:distance/343,gain:(path.bounce?reflection:1)/Math.max(.1,distance)};
 });
 return {source,listener,paths};
}
