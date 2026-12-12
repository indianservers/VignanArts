import data from '../../assets/scientific-data/elements.json';
export const elements=data;
const table=new Map(data.map(e=>[e.symbol,e]));
type Composition=Map<string,number>;
export function formula(source:string):Composition{
  if(!source||source.length>120)throw Error('Enter a formula up to 120 characters.');
  const stack:Composition[]=[new Map()];
  const tokens=source.match(/[A-Z][a-z]?|\d+|[()]/g)??[];
  if(tokens.join('')!==source)throw Error('Use neutral element formulas with parentheses. Ionic charge, hydrates and fractions are unsupported.');
  const add=(map:Composition,symbol:string,count:number)=>{
    const total=(map.get(symbol)??0)+count;
    if(total>100000)throw Error('Formula count exceeds the supported limit.');
    map.set(symbol,total);
  };
  for(let i=0;i<tokens.length;i++){
    const token=tokens[i];
    if(token==='('){stack.push(new Map());continue;}
    if(token!==')'&&!table.has(token))throw Error('Unknown element or invalid token: '+token);
    const number=/^\d+$/.test(tokens[i+1]??'')?Number(tokens[++i]):1;
    if(!Number.isSafeInteger(number)||number<1||number>1000)throw Error('Counts must be integers from 1 to 1000.');
    if(token===')'){
      if(stack.length<2||!stack.at(-1)!.size)throw Error('Unmatched or empty group.');
      const group=stack.pop()!;
      for(const [symbol,count] of group)add(stack.at(-1)!,symbol,count*number);
    }else add(stack.at(-1)!,token,number);
  }
  if(stack.length!==1||!stack[0].size)throw Error('Unmatched parenthesis.');
  return stack[0];
}
export function molarMass(atoms:Composition):number|null{
  let mass=0;
  for(const [name,count] of atoms){
    const weight=table.get(name)?.weight;
    if(weight==null)return null;
    mass+=weight*count;
  }
  return mass;
}

type Rational=readonly [bigint,bigint];
const gcd=(a:bigint,b:bigint):bigint=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;};
function rational(n:bigint,d=1n):Rational{
  if(!d)throw Error('Zero denominator');
  if(d<0n)return rational(-n,-d);
  const g=gcd(n,d);
  return [n/g,d/g];
}
const divide=(a:Rational,b:Rational)=>rational(a[0]*b[1],a[1]*b[0]);
const remove=(a:Rational,b:Rational,m:Rational)=>rational(a[0]*b[1]*m[1]-a[1]*b[0]*m[0],a[1]*b[1]*m[1]);
export function balance(left:string[],right:string[]){
  if(!left.length||!right.length||left.length+right.length>10)throw Error('Use up to ten compounds across both sides.');
  const all=[...left,...right].map(formula);
  const symbols=[...new Set(all.flatMap(a=>[...a.keys()]))];
  const rows=symbols.map(symbol=>all.map((a,i)=>rational(BigInt((a.get(symbol)??0)*(i<left.length?1:-1)))));
  const pivots:number[]=[];
  for(let j=0;j<all.length&&pivots.length<rows.length;j++){
    const row=pivots.length,i=rows.findIndex((line,k)=>k>=row&&line[j][0]!==0n);
    if(i<0)continue;
    [rows[i],rows[row]]=[rows[row],rows[i]];
    const divisor=rows[row][j];
    rows[row]=rows[row].map(x=>divide(x,divisor));
    for(let k=0;k<rows.length;k++)if(k!==row&&rows[k][j][0]){
      const scalar=rows[k][j];rows[k]=rows[k].map((x,l)=>remove(x,rows[row][l],scalar));
    }
    pivots.push(j);
  }
  const free=all.map((_,i)=>i).filter(i=>!pivots.includes(i));
  if(free.length!==1)throw Error('This equation needs a unique balance up to scaling.');
  const answer=all.map(()=>rational(1n));
  pivots.forEach((p,i)=>answer[p]=rational(-rows[i][free[0]][0],rows[i][free[0]][1]));
  const common=answer.reduce((n,[,d])=>n/gcd(n,d)*d,1n);
  const integers=answer.map(([n,d])=>n*common/d);
  const factor=integers.reduce(gcd,0n);
  if(integers.some(v=>v<=0n||v>1000000000n))throw Error('No supported positive balance uses all compounds.');
  const coefficients=integers.map(v=>Number(v/factor));
  return {coefficients,symbols,atoms:all};
}
export type Vec3=readonly [number,number,number];
export const distance=(a:Vec3,b:Vec3)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
export function angle(a:Vec3,b:Vec3,c:Vec3){
  const ab=distance(a,b),cb=distance(c,b);
  return ab*cb===0?null:Math.acos(Math.max(-1,Math.min(1,(ab*ab+cb*cb-distance(a,c)**2)/(2*ab*cb))))*180/Math.PI;
}
export const weakAcid=(initial:number,ka:number)=>2*ka*initial/(ka+Math.sqrt(ka*ka+4*ka*initial));
export function excessPH(excess:number){
  const proton=excess>=0?(excess+Math.hypot(excess,2e-7))/2:2e-14/(Math.hypot(excess,2e-7)-excess);
  return -Math.log10(proton);
}
