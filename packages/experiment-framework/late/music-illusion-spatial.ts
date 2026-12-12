export type VisionPoint=[number,number,number];

export const parallaxLandmarks=[
 {name:'Near post',point:[-.78,-.39,2.6] as VisionPoint,color:'#ffcc7a'},
 {name:'Middle arch',point:[.35,-.39,4.5] as VisionPoint,color:'#74dcf1'},
 {name:'Distant marker',point:[.77,-.39,7.6] as VisionPoint,color:'#b393fa'}
];

export function viewAngle(eye:number,x:number,z:number){
 return Math.atan2(x-eye,z);
}

export const perspectiveEyeHeight=.82;

export function forcedPerspective(depth:number,farHeight:number,eye:number){
 const near={x:-.63,z:2,height:.76};
 const far={x:depth*.235,z:depth,height:farHeight};
 const image=(object:typeof near)=>({
  x:(object.x-eye)/object.z,bottom:-perspectiveEyeHeight/object.z,height:object.height/object.z
 });
 return {near,far,nearImage:image(near),farImage:image(far),matchedHeight:near.height*depth/near.z};
}

const corners=[[-.66,.20],[0,.62],[.66,.20],[0,-.22],[-.66,.20]];
const sqrt2=Math.sqrt(2),sqrt6=Math.sqrt(6);
export function staircaseNodes(count:number){
 return Array.from({length:4*count+1},(_,i):VisionPoint=>{
  const side=Math.min(3,Math.floor(i/count));
  const u=i/count-side;
  const x=corners[side][0]+u*(corners[side+1][0]-corners[side][0]);
  const y=corners[side][1]+u*(corners[side+1][1]-corners[side][1]);
  const rise=-.42+.84*i/(4*count);
  const sum=2*rise-y*sqrt6;
  return [(sum+x*sqrt2)/2,rise,(sum-x*sqrt2)/2];
 });
}

export function staircaseProject([x,y,z]:VisionPoint,turn:number):[number,number]{
 const a=turn*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 const rx=c*x+s*z,rz=-s*x+c*z;
 return [(rx-rz)/sqrt2,(2*y-rx-rz)/sqrt6];
}
