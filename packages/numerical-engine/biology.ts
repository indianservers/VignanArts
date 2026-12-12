export const toySequences=['ATGGCTTAA','ATGCCCTAG','ATGAAATGA','ATGGGCTAA','ATGTACTAG'] as const;
const bases='UCAG';
const code='FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG';
const pairing:Record<string,string>={A:'T',T:'A',C:'G',G:'C'};
function dna(sequence:string){
 const value=sequence.trim().toUpperCase();
 if(!/^[ACGT]{1,60}$/.test(value))throw Error('Enter a short classroom DNA example using A, C, G or T.');
 return value;
}
export const complement=(sequence:string)=>[...dna(sequence)].map(x=>pairing[x]).join('');
export const codingRNA=(sequence:string)=>dna(sequence).replaceAll('T','U');
export function translate(rna:string,frame=0){
 if(!/^[ACGU]{1,60}$/.test(rna)||!Number.isInteger(frame)||frame<0||frame>2)throw Error('Invalid classroom RNA sequence or reading frame.');
 const result:{codon:string;aminoAcid:string}[]=[];
 for(let i=frame;i+2<rna.length;i+=3){
  const codon=rna.slice(i,i+3),key=bases.indexOf(codon[0])*16+bases.indexOf(codon[1])*4+bases.indexOf(codon[2]);
  const aminoAcid=code[key];
  result.push({codon,aminoAcid});
  if(aminoAcid==='*')break;
 }
 return result;
}
export function punnett(first:string,second:string){
 const cells=[...first].flatMap(a=>[...second].map(b=>[a,b].sort().join('')));
 const frequencies=new Map<string,number>();
 for(const g of cells)frequencies.set(g,(frequencies.get(g)??0)+1/cells.length);
 return {cells,frequencies};
}
export const hardyWeinberg=(p:number)=>[p*p,2*p*(1-p),(1-p)**2];
export function selection(p:number,fitness:number[]){
 const weights=hardyWeinberg(p).map((x,i)=>x*fitness[i]),mean=weights.reduce((sum,n)=>sum+n,0);
 return mean?(weights[0]+weights[1]/2)/mean:p;
}
export function drift(p:number,population:number,steps:number,seed:number){
 let state=seed>>>0;
 const values=[p];
 for(let i=0;i<steps;i++){
  let count=0;
  for(let n=0;n<2*population;n++){
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    if(state/4294967296<p)count++;
  }
  p=count/(2*population);values.push(p);
 }
 return values;
}
export function exchange(left:number,right:number,k:number,time:number){
 const mean=(left+right)/2,change=(left-right)/2*Math.exp(-2*k*time);
 return [mean+change,mean-change];
}
