export const encounterScale = {
 earthRadius: .29,
 entryZ: -1.28,
 entrySpread: .25
};

export function encounterSpread(z: number, sigma: number) {
 const u = (z - encounterScale.entryZ) / -encounterScale.entryZ;
 return sigma * (encounterScale.entrySpread + (1 - encounterScale.entrySpread) * u);
}

// Integrate the shifted density over the target disk with the polar Jacobian.
export function diskIntersectionProbability(offset: number, sigma: number) {
 const rings = 24, sectors = 40;
 let integral = 0;
 for (let ring = 0; ring < rings; ring++) {
  const r = (ring + .5) / rings;
  for (let sector = 0; sector < sectors; sector++) {
   const angle = 2 * Math.PI * (sector + .5) / sectors;
   const distanceSquared = r * r + offset * offset - 2 * r * offset * Math.cos(angle);
   integral += r * Math.exp(-distanceSquared / (2 * sigma ** 2));
  }
 }
 return Math.min(1, integral / (rings * sectors * sigma ** 2));
}

export function debrisRunout(drop: number, slope: number, frictionAngle: number) {
 const gravity = 9.80665;
 const downhill = drop / Math.tan(slope);
 const inclineLength = drop / Math.sin(slope);
 const friction = Math.tan(frictionAngle);
 const acceleration = gravity * (Math.sin(slope) - friction * Math.cos(slope));
 const mobilized = acceleration > 1e-9;
 const speedAtToe = mobilized ? Math.sqrt(2 * acceleration * inclineLength) : 0;
 const apronLength = speedAtToe ** 2 / (2 * gravity * friction);
 const toeTime = mobilized ? speedAtToe / acceleration : 0;
 const stopTime = toeTime + speedAtToe / (gravity * friction);
 return {
  mobilized, downhill, apronLength, speedAtToe, stopTime,
  position(seconds: number) {
   const time = Math.min(stopTime, Math.max(0, seconds));
   if (time <= toeTime) {
    const distance = .5 * acceleration * time ** 2;
    return {x: distance * Math.cos(slope), y: drop - distance * Math.sin(slope), speed: Math.max(0, acceleration * time)};
   }
   const onApron = time - toeTime;
   return {x: downhill + speedAtToe * onApron - .5 * gravity * friction * onApron ** 2,
    y: 0, speed: Math.max(0, speedAtToe - gravity * friction * onApron)};
  },
  kineticAt(x: number) {
   const height = Math.max(0, drop - x * Math.tan(slope));
   return Math.max(0, gravity * (drop - height - friction * x));
  }
 };
}
