export const hubbleConstant = 70;
export const hubbleDistance = 299792.458 / hubbleConstant;

export function expansionRate(redshift: number, matter = .3) {
 return Math.sqrt(matter * (1 + redshift) ** 3 + 1 - matter);
}

export function comovingDistance(redshift: number, matter = .3) {
 const segments = 96;
 const step = redshift / segments;
 let sum = 1 + 1 / expansionRate(redshift, matter);
 for (let i = 1; i < segments; i++) {
  sum += (i % 2 ? 4 : 2) / expansionRate(i * step, matter);
 }
 return hubbleDistance * step * sum / 3;
}

export function angularDiameterDistance(redshift: number, matter = .3) {
 return comovingDistance(redshift, matter) / (1 + redshift);
}

export function luminosityDistance(redshift: number, matter = .3) {
 return comovingDistance(redshift, matter) * (1 + redshift);
}
