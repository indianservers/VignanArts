export const tornadoDuration=30;

export function rankineVelocity(radius:number,coreRadius:number,peak:number){
 return peak*(radius<=coreRadius?radius/coreRadius:coreRadius/radius);
}

/** Normalized Three.js coordinates. radius and coreRadius are meters. direction is +1 for CCW from above. */
export function tornadoParticle(radius:number,coreRadius:number,peak:number,seconds:number,phase:number,direction:number,height=0):[number,number,number]{
 const angle=phase+direction*seconds*(radius>0?rankineVelocity(radius,coreRadius,peak)/radius:peak/coreRadius);
 return [radius*Math.cos(angle)/600,height,-radius*Math.sin(angle)/600];
}
