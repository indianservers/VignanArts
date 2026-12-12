import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,stroke} from '../../canvas-engine';
import {downloadText} from '../../export-engine';
import {dataset,forward,initialize,measure,trainEpoch,type Activation} from './network';
import './late.css';

export default function Neural(){
 const [kind,setKind]=useState(0),[hidden,setHidden]=useState([6,4]),[activation,setActivation]=useState<Activation>('tanh');
 const [rate,setRate]=useState(.3),[batch,setBatch]=useState(16),[limit,setLimit]=useState(150),[running,setRunning]=useState(false);
 const [test,setTest]=useState([.5,-.35]),[selected,setSelected]=useState([0,0]);
 const run=useRef({layers:initialize([2,6,4,1],731),epoch:0,history:[] as [number,number][],gradient:0});
 const [revision,refresh]=useState(0),active=run.current;
 const data=useMemo(()=>dataset(kind,181,144),[kind]),validation=useMemo(()=>dataset(kind,941,80),[kind]);
 function reset(widths=hidden){setRunning(false);run.current={layers:initialize([2,...widths,1],731),epoch:0,history:[],gradient:0};setSelected([0,0]);refresh(v=>v+1);}
 useEffect(()=>{
  if(!running)return;
  let handle=0;
  const update=()=>{
   const state=run.current;
   for(let i=0;i<3&&state.epoch<limit;i++){
    state.gradient=trainEpoch(state.layers,data,activation,rate,batch);
    state.epoch++;
    state.history.push([state.epoch,measure(state.layers,data,activation).loss]);
   }
   refresh(v=>v+1);
   if(state.epoch<limit)handle=requestAnimationFrame(update);else setRunning(false);
  };
  handle=requestAnimationFrame(update);return()=>cancelAnimationFrame(handle);
 },[running,rate,batch,limit,data,activation]);
 const metrics=useMemo(()=>({train:measure(active.layers,data,activation),validation:measure(active.layers,validation,activation)}),[active,data,validation,activation,revision]);
 const activations=forward(active.layers,test,activation);
 const layer=active.layers[selected[0]],row=layer.rows[selected[1]];
 function updateParameter(index:number,value:number){
  if(!Number.isFinite(value))return;setRunning(false);
  const bounded=Math.max(-12,Math.min(12,value));
  if(index===row.length)layer.bias[selected[1]]=bounded;else row[index]=bounded;
  refresh(v=>v+1);
 }
 return <section className="panel late-lab">
  <h2>Train a classifier</h2>
  <div className="action-row"><label>Dataset <select value={kind} onChange={e=>{setKind(Number(e.target.value));reset();}}><option value="0">XOR regions</option><option value="1">Concentric rings</option><option value="2">Spirals</option><option value="3">Linear separator</option></select></label><label>Activation <select value={activation} onChange={e=>{setActivation(e.target.value as Activation);reset();}}>{['tanh','relu','sigmoid'].map(v=><option key={v}>{v}</option>)}</select></label><button disabled={hidden.length===3} onClick={()=>{const widths=[...hidden,4];setHidden(widths);reset(widths);}}>Add hidden layer</button><button disabled={!hidden.length} onClick={()=>{const widths=hidden.slice(0,-1);setHidden(widths);reset(widths);}}>Remove hidden layer</button>{hidden.map((width,i)=><label key={i}>Width {i+1} <select value={width} onChange={e=>{const next=hidden.map((v,j)=>i===j?Number(e.target.value):v);setHidden(next);reset(next);}}>{Array.from({length:8},(_,j)=><option key={j}>{j+1}</option>)}</select></label>)}</div>
  <div className="action-row"><label>Learning rate <input type="range" min=".01" max="1" step=".01" value={rate} onChange={e=>setRate(e.target.valueAsNumber)}/> {rate}</label><label>Batch size <select value={batch} onChange={e=>setBatch(Number(e.target.value))}>{[1,4,8,16,32,48].map(v=><option key={v}>{v}</option>)}</select></label><label>Target epochs <select value={limit} onChange={e=>setLimit(Number(e.target.value))}>{[30,75,150,300,600].map(v=><option key={v}>{v}</option>)}</select></label><button disabled={!running&&active.epoch>=limit} onClick={()=>setRunning(v=>!v)}>{running?'Pause':'Train / resume'}</button><button onClick={()=>reset()}>Reset weights</button><button onClick={()=>downloadText('aimer-training.json',JSON.stringify({epoch:active.epoch,layers:active.layers,loss:active.history,metrics}),'application/json')}>Export JSON</button></div>
  <div className="late-visual-grid"><Canvas className="late-visual" label="Computed decision boundary" running={false} onPoint={(x,y)=>setTest([2*x-1,1-2*y])} paint={(ctx,w,h)=>{
   const n=31;
   for(let i=0;i<n;i++)for(let j=0;j<n;j++){
    const p=forward(active.layers,[2*(i+.5)/n-1,1-2*(j+.5)/n],activation).at(-1)![0];
    ctx.fillStyle='rgb('+Math.round(34+106*p)+','+Math.round(29+33*p)+','+Math.round(87+32*(1-p))+')';ctx.fillRect(i*w/n,j*h/n,w/n+1,h/n+1);
   }
   data.forEach(([x,y,label])=>{ctx.fillStyle=label?'#ffcf77':'#54efff';ctx.beginPath();ctx.arc((x+1)*w/2,(1-y)*h/2,2.5,0,7);ctx.fill();});
   ctx.strokeStyle='#fff';ctx.strokeRect((test[0]+1)*w/2-4,(1-test[1])*h/2-4,8,8);
  }}/><Canvas className="late-visual" label="Measured training loss history" running={false} paint={(ctx,w,h)=>{
   ctx.fillStyle='#140f32';ctx.fillRect(0,0,w,h);const points=active.history,max=Math.max(1,...points.map(p=>p[1]));
   if(points.length>1)stroke(ctx,points.map(([epoch,loss])=>[8+(w-16)*epoch/Math.max(limit,active.epoch),h-8-(h-16)*loss/max]),'#65eaff',2);
  }}/></div>
  <dl className="late-metrics"><div><dt>Epoch</dt><dd>{active.epoch}</dd></div><div><dt>Training loss</dt><dd>{metrics.train.loss.toFixed(4)}</dd></div><div><dt>Validation loss</dt><dd>{metrics.validation.loss.toFixed(4)}</dd></div><div><dt>Validation accuracy</dt><dd>{(100*metrics.validation.accuracy).toFixed(1)}%</dd></div><div><dt>Largest batch bias gradient</dt><dd>{active.gradient.toExponential(2)}</dd></div><div><dt>Predicted class 1 probability</dt><dd>{activations.at(-1)![0].toFixed(4)}</dd></div></dl>
  <p>Validation confusion matrix, rows actual and columns predicted.</p><table><tbody><tr><td>{metrics.validation.confusion[0]}</td><td>{metrics.validation.confusion[1]}</td></tr><tr><td>{metrics.validation.confusion[2]}</td><td>{metrics.validation.confusion[3]}</td></tr></tbody></table>
  <details><summary>Inspect neurons</summary><div className="action-row"><label>Layer <select value={selected[0]} onChange={e=>setSelected([Number(e.target.value),0])}>{active.layers.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label><label>Neuron <select value={selected[1]} onChange={e=>setSelected([selected[0],Number(e.target.value)])}>{layer.rows.map((_,i)=><option key={i} value={i}>{i+1}</option>)}</select></label><span>Activation {activations[selected[0]+1][selected[1]].toFixed(4)}</span>{[...row,layer.bias[selected[1]]].map((value,i)=><label key={i}>{i===row.length?'Bias':'Weight '+(i+1)} <input type="number" step=".1" min="-12" max="12" value={Number(value.toFixed(4))} onChange={e=>updateParameter(i,e.target.valueAsNumber)}/></label>)}</div></details>
  <p>Mini-batch gradient descent minimizes binary cross-entropy. Points in the validation set are generated independently from the same toy distribution.</p>
 </section>;
}
