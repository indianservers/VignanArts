import { useEffect, useRef } from 'react';
import type { PointerEvent, RefObject } from 'react';
import { animate } from '../animation-engine';
import { neon } from '../glow-engine';
import type { Point } from '../geometry-engine';
export type Painter = (c: CanvasRenderingContext2D, width: number, height: number, time: number) => void;
export function Canvas({ paint, label, running = true, canvasRef, onPoint, onDrag, className }: {paint: Painter; label: string; running?: boolean; canvasRef?: RefObject<HTMLCanvasElement | null>; onPoint?: (x: number, y: number) => void; onDrag?: (point:Point,phase:'start'|'move')=>void; className?: string}) {
  const local = useRef<HTMLCanvasElement>(null);
  const ref = canvasRef ?? local;
  useEffect(() => {
    const element = ref.current!;
    const context = element.getContext('2d');
    if (!context) return;
    function draw(time: number) {
      if (!context) return;
      const { width, height } = element.getBoundingClientRect();
      if (width < 1 || height < 1) return;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      const pixels = [Math.round(width * ratio), Math.round(height * ratio)];
      if (element.width !== pixels[0] || element.height !== pixels[1]) [element.width, element.height] = pixels;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      paint(context, width, height, time);
    }
    const resize = new ResizeObserver(() => { if (!running || matchMedia('(prefers-reduced-motion: reduce)').matches) draw(0); });
    resize.observe(element);
    const stop = animate(element, draw, running);
    return () => { resize.disconnect(); stop(); };
  }, [paint, running, ref]);
  const position=(e:PointerEvent<HTMLCanvasElement>):Point=>{
    const rect = e.currentTarget.getBoundingClientRect();
    return [Math.max(0,Math.min(1,(e.clientX-rect.left)/rect.width)),Math.max(0,Math.min(1,(e.clientY-rect.top)/rect.height))];
  };
  return <canvas ref={ref} className={className} role="img" aria-label={label} style={onDrag?{touchAction:'none'}:undefined} onPointerDown={onDrag||onPoint?e=>{
    const at=position(e);
    if(onDrag){e.currentTarget.setPointerCapture(e.pointerId);onDrag(at,'start');}
    else onPoint?.(...at);
  }:undefined} onPointerMove={onDrag?e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))onDrag(position(e),'move');}:undefined}/>;
}
export function stroke(c: CanvasRenderingContext2D, points: Point[], color: string, width = 1.5, glow = 8) {
  if (!points.length) return;
  c.save();
  neon(c, color, glow);
  c.lineWidth = width;
  c.lineJoin = 'round';
  c.beginPath();
  points.forEach(([x,y], i) => i ? c.lineTo(x,y) : c.moveTo(x,y));
  c.stroke();
  c.restore();
}
export function orb(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.save();
  c.shadowColor = color; c.shadowBlur = Math.min(22,r * 2);
  const light = c.createRadialGradient(x-r*.27,y-r*.3,0,x,y,r);
  light.addColorStop(0,'#fff'); light.addColorStop(.29,color); light.addColorStop(1,'#160e3b');
  c.fillStyle = light;
  c.beginPath(); c.arc(x,y,r,0,2*Math.PI); c.fill();
  c.restore();
}
