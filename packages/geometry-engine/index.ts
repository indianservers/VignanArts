export const tau = Math.PI * 2;
export type Point = [number, number];
export function curve(samples: number, point: (u: number) => Point): Point[] {
  return Array.from({length:samples + 1}, (_, i) => point(i / samples));
}
export function circle(x: number, y: number, r: number): Point[] {
  return curve(80, u => [x + r * Math.cos(u * tau), y + r * Math.sin(u * tau)]);
}
