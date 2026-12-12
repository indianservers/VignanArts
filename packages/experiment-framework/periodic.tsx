import { useState } from 'react';
import elements from '../../assets/scientific-data/elements.json';
import { fuzzy } from '../search-engine';
function family(n:number) {
  if ([2,10,18,36,54,86,118].includes(n)) return 'Noble gas';
  if ([3,11,19,37,55,87].includes(n)) return 'Alkali metal';
  if ([4,12,20,38,56,88].includes(n)) return 'Alkaline earth';
  if ([9,17,35,53,85,117].includes(n)) return 'Halogen';
  if (n>=57&&n<=71) return 'Lanthanide';
  if (n>=89&&n<=103) return 'Actinide';
  if ([5,14,32,33,51,52].includes(n)) return 'Metalloid';
  if ([1,6,7,8,15,16,34].includes(n)) return 'Other nonmetal';
  if ((n>=21&&n<=30)||(n>=39&&n<=48)||(n>=72&&n<=80)||(n>=104&&n<=112)) return 'Transition metal';
  return 'Other metal';
}
function position(n:number) {
  if (n===1) return [1,1]; if(n===2)return [18,1];
  if(n<=18){const offset=(n-3)%8;return [offset<2?offset+1:offset+11,n<11?2:3];}
  if(n<=54)return [(n-19)%18+1,n<37?4:5];
  if(n>=57&&n<=71)return [n-53,8];
  if(n>=89&&n<=103)return [n-85,9];
  return [n<87?n===55?1:n===56?2:n-68:n===87?1:n===88?2:n-100,n<87?6:7];
}
export default function Periodic() {
  const [pick,setPick]=useState(8),[query,setQuery]=useState(''),[group,setGroup]=useState('');
  const element=elements[pick-1];
  const [column, row]=position(element.number);
  const period=row===8?6:row===9?7:row;
  const groups=[...new Set(elements.map(e=>family(e.number)))];
  return <div className="panel periodic"><div className="section-head"><div><h2>Periodic table</h2><p>Browse 118 elements by family, name or atomic number.</p></div><select aria-label="Element family" value={group} onChange={e=>setGroup(e.target.value)}><option value="">All families</option>{groups.map(x=><option key={x}>{x}</option>)}</select></div>
  <input aria-label="Find an element" placeholder="Find oxygen, O, or 8" value={query} onChange={e=>setQuery(e.target.value)}/>
  <div className="periodic-scroll"><div className="periodic-grid">{elements.filter(e=>(!group||family(e.number)===group)&&fuzzy(e.name+' '+e.symbol+' '+e.number,query)>=0).map(e=>{
    const [col,row]=position(e.number);return <button title={e.name} aria-pressed={pick===e.number} key={e.number} style={{gridColumn:col,gridRow:row}} onClick={()=>setPick(e.number)}><small>{e.number}</small>{e.symbol}</button>;
  })}</div></div>
  <div className="element-detail"><strong>{element.name} · {element.symbol}</strong><span>Atomic number {element.number}</span><span>Period {period}</span>{row<8&&<span>Group {column}</span>}<span>{family(element.number)}</span><span>{element.weight===null?'No standard atomic weight':'Abridged standard atomic weight '+element.weight}</span></div>
  <p>Data source <a href="https://www.ciaaw.org/abridged-atomic-weights.htm">CIAAW abridged standard atomic weights</a>.</p></div>;
}
