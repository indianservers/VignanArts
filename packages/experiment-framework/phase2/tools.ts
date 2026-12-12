import { curve, type Point } from '../../geometry-engine';
import type { Frame, Model, Parameter } from '../models';
export type { Model, Frame, Point };
export const cyan='#50ddfa', violet='#a481ff', pink='#f277ec', gold='#ffd173', white='#e2e8ff', green='#66f0a4';
export const rad=Math.PI/180;
export const P=(label:string,min:number,max:number,step:number,value:number,unit=''): Parameter=>({label,min,max,step,value,unit});
export const L=(points:Point[],color=cyan,width=2)=>({points,color,width});
export const D=(x:number,y:number,radius=6,color=gold,label?:string)=>({point:[x,y] as Point,radius,color,label});
export const M=(label:string,value:number,unit=''): [string,string]=>[label,Intl.NumberFormat('en',{maximumSignificantDigits:6,notation:Math.abs(value)>=1e5||(Math.abs(value)>0&&Math.abs(value)<1e-3)?'scientific':'standard'}).format(value)+(unit?' '+unit:'')];
export const S=(label:string,max:number,fn:(x:number)=>number,min=0)=>({label,points:curve(96,u=>{const x=min+(max-min)*u;return [x,fn(x)];})});
export const model=(parameters:Parameter[],formula:string,explanation:string,frame:Model['frame']):Model=>({parameters,formula,explanation,frame});
export function plot(points:Point[],color=cyan){
  const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(0,...ys),y1=Math.max(0,...ys);
  const project=([x,y]:Point):Point=>[-.8+1.6*(x-x0)/Math.max(1e-12,x1-x0),-.7+1.4*(y-y0)/Math.max(1e-12,y1-y0)];
  const zero=project([x0,0])[1];
  return {line:L(points.map(project),color,2.4),axes:[L([[-.8,-.73],[-.8,.73]],white,1),L([[-.85,zero],[.85,zero]],white,1)],project};
}
export function graph(series: {label:string;points:Point[]},selected:Point,metrics:Frame['metrics']):Frame{
  const p=plot(series.points);
  return {lines:[...p.axes,p.line],dots:[D(...p.project(selected))],metrics,data:[series]};
}
export function arrow(a:Point,b:Point,color=gold){
  const angle=Math.atan2(b[1]-a[1],b[0]-a[0]),s=.075;
  return [L([a,b],color),L([[b[0]-s*Math.cos(angle-.5),b[1]-s*Math.sin(angle-.5)],b,[b[0]-s*Math.cos(angle+.5),b[1]-s*Math.sin(angle+.5)]],color)];
}
