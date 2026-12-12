import type {Point} from './tools';

type Panel={start:Point;mid:Point;tangent:Point;normal:Point;length:number};
const dot=(a:Point,b:Point)=>a[0]*b[0]+a[1]*b[1];
function velocity(point:Point,panel:Panel):Point{
 const offset:Point=[point[0]-panel.start[0],point[1]-panel.start[1]],x=dot(offset,panel.tangent),y=dot(offset,panel.normal),far=x-panel.length;
 const u=Math.log((x*x+y*y)/(far*far+y*y))/(4*Math.PI);
 const v=(Math.atan2(y,far)-Math.atan2(y,x))/(2*Math.PI);
 return [u*panel.tangent[0]+v*panel.normal[0],u*panel.tangent[1]+v*panel.normal[1]];
}
function solve(rows:number[][]){
 const n=rows.length;
 for(let col=0;col<n;col++){
  let best=col;
  for(let i=col+1;i<n;i++)if(Math.abs(rows[i][col])>Math.abs(rows[best][col]))best=i;
  [rows[col],rows[best]]=[rows[best],rows[col]];
  const pivot=rows[col][col];
  if(Math.abs(pivot)<1e-12)throw Error('Degenerate panel system');
  for(let j=col;j<=n;j++)rows[col][j]/=pivot;
  for(let i=0;i<n;i++)if(i!==col){
   const factor=rows[i][col];for(let j=col;j<=n;j++)rows[i][j]-=factor*rows[col][j];
  }
 }
 return rows.map(row=>row[n]);
}
export function ellipsePanels(aspect:number,incidence:number,n:number){
 const points=Array.from({length:n+1},(_,i):Point=>[Math.cos(-2*Math.PI*i/n),aspect*Math.sin(-2*Math.PI*i/n)]);
 const panels=points.slice(0,n).map((start,i):Panel=>{
  const end=points[i+1],dx=end[0]-start[0],dy=end[1]-start[1],length=Math.hypot(dx,dy);
  return {start,mid:[(start[0]+end[0])/2,(start[1]+end[1])/2],length,tangent:[dx/length,dy/length],normal:[-dy/length,dx/length]};
 });
 const flow:Point=[Math.cos(incidence),Math.sin(incidence)];
 const influence=panels.map(({mid,normal},i)=>panels.map((panel,j):Point=>i===j?[.5*normal[0],.5*normal[1]]:velocity(mid,panel)));
 const quantities=solve(influence.map((row,i)=>row.map(vector=>dot(vector,panels[i].normal)).concat(-dot(flow,panels[i].normal))));
 const surface=influence.map((row,i)=>{
  const u=row.reduce<Point>((total,v,j)=>[total[0]+quantities[j]*v[0],total[1]+quantities[j]*v[1]],flow);
  const tangent=dot(u,panels[i].tangent),normal=dot(u,panels[i].normal);
  return {position:panels[i].mid,normal,cp:1-tangent*tangent};
 });
 return {points,surface,residual:Math.max(...surface.map(p=>Math.abs(p.normal))),netSource:quantities.reduce((sum,q,i)=>sum+q*panels[i].length,0)};
}
