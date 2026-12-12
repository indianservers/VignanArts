export type Voice='sine'|'triangle'|'square'|'sawtooth';
export type Track={voice:Voice;notes:(number|null)[];volume:number;pan:number;mute:boolean;solo:boolean};
export type Mix={tempo:number;steps:number;tracks:Track[]};
export const voices:Voice[]=['sine','triangle','square','sawtooth'];
export const makeTrack=(voice:Voice='sine'):Track=>({voice,notes:Array.from({length:16},()=>null),volume:.55,pan:0,mute:false,solo:false});
export const initialMix=():Mix=>({tempo:108,steps:16,tracks:[
 {...makeTrack('triangle'),notes:[60,null,null,null,64,null,null,null,67,null,null,null,64,null,null,null]},
 {...makeTrack('sine'),notes:[48,null,null,null,null,null,null,null,55,null,null,null,null,null,null,null]}
]});
export function isMix(value:unknown):value is Mix{
 if(!value||typeof value!=='object')return false;
 const {tempo,steps,tracks}=value as Mix;
 return Number.isInteger(tempo)&&tempo>=45&&tempo<=200&&[12,16].includes(steps)&&Array.isArray(tracks)&&tracks.length>=1&&tracks.length<=6&&tracks.every(t=>t&&voices.includes(t.voice)&&typeof t.mute==='boolean'&&typeof t.solo==='boolean'&&Number.isFinite(t.volume)&&t.volume>=0&&t.volume<=1&&Number.isFinite(t.pan)&&Math.abs(t.pan)<=1&&Array.isArray(t.notes)&&t.notes.length===16&&t.notes.every(n=>n===null||Number.isInteger(n)&&n>=48&&n<=84));
}
export const audible=(track:Track,tracks:Track[])=>!track.mute&&(!tracks.some(t=>t.solo)||track.solo);
export const secondsPerStep=(mix:Mix)=>15/mix.tempo;
export function note(context:BaseAudioContext,destination:AudioNode,at:number,midi:number,duration:number,track:Track){
 const oscillator=context.createOscillator(),volume=context.createGain(),pan=context.createStereoPanner();
 oscillator.type=track.voice;oscillator.frequency.value=440*2**((midi-69)/12);pan.pan.value=track.pan;
 const peak=.08*track.volume;
 volume.gain.setValueAtTime(0,at);
 volume.gain.linearRampToValueAtTime(peak,at+.018);
 volume.gain.linearRampToValueAtTime(peak*.55,at+Math.max(.019,duration*.68));
 volume.gain.linearRampToValueAtTime(0,at+duration);
 oscillator.connect(volume).connect(pan).connect(destination);
 oscillator.start(at);oscillator.stop(at+duration+.006);
 oscillator.onended=()=>{oscillator.disconnect();volume.disconnect();pan.disconnect();};
}
export function midiBytes(mix:Mix){
 const chunk=(label:string,body:number[])=>[...Array.from(label,c=>c.charCodeAt(0)),body.length>>>24,(body.length>>>16)&255,(body.length>>>8)&255,body.length&255,...body];
 const ticks=120;
 const delta=(n:number)=>n<128?[n]:[128|(n>>7),n&127];
 const micros=Math.round(60e6/mix.tempo);
 const tempo=chunk('MTrk',[0,255,81,3,micros>>16,(micros>>8)&255,micros&255,0,255,88,4,mix.steps/4,2,24,8,...delta(mix.steps*ticks),255,47,0]);
 const active=mix.tracks.filter(t=>audible(t,mix.tracks));
 const tracks=active.map((track,channel)=>{
  const programs=[80,81,82,83],data=[0,192|channel,programs[voices.indexOf(track.voice)]];
  let last=0;
  for(let step=0;step<mix.steps;step++){
   const n=track.notes[step];if(n===null)continue;
   data.push(...delta(step*ticks-last),144|channel,n,Math.max(1,Math.round(track.volume*90)),90,128|channel,n,0);
   last=step*ticks+90;
  }
  return chunk('MTrk',data.concat(delta(mix.steps*ticks-last),255,47,0));
 });
 return new Uint8Array([...chunk('MThd',[0,1,0,tracks.length+1,1,224]),...tempo,...tracks.flat()]);
}
export async function wavBytes(mix:Mix){
 const rate=22050,step=secondsPerStep(mix),samples=Math.ceil(rate*(step*mix.steps+.04));
 const context=new OfflineAudioContext(2,samples,rate);
 mix.tracks.filter(t=>audible(t,mix.tracks)).forEach(track=>track.notes.slice(0,mix.steps).forEach((n,i)=>{if(n!==null)note(context,context.destination,i*step,n,step*.9,track);}));
 const rendered=await context.startRendering(),bytes=new ArrayBuffer(44+samples*4),view=new DataView(bytes);
 const str=(offset:number,s:string)=>Array.from(s).forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
 str(0,'RIFF');view.setUint32(4,bytes.byteLength-8,true);str(8,'WAVEfmt ');view.setUint32(16,16,true);
 view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,rate,true);view.setUint32(28,rate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);
 str(36,'data');view.setUint32(40,samples*4,true);
 for(let channel=0;channel<2;channel++)rendered.getChannelData(channel).forEach((v,i)=>view.setInt16(44+i*4+channel*2,Math.round(Math.max(-1,Math.min(1,v))*32767),true));
 return bytes;
}
