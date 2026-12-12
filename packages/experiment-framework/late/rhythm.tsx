import {useEffect,useRef,useState} from 'react';
import {Canvas,stroke} from '../../canvas-engine';
import {makeTrack,note} from './audio';
import './late.css';

const patterns=[{name:'Adi tala · 4 + 2 + 2',beats:8,accents:[0,4,6]},{name:'Rupaka · 2 + 4 illustration',beats:6,accents:[0,2]},{name:'Teentaal · 4 + 4 + 4 + 4',beats:16,accents:[0,4,12]}];
export default function Rhythm(){
 const [kind,setKind]=useState(0),[bpm,setBpm]=useState(90),[sub,setSub]=useState(2),[counter,setCounter]=useState(3),[playing,setPlaying]=useState(false);
 const [accents,setAccents]=useState<number[]>(patterns[0].accents);
 const audio=useRef<AudioContext|null>(null),gain=useRef<GainNode|null>(null),generation=useRef(0),epoch=useRef(0);
 const pattern=patterns[kind],length=pattern.beats*60/bpm;
 const stop=()=>{generation.current++;gain.current?.disconnect();gain.current=null;setPlaying(false);};
 useEffect(()=>()=>{generation.current++;void audio.current?.close();},[]);
 async function play(){
  const session=++generation.current,c=audio.current??new AudioContext();audio.current=c;await c.resume();
  if(session!==generation.current)return;
  const output=c.createGain();output.connect(c.destination);gain.current=output;
  const start=c.currentTime+.07;epoch.current=start;setPlaying(true);
  let first=0,second=0;
  const tick=()=>{
   if(session!==generation.current)return;
   const horizon=c.currentTime+.15;
   while(start+first*length/(pattern.beats*sub)<horizon){
    const at=start+first*length/(pattern.beats*sub),beat=Math.floor(first/sub)%pattern.beats;
    if(at>=c.currentTime-.01){
     const strong=first%sub===0&&accents.includes(beat);
     note(c,output,Math.max(at,c.currentTime),strong?49:first%sub===0?45:65,.075,{...makeTrack('triangle'),volume:strong?.8:first%sub===0?.55:.3});
    }
    first++;
   }
   while(counter&&start+second*length/counter<horizon){
    const at=start+second*length/counter;
    if(at>=c.currentTime-.01)note(c,output,Math.max(at,c.currentTime),70,.066,{...makeTrack(),volume:.45,pan:.52});
    second++;
   }
   window.setTimeout(tick,25);
  };
  tick();
 }
 return <section className="panel late-lab"><h2>Rhythm and Tala Builder</h2><div className="action-row"><label>Cycle <select value={kind} onChange={e=>{stop();const i=Number(e.target.value);setKind(i);setAccents(patterns[i].accents);}}>{patterns.map((p,i)=><option key={p.name} value={i}>{p.name}</option>)}</select></label><label>BPM <input type="range" min="45" max="170" value={bpm} onChange={e=>{stop();setBpm(e.target.valueAsNumber);}}/> {bpm}</label><label>Subdivision <select value={sub} onChange={e=>{stop();setSub(Number(e.target.value));}}>{[1,2,3,4].map(n=><option key={n}>{n}</option>)}</select></label><label>Counter pulse <select value={counter} onChange={e=>{stop();setCounter(Number(e.target.value));}}>{[0,2,3,4,5,7].map(n=><option key={n}>{n}</option>)}</select></label><button onClick={()=>playing?stop():void play()}>{playing?'Stop rhythm':'Play rhythm'}</button></div>
 <Canvas className="late-visual" label="Tala and counter-rhythm wheel" running={playing} paint={(ctx,w,h)=>{
  ctx.fillStyle='#150e31';ctx.fillRect(0,0,w,h);const r=Math.min(w,h)*.36;
  const pos=(f:number,scale:number):[number,number]=>[w/2+r*scale*Math.sin(2*Math.PI*f),h/2-r*scale*Math.cos(2*Math.PI*f)];
  for(const [n,scale] of [[pattern.beats*sub,1],[counter,.68]])for(let i=0;i<n;i++){
   const [x,y]=pos(i/n,scale),strong=scale===1&&i%sub===0&&accents.includes(i/sub);
   ctx.fillStyle=strong?'#ffd688':scale===1?'#d091fb':'#52e2ed';ctx.beginPath();ctx.arc(x,y,strong?7:scale===1&&i%sub!==0?2.5:4,0,7);ctx.fill();
  }
  if(playing)stroke(ctx,[[w/2,h/2],pos(Math.max(0,(audio.current?.currentTime??0)-epoch.current)/length,1.12)],'#ffd688',2);
 }}/>
 <div className="late-choices">{Array.from({length:pattern.beats},(_,i)=><button key={i} aria-pressed={accents.includes(i)} onClick={()=>{stop();setAccents(a=>a.includes(i)?a.filter(v=>v!==i):[...a,i]);}}>Accent {i+1}</button>)}</div>
 <p>{pattern.beats} beats per cycle · {length.toFixed(2)} s. Synthesized clicks mark the divisions. Teentaal’s unaccented third division corresponds to khali in this illustration.</p></section>;
}
