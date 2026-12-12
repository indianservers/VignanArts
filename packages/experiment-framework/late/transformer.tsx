import {useMemo,useState} from 'react';
import {softmax} from './ai-models';
import {rng} from './network';
import './late.css';

const vocabulary=['the','a','orbit','wave','model','moves','learns','slowly'];
const unknown=vocabulary.length;
const vectors=Array.from({length:vocabulary.length+1},(_,i)=>{
 const random=rng(i*197+37);return Array.from({length:4},()=>2*random()-1);
});
const encode=(text:string)=>[...text.toLowerCase().matchAll(/[a-z]+|[^\s]/g)].slice(0,12).map(match=>({token:match[0],id:vocabulary.includes(match[0])?vocabulary.indexOf(match[0]):unknown}));
const dot=(a:number[],b:number[])=>a.reduce((sum,x,i)=>sum+x*b[i],0);
function project(v:number[],head:number,role:number){
 return Array.from({length:2},(_,i)=>v.reduce((sum,x,j)=>sum+x*Math.sin((j+1)*(i+2+role)+head*1.8),0)*.5);
}
export function compute(tokens:ReturnType<typeof encode>,causal:boolean,head:number){
 const x=tokens.map((t,i)=>vectors[t.id].map((v,j)=>v+(j%2?Math.cos(i/7**(j/4)):Math.sin(i/7**(j/4)))*.35));
 const q=x.map(v=>project(v,head,0)),k=x.map(v=>project(v,head,1)),v=x.map(vector=>project(vector,head,2));
 const a=q.map((row,i)=>softmax(k.map((key,j)=>causal&&j>i?-Infinity:dot(row,key)/Math.SQRT2)));
 const output=a.map(row=>[row.reduce((s,w,i)=>s+w*v[i][0],0),row.reduce((s,w,i)=>s+w*v[i][1],0)]);
 return {x,q,k,v,a,output};
}
export default function Transformer(){
 const [text,setText]=useState('the model learns slowly'),[mask,setMask]=useState(true),[head,setHead]=useState(0);
 const [temp,setTemp]=useState(1),[topK,setK]=useState(8),[topP,setP]=useState(1),[sample,setSample]=useState('');
 const tokens=useMemo(()=>encode(text),[text]);
 const active=useMemo(()=>compute(tokens,mask,head),[tokens,mask,head]);
 const combined=useMemo(()=>[compute(tokens,mask,0),compute(tokens,mask,1)].flatMap(h=>h.output.at(-1)??[0,0]).map(Math.tanh),[tokens,mask]);
 const sorted=softmax(vectors.slice(0,8).map(v=>dot(v,combined)),temp).map((probability,i)=>({token:vocabulary[i],probability})).sort((a,b)=>b.probability-a.probability);
 const shortlist:typeof sorted=[];let sum=0;
 for(const entry of sorted.slice(0,topK)){shortlist.push(entry);sum+=entry.probability;if(sum>=topP)break;}
 const matrix=(label:string,rows:number[][])=><details open={label==='Attention'} key={label}><summary>{label}</summary><div className="late-grid-wrap"><table className="late-numbers"><tbody>{rows.map((row,i)=><tr key={i}><th>{tokens[i].token}</th>{row.map((value,j)=><td key={j} style={label==='Attention'?{backgroundColor:'rgba(136,53,204,'+(.08+.55*value)+')'}:undefined}>{value.toFixed(3)}</td>)}</tr>)}</tbody></table></div></details>;
 return <section className="panel late-lab"><h2>Inspect a toy transformer</h2>
 <div className="action-row"><label>Input text <input value={text} maxLength={100} onChange={e=>{setText(e.target.value);setSample('');}}/></label><label><input type="checkbox" checked={mask} onChange={e=>setMask(e.target.checked)}/> Causal mask</label><label>Attention head <select value={head} onChange={e=>setHead(Number(e.target.value))}><option value="0">1</option><option value="1">2</option></select></label></div>
 <p>Tokens {tokens.map(t=>t.token+' ('+t.id+')').join(' · ')}. ID 8 marks an unknown token.</p>
 {tokens.length>0&&<>{[['Attention',active.a],['Embedding plus position',active.x],['Queries',active.q],['Keys',active.k],['Values',active.v],['Weighted output',active.output]].map(([label,rows])=>matrix(label as string,rows as number[][]))}
 <div className="action-row"><label>Temperature <input type="range" min=".15" max="3" step=".05" value={temp} onChange={e=>setTemp(e.target.valueAsNumber)}/> {temp}</label><label>Top k <input type="range" min="1" max="8" value={topK} onChange={e=>setK(e.target.valueAsNumber)}/> {topK}</label><label>Top p <input type="range" min=".1" max="1" step=".05" value={topP} onChange={e=>setP(e.target.valueAsNumber)}/> {topP}</label><button onClick={()=>{let draw=crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*sum;const token=shortlist.find(v=>(draw-=v.probability)<=0)??shortlist.at(-1);setSample(token?.token??'');}}>Sample token</button></div>
 <dl className="late-metrics">{shortlist.map(({token,probability})=><div key={token}><dt>{token}</dt><dd>{(probability/sum*100).toFixed(1)}%</dd></div>)}</dl><p role="status">{sample&&'Sampled '+sample}</p></>}
 <p>The toy model uses a fixed eight-word vocabulary and deterministic, untrained weights. Its probabilities illustrate the algorithm and carry no learned language meaning.</p></section>;
}
