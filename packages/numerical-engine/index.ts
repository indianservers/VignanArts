export function integrate(initial: number[], duration: number, rate: (state: number[]) => number[], maxStep = 1/120) {
  const n = Math.max(1, Math.ceil(duration / maxStep));
  const h = duration / n;
  let state = initial.slice();
  for (let i=0; i<n; i++) {
    const a=rate(state), b=rate(state.map((x,k)=>x+h*a[k]/2));
    const c=rate(state.map((x,k)=>x+h*b[k]/2)), d=rate(state.map((x,k)=>x+h*c[k]));
    state=state.map((x,k)=>x+h*(a[k]+2*b[k]+2*c[k]+d[k])/6);
  }
  return state;
}
export function astar(size: number, start: number, goal: number, blocked: Set<number>) {
  const open = new Set([start]);
  const cost = new Map([[start, 0]]);
  const parent = new Map<number,number>();
  const distance = (a:number,b:number) => Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size));
  while (open.size) {
    const node = [...open].sort((a,b)=>cost.get(a)!+distance(a,goal)-cost.get(b)!-distance(b,goal))[0];
    if (node===goal) {
      const result=[goal];
      while(result[0]!==start) result.unshift(parent.get(result[0])!);
      return result;
    }
    open.delete(node);
    for (const next of [node-1,node+1,node-size,node+size]) {
      if (next<0||next>=size*size||distance(node,next)!==1||blocked.has(next)) continue;
      const step=cost.get(node)!+1;
      if(step >= (cost.get(next) ?? Infinity)) continue;
      cost.set(next,step);parent.set(next,node);open.add(next);
    }
  }
  return [];
}
