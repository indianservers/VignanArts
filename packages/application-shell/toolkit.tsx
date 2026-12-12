import {useEffect,useMemo,useRef,useState} from 'react';
import {Canvas,orb,stroke} from '../canvas-engine';
import {Equation} from '../equation-engine';
import {Chart} from '../chart-engine';
import {downloadCanvas,downloadText} from '../export-engine';
import {builders,experiments,studioUrl} from '../experiment-registry';
import {releaseModel} from '../experiment-framework/release-models';
import {releaseModelIds} from '../experiment-registry/workbench';
import {atTime,decodeScene,transferValues,type Layer,type Scene} from '../experiment-framework/release-config';
import type {Frame,Model} from '../experiment-framework/models';
import {readLocal,writeLocal} from '../local-storage';
import './toolkit.css';

const entries=[...experiments,...builders].filter(e=>releaseModelIds.includes(e.id)&&e.status!=='Upcoming');
const find=(id:string)=>entries.find(e=>e.id===id)!;
const newLayer=(id='1.1'):Layer=>({id,values:[],points:[],opacity:1,scale:1,rotation:0,caption:'',keys:[]});
const defaultScene:Scene={version:1,layers:[newLayer()],duration:8,art:false,blend:'screen',zoom:1};
function render(c:CanvasRenderingContext2D,w:number,h:number,frame:Frame,layer:Layer,zoom:number,glow:boolean){
 const extent=Math.min(w,h)*.46*zoom;
 const project=([x,y]:[number,number]):[number,number]=>[extent*x,-extent*y];
 c.save();c.translate(w/2,h/2);c.rotate(layer.rotation*Math.PI/180);c.scale(layer.scale,layer.scale);c.globalAlpha=layer.opacity;
 for(const l of frame.lines)stroke(c,l.points.filter(p=>p.every(Number.isFinite)).map(project),l.color??'#a275fa',l.width??2,glow?7:0);
 for(const dot of frame.dots){
  const [x,y]=project(dot.point);if(!Number.isFinite(x)||!Number.isFinite(y))continue;
  if(glow)orb(c,x,y,dot.radius,dot.color??'#ffd381');
  else{c.fillStyle=dot.color??'#ffd381';c.beginPath();c.arc(x,y,dot.radius,0,Math.PI*2);c.fill();}
 }
 c.restore();
}
export default function Toolkit({initialId}:{initialId?:string}){
 const [scene,setScene]=useState<Scene>(()=>({...defaultScene,layers:[newLayer(entries.some(e=>e.id===initialId)?initialId:undefined)]}));
 const [definitions,setDefinitions]=useState<Record<string,Model>>({}),[selected,setSelected]=useState(0),[time,setTime]=useState(0),[playing,setPlaying]=useState(false),[reverse,setReverse]=useState(false);
 const [glow,setGlow]=useState(true),[format,setFormat]=useState(1920),[transparent,setTransparent]=useState(false),[branding,setBranding]=useState(true),[status,setStatus]=useState(''),[classroom,setClassroom]=useState(false);
 const [chart,setChart]=useState(0),[presentation,setPresentation]=useState<HTMLDivElement|null>(null);
 const file=useRef<HTMLInputElement>(null);
 const {layers,duration,art,blend,zoom}=scene;
 const layer=layers[selected]??layers[0],model=definitions[layer.id];
 const ids=layers.map(l=>l.id).join(',');
 useEffect(()=>{
  let alive=true;
  void Promise.all(ids.split(',').map(async id=>[id,await releaseModel(find(id))] as const)).then(result=>{
   if(alive)setDefinitions(Object.fromEntries(result.filter((entry):entry is readonly [string,Model]=>Boolean(entry[1]))));
  }).catch(()=>{if(alive)setStatus('A model could not load.');});
  return()=>{alive=false;};
 },[ids]);
 useEffect(()=>{
  if(!playing)return;
  let request=0,then=performance.now();
  const tick=(now:number)=>{
   const delta=document.hidden?0:Math.min(.08,(now-then)/1000);then=now;
   setTime(t=>(t+(reverse?-delta:delta)+duration)%duration);
   request=requestAnimationFrame(tick);
  };
  request=requestAnimationFrame(tick);return()=>cancelAnimationFrame(request);
 },[playing,duration,reverse]);
 const frames=useMemo(()=>layers.map(l=>{
  const definition=definitions[l.id];
  return definition?.frame(atTime(l,definition.parameters,Math.min(time,duration)/duration),time,l.id==='6.2'?l.points:[]);
 }),[layers,time,duration,definitions]);
 const frame=frames[selected],series=frame?.data?.[chart]??frame?.data?.[0];
 const summary=series?.points.length?series.points.reduce((acc,p)=>({min:Math.min(acc.min,p[1]),max:Math.max(acc.max,p[1]),total:acc.total+p[1]}),{min:Infinity,max:-Infinity,total:0}):undefined;
 function update(patch:Partial<Layer>){setScene(s=>({...s,layers:s.layers.map((l,i)=>i===selected?{...l,...patch}:l)}));}
 function restore(raw:string){
  const parsed=decodeScene(raw,releaseModelIds);
  if(!parsed){setStatus('Invalid or unsupported workspace project.');return;}
  setPlaying(false);setTime(0);setSelected(0);setChart(0);setScene(parsed);setStatus('Workspace loaded.');
 }
 function paint(c:CanvasRenderingContext2D,w:number,h:number,omit=false){
  if(!omit){const gradient=c.createLinearGradient(0,0,w,h);gradient.addColorStop(0,'#171134');gradient.addColorStop(1,'#0b1a3a');c.fillStyle=gradient;c.fillRect(0,0,w,h);}
  if(art){c.globalCompositeOperation=blend;frames.forEach((f,i)=>{if(f)render(c,w,h,f,layers[i],zoom,glow);});c.globalCompositeOperation='source-over';}
 }
 async function png(){
  const canvas=document.createElement('canvas');canvas.width=format;canvas.height=Math.round(format*9/16);
  const c=canvas.getContext('2d');if(!c)return;
  paint(c,canvas.width,canvas.height,transparent);
  if(!art){
   const columns=layers.length===1?1:2,rows=Math.ceil(layers.length/columns),w=canvas.width/columns,h=canvas.height/rows;
   frames.forEach((f,i)=>{if(f){c.save();c.translate(i%columns*w,Math.floor(i/columns)*h);c.beginPath();c.rect(0,0,w,h);c.clip();render(c,w,h,f,layers[i],zoom,glow);c.restore();}});
  }
  if(branding){c.fillStyle=transparent?'#765da3':'#e9dcff';c.font=Math.max(14,format/90)+'px sans-serif';c.fillText('AIMER Discovery Studios',18,canvas.height-20);}
  downloadCanvas('aimer-workspace.png',canvas);
 }
 const labels=layers.map(l=>find(l.id).name);
 return <div className="release-toolkit">
  <h1>Scientific Workbench</h1>
  <div className="action-row"><button aria-pressed={!art} onClick={()=>setScene(s=>({...s,art:false}))}>Compare views</button><button aria-pressed={art} onClick={()=>setScene(s=>({...s,art:true}))}>Layer artwork</button><button disabled={layers.length>=4} onClick={()=>{setSelected(layers.length);setScene(s=>({...s,layers:[...s.layers,newLayer(layer.id)]}));}}>Add view</button><button disabled={layers.length<=1} onClick={()=>{setScene(s=>({...s,layers:s.layers.filter((_,i)=>i!==selected)}));setSelected(0);}}>Remove selected view</button><button aria-pressed={classroom} onClick={()=>setClassroom(!classroom)}>{classroom?'Exit classroom':'Classroom'}</button><button onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void presentation?.requestFullscreen().catch(()=>setStatus('Fullscreen is unavailable.'));}}>Fullscreen</button></div>
  <div className="panel release-presentation" ref={setPresentation}>
   <div className="action-row" aria-label="Simulation timeline"><button onClick={()=>setPlaying(!playing)}>{playing?'Pause':'Play'}</button><button onClick={()=>{setPlaying(false);setTime(0);}}>Restart</button><button onClick={()=>setTime(t=>Math.min(duration,t+1/30))}>Step</button><label><input type="checkbox" checked={reverse} onChange={e=>setReverse(e.target.checked)}/> Reverse</label><label>Timeline <input aria-label="Timeline" type="range" min="0" max={duration} step=".01" value={time} onChange={e=>{setPlaying(false);setTime(e.target.valueAsNumber);}}/> {time.toFixed(2)} s</label><label>Duration <select value={duration} onChange={e=>{setTime(0);setScene(s=>({...s,duration:Number(e.target.value)}));}}>{[2,4,8,12,16,20].map(n=><option key={n}>{n}</option>)}</select></label></div>
   {art?<Canvas className="release-canvas" label="Combined scientific artwork" running={false} paint={(c,w,h)=>paint(c,w,h)}/>:<div className={'release-views count-'+layers.length}>{layers.map((l,i)=><article key={i}>
    <h2>{labels[i]}</h2><Canvas className="release-canvas" label={labels[i]+' computed view '+(i+1)} running={false}
    onPoint={l.id==='6.2'?(x,y)=>{setScene(s=>({...s,layers:s.layers.map((item,k)=>k===i?{...item,points:[...item.points.slice(-3),[x,y]]}:item)}));}:undefined}
    paint={(c,w,h)=>{c.fillStyle='#100d2c';c.fillRect(0,0,w,h);const f=frames[i];if(f)render(c,w,h,f,l,zoom,glow);}}/>{l.caption&&<p>{l.caption}</p>}
    {classroom&&definitions[l.id]&&<><Equation formula={definitions[l.id].formula}/><p>{frames[i]?.metrics.map(([name,value])=>name+' '+value).join(' · ')}</p></>}
   </article>)}</div>}
  </div>
  {!classroom&&<><div className="panel release-editor">
   <h2>View settings</h2><div className="action-row"><label>Selected view <select value={selected} onChange={e=>{setSelected(Number(e.target.value));setChart(0);}}>{layers.map((_,i)=><option key={i} value={i}>View {i+1}</option>)}</select></label>
   <label>Scientific model <select value={layer.id} onChange={e=>{setChart(0);update(newLayer(e.target.value));}}>{entries.map(e=><option value={e.id} key={e.id}>{e.name}</option>)}</select></label><a className="button" target="_blank" rel="noopener" href={studioUrl(find(layer.id).studioId,'/experiment/'+find(layer.id).slug)}>Open original experiment</a></div>
   {layer.id==='6.2'&&<p>Tap the plot to add up to four initially stationary bodies. The model computes their mutually coupled Newtonian motion. <button onClick={()=>update({points:[]})}>Clear bodies</button></p>}
   {model&&<><Equation formula={model.formula}/><p>{model.explanation}</p><div className="release-fields">{model.parameters.map((p,i)=>{
    const value=transferValues(model.parameters,layer.values.map((x,j)=>[j,x]))[i];
    const set=(n:number)=>{const values=model.parameters.map((pr,j)=>j===i?n:layer.values[j]??pr.value);update({values:transferValues(model.parameters,values.map((v,k)=>[k,v]))});};
    const end=layer.keys.find(k=>k.parameter===i)?.end;
    return <div key={p.label}><label>{p.label} {p.unit&&'('+p.unit+')'} {p.choices?<select value={value} onChange={e=>set(Number(e.target.value))}>{p.choices.map((choice,j)=><option key={j} value={j}>{choice}</option>)}</select>:<input type="number" min={p.min} max={p.max} step={p.step} value={value} onChange={e=>{if(e.target.value&&Number.isFinite(e.target.valueAsNumber))set(e.target.valueAsNumber);}}/>}</label>
    {!p.choices&&<label>End keyframe <input type="number" min={p.min} max={p.max} step={p.step} value={end??''} onChange={e=>{const n=e.target.valueAsNumber,keys=layer.keys.filter(k=>k.parameter!==i);update({keys:Number.isFinite(n)&&n>=p.min&&n<=p.max?[...keys,{parameter:i,end:n}]:keys});}}/></label>}</div>;
   })}</div></>}
   <div className="action-row"><label>Note <input maxLength={100} value={layer.caption} onChange={e=>update({caption:e.target.value})}/></label><label>Zoom <input type="range" min=".5" max="2" step=".05" value={zoom} onChange={e=>setScene(s=>({...s,zoom:e.target.valueAsNumber}))}/></label><label><input type="checkbox" checked={glow} onChange={e=>setGlow(e.target.checked)}/> Glow</label></div>
   {art&&<div className="action-row"><label>Opacity <input type="range" min=".1" max="1" step=".05" value={layer.opacity} onChange={e=>update({opacity:e.target.valueAsNumber})}/></label><label>Rotation <input type="range" min="-180" max="180" value={layer.rotation} onChange={e=>update({rotation:e.target.valueAsNumber})}/></label><label>Scale <input type="range" min=".25" max="2" step=".05" value={layer.scale} onChange={e=>update({scale:e.target.valueAsNumber})}/></label><label>Blend <select value={blend} onChange={e=>setScene(s=>({...s,blend:e.target.value as Scene['blend']}))}><option>screen</option><option>lighter</option><option>source-over</option></select></label></div>}
  </div>
  {frame&&<section className="panel release-editor"><h2>Scientific Data Inspector</h2><dl>{frame.metrics.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>
   {series&&summary&&<><label>Data series <select value={Math.min(chart,frame.data!.length-1)} onChange={e=>setChart(Number(e.target.value))}>{frame.data!.map((s,i)=><option value={i} key={i}>{s.label}</option>)}</select></label><Chart label={series.label} points={series.points}/><p>{series.points.length} samples · min {summary.min.toPrecision(5)} · max {summary.max.toPrecision(5)} · mean {(summary.total/series.points.length).toPrecision(5)}</p><details><summary>Sampled coordinates</summary><table><thead><tr><th>X</th><th>Y</th></tr></thead><tbody>{series.points.slice(0,200).map(([x,y],i)=><tr key={i}><td>{x.toPrecision(6)}</td><td>{y.toPrecision(6)}</td></tr>)}</tbody></table></details><button onClick={()=>downloadText('aimer-series.csv','x,y\n'+series.points.map(p=>p.join(',')).join('\n'),'text/csv')}>Export CSV</button></>}
  </section>}
  <section className="panel release-editor"><h2>Export and project files</h2><div className="action-row"><label>Resolution <select value={format} onChange={e=>setFormat(Number(e.target.value))}>{[1920,2560,3840].map(n=><option key={n} value={n}>{n} × {n*9/16}</option>)}</select></label><label><input type="checkbox" checked={transparent} onChange={e=>setTransparent(e.target.checked)}/> Transparent PNG</label><label><input type="checkbox" checked={branding} onChange={e=>setBranding(e.target.checked)}/> Branding</label><button disabled={!frames.some(Boolean)} onClick={()=>void png()}>Export PNG</button><button onClick={()=>downloadText('aimer-workspace.json',JSON.stringify(scene,null,2),'application/json')}>Export project JSON</button><button onClick={()=>setStatus(writeLocal('scientific-workbench',scene)?'Workspace saved.':'Storage unavailable.')}>Save workspace</button><button onClick={()=>restore(JSON.stringify(readLocal('scientific-workbench',null)))}>Load saved workspace</button><button onClick={()=>file.current?.click()}>Import project JSON</button><input type="file" ref={file} hidden accept=".json,application/json" onChange={async e=>{const input=e.currentTarget,chosen=input.files?.[0];input.value='';if(chosen){if(chosen.size>48000)setStatus('Project exceeds 48 KB.');else restore(await chosen.text());}}}/></div><p role="status">{status}</p></section></>}
 </div>;
}
