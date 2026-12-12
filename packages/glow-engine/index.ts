export function neon(context: CanvasRenderingContext2D, color: string, radius = 9) {
  context.strokeStyle = color;
  context.shadowColor = color;
  context.shadowBlur = radius;
}
