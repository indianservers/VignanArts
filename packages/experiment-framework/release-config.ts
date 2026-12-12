import type {Parameter} from './models';
export type Pair=[number,number];
export type Layer={id:string;values:number[];points:Pair[];opacity:number;rotation:number;scale:number;caption:string;keys:{parameter:number;end:number}[]};
export type Scene={version:1;layers:Layer[];duration:number;art:boolean;blend:'source-over'|'screen'|'lighter';zoom:number};
const number=(v:unknown,min:number,max:number):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
export function transferValues(parameters:Parameter[],inputs:readonly Pair[]){
 const values=parameters.map(p=>p.value);
 for(const [index,value] of inputs){
  const p=parameters[index];
  if(p&&number(value,p.min,p.max)){
   const steps=Math.floor((p.max-p.min)/p.step+1e-8);
   values[index]=Number((p.min+Math.min(steps,Math.round((value-p.min)/p.step))*p.step).toFixed(9));
  }
 }
 return values;
}
export function decodeScene(raw:string,validIds:readonly string[]):Scene|null{
 if(raw.length>48000)return null;
 try{
  const s=JSON.parse(raw) as Scene;
  if(s?.version!==1||!Array.isArray(s.layers)||!number(s.duration,2,20)||typeof s.art!=='boolean'||!number(s.zoom,.5,2)||!['source-over','screen','lighter'].includes(s.blend)||!number(s.layers.length,1,4))return null;
  for(const l of s.layers){
   if(!l||!validIds.includes(l.id)||!number(l.opacity,.1,1)||!number(l.rotation,-180,180)||!number(l.scale,.25,2)||typeof l.caption!=='string'||l.caption.length>100)return null;
   if(!Array.isArray(l.values)||l.values.length>24||!l.values.every(v=>number(v,-1e15,1e15)))return null;
   if(!Array.isArray(l.points)||l.points.length>4||!l.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(v=>number(v,0,1))))return null;
   if(!Array.isArray(l.keys)||l.keys.length>24||!l.keys.every(k=>k&&Number.isInteger(k.parameter)&&number(k.parameter,0,23)&&number(k.end,-1e15,1e15)))return null;
  }
  return s;
 }catch{return null;}
}
export function atTime(layer:Layer,parameters:Parameter[],fraction:number){
 return parameters.map((p,i)=>{
  const begin=number(layer.values[i],p.min,p.max)?layer.values[i]:p.value;
  const end=layer.keys.find(k=>k.parameter===i)?.end;
  if(!number(end,p.min,p.max))return begin;
  return p.choices?(fraction<1?begin:end):begin+(end-begin)*fraction;
 });
}
