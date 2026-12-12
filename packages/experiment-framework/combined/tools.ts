import { model,P,M,S,graph,type Model } from '../phase2/tools';
export * from '../phase2/tools';
export const slug=(s:string)=>s.normalize('NFKD').replace(/\p{M}|[’']/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export type Bank=Record<string,Model>;
export function lab(bank:Bank,name:string,item:Model){bank[slug(name)]=item;}
export const select=(label:string,choices:string[],value=0)=>({...P(label,0,choices.length-1,1,value),choices});
export function response(parameters:Model['parameters'],formula:string,explanation:string,xUnit:string,yLabel:string,yUnit:string,calculate:(v:number[],x:number)=>number){
 const input=parameters[0];
 return model(parameters,formula,explanation,(values)=>{
   const at=(x:number)=>calculate(values,x),y=at(values[0]);
   const data=S(yLabel+' ('+yUnit+') vs '+input.label+' ('+xUnit+')',input.max,at,input.min);
   return graph(data,[values[0],y],[M(input.label,values[0],xUnit),M(yLabel,y,yUnit)]);
 });
}
export function fixedStep<T>(initial:T,seconds:number,step:number,advance:(state:T,dt:number)=>T){
 let current=initial;
 const n=Math.max(1,Math.ceil(seconds/step)),dt=seconds/n;
 for(let i=0;i<n;i++)current=advance(current,dt);
 return current;
}
export const lerp=(x:number,y:number,u:number)=>x+(y-x)*u;
export type XYZ=[number,number,number];
export type MeshData={vertices:XYZ[];faces:[number,number,number][]};
export function surface(columns:number,rows:number,point:(u:number,v:number)=>XYZ):MeshData{
 const vertices=Array.from({length:(columns+1)*(rows+1)},(_,i)=>point((i%(columns+1))/columns,Math.floor(i/(columns+1))/rows));
 const faces:MeshData['faces']=[];
 for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){const a=j*(columns+1)+i,b=a+columns+1;faces.push([a,b,a+1],[a+1,b,b+1]);}
 return {vertices,faces};
}
export function obj(mesh:MeshData){
 return '# AIMER educational surface\n'+mesh.vertices.map(v=>'v '+v.join(' ')).concat(mesh.faces.map(f=>'f '+f.map(i=>i+1).join(' '))).join('\n')+'\n';
}
