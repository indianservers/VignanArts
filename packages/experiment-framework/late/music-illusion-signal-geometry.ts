import type {Point} from '../combined/tools';

const soundSpeed=343;

/** Spherical-head horizontal, far-field ray geometry with antipodal ears. */
export function interauralGeometry(azimuthDegrees:number, radius:number){
 const azimuth=azimuthDegrees*Math.PI/180;
 const theta=Math.abs(azimuth);
 const side=azimuth<0?-1:1;
 const direction:Point=[Math.sin(azimuth),Math.cos(azimuth)];
 const near:Point=[side*radius,0],far:Point=[-side*radius,0];
 const tangent:Point=[-side*radius*Math.cos(theta),radius*Math.sin(theta)];
 const arc=(u:number):Point=>[-side*radius*Math.cos(theta*(1-u)),radius*Math.sin(theta*(1-u))];
 const rayStart=(p:Point,plane:number):Point=>{
  const distance=plane-p[0]*direction[0]-p[1]*direction[1];
  return [p[0]+distance*direction[0],p[1]+distance*direction[1]];
 };
 const delay=side*radius*(theta+Math.sin(theta))/soundSpeed;
 return {direction,near,far,tangent,arc,rayStart,delay};
}
