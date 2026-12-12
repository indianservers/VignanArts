import type { Point } from '../geometry-engine';
export function Chart({points,label}:{points:Point[];label:string}) {
  const min=(i:number)=>Math.min(...points.map(p=>p[i]));
  const max=(i:number)=>Math.max(...points.map(p=>p[i]));
  const x=(v:number)=>34+232*(v-min(0))/(max(0)-min(0)||1);
  const y=(v:number)=>82-62*(v-min(1))/(max(1)-min(1)||1);
  return <figure className="chart"><figcaption>{label}</figcaption><svg viewBox="0 0 280 100" role="img" aria-label={label}><path d="M34 16V82H269 M34 51H269" fill="none" stroke="#e5dff2"/><polyline points={points.map(([a,b])=>x(a)+','+y(b)).join(' ')} fill="none" stroke="#7c43eb" strokeWidth="2.1" strokeLinejoin="round"/>{points.length===1&&<circle cx={x(points[0][0])} cy={y(points[0][1])} r="3" fill="#7c43eb"/>}<g fontSize="8" fill="#69617f"><text x="1" y="22">{max(1).toPrecision(3)}</text><text x="1" y="84">{min(1).toPrecision(3)}</text><text x="33" y="96">{min(0).toPrecision(3)}</text><text x="242" y="96">{max(0).toPrecision(3)}</text></g></svg></figure>;
}
