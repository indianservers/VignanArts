import { lazy,Suspense,useMemo,useRef,useState } from 'react';
import type { ChangeEvent,ReactNode } from 'react';
import { Canvas,orb,stroke,type Painter } from '../../canvas-engine';
import { downloadText } from '../../export-engine';
import { readLocal,writeLocal } from '../../local-storage';
import { angle,balance,distance,elements,molarMass,type Vec3 } from '../../numerical-engine/chemistry';
import { codingRNA,complement,toySequences,translate } from '../../numerical-engine/biology';
import { atomColor,examples,reactions,type Atom,type Bond } from './chemistry';
import conformers from '../../../assets/scientific-data/pubchem-conformers.json';
const View=lazy(()=>import('./geometry-view'));
const Circuit=lazy(()=>import('./circuit-editor'));
type Molecule={atoms:Atom[];bonds:Bond[]};
const references=conformers as unknown as (Molecule&{cid:number;name:string})[];
const elementNames=new Set(elements.map(e=>e.symbol));
function validMolecule(x:unknown):x is Molecule{
 if(!x||typeof x!=='object')return false;
 const {atoms,bonds}=x as Molecule;
 if(!Array.isArray(atoms)||!Array.isArray(bonds)||atoms.length>48||bonds.length>120)return false;
 if(!atoms.every(a=>a&&elementNames.has(a.symbol)&&Array.isArray(a.point)&&a.point.length===3&&a.point.every(v=>Number.isFinite(v)&&Math.abs(v)<=100)))return false;
 const keys=new Set<string>();
 return bonds.every(b=>{
   if(!b||![b.a,b.b].every(i=>Number.isInteger(i)&&i>=0&&i<atoms.length)||b.a===b.b||![1,2,3].includes(b.order))return false;
   const key=Math.min(b.a,b.b)+':'+Math.max(b.a,b.b);
   if(keys.has(key))return false;keys.add(key);return true;
 });
}
export function JsonImport({accept,onError}:{accept:(input:unknown)=>void;onError:(message:string)=>void}){
 async function open(event:ChangeEvent<HTMLInputElement>){
   const file=event.currentTarget.files?.[0];event.currentTarget.value='';if(!file)return;
   try{
     if(file.size>100000)throw Error('Configuration exceeds 100 kB.');
     accept(JSON.parse(await file.text()));
   }catch(error){onError(error instanceof Error?error.message:'Unable to load configuration.');}
 }
 return <label className="button">Import JSON <input type="file" accept=".json,application/json" onChange={open}/></label>;
}
export function Rows({items}:{items:[string,ReactNode][]}){
 return <dl>{items.map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>;
}
function MolecularEditor(){
 const [molecule,set]=useState<Molecule>(()=>{const saved=readLocal<unknown>('phase3:molecule',null);return validMolecule(saved)?saved:examples.Water;});
 const [history,back]=useState<Molecule[]>([]),[future,forward]=useState<Molecule[]>([]);
 const [selected,select]=useState(0),[partner,setPartner]=useState(1),[third,setThird]=useState(2),[symbol,setSymbol]=useState('C'),[order,setOrder]=useState(1);
 const [rotation,rotate]=useState(22),[spatial,setSpatial]=useState(false),[style,setStyle]=useState('sticks'),[message,status]=useState('');
 const [reference,setReference]=useState<(typeof references)[number]|null>(null);
 const dragging=useRef<{index:number;depth:number;original:Molecule;started:boolean}|null>(null);
 const {atoms,bonds}=molecule,current=atoms[selected];
 function change(next:Molecule){
   if(!validMolecule(next)){status('Invalid atom or bond configuration.');return;}
   back([...history.slice(-79),molecule]);forward([]);set(next);select(Math.max(0,Math.min(selected,next.atoms.length-1)));status('');
 }
 function undo(){if(history.length){forward([molecule,...future]);set(history.at(-1)!);back(history.slice(0,-1));select(0);}}
 function redo(){if(future.length){back([...history,molecule]);set(future[0]);forward(future.slice(1));select(0);}}
 function add(x:number,y:number){
   if(atoms.length>=48){status('Atom limit reached.');return;}
   change({...molecule,atoms:[...atoms,{symbol,point:[x,y,0]}]});select(atoms.length);
 }
 function bond(){
   if(!current||!atoms[partner]||partner===selected)return;
   const existing=bonds.findIndex(b=>(b.a===selected&&b.b===partner)||(b.a===partner&&b.b===selected));
   const next={a:selected,b:partner,order};
   change({...molecule,bonds:existing<0?[...bonds,next]:bonds.map((b,i)=>i===existing?next:b)});
 }
 function remove(){
   change({atoms:atoms.filter((_,i)=>i!==selected),bonds:bonds.filter(b=>b.a!==selected&&b.b!==selected).map(b=>({...b,a:b.a-(b.a>selected?1:0),b:b.b-(b.b>selected?1:0)}))});
 }
 const projection=useMemo(()=>atoms.map(({point:[x,y,z]})=>{
   const r=rotation*Math.PI/180;return [x*Math.cos(r)+z*Math.sin(r),y+.28*(z*Math.cos(r)-x*Math.sin(r))] as const;
 }),[atoms,rotation]);
 const place=(x:number,y:number)=>[(x-.5)*7,(.5-y)*5] as const;
 function drag([x,y]:[number,number],phase:'start'|'move'){
   const [a,b]=place(x,y),r=rotation*Math.PI/180;
   if(phase==='start'){
     dragging.current=null;
     const index=projection.findIndex(([u,v])=>Math.hypot(a-u,b-v)<.30);
     if(index<0){add(a,b);return;}
     const [x,,z]=atoms[index].point;
     dragging.current={index,depth:-x*Math.sin(r)+z*Math.cos(r),original:molecule,started:false};select(index);return;
   }
   const active=dragging.current;if(!active)return;
   if(!active.started){active.started=true;back(previous=>[...previous.slice(-79),active.original]);forward([]);}
   set(previous=>({...previous,atoms:previous.atoms.map((atom,i)=>i===active.index?{
     ...atom,point:[Math.cos(r)*a-Math.sin(r)*active.depth,b-.28*active.depth,Math.sin(r)*a+Math.cos(r)*active.depth]
   }:atom)}));
 }
 const painter=useMemo<Painter>(()=>(c,w,h)=>{
   c.fillStyle='#0c102e';c.fillRect(0,0,w,h);
   const at=([x,y]:readonly [number,number]):[number,number]=>[w*(.5+x/7),h*(.5-y/5)];
   for(let i=1;i<10;i++)stroke(c,[[w*i/10,0],[w*i/10,h]],'#212549',1,0);
   for(let i=1;i<8;i++)stroke(c,[[0,h*i/8],[w,h*i/8]],'#212549',1,0);
   if(style!=='space filling')for(const b of bonds)stroke(c,[at(projection[b.a]),at(projection[b.b])],'#c5c8f5',style==='wireframe'?1:2+b.order*2,8);
   projection.forEach((point,i)=>{
     const [x,y]=at(point);orb(c,x,y,style==='space filling'?24:style==='wireframe'?7:atoms[i].symbol==='H'?11:17,atomColor[atoms[i].symbol]??'#bd85ff');
     c.fillStyle='#f4efff';c.font='12px sans-serif';c.fillText(atoms[i].symbol+(i+1),x+12,y-12);
     if(i===selected){c.strokeStyle='#ffe1a0';c.beginPath();c.arc(x,y,22,0,2*Math.PI);c.stroke();}
   });
 },[atoms,bonds,projection,selected,style]);
 const counts=new Map<string,number>();
 for(const {symbol} of atoms)counts.set(symbol,(counts.get(symbol)??0)+1);
 const mass=molarMass(counts),selectedDistance=current&&atoms[partner]?distance(current.point,atoms[partner].point):null;
 const selectedAngle=current&&atoms[partner]&&atoms[third]?angle(atoms[partner].point,current.point,atoms[third].point):null;
 const valence=({C:4,H:1,O:2,N:3,F:1} as Record<string,number>)[current?.symbol??''];
 const degree=bonds.reduce((n,b)=>n+(b.a===selected||b.b===selected?b.order:0),0);
 return <div className="workspace p3-lab">
   <aside className="panel parameters"><h2>Construction</h2><label>Example<select aria-label="Molecule example" value="" onChange={e=>{
     const value=e.target.value;
     const record=references.find(r=>String(r.cid)===value);
     if(record){change({atoms:record.atoms,bonds:record.bonds});setReference(record);setSpatial(true);}
     else {change(examples[value]);setReference(null);}
     select(0);
   }}><option disabled value="">Choose an example</option><optgroup label="Textbook sketches">{Object.keys(examples).map(x=><option key={x}>{x}</option>)}</optgroup>{references.length>0&&<optgroup label="PubChem computed conformers">{references.map(r=><option value={r.cid} key={r.cid}>{r.name}</option>)}</optgroup>}</select></label>
   <label>Element<select value={symbol} onChange={e=>setSymbol(e.target.value)}>{elements.map(e=><option key={e.symbol} value={e.symbol}>{e.symbol} · {e.name}</option>)}</select></label>
   <button onClick={()=>add(atoms.length%5*.48-1,.4)}>Add atom</button>
   <label>Selected atom<select value={selected} onChange={e=>select(Number(e.target.value))}>{atoms.map((a,i)=><option key={i} value={i}>{a.symbol}{i+1}</option>)}</select></label>
   <label>Bond partner<select value={partner} onChange={e=>setPartner(Number(e.target.value))}>{atoms.map((a,i)=><option key={i} value={i}>{a.symbol}{i+1}</option>)}</select></label>
   <label>Angle endpoint<select value={third} onChange={e=>setThird(Number(e.target.value))}>{atoms.map((a,i)=><option key={i} value={i}>{a.symbol}{i+1}</option>)}</select></label>
   <label>Bond order<select value={order} onChange={e=>setOrder(Number(e.target.value))}>{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label><button onClick={bond} disabled={!atoms[partner]||selected===partner}>Set bond</button>
   <button disabled={!current} onClick={remove}>Remove atom</button><button disabled={!current} onClick={()=>change({...molecule,bonds:bonds.filter(b=>!((b.a===selected&&b.b===partner)||(b.a===partner&&b.b===selected)))})}>Remove bond</button>
   {current&&current.point.map((value,i)=><label key={i}>{'XYZ'[i]} (Å)<input aria-label={'XYZ'[i]+' coordinate'} type="number" min="-10" max="10" step=".1" value={value} onChange={e=>{
     const n=e.target.valueAsNumber;if(!Number.isFinite(n)||Math.abs(n)>10)return;
     change({...molecule,atoms:atoms.map((a,j)=>j===selected?{...a,point:a.point.map((v,k)=>k===i?n:v) as unknown as Vec3}:a)});
   }}/></label>)}
   </aside>
   <div className="panel experiment-view"><div className="view-toolbar"><button onClick={()=>setSpatial(!spatial)}>{spatial?'2D projection':'View in 3D'}</button><select aria-label="Molecule rendering" value={style} onChange={e=>setStyle(e.target.value)}>{['sticks','space filling','wireframe'].map(s=><option key={s}>{s}</option>)}</select><button disabled={!history.length} onClick={undo}>Undo</button><button disabled={!future.length} onClick={redo}>Redo</button></div>
   {spatial?<Suspense fallback={<p>Loading geometry…</p>}><View atoms={atoms} bonds={bonds} selected={selected} style={style} onSelect={select}/></Suspense>:<div className="experiment-canvas"><Canvas running={false} label="Molecular editor canvas" paint={painter} onDrag={drag}/></div>}
   <div className="action-row">{!spatial&&<label>Rotate projection <input aria-label="Rotate projection" type="range" min="0" max="360" value={rotation} onChange={e=>rotate(e.target.valueAsNumber)}/></label>}<button onClick={()=>status(writeLocal('phase3:molecule',molecule)?'Molecule saved on this device.':'Local storage unavailable.')}>Save molecule</button><button onClick={()=>downloadText('molecule.json',JSON.stringify({version:1,...molecule},null,2),'application/json')}>Export JSON</button><button onClick={()=>downloadText('molecule.xyz',atoms.length+'\nAIMER approximate educational coordinates (Å)\n'+atoms.map(a=>a.symbol+' '+a.point.join(' ')).join('\n'))}>Export XYZ</button><JsonImport onError={status} accept={input=>{if(!validMolecule(input))throw Error('Invalid molecule JSON.');change(input);}}/></div><p role="status">{message}</p></div>
   <aside className="panel inspector"><h2>Molecular inspector</h2><Rows items={[['Formula',[...counts].map(([s,n])=>s+(n===1?'':n)).join('')||'Empty'],['Molar mass',mass===null?'Standard weight unavailable':mass.toFixed(4)+' g/mol'],['Atom count',atoms.length],['Bond count',bonds.length],['Selected bond order total',degree],['Distance',selectedDistance===null?'Select two atoms':selectedDistance.toFixed(3)+' Å'],['Angle at selected atom',selectedAngle===null?'Select distinct endpoints':selectedAngle.toFixed(2)+'°']]}/>{valence&&degree>valence?<p role="alert">Bond count exceeds a common neutral valence for this atom.</p>:null}{reference&&<p>Starting conformer from <a href={'https://pubchem.ncbi.nlm.nih.gov/compound/'+reference.cid} target="_blank" rel="noreferrer">PubChem CID {reference.cid}</a>.</p>}<p>Coordinates are teaching geometry. Common valence warnings do not determine chemical stability.</p></aside>
 </div>;
}
function EquationLab(){
 const [seed]=useState(()=>readLocal<{left:string;right:string}>('phase3:equation',{left:'H2 + O2',right:'H2O'}));
 const [left,setLeft]=useState(typeof seed?.left==='string'?seed.left:'H2 + O2'),[right,setRight]=useState(typeof seed?.right==='string'?seed.right:'H2O');
 const [message,status]=useState('');
 const result=useMemo(()=>{
  try{const split=(x:string)=>x.split('+').map(f=>f.trim());const a=split(left),b=split(right);return {value:balance(a,b),a,b};}
  catch(error){return {error:error instanceof Error?error.message:'Cannot balance this equation.'};}
 },[left,right]);
 return <div className="panel info p3-editor"><h2>Balance an equation</h2><label>Example<select value="" onChange={e=>{const ex=reactions[Number(e.target.value)];setLeft(ex.left.join(' + '));setRight(ex.right.join(' + '));}}><option disabled value="">Choose reaction</option>{reactions.map((r,i)=><option key={r.name} value={i}>{r.name}</option>)}</select></label>
 <div className="p3-inputs"><label>Reactants<input value={left} onChange={e=>setLeft(e.target.value)}/></label><label>Products<input value={right} onChange={e=>setRight(e.target.value)}/></label></div>
 {result.value?<><h3 role="status">{[result.a,result.b].map((side,k)=>side.map((s,i)=>{const n=result.value!.coefficients[i+(k===1?result.a.length:0)];return (n===1?'':n+' ')+s;}).join(' + ')).join(' → ')}</h3><table><thead><tr><th>Element</th><th>Reactant atoms</th><th>Product atoms</th></tr></thead><tbody>{result.value.symbols.map(symbol=>{
   const totals=[0,0];result.value.atoms.forEach((a,i)=>totals[i<result.a.length?0:1]+=(a.get(symbol)??0)*result.value.coefficients[i]);return <tr key={symbol}><td>{symbol}</td><td>{totals[0]}</td><td>{totals[1]}</td></tr>;
 })}</tbody></table></>:<p role="status">{result.error}</p>}
 <div className="action-row"><button disabled={!result.value} onClick={()=>status(writeLocal('phase3:equation',{left,right})?'Equation saved.':'Local storage unavailable.')}>Save equation</button><button disabled={!result.value} onClick={()=>downloadText('balanced-equation.json',JSON.stringify({version:1,left:result.a,right:result.b,coefficients:result.value!.coefficients},null,2),'application/json')}>Export balance JSON</button></div>
 <p>{message}</p><p>Neutral formulas support parentheses. Exact integer coefficients conserve each element. Ionic equations and mixtures with multiple independent balances are outside this model.</p>
 </div>;
}
function Genetics(){
 const [sequence,setSequence]=useState(()=>readLocal('phase3:toy-dna',String(toySequences[0]))),[reading,setReading]=useState(0),[message,status]=useState('');
 const result=useMemo(()=>{try{const rna=codingRNA(sequence);return {rna,opposite:complement(sequence),codons:translate(rna,reading)};}catch{return null;}},[sequence,reading]);
 return <div className="panel info p3-editor"><h2>Classroom sequence explorer</h2><p>Use short synthetic motifs to follow base pairing and the standard codon table. The references run 5′ to 3′ for the coding strand and 3′ to 5′ for its complement.</p><div className="p3-inputs"><label>Short DNA motif<input value={sequence} maxLength={60} onChange={e=>{setSequence(e.target.value.toUpperCase());status('');}}/></label><label>Reading frame<select value={reading} onChange={e=>setReading(Number(e.target.value))}>{[0,1,2].map(i=><option key={i} value={i}>{i+1}</option>)}</select></label></div>
 <div className="action-row">{toySequences.map((s,i)=><button key={s} onClick={()=>setSequence(s)}>Motif {i+1}</button>)}</div>
 {result?<><Rows items={[['Coding RNA',result.rna],['Complement',result.opposite],['Codons',result.codons.map(c=>c.codon).join(' ')],['Residues',result.codons.map(c=>c.aminoAcid).join(' ')]]}/><button onClick={()=>status(writeLocal('phase3:toy-dna',sequence)?'Classroom motif saved.':'Local storage unavailable.')}>Save motif</button> <button onClick={()=>downloadText('classroom-motif.fasta','>AIMER_classroom_coding_example\n'+sequence.trim()+'\n')}>Export FASTA</button></>:<p>Enter up to 60 bases using A, C, G or T.</p>}<p role="status">{message}</p><p>An asterisk indicates a stop codon. Sequence translation does not predict folding.</p></div>;
}
export default function Laboratory({code}:{code:string}){
 if(code==='QTM-041'||code==='QTM-CIRCUIT')return <Suspense fallback={<p>Loading circuit editor…</p>}><Circuit/></Suspense>;
 if(code==='CHEM-022'||code==='CHEM-BUILDER')return <MolecularEditor/>;
 if(code==='CHEM-041'||code==='CHEM-EQUATION')return <EquationLab/>;
 return <Genetics/>;
}
