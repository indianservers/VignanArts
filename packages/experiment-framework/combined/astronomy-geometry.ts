const kilometersPerSecondToKiloparsecsPerGigayear=1.022712;
const orbitRadius=24;

export function encounterPosition(along:number,time:number){
 return (along+time*.045+1)%2-1;
}

export function streamKinematics(speed:number,time:number){
 const rotation=(radius:number)=>speed*kilometersPerSecondToKiloparsecsPerGigayear/radius;
 const omega=rotation(orbitRadius);
 return {omega,drift:(offset:number)=>time*(rotation(orbitRadius+offset)-omega)};
}

export function streamStars(offset:number,speed:number,time:number){
 const {drift}=streamKinematics(speed,time);
 return [-1,1].flatMap((sign,arm)=>Array.from({length:68},(_,i)=>{
  const fraction=(i+.5)/68;
  const delta=sign*offset*(.72+.28*Math.sin(i*2.39996));
  return {radius:orbitRadius+delta*Math.min(1,4*fraction),angle:drift(delta)*fraction,
   height:.12*Math.sqrt(fraction)*Math.sin(i*4.173),arm,index:i};
 }));
}

export function sedovRadius(age:number,energy:number,density:number){
 return 1.15*(energy*1e44*(age*31557600)**2/(1.4*1.6735575e-21*density))**.2;
}

export function voidChord(slice:number){
 return Math.sqrt(Math.max(0,1-slice*slice));
}
