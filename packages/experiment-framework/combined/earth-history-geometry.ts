export const criticalRayleigh = 1708;
export const historyLength = 90;
export const valleyLength = 5.1;
const pi = Math.PI;

export function rollStrength(logRayleigh: number) {
 return Math.min(1,Math.sqrt(Math.max(0,Math.log10(10**logRayleigh/criticalRayleigh)))*.72);
}

export function rollVelocity(u:number,v:number,cells:number,strength:number):[number,number]{
 const i=Math.min(cells-1,Math.max(0,Math.floor(u*cells))), local=u*cells-i;
 const sign=i%2===0?1:-1;
 return [
  sign*strength*Math.sin(pi*local)*Math.cos(pi*v)/cells,
  -sign*strength*Math.cos(pi*local)*Math.sin(pi*v)
 ];
}

export function rollParcel(u:number,v:number,elapsed:number,cells:number,strength:number):[number,number]{
 const steps=Math.max(1,Math.ceil(elapsed*12)), dt=elapsed/steps;
 for(let i=0;i<steps;i++){
  const [x0,y0]=rollVelocity(u,v,cells,strength);
  const [x1,y1]=rollVelocity(u+.5*dt*x0,v+.5*dt*y0,cells,strength);
  u=Math.max(0,Math.min(1,u+dt*x1));
  v=Math.max(0,Math.min(1,v+dt*y1));
 }
 return [u,v];
}

const glacierStart=4.6, restPosition=2.95, glacierEnd=.72;
const restStart=30;

export function glacierFront(year:number,initialHold:number,midPause:number){
 if(year<=initialHold)return glacierStart;
 if(year<restStart)return glacierStart+(restPosition-glacierStart)*(year-initialHold)/(restStart-initialHold);
 if(year<=restStart+midPause)return restPosition;
 return restPosition+(glacierEnd-restPosition)*Math.min(1,(year-restStart-midPause)/(historyLength-restStart-midPause));
}

export function glacierYear(year:number,elapsed:number) {
 return Math.min(historyLength,year+elapsed*1.75);
}

export function moraineProfile(year:number,initialHold:number,midPause:number,sediment:number){
 const points=Array.from({length:81},(_,i)=>[valleyLength*i/80,0] as [number,number]);
 const steps=Math.max(1,Math.ceil(year*2)),dt=year/steps;
 for(let i=0;i<steps;i++){
  const at=glacierFront((i+.5)*dt,initialHold,midPause);
  for(const entry of points)entry[1]+=sediment*dt*Math.exp(-.5*((entry[0]-at)/.097)**2);
 }
 return points;
}

export function ageRatios(ageGa:number):[number,number]{
 return [Math.expm1(Math.LN2*ageGa/.7038),Math.expm1(Math.LN2*ageGa/4.468)];
}

export function floodedDays(mean:number,amplitude:number,surface:number) {
 if(amplitude<=0)return mean>surface?365:0;
 const threshold=(surface-mean)/amplitude;
 return 365*Math.acos(Math.min(1,Math.max(-1,threshold)))/pi;
}

export const wetlandFloor = -.12;
export function wetlandDay(chosenDay:number,time:number) {
 return (chosenDay-1+time*16)%365+1;
}
export function wetlandStage(day:number,mean:number,amplitude:number) {
 return mean+amplitude*Math.cos(2*pi*(day-100)/365);
}
export function wetlandProfile(shelf:number):[number,number][] {
 return [[-.76,.69],[-.52,shelf],[.04,shelf],[.25,wetlandFloor],[.56,wetlandFloor],[.75,.69]];
}

export const volcanoForms = [
 {shape:'Shield',radius:8,height:.85,exponent:1.9},
 {shape:'Composite',radius:4,height:1.8,exponent:1.45},
 {shape:'Cinder cone',radius:1.25,height:.62,exponent:1.05},
 {shape:'Lava dome',radius:.65,height:.4,exponent:.58}
];

export function volcanoGeometry(kind:number,multiplier:number){
 const form=volcanoForms[kind], height=form.height*multiplier;
 return {...form,height,elevation:(radius:number)=>height*Math.max(0,1-radius/form.radius)**form.exponent};
}

export function glacierValleyGeometry(progress:number,width:number){
 const fraction=progress/100;
 const before=(x:number)=>.85*Math.abs(x);
 const current=(x:number)=>{
  const initial=before(x), glacial=-.20+.94*(Math.abs(x)/width)**2.3;
  return initial+(Math.min(initial,glacial)-initial)*fraction;
 };
 return {fraction,before,current};
}
