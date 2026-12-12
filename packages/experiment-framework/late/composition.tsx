import {useEffect,useRef,useState} from 'react';
import {Canvas,stroke} from '../../canvas-engine';
import {download,downloadText} from '../../export-engine';
import {audible,initialMix,isMix,makeTrack,midiBytes,note,secondsPerStep,voices,wavBytes,type Track} from './audio';
import './late.css';

const key='aimer:composition:v1';
const names=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
const name=(n:number)=>names[n%12]+(Math.floor(n/12)-1);
export default function Composition(){
 const [mix,setMix]=useState(initialMix),[track,setTrack]=useState(0),[tone,setTone]=useState(60),[playing,setPlaying]=useState(false),[beat,setBeat]=useState(-1),[message,setMessage]=useState('');
 const engine=useRef<AudioContext|null>(null),analyser=useRef<AnalyserNode|null>(null),session=useRef<GainNode|null>(null);
 const current=useRef(mix),input=useRef<HTMLInputElement>(null),run=useRef(0);
 current.current=mix;
 async function audio(){
  const context=engine.current??new AudioContext();
  if(!engine.current){const a=context.createAnalyser();a.fftSize=512;a.connect(context.destination);analyser.current=a;engine.current=context;}
  await context.resume();return context;
 }
 async function preview(n:number){
  setTone(n);
  try{const c=await audio();note(c,analyser.current!,c.currentTime,n,.25,current.current.tracks[track]);}
  catch{setMessage('Audio is unavailable.');}
 }
 function stop(){
  ++run.current;setPlaying(false);setBeat(-1);session.current?.disconnect();session.current=null;
 }
 useEffect(()=>()=>{run.current++;void engine.current?.close();},[]);
 async function play(){
  const token=++run.current;
  try{
   const c=await audio();if(token!==run.current)return;
   const gain=c.createGain();gain.connect(analyser.current!);session.current=gain;
   let next=c.currentTime+.06,step=0;
   setPlaying(true);
   const tick=()=>{
    if(token!==run.current)return;
    const composition=current.current,duration=secondsPerStep(composition);
    if(next<c.currentTime-.1)next=c.currentTime+.03;
    while(next<c.currentTime+.12){
     const column=step++%composition.steps,when=next;
     for(const t of composition.tracks){const n=t.notes[column];if(n!==null&&audible(t,composition.tracks))note(c,gain,when,n,duration*.9,t);}
     window.setTimeout(()=>{if(token===run.current)setBeat(column);},Math.max(0,(when-c.currentTime)*1000));
     next+=duration;
    }
    window.setTimeout(tick,25);
   };
   tick();
  }catch{setMessage('Audio playback is unavailable.');stop();}
 }
 function update(index:number,patch:Partial<Track>){
  setMix(m=>({...m,tracks:m.tracks.map((t,i)=>i===index?{...t,...patch}:t)}));
 }
 function load(value:unknown){if(!isMix(value))throw Error('Invalid composition');stop();setMix(value);setTrack(0);}
 async function exportWave(){
  setMessage('Rendering WAV…');
  try{download('aimer-composition.wav',new Blob([await wavBytes(mix)],{type:'audio/wav'}));setMessage('WAV exported.');}catch{setMessage('WAV rendering is unavailable.');}
 }
 return <section className="panel late-lab">
  <h2>Composition and synthesis</h2>
  <div className="action-row"><button onClick={()=>playing?stop():void play()}>{playing?'Stop':'Play loop'}</button><label>Tempo <input type="number" min="45" max="200" value={mix.tempo} onChange={e=>{if(e.target.valueAsNumber>=45&&e.target.valueAsNumber<=200)setMix(m=>({...m,tempo:Math.round(e.target.valueAsNumber)}));}}/></label><label>Meter <select value={mix.steps} onChange={e=>setMix(m=>({...m,steps:Number(e.target.value)}))}><option value="12">3/4</option><option value="16">4/4</option></select></label><button disabled={mix.tracks.length===6} onClick={()=>setMix(m=>({...m,tracks:[...m.tracks,makeTrack()]}))}>Add track</button></div>
  <div className="late-grid-wrap"><table className="late-steps"><thead><tr><th>Track</th>{Array.from({length:mix.steps},(_,i)=><th key={i} className={beat===i?'current':''}>{i+1}</th>)}</tr></thead><tbody>
  {mix.tracks.map((t,i)=><tr key={i}><th><button aria-pressed={track===i} onClick={()=>setTrack(i)}>Track {i+1}</button></th>{t.notes.slice(0,mix.steps).map((n,j)=><td key={j} className={beat===j?'current':''}><button aria-label={'Track '+(i+1)+' step '+(j+1)+(n===null?' empty':' '+name(n))} aria-pressed={n!==null} onClick={()=>update(i,{notes:t.notes.map((old,index)=>index===j?old===tone?null:tone:old)})}>{n===null?'·':name(n)}</button></td>)}</tr>)}
  </tbody></table></div>
  <div className="action-row"><label>Instrument <select value={mix.tracks[track].voice} onChange={e=>update(track,{voice:voices[Number(e.target.selectedIndex)]})}>{voices.map(v=><option key={v}>{v}</option>)}</select></label><label>Volume <input type="range" min="0" max="1" step=".01" value={mix.tracks[track].volume} onChange={e=>update(track,{volume:e.target.valueAsNumber})}/></label><label>Pan <input type="range" min="-1" max="1" step=".02" value={mix.tracks[track].pan} onChange={e=>update(track,{pan:e.target.valueAsNumber})}/></label><button aria-pressed={mix.tracks[track].mute} onClick={()=>update(track,{mute:!mix.tracks[track].mute})}>Mute</button><button aria-pressed={mix.tracks[track].solo} onClick={()=>update(track,{solo:!mix.tracks[track].solo})}>Solo</button><button disabled={mix.tracks.length===1} onClick={()=>{setTrack(0);setMix(m=>({...m,tracks:m.tracks.filter((_,i)=>i!==track)}));}}>Delete selected track</button></div>
  <div className="late-keys" aria-label="Virtual keyboard">{Array.from({length:25},(_,i)=>i+48).map(n=><button key={n} aria-pressed={tone===n} className={name(n).includes('♯')?'sharp':''} onClick={()=>void preview(n)}>{name(n)}</button>)}</div>
  <Canvas className="late-scope" label="Live waveform and spectrum" running={playing} paint={(ctx,w,h)=>{
   ctx.fillStyle='#100b2c';ctx.fillRect(0,0,w,h);const a=analyser.current;
   if(!a||!playing)return;
   const buffer=new Uint8Array(a.fftSize);a.getByteTimeDomainData(buffer);
   stroke(ctx,Array.from(buffer,(v,i)=>[i*w/buffer.length,h*.3+(v-128)*h*.003]),'#ef83ff',1.5);
   const freq=new Uint8Array(a.frequencyBinCount);a.getByteFrequencyData(freq);
   ctx.fillStyle='#ffc96d';for(let i=0;i<80;i++){const bar=freq[i]*h*.0014;ctx.fillRect(i*w/80,h-bar,Math.max(1,w/80-2),bar);}
  }}/>
  <div className="action-row"><button onClick={()=>{try{localStorage.setItem(key,JSON.stringify(mix));setMessage('Composition saved on this device.');}catch{setMessage('Local storage is unavailable.');}}}>Save composition</button><button onClick={()=>{try{load(JSON.parse(localStorage.getItem(key)??'null'));setMessage('Saved composition loaded.');}catch{setMessage('No valid saved composition.');}}}>Load composition</button><button onClick={()=>input.current?.click()}>Import JSON</button><input ref={input} hidden type="file" accept=".json,application/json" onChange={async e=>{const node=e.currentTarget,file=node.files?.[0];node.value='';if(!file)return;try{if(file.size>25000)throw Error();load(JSON.parse(await file.text()));setMessage('Composition imported.');}catch{setMessage('Invalid composition file.');}}}/><button onClick={()=>downloadText('aimer-composition.json',JSON.stringify(mix),'application/json')}>JSON</button><button onClick={()=>download('aimer-composition.mid',new Blob([Uint8Array.from(midiBytes(mix))],{type:'audio/midi'}))}>MIDI</button><button onClick={()=>void exportWave()}>WAV</button></div>
  <p role="status">{message}</p>
 </section>;
}
