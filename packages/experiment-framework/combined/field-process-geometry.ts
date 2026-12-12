const rad=Math.PI/180;
export const radarMaxRange=280;
export const radarBeamWidth=.95;
export const canopyPlotRadius=20;
export const dryLapseRate=9.8;

export function radarBeamHeight(range:number,elevation:number,radiusFactor:number,siteHeight:number) {
 const effectiveRadius=6371*radiusFactor;
 const delta=range**2+2*effectiveRadius*range*Math.sin(elevation*rad);
 return siteHeight+delta/(Math.sqrt(effectiveRadius**2+delta)+effectiveRadius);
}

export function dryParcelState(height:number,lapse:number,startingExcess:number) {
 const environment=293.15-lapse*height,parcel=293.15+startingExcess-dryLapseRate*height;
 return {environment,parcel,buoyancy:9.80665*(parcel-environment)/environment};
}

export function canopyYear(year:number,time:number) {
 return Math.min(28,year+.8*time);
}

export function gapRadius(initial:number,closure:number,years:number) {
 return initial*Math.exp(-closure*years);
}

export function canopyLight(distance:number,initial:number,closure:number,years:number) {
 const gap=gapRadius(initial,closure,years);
 const opening=Math.max(0,1-(distance/(gap+1.6))**2);
 return .075+.88*(1-Math.exp(-gap/5))*opening;
}

export function seedlingHeights(distance:number,initial:number,closure:number,years:number):[number,number] {
 let sun=.26,shade=.26;
 const n=Math.max(1,Math.ceil(years*2)),dt=years/n;
 for(let i=0;i<n;i++){
  const light=canopyLight(distance,initial,closure,(i+.5)*dt);
  const density=Math.max(0,1-(sun+shade)/11);
  sun+=dt*density*1.55*Math.max(0,light-.20);
  shade+=dt*density*.47*light/(light+.16);
 }
 return [sun,shade];
}

export function radialTail(radius:number,mean:number,kernel:number) {
 if(kernel===0) {
  const z=2*radius/mean;
  return (1+z)*Math.exp(-z);
 }
 const sigma=mean*Math.sqrt(2/Math.PI);
 return Math.exp(-.5*(radius/sigma)**2);
}

export function radialSample(mean:number,kernel:number,a:number,b:number) {
 return kernel===0?-mean*.5*Math.log(a*b):mean*Math.sqrt(-4*Math.log(a)/Math.PI);
}
