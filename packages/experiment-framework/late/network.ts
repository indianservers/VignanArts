export type Sample=[number,number,number];
export type Activation='tanh'|'relu'|'sigmoid';
export type Layer={rows:number[][];bias:number[]};
export function rng(seed:number){
 let state=seed>>>0;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
}
export const sigmoid=(x:number)=>1/(1+Math.exp(-Math.max(-45,Math.min(45,x))));
export function dataset(kind:number,seed:number,count:number):Sample[]{
 const rand=rng(seed);
 return Array.from({length:count},(_,i)=>{
  const label=i%2,theta=rand()*Math.PI*2,r=kind===1?.15+rand()*.25+label*.37:rand();
  if(kind===1)return [r*Math.cos(theta),r*Math.sin(theta),label];
  if(kind===2){const phi=5.2*r+label*Math.PI;return [r*Math.cos(phi)+(rand()-.5)*.06,r*Math.sin(phi)+(rand()-.5)*.06,label];}
  const x=rand()*2-1,y=rand()*2-1;
  return [x,y,Number(kind===0?(x>0)!==(y>0):x+.6*y>.1)];
 });
}
export function initialize(sizes:number[],seed:number):Layer[]{
 const rand=rng(seed);
 return sizes.slice(1).map((width,i)=>{
  const scale=Math.sqrt(6/(width+sizes[i]));
  return {rows:Array.from({length:width},()=>Array.from({length:sizes[i]},()=>scale*(rand()*2-1))),bias:Array.from({length:width},()=>0)};
 });
}
const activation=(name:Activation,x:number)=>name==='tanh'?Math.tanh(x):name==='relu'?Math.max(0,x):sigmoid(x);
const derivative=(name:Activation,y:number)=>name==='tanh'?1-y*y:name==='relu'?Number(y>0):y*(1-y);
export function forward(layers:Layer[],input:number[],kind:Activation){
 const result=[input];
 for(const [i,layer] of layers.entries()){
  const previous=result.at(-1)!;
  result.push(layer.rows.map((row,j)=>{
   const z=row.reduce((sum,w,k)=>sum+w*previous[k],layer.bias[j]);
   return i===layers.length-1?sigmoid(z):activation(kind,z);
  }));
 }
 return result;
}
export function trainEpoch(layers:Layer[],samples:Sample[],kind:Activation,rate:number,batch:number){
 let maxGradient=0;
 for(let start=0;start<samples.length;start+=batch){
  const subset=samples.slice(start,start+batch);
  const gradients=layers.map(l=>({rows:l.rows.map(row=>row.map(()=>0)),bias:l.bias.map(()=>0)}));
  for(const [x,y,label] of subset){
   const activations=forward(layers,[x,y],kind);
   let delta=[activations.at(-1)![0]-label];
   for(let l=layers.length-1;l>=0;l--){
    const layer=layers[l],gradient=gradients[l],previous=activations[l];
    for(const [j,d] of delta.entries()){
     gradient.bias[j]+=d;
     previous.forEach((a,k)=>gradient.rows[j][k]+=d*a);
    }
    if(l>0)delta=previous.map((a,k)=>delta.reduce((total,d,j)=>total+d*layer.rows[j][k],0)*derivative(kind,a));
   }
  }
  for(const [i,l] of layers.entries()){
   const g=gradients[i],step=rate/subset.length;
   for(const [j,row] of l.rows.entries()){
    maxGradient=Math.max(maxGradient,Math.abs(g.bias[j]/subset.length));
    l.bias[j]-=step*g.bias[j];
    row.forEach((_,k)=>{row[k]-=step*g.rows[j][k];});
   }
  }
 }
 return maxGradient;
}
export function measure(layers:Layer[],samples:Sample[],kind:Activation){
 let loss=0,correct=0;const confusion=[0,0,0,0];
 for(const [x,y,label] of samples){
  const p=forward(layers,[x,y],kind).at(-1)![0],classified=Number(p>=.5);
  loss-=label?Math.log(Math.max(1e-12,p)):Math.log(Math.max(1e-12,1-p));
  correct+=Number(classified===label);confusion[2*label+classified]++;
 }
 return {loss:loss/samples.length,accuracy:correct/samples.length,confusion};
}
