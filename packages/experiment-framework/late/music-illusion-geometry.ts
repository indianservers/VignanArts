import type {Point} from '../../geometry-engine';

export type ScenePoint=[number,number,number];

/** Camera at the origin, looking toward +z. The skew preserves the complete pinhole image of the room. */
export function amesGeometry(skew:number,height:number){
 const backDepth=5.6;
 const face=(left:number,right:number,span:number,bottom:number,top:number):ScenePoint[]=>[
  [-span*left,bottom*left,left],[span*right,bottom*right,right],
  [span*right,top*right,right],[-span*left,top*left,left]
 ];
 const left=backDepth*(1-skew),right=backDepth*(1+skew),frontDepth=2.7;
 return {
  near:face(frontDepth,frontDepth,.89,-.33*backDepth/frontDepth,.30*backDepth/frontDepth),
  back:face(left,right,.43,-.33,.30),
  figures:[left,right].map((depth,i)=>({base:[(i===0?-.32:.32)*depth,-.33*depth,depth] as ScenePoint,height}))
 };
}
export const pinhole=([x,y,z]:ScenePoint):Point=>[x/z,y/z];

/** Two silhouettes share x. Their average and difference recover a shared 3D rim. */
export function ambiguousCylinderRim(exponent:number,count=96):ScenePoint[]{
 return Array.from({length:count+1},(_,i)=>{
  const t=i*2*Math.PI/count;
  const x=Math.cos(t),a=Math.sin(t);
  const b=Math.sign(a)*Math.max(0,1-Math.abs(x)**exponent)**(1/exponent);
  return [x,(a-b)/Math.SQRT2,(a+b)/Math.SQRT2];
 });
}
