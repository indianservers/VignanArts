import {useEffect,useRef,useState} from 'react';
import {note,makeTrack} from './audio';
import './late.css';

const names='Kanakangi Ratnangi Ganamurti Vanaspati Manavati Tanarupi Senavati Hanumatodi Dhenuka Natakapriya Kokilapriya Rupavati Gayakapriya Vakulabharanam Mayamalavagowla Chakravakam Suryakantam Hatakambari Jhankaradhwani Natabhairavi Keeravani Kharaharapriya Gourimanohari Varunapriya Mararanjani Charukesi Sarasangi Harikambhoji Dheerasankarabharanam Naganandini Yagapriya Ragavardhini Gangeyabhushani Vagadheeswari Shulini Chalanata Salagam Jalarnavam Jhalavarali Navaneetam Pavani Raghupriya Gavambodhi Bhavapriya Shubhapantuvarali Shadvidamargini Suvarnangi Divyamani Dhavalambari Namanarayani Kamavardhani Ramapriya Gamanashrama Vishwambhari Shamalangi Shanmukhapriya Simhendramadhyamam Hemavati Dharmavati Neetimati Kantamani Rishabhapriya Latangi Vachaspati Mechakalyani Chitrambari Sucharitra Jyotiswarupini Dhatuvardhani Nasikabhushani Kosalam Rasikapriya'.split(' ');
const pairs=[[1,2],[1,3],[1,4],[2,3],[2,4],[3,4]];
export function mela(index:number){const [r,g]=pairs[Math.floor(index%36/6)],[d,n]=pairs[index%6];return [0,r,g,index<36?5:6,7,d+7,n+7,12];}
const janya:[string,number[],number[],string][]=[
 ['Revathi',[0,1,5,7,10,12],[12,10,7,5,1,0],'The open space between Ri and Ma is a useful listening cue.'],
 ['Mohanam',[0,2,4,7,9,12],[12,9,7,4,2,0],'Try Ga–Pa–Dha–Pa, then return through Ga.'],
 ['Hamsadhwani',[0,2,4,7,11,12],[12,11,7,4,2,0],'Listen for Ni approaching upper Sa and the leap from Ga to Pa.'],
 ['Hindolam',[0,3,5,8,10,12],[12,10,8,5,3,0],'Compare Ma–Dha–Ni with the descending Ni–Dha–Ma.'],
 ['Madhyamavati',[0,2,5,7,10,12],[12,10,7,5,2,0],'Listen for the spacing of Ri–Ma–Pa and Ni–Sa.'],
 ['Suddha Saveri',[0,2,5,7,9,12],[12,9,7,5,2,0],'Compare its upper tetrachord with Madhyamavati.'],
 ['Amritavarshini',[0,4,6,7,11,12],[12,11,7,6,4,0],'Hear the close spacing of Ma and Pa.'],
 ['Shivaranjani',[0,2,3,7,9,12],[12,9,7,3,2,0],'Compare its lower Ga against Mohanam’s Ga.'],
 ['Abheri',[0,3,5,7,10,12],[12,10,9,7,5,3,2,0],'This uses a common contemporary Carnatic presentation. The ascent omits Ri and Dha.'],
 ['Bhairavi',[0,3,2,3,5,7,9,10,12],[12,10,8,7,5,3,2,0],'The ascent and descent illustrate different Dha usages. Context and ornamentation are essential.']
];
const thaats:[string,number[]][]=[
 ['Bilawal',[0,2,4,5,7,9,11,12]],['Kalyan',[0,2,4,6,7,9,11,12]],['Khamaj',[0,2,4,5,7,9,10,12]],['Bhairav',[0,1,4,5,7,8,11,12]],['Kafi',[0,2,3,5,7,9,10,12]],['Asavari',[0,2,3,5,7,8,10,12]],['Bhairavi',[0,1,3,5,7,8,10,12]],['Marwa',[0,1,4,6,7,9,11,12]],['Poorvi',[0,1,4,6,7,8,11,12]],['Todi',[0,1,3,6,7,8,11,12]]
];
const western:[string,number[]][]=[['Major',[0,2,4,5,7,9,11,12]],['Natural minor',[0,2,3,5,7,8,10,12]],['Dorian',[0,2,3,5,7,9,10,12]],['Mixolydian',[0,2,4,5,7,9,10,12]]];
export default function Classical(){
 const [system,setSystem]=useState(0),[index,setIndex]=useState(64),[tonic,setTonic]=useState(60),[voice,setVoice]=useState<'sine'|'triangle'>('triangle');
 const engine=useRef<AudioContext|null>(null),output=useRef<GainNode|null>(null);
 const items=system===0?names:system===1?janya.map(v=>v[0]):system===2?thaats.map(v=>v[0]):western.map(v=>v[0]);
 const up=system===0?mela(index):system===1?janya[index][1]:system===2?thaats[index][1]:western[index][1];
 const down=system===1?janya[index][2]:[...up].reverse();
 useEffect(()=>()=>{void engine.current?.close();},[]);
 async function play(sequence:number[],drone=false){
  const c=engine.current??new AudioContext();engine.current=c;await c.resume();
  output.current?.disconnect();const gain=c.createGain();gain.connect(c.destination);output.current=gain;
  const at=c.currentTime+.045;
  if(drone){for(let i=0;i<8;i++)note(c,gain,at+i*.62,tonic+[0,7,0,-12][i%4],.8,{...makeTrack('triangle'),volume:.65});}
  else sequence.forEach((interval,i)=>note(c,gain,at+i*.3,tonic+interval,.25,{...makeTrack(voice),volume:.65}));
 }
 return <section className="panel late-lab"><h2>Indian and Western pitch laboratory</h2>
 <div className="action-row"><label>System <select value={system} onChange={e=>{setIndex(0);setSystem(Number(e.target.value));}}><option value="0">Carnatic melakarta</option><option value="1">Selected Carnatic janya</option><option value="2">Hindustani thaat</option><option value="3">Western modes</option></select></label><label>Collection <select value={index} onChange={e=>setIndex(Number(e.target.value))}>{items.map((name,i)=><option key={i} value={i}>{system===0?(i+1)+' ':''}{name}</option>)}</select></label><label>Tonic (MIDI) <input type="range" min="48" max="72" value={tonic} onChange={e=>setTonic(e.target.valueAsNumber)}/> {tonic}</label><label>Synthesis <select value={voice} onChange={e=>setVoice(e.target.value as 'sine'|'triangle')}><option value="triangle">Pluck-like</option><option value="sine">Flute-like</option></select></label></div>
 <div className="action-row"><button onClick={()=>void play(up)}>Hear ascent</button><button onClick={()=>void play(down)}>Hear descent</button><button onClick={()=>void play([],true)}>Hear tonic and fifth drone</button><button onClick={()=>{output.current?.disconnect();output.current=null;}}>Stop audio</button></div>
 <div className="late-choices">{up.map((n,i)=><button key={i} onClick={()=>void play([n])}>{n} st · {(440*2**((tonic+n-69)/12)).toFixed(1)} Hz</button>)}</div>
 <p>Ascent {up.join(' · ')}. Descent {down.join(' · ')}. Units are semitones above Sa.</p>
 {system===1&&<p>{janya[index][3]}</p>}
 <p>These are equal-tempered teaching approximations. Ragas also have characteristic phrases, ornamentation and note emphases. A thaat is a classification scale. The synthesized tones and drone illustrate intervals.</p>
 </section>;
}
