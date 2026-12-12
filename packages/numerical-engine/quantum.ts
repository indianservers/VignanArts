export type Complex = readonly [number,number];
export type Gate = 'I'|'X'|'Y'|'Z'|'H'|'S'|'T'|'Rx'|'Ry'|'Rz'|'Phase';
export type Operation = {gate:Gate|'SWAP'; target:number; controls?:number[]; angle?:number};
const zero:Complex=[0,0],one:Complex=[1,0];
export const product=([a,b]:Complex,[c,d]:Complex):Complex=>[a*c-b*d,a*d+b*c];
const sum=([a,b]:Complex,[c,d]:Complex):Complex=>[a+c,b+d];
export const norm=([r,i]:Complex)=>r*r+i*i;
export const conjugate=([r,i]:Complex):Complex=>[r,-i];
const phase=(x:number):Complex=>[Math.cos(x),Math.sin(x)];

export function matrix(gate:Gate,angle=0):readonly Complex[]{
  const c:Complex=[Math.cos(angle/2),0],s=Math.sin(angle/2),h:Complex=[Math.SQRT1_2,0];
  switch(gate){
    case 'I':return [one,zero,zero,one];
    case 'X':return [zero,one,one,zero];
    case 'Y':return [zero,[0,-1],[0,1],zero];
    case 'Z':return [one,zero,zero,[-1,0]];
    case 'H':return [h,h,h,[-Math.SQRT1_2,0]];
    case 'S':return [one,zero,zero,[0,1]];
    case 'T':return [one,zero,zero,phase(Math.PI/4)];
    case 'Rx':return [c,[0,-s],[0,-s],c];
    case 'Ry':return [c,[-s,0],[s,0],c];
    case 'Rz':return [phase(-angle/2),zero,zero,phase(angle/2)];
    case 'Phase':return [one,zero,zero,phase(angle)];
  }
}
export function zeroState(qubits:number,basis=0){
  if(!Number.isInteger(qubits)||qubits<1||qubits>12||!Number.isInteger(basis)||basis<0||basis>=2**qubits)throw Error('Invalid state dimensions');
  const state=new Float64Array(2**(qubits+1));
  state[2*basis]=1;
  return state;
}
const read=(s:Float64Array,i:number):Complex=>[s[2*i],s[2*i+1]];
function write(s:Float64Array,i:number,[r,j]:Complex){s[2*i]=r;s[2*i+1]=j;}
export function apply(s:Float64Array,operation:Operation){
  const n=Math.log2(s.length/2),{target,controls=[],gate,angle=0}=operation;
  const wires=[target,...controls];
  if(!Number.isInteger(n)||n<1||n>12||!Number.isFinite(angle)||wires.some(x=>!Number.isInteger(x)||x<0||x>=n)||new Set(wires).size!==wires.length)throw Error('Invalid gate wires or angle');
  const mask=1<<target;
  if(gate==='SWAP'){
    if(controls.length!==1)throw Error('SWAP requires a second wire');
    const b=1<<controls[0];
    for(let i=0;i<s.length/2;i++)if(!(i&mask)&&(i&b)){
      const j=i^mask^b,a=read(s,i);write(s,i,read(s,j));write(s,j,a);
    }
    return s;
  }
  const m=matrix(gate,angle);
  if(!m)throw Error('Unknown gate');
  const enabled=controls.reduce((bits,q)=>bits|(1<<q),0);
  for(let i=0;i<s.length/2;i++)if(!(i&mask)&&(i&enabled)===enabled){
    const j=i|mask,a=read(s,i),b=read(s,j);
    write(s,i,sum(product(m[0],a),product(m[1],b)));
    write(s,j,sum(product(m[2],a),product(m[3],b)));
  }
  return s;
}
export function circuit(n:number,ops:Operation[],basis=0){
  const state=zeroState(n,basis);
  for(const op of ops)apply(state,op);
  return state;
}
export const probabilities=(state:Float64Array)=>Array.from({length:state.length/2},(_,i)=>norm(read(state,i)));
export function single(theta:number,phi:number){
  return Float64Array.from([Math.cos(theta/2),0,Math.sin(theta/2)*Math.cos(phi),Math.sin(theta/2)*Math.sin(phi)]);
}
export function reduced(state:Float64Array,wire:number){
  const mask=1<<wire;
  let a=0,b=0,off:Complex=[0,0];
  for(let i=0;i<state.length/2;i++)if(!(i&mask)){
    const x=read(state,i),y=read(state,i|mask);
    a+=norm(x);b+=norm(y);off=sum(off,product(x,conjugate(y)));
  }
  return {a,b,off,bloch:[2*off[0],-2*off[1],a-b],purity:a*a+b*b+2*norm(off)};
}
export function sample(p:number[],shots:number,seed:number){
  if(!Number.isInteger(shots)||shots<0||shots>100000||p.some(x=>!Number.isFinite(x)||x<0))throw Error('Invalid sampling parameters');
  let total=0;
  const cumulative=p.map(x=>(total+=x));
  if(total<=0)throw Error('State has zero weight');
  const counts=p.map(()=>0);
  let x=seed>>>0;
  for(let k=0;k<shots;k++){
    x=(Math.imul(1664525,x)+1013904223)>>>0;
    const draw=x/4294967296*total;
    let low=0,high=cumulative.length-1;
    while(low<high){const mid=(low+high)>>>1;if(draw<cumulative[mid])high=mid;else low=mid+1;}
    counts[low]++;
  }
  return counts;
}
export function measure(state:Float64Array,wire:number,draw:number){
  if(!Number.isInteger(wire)||wire<0||2**wire>=state.length/2||draw<0||draw>=1||!Number.isFinite(draw))throw Error('Invalid measurement');
  const p=reduced(state,wire),outcome=draw<p.a?0:1,scale=1/Math.sqrt(outcome?p.b:p.a);
  const next=state.slice();
  for(let i=0;i<next.length/2;i++){
    if(((i>>wire)&1)!==outcome)write(next,i,zero);
    else{next[2*i]*=scale;next[2*i+1]*=scale;}
  }
  return {outcome,state:next};
}
export function tensor(left:Float64Array,right:Float64Array){
  const result=new Float64Array(left.length*right.length/2);
  for(let a=0;a<left.length/2;a++)for(let b=0;b<right.length/2;b++)write(result,a*right.length/2+b,product(read(left,a),read(right,b)));
  return result;
}
export function fourier(n:number):Operation[]{
  const ops:Operation[]=[];
  for(let high=n-1;high>=0;high--){
    ops.push({gate:'H',target:high});
    for(let low=high-1;low>=0;low--)ops.push({gate:'Phase',target:high,controls:[low],angle:Math.PI/2**(high-low)});
  }
  for(let a=0;a<Math.floor(n/2);a++)ops.push({gate:'SWAP',target:a,controls:[n-a-1]});
  return ops;
}
