export function projectile(speed: number, angle: number, gravity: number) {
  const horizontal = speed * Math.cos(angle), vertical = speed * Math.sin(angle);
  const duration = 2 * vertical / gravity;
  return { duration, range: horizontal * duration, height: vertical ** 2 / (2 * gravity), at: (t: number) => [horizontal * t, vertical * t - gravity * t ** 2 / 2] as const };
}
export function refract(angle:number, initial:number, next:number) {
  const sine=initial*Math.sin(angle)/next;
  return Math.abs(sine)>1? null : Math.asin(sine);
}
export const lorentz = (beta:number) => 1/Math.sqrt(1-beta*beta);
export const pointLoad = (x:number, span:number, force:number, rigidity:number) => {
  const a=Math.min(x,span-x);
  return force*a*(3*span*span-4*a*a)/(48*rigidity);
};
