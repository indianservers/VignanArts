import type { Point } from '../geometry-engine';

export const add = (a: Point,b: Point): Point => [a[0]+b[0],a[1]+b[1]];
export const subtract = (a: Point,b: Point): Point => [a[0]-b[0],a[1]-b[1]];
export const scale = ([x,y]: Point,k: number): Point => [x*k,y*k];
export const dot = (a: Point,b: Point) => a[0]*b[0]+a[1]*b[1];
export const magnitude = ([x,y]: Point) => Math.hypot(x,y);
export function unit(a: Point): Point {
  const length=magnitude(a);
  return length>0?scale(a,1/length):[0,0];
}

export function collision(a: Point,b: Point,m1: number,m2: number,normal: Point,restitution: number) {
  const n=unit(normal);
  const closing=dot(subtract(a,b),n);
  const impulse=closing>0?(1+restitution)*closing/(1/m1+1/m2):0;
  return { a:subtract(a,scale(n,impulse/m1)),b:add(b,scale(n,impulse/m2)),impulse };
}

export function verlet(position: Point,velocity: Point,acceleration: (p: Point)=>Point,dt: number) {
  const initial=acceleration(position);
  const next=add(add(position,scale(velocity,dt)),scale(initial,dt*dt/2));
  return { position:next,velocity:add(velocity,scale(add(initial,acceleration(next)),dt/2)) };
}

export function bisect(fn: (x: number)=>number,low: number,high: number,tolerance=1e-9) {
  let left=fn(low),right=fn(high);
  if(!Number.isFinite(left)||!Number.isFinite(right)||left*right>0)return null;
  if(left===0)return low;
  if(right===0)return high;
  for(let i=0;i<100&&high-low>tolerance;i++){
    const middle=(low+high)/2,value=fn(middle);
    if(!Number.isFinite(value))return null;
    if(value===0)return middle;
    if(left*value>0){low=middle;left=value;}
    else high=middle;
  }
  return (low+high)/2;
}

export function pointField(at: Point,sources: {position:Point;strength:number}[],softening: number) {
  let field: Point=[0,0],potential=0;
  for(const source of sources){
    const offset=subtract(at,source.position);
    const distance=Math.sqrt(dot(offset,offset)+softening**2);
    if(distance===0)continue;
    field=add(field,scale(offset,source.strength/distance**3));
    potential+=source.strength/distance;
  }
  return {field,potential};
}

export const gamma = (beta:number) => 1/Math.sqrt((1-beta)*(1+beta));
export function boost(x:number,t:number,beta:number): Point {
  const g=gamma(beta);
  return [g*(x-beta*t),g*(t-beta*x)];
}
export const interval = (x:number,t:number) => t*t-x*x;
export const addVelocity = (u:number,v:number) => (u+v)/(1+u*v);
export const properTime = (t:number,beta:number) => t/gamma(beta);
export const schwarzschild = (solarMass:number) => 2*6.67430e-11*1.98847e30*solarMass/299792458**2;
export const stationaryClock = (radiusOverRs:number) => Math.sqrt(1-1/radiusOverRs);
export function pointLens(source:number,einstein:number): Point {
  const root=Math.hypot(source,2*einstein);
  return source>=0?[(source+root)/2,-2*einstein**2/(source+root)]:[2*einstein**2/(root-source),(source-root)/2];
}

export function raySegment(origin: Point,direction: Point,start: Point,end: Point) {
  const edge=subtract(end,start),offset=subtract(start,origin);
  const cross=(a:Point,b:Point)=>a[0]*b[1]-a[1]*b[0];
  const denominator=cross(direction,edge);
  if(Math.abs(denominator)<1e-10)return null;
  const distance=cross(offset,edge)/denominator,fraction=cross(offset,direction)/denominator;
  return distance>1e-8&&fraction>=0&&fraction<=1?add(origin,scale(direction,distance)):null;
}

export function reflect(direction: Point,normal: Point): Point {
  const n=unit(normal),d=unit(direction);
  return subtract(d,scale(n,2*dot(d,n)));
}
export function transmit(direction: Point,normal: Point,n1:number,n2:number): Point|null {
  const d=unit(direction);
  let n=unit(normal);
  if(dot(d,n)>0)n=scale(n,-1);
  const eta=n1/n2, cos=-dot(d,n);
  const discriminant=1-eta*eta*(1-cos*cos);
  return discriminant>=-1e-12?unit(add(scale(d,eta),scale(n,eta*cos-Math.sqrt(Math.max(0,discriminant))))):null;
}
export const sinc=(x:number)=>Math.abs(x)<1e-8?1:Math.sin(x)/x;
export const malus=(angle:number)=>Math.cos(angle)**2;
