import { useEffect,useMemo,useState } from 'react';
import { circuit,fourier,probabilities,reduced,sample,type Gate,type Operation } from '../../numerical-engine/quantum';
import { downloadText } from '../../export-engine';
import { readLocal,writeLocal } from '../../local-storage';
import { algorithm,hadamard } from './quantum';
import { JsonImport,Rows } from './laboratories';
import { execute,isMeasurement,type Config,type Step } from './circuit-execution';

const gateNames=['I','X','Y','Z','H','S','T','Rx','Ry','Rz','CNOT','CZ','SWAP','Toffoli','Measure'] as const;
type Name=typeof gateNames[number];
const simple=new Set(['I','X','Y','Z','H','S','T','Rx','Ry','Rz','Phase']);
const cx=(target:number,control:number):Operation=>({gate:'X',target,controls:[control]});
const presets:{name:string;config:Config}[]=[
 {name:'Bell Φ+',config:{qubits:2,steps:[hadamard(0),cx(1,0)]}},
 {name:'Bell Φ−',config:{qubits:2,steps:[hadamard(0),cx(1,0),{gate:'Z',target:0}]}},
 {name:'Bell Ψ+',config:{qubits:2,steps:[hadamard(0),cx(1,0),{gate:'X',target:1}]}},
 {name:'Bell Ψ−',config:{qubits:2,steps:[hadamard(0),cx(1,0),{gate:'Z',target:0},{gate:'X',target:1}]}},
 {name:'GHZ on three wires',config:{qubits:3,steps:[hadamard(0),cx(1,0),cx(2,0)]}},
 {name:'GHZ on four wires',config:{qubits:4,steps:[hadamard(0),cx(1,0),cx(2,0),cx(3,0)]}},
 {name:'Two-wire Fourier transform',config:{qubits:2,steps:fourier(2)}},
 {name:'Three-wire Fourier transform',config:{qubits:3,steps:fourier(3)}},
 {name:'SWAP transfers an excitation',config:{qubits:2,steps:[{gate:'X',target:0},{gate:'SWAP',target:0,controls:[1]}]}},
 {name:'Toffoli with both controls set',config:{qubits:3,steps:[{gate:'X',target:0},{gate:'X',target:1},{gate:'X',target:2,controls:[0,1]}]}},
 {name:'Measure a Bell pair',config:{qubits:2,steps:[hadamard(0),cx(1,0),{gate:'Measure',target:0},{gate:'Measure',target:1}]}},
 {name:'Phase kickback',config:{qubits:2,steps:[{gate:'X',target:1},hadamard(0),hadamard(1),cx(1,0),hadamard(0)]}},
 ...(['I','X','Y','Z','H','S','T','Rx','Ry','Rz'] as Gate[]).map(gate=>({name:'Single '+gate,config:{qubits:1,steps:[{gate,target:0,angle:Math.PI/2}]}})),
 ...[0,1,2,3].map(i=>{const {n,ops}=algorithm(48,i);return {name:'Grover · search '+i,config:{qubits:n,steps:ops}};}),
 ...[0,1,2,3].map(i=>{const {n,ops}=algorithm(44,i);return {name:'Superdense coding · '+i,config:{qubits:n,steps:ops}};})
];
function valid(input:unknown):input is Config{
 if(!input||typeof input!=='object')return false;
 const x=input as Config;
 if(!Number.isInteger(x.qubits)||x.qubits<1||x.qubits>8||!Array.isArray(x.steps)||x.steps.length>128)return false;
 const wire=(v:number)=>Number.isInteger(v)&&v>=0&&v<x.qubits;
 return x.steps.every(op=>{
  if(!op||!wire(op.target))return false;
  if(isMeasurement(op))return true;
  if((!simple.has(op.gate)&&op.gate!=='SWAP')||!Number.isFinite(op.angle??0))return false;
  const controls=op.controls??[];
  return Array.isArray(controls)&&controls.length<=2&&(op.gate!=='SWAP'||controls.length===1)&&controls.every(wire)&&new Set([op.target,...controls]).size===controls.length+1;
 });
}
export default function CircuitEditor(){
 const [config,setConfig]=useState<Config>(()=>{const saved=readLocal<unknown>('phase3:circuit',null);return valid(saved)?saved:presets[0].config;});
 const [history,setHistory]=useState<Config[]>([]),[future,setFuture]=useState<Config[]>([]);
 const [gate,setGate]=useState<Name>('H'),[target,setTarget]=useState(0),[control,setControl]=useState(1),[second,setSecond]=useState(2),[angle,setAngle]=useState(90);
 const [cursor,setCursor]=useState(0),[shotCount,setShots]=useState(256),[key,setKey]=useState(13),[wire,setWire]=useState(0),[message,status]=useState('');
 const mobile=globalThis.matchMedia?.('(max-width: 720px)').matches??false,max=mobile?6:8;
 function commit(next:Config){
   if(!valid(next)||next.qubits>max){status('Invalid circuit or unsupported wire placement for this device.');return;}
   setHistory([...history.slice(-63),config]);setFuture([]);setConfig(next);setCursor(0);status('');
 }
 function insert(name:Name,target:number,position=config.steps.length){
   const step:Step=name==='Measure'?{gate:'Measure',target}:name==='CNOT'||name==='Toffoli'?{gate:'X',target,controls:name==='Toffoli'?[control,second]:[control]}:name==='CZ'||name==='SWAP'?{gate:name==='CZ'?'Z':'SWAP',target,controls:[control]}:{gate:name,target,angle:angle*Math.PI/180};
   const steps=config.steps.slice();steps.splice(position,0,step);commit({...config,steps});
 }
 function move(from:number,to:number){
   if(from===to||from<0||from>=config.steps.length||to<0||to>=config.steps.length)return;
   const steps=config.steps.slice();const [step]=steps.splice(from,1);steps.splice(to,0,step);commit({...config,steps});
 }
 const result=useMemo(()=>execute(config,key,cursor),[config,key,cursor]);
 const distribution=probabilities(result.state),hasMeasurement=config.steps.slice(0,cursor).some(isMeasurement);
 const signature=useMemo(()=>JSON.stringify([config,cursor,shotCount,key]),[config,cursor,shotCount,key]);
 const [measurement,setMeasurement]=useState<{signature:string;counts:number[]|null;error?:string}|null>(null);
 useEffect(()=>{
   if(!hasMeasurement)return;
   let worker:Worker;
   try{worker=new Worker(new URL('./shot-worker.ts',import.meta.url),{type:'module'});}
   catch{setMeasurement({signature,counts:null,error:'Measurement worker unavailable.'});return;}
   worker.onmessage=e=>setMeasurement({signature,counts:e.data.counts??null,error:e.data.error});
   worker.onerror=()=>setMeasurement({signature,counts:null,error:'Measurement worker unavailable.'});
   worker.postMessage({config,cursor,shots:shotCount,seed:key});
   return ()=>worker.terminate();
 },[hasMeasurement,signature,config,cursor,shotCount,key]);
 const current=measurement?.signature===signature?measurement:null;
 const counts=hasMeasurement?current?.counts:sample(distribution,shotCount,key);
 const rho=reduced(result.state,Math.min(wire,config.qubits-1));
 const basis=(i:number)=>i.toString(2).padStart(config.qubits,'0');
 return <div className="workspace p3-lab circuit-lab">
  <aside className="panel parameters"><h2>Gate library</h2><div className="p3-gates">{gateNames.map(name=><button draggable key={name} aria-pressed={gate===name} onDragStart={e=>e.dataTransfer.setData('text/plain',name)} onClick={()=>setGate(name)}>{name}</button>)}</div>
  <label>Qubits<select value={config.qubits} onChange={e=>{const qubits=Number(e.target.value);commit({qubits,steps:config.steps.filter(op=>op.target<qubits&&(isMeasurement(op)||!(op.controls??[]).some(q=>q>=qubits)))});setTarget(0);setWire(0);}}>{Array.from({length:max},(_,i)=><option key={i}>{i+1}</option>)}</select></label>
  <label>Target wire<select value={target} onChange={e=>setTarget(Number(e.target.value))}>{Array.from({length:config.qubits},(_,i)=><option key={i}>{i}</option>)}</select></label>
  {['CNOT','CZ','Toffoli','SWAP'].includes(gate)&&<label>Control or swap wire<select value={control} onChange={e=>setControl(Number(e.target.value))}>{Array.from({length:config.qubits},(_,i)=><option key={i}>{i}</option>)}</select></label>}
  {gate==='Toffoli'&&<label>Second control<select value={second} onChange={e=>setSecond(Number(e.target.value))}>{Array.from({length:config.qubits},(_,i)=><option key={i}>{i}</option>)}</select></label>}
  {gate.startsWith('R')&&<label>Rotation (degrees)<input type="number" value={angle} onChange={e=>{if(Number.isFinite(e.target.valueAsNumber))setAngle(e.target.valueAsNumber);}}/></label>}
  <button onClick={()=>insert(gate,target)}>Add gate</button>
  <label>Circuit preset<select aria-label="Circuit preset" value="" onChange={e=>commit(presets[Number(e.target.value)].config)}><option disabled value="">Choose a circuit</option>{presets.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label>
  </aside>
  <div className="panel experiment-view"><div className="view-toolbar">
   <button onClick={()=>setCursor(config.steps.length)}>Run circuit</button><button disabled={cursor===config.steps.length} onClick={()=>setCursor(cursor+1)}>Step gate</button><button onClick={()=>setCursor(0)}>Reset state</button>
   <button disabled={!history.length} onClick={()=>{setFuture([config,...future]);setConfig(history.at(-1)!);setHistory(history.slice(0,-1));setCursor(0);}}>Undo</button>
   <button disabled={!future.length} onClick={()=>{setHistory([...history,config]);setConfig(future[0]);setFuture(future.slice(1));setCursor(0);}}>Redo</button>
  </div><div className="p3-rails" aria-label="Quantum circuit wires">
   {Array.from({length:config.qubits},(_,q)=><div className="p3-wire" key={q} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const name=e.dataTransfer.getData('text/plain') as Name;if(gateNames.includes(name))insert(name,q);}}>
    <span>q{q} |0⟩</span><div className="p3-wire-track">{config.steps.map((op,i)=>{
      const command=op.target===q?op.gate:!isMeasurement(op)&&op.controls?.includes(q)?'●':'';
      return <span className={i<cursor?'applied':''} key={i}>{command}</span>;
    })}</div>
   </div>)}
  </div><ol className="p3-step-list">{config.steps.map((op,i)=><li key={i}><span>{op.gate} · q{op.target}{!isMeasurement(op)&&op.controls?.length?' ← '+op.controls.join(', '):''}</span><button aria-label={'Move operation '+(i+1)+' earlier'} disabled={i===0} onClick={()=>move(i,i-1)}>↑</button><button aria-label={'Move operation '+(i+1)+' later'} disabled={i===config.steps.length-1} onClick={()=>move(i,i+1)}>↓</button><button aria-label={'Delete operation '+(i+1)} onClick={()=>commit({...config,steps:config.steps.filter((_,j)=>j!==i)})}>Delete</button></li>)}</ol>
  <div className="action-row"><button onClick={()=>status(writeLocal('phase3:circuit',config)?'Circuit saved on this device.':'Local storage unavailable.')}>Save circuit</button><button onClick={()=>downloadText('quantum-circuit.json',JSON.stringify({version:1,...config},null,2),'application/json')}>Export JSON</button><button disabled={!counts} onClick={()=>downloadText('quantum-probabilities.csv','state,branch_probability,shot_count\n'+distribution.map((p,i)=>basis(i)+','+p+','+counts?.[i]).join('\n'),'text/csv')}>Export CSV</button><JsonImport onError={status} accept={input=>{if(!valid(input))throw Error('Invalid circuit configuration.');commit(input);}}/></div><p role="status">{hasMeasurement&&!counts?(current?.error??'Sampling measurement shots…'):message}</p></div>
  <aside className="panel inspector"><h2>Quantum state inspector</h2>
   <label>Shots<input type="number" min="1" max="2048" value={shotCount} onChange={e=>{if(Number.isInteger(e.target.valueAsNumber))setShots(Math.max(1,Math.min(2048,e.target.valueAsNumber)));}}/></label>
   <label>Seed<input type="number" value={key} onChange={e=>{if(Number.isInteger(e.target.valueAsNumber))setKey(e.target.valueAsNumber);}}/></label>
   <label>Reduced-state wire<select value={wire} onChange={e=>setWire(Number(e.target.value))}>{Array.from({length:config.qubits},(_,i)=><option key={i}>{i}</option>)}</select></label>
   <Rows items={[['Qubits',config.qubits],['Gate count',config.steps.length],['Operations applied',cursor],['Normalization',distribution.reduce((sum,p)=>sum+p,0).toFixed(6)],['Reduced purity',rho.purity.toFixed(4)],['Bloch (x, y, z)',rho.bloch.map(v=>v.toFixed(3)).join(', ')],['Measured branch',result.outcomes.join('')||'No measurements']]}/>
   <table><thead><tr><th>State</th><th>{hasMeasurement?'Branch p':'Probability'}</th><th>Shots</th><th>Amplitude</th></tr></thead><tbody>{distribution.map((p,i)=><tr key={i}><td>|{basis(i)}⟩</td><td>{p.toFixed(4)}</td><td>{counts?.[i]??'…'}</td><td>{result.state[2*i].toFixed(3)} {result.state[2*i+1]<0?'−':'+'} {Math.abs(result.state[2*i+1]).toFixed(3)}i</td></tr>)}</tbody></table>
   <p>Wire 0 is the least-significant basis bit. Measurement collapses the inspected branch. Shots rerun the circuit when it contains measurement operations.</p>
  </aside>
 </div>;
}
export function validatePresets(){return presets.every(p=>valid(p.config)&&Math.abs(probabilities(p.config.steps.some(isMeasurement)?execute(p.config,7,p.config.steps.length).state:circuit(p.config.qubits,p.config.steps as Operation[])).reduce((a,b)=>a+b,0)-1)<1e-9);}
