import {D,L,M,P,S,arrow,cyan,gold,lab,model,pink,select,violet,white,type Bank,type Frame,type Point} from '../combined/tools';
import type {Model,ViewHandle} from '../models';

export const fundamentalMusic: Bank = {};
const tau = 2*Math.PI, guide = '#56658d', dim = '#34345b';
const sine = (hz:number,t:number) => Math.sin(tau*hz*t);
const pitch = (midi:number) => 440*2**((midi-69)/12);
const roman = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const note = (midi:number) => roman[midi%12]+(Math.floor(midi/12)-1);
const cents = (ratio:number) => 1200*Math.log2(ratio);
type Series = NonNullable<Frame['data']>[number];
type Audio = (values:number[],sampleRate:number)=>Float32Array;
function add(name:string,parameters:Model['parameters'],formula:string,explanation:string,frame:Model['frame'],audition:Audio){
 const sampleRate = 24000;
 lab(fundamentalMusic,name,{...model(parameters,formula,explanation,frame),audition:values=>({sampleRate,channels:[audition(values,sampleRate)]})});
}
const range = (count:number,fn:(i:number)=>Point) => Array.from({length:count},(_,i)=>fn(i));
const clamp = (v:number,min:number,max:number) => Math.max(min,Math.min(max,v));
const screen = (left:number,right:number,bottom:number,top:number,xMax:number,yMin:number,yMax:number) =>
 ([x,y]:Point):Point => [left+(right-left)*x/xMax,bottom+(top-bottom)*(y-yMin)/(yMax-yMin)];
function curve(map:(p:Point)=>Point,series:Series,color=cyan,width=2){
 return L(series.points.map(map),color,width);
}
function ruler(label:string,parameter:number,value:number,low:number,high:number,y=-.88):ViewHandle{
 return {label,parameter,at:[-.82+1.64*(value-low)/(high-low),y],min:[-.82,y],max:[.82,y]};
}
function sound(seconds:number,sampleRate:number,signal:(t:number,i:number)=>number){
 return Float32Array.from({length:Math.floor(seconds*sampleRate)},(_,i)=>{
  const t = i/sampleRate, fade=Math.max(0,Math.min(1,t/.012,(seconds-t)/.04));
  return fade*clamp(signal(t,i),-.6,.6);
 });
}
function stableNoise(i:number){
 const phase = Math.sin((i+1)*12.9898)*43758.5453;
 return 2*(phase-Math.floor(phase))-1;
}
const ring = (x:number,y:number,r:number,squash=1) =>
 range(65,i=>[x+r*Math.cos(tau*i/64),y+r*squash*Math.sin(tau*i/64)]);
const db = (value:number) => 20*Math.log10(Math.max(value,1e-7));

const roomModes = ['Soft furnishings','Mixed surfaces','Bare walls'];
const roomAbsorption = [.42,.22,.11];
type SpatialPoint = [number,number,number];
export function roomAcoustics(volume:number,room:number,listenerPosition:number){
 const size=Math.cbrt(volume);
 const source:SpatialPoint=[.23,.26,.43];
 const listener:SpatialPoint=[listenerPosition,.73,.48];
 const pathLength=(image:SpatialPoint)=>size*Math.hypot(...image.map((x,i)=>x-listener[i]));
 const directDistance=pathLength(source);
 const reflected=Array.from({length:6},(_,wall)=>{
  const axis=Math.floor(wall/2), plane=wall%2;
  const image:SpatialPoint=[...source];
  image[axis]=2*plane-source[axis];
  const point:SpatialPoint=[...listener];
  const fraction=(plane-listener[axis])/(image[axis]-listener[axis]);
  for(let i=0;i<3;i++) point[i]+=fraction*(image[i]-listener[i]);
  const distance=pathLength(image);
  return {point,delay:(distance-directDistance)/343,amplitude:Math.sqrt(1-roomAbsorption[room])*directDistance/distance};
 });
 const absorption=6*size*size*roomAbsorption[room];
 return {source,listener,reflected,decay:.161*volume/absorption,absorption};
}
add('Room Reverberation',[
 P('Room volume',40,620,5,185,'m³'),select('Interior surfaces',roomModes),P('Listening time after clap',0,3,.01,.54,'s'),
 P('Listener across room',.13,.86,.01,.58)
],String.raw`T_{60}\simeq0.161V/A,\qquad L(t)=-60t/T_{60}`,
 'Move the listener across a model room and follow the wall reflections. The first clap in playback is direct sound, and the second includes the room with the same direct level. Early arrivals use a cubic image-source model. The seeded dense tail uses Sabine’s approximate diffuse-field decay.',
 ([volume,room,t,listenerPosition])=>{
  const {source,listener,reflected,decay,absorption}=roomAcoustics(volume,room,listenerPosition);
  const level=(s:number)=>Math.max(-86,-60*s/decay);
  const impulse:Series={label:'Early arrivals (seconds after direct sound, relative amplitude)',
   points:[[0,1],...reflected.map(r=>[r.delay,r.amplitude] as Point).sort((a,b)=>a[0]-b[0])]};
  const envelope=S('Late envelope (seconds, dB relative to start)',3,level);
  const echoMap=screen(.04,.81,.15,.64,.06,0,1);
  const decayMap=screen(.04,.81,-.59,.02,3,-86,0);
  const point=(x:number,y:number):Point=>[-.81+.66*x,-.33+.84*y];
  const roomCorners:Point[]=[point(0,0),point(1,0),point(1,1),point(0,1),point(0,0)];
  const sourcePoint=point(source[0],source[1]),listenerPoint=point(listener[0],listener[1]);
  const probe:ViewHandle={label:'the listening-time probe',parameter:2,at:[decayMap([t,0])[0],-.77],min:[.04,-.77],max:[.81,-.77]};
  return {lines:[L(roomCorners,room===0?violet:room===1?cyan:guide,4),L([sourcePoint,listenerPoint],gold,2.6),
   ...reflected.slice(0,4).map(r=>L([sourcePoint,point(r.point[0],r.point[1]),listenerPoint],violet,1.6)),
   L([[.04,.15],[.81,.15]],guide),...impulse.points.map(([x,y],i)=>L([echoMap([x,0]),echoMap([x,y])],i?violet:gold,3)),
   curve(decayMap,envelope,cyan,3),L([decayMap([0,-60]),decayMap([3,-60])],guide),
   L([probe.at,decayMap([t,level(t)])],gold),L([probe.min,probe.max],guide)],
   dots:[D(-.83,.67,3,white,'Wall reflection paths'),D(...sourcePoint,5,gold,'Clap'),D(...listenerPoint,6,cyan,'Listener'),
    D(.05,.76,3,violet,'Early arrivals · 60 ms'),D(.05,.055,3,cyan,'Late decay · 3 s'),
    D(...decayMap([t,level(t)]),5,gold),D(...probe.at,5,gold)],
   metrics:[M('Estimated T60',decay,'s'),M('Equivalent absorptive area',absorption,'m²'),
    M('Tail level at probe',level(t),'dB'),M('First reflected arrival',impulse.points[1][0]*1000,'ms')],
   data:[impulse,envelope],handles:[probe,{label:'the room listener',parameter:3,at:listenerPoint,min:point(.13,.73),max:point(.86,.73)}]};
 },
 ([volume,room,,listener],rate)=>{
  const {decay,reflected}=roomAcoustics(volume,room,listener);
  const clap=(t:number)=>t<0||t>.035?0:Math.exp(-t*155)*stableNoise(Math.floor(t*rate));
  return sound(.93+decay,rate,(t,i)=>{
   const wet=t>=.64;
   const age=t-(wet?.67:.025);
   const direct=.075*clap(age);
   if(!wet) return direct;
   const early=.075*reflected.reduce((sum,r)=>sum+r.amplitude*clap(age-r.delay),0);
   const late=age>.040?.055*stableNoise(i)*Math.min(1,(age-.040)/.023)*10**(-3*(age-.040)/decay):0;
   return direct+early+late;
  });
 });

const yamanSwara = ['Ni (lower octave)','Re','Ga'];
const yamanOffsets = [-1,2,4];
const yamanReference = [0,1,2];
const yamanDurations = [.3,.30,.76];
function yamanPitch(phrase:number[],segment:number,position:number){
 const pitch=yamanOffsets[phrase[segment]];
 if(!segment) return pitch;
 const previous=yamanOffsets[phrase[segment-1]];
 const glide=clamp(position/.23,0,1);
 return previous+(pitch-previous)*glide*glide*(3-2*glide);
}
add('Raga Phrases',[
 P('Sa drone',150,320,1,220,'Hz'),
 select('Your first swara',yamanSwara,1),select('Your second swara',yamanSwara,0),select('Your third swara',yamanSwara,2),
 P('Phrase cursor',0,100,1,38,'%')
],String.raw`f_k=f_{\mathrm{Sa}}\,2^{s_k/12}`,
 'Rebuild the Ni–Re–Ga movement from a short Yaman teaching phrase. The default attempt has the same swaras in a different order. Listen to the reference first and your phrase second over the same Sa drone. The note order is documented by Darbar, and the timing, simplified pitches and glides are illustrative.',
 ([tonic,first,second,third,percent])=>{
  const yours=[first,second,third];
  const total=yamanDurations.reduce((a,b)=>a+b,0);
  const x=(t:number)=>-.48+1.26*t/total;
  const plot=(base:number,p:number)=>base+.068*(p+1);
  const point=(phrase:number[],base:number,t:number):Point=>{
   const segment=t<.3?0:t<.6?1:2;
   const local=(t-[0,.3,.6][segment])/yamanDurations[segment];
   return [x(t),plot(base,yamanPitch(phrase,segment,local))];
  };
  const makeLane=(p:number[],base:number,color:string)=>[
   ...yamanOffsets.map((d,i)=>L([[x(0),plot(base,d)],[x(total),plot(base,d)]],i===0?guide:dim)),
   L(range(150,i=>point(p,base,total*i/149)),color,3.5)
  ];
  const probe:ViewHandle={label:'the phrase cursor',parameter:4,at:[x(total*percent/100),-.73],min:[x(0),-.73],max:[x(total),-.73]};
  const matches=yours.filter((k,i)=>k===yamanReference[i]).length;
  return {lines:[...makeLane(yamanReference,.29,cyan),...makeLane(yours,-.45,gold),
   L([probe.min,probe.max],guide),L([probe.at,[probe.at[0],.65]],violet,1)],
   dots:[D(-.83,.73,3,cyan,'Yaman reference'),D(-.83,-.02,3,gold,'Your phrase'),
    ...[.29,-.45].flatMap(base=>yamanOffsets.map((d,i)=>D(-.72,plot(base,d),3,white,['Low Ni','Re','Ga'][i]))),
    D(...point(yamanReference,.29,total*percent/100),5,cyan),D(...point(yours,-.45,total*percent/100),5,gold),D(...probe.at,5,gold)],
   metrics:[['Reference movement','Lower Ni · Re · Ga'],['Your swara order',yours.map(i=>yamanSwara[i]).join(' · ')],
    M('Reference positions matched',matches,'/ 3'),M('Sa drone frequency',tonic,'Hz')],
   data:[yamanReference,yours].map((p,i)=>({label:(i?'Your phrase':'Reference phrase')+' (seconds, target Hz)',
    points:p.map((k,j)=>[[0,.3,.6][j],tonic*2**(yamanOffsets[k]/12)])})),handles:[probe]};
 },
 ([tonic,first,second,third],rate)=>{
  const yours=[first,second,third];
  let phase=0;
  return sound(3.35,rate,t=>{
   const comparison=t>=1.68;
   const age=t-(comparison?1.74:.04);
   const drone=.054*sine(tonic,t)+.025*sine(tonic*1.5,t)+.016*sine(2*tonic,t);
   if(age<0||age>=1.36) return drone;
   const segment=age<.3?0:age<.6?1:2;
   const position=(age-[0,.3,.6][segment])/yamanDurations[segment];
   const hz=tonic*2**(yamanPitch(comparison?yours:yamanReference,segment,position)/12);
   phase+=tau*hz/rate;
   const env=clamp(Math.min(age/.045,(1.36-age)/.18),0,1);
   return drone+env*(.21*Math.sin(phase)+.05*Math.sin(phase*2)+.018*Math.sin(phase*3));
  });
 });

const filterGain=(frequency:number,cutoff:number,type:number)=>{
 const p=frequency/cutoff;
 return type?p/Math.sqrt(1+p*p):1/Math.sqrt(1+p*p);
};
function filterSignal(t:number,cutoff:number,type:number,f0:number,cross:number){
 let sample=0;
 for(let harmonic=1;harmonic<=10;harmonic++){
  const f=harmonic*f0,angle=Math.atan(f/cutoff),phase=type?Math.PI/2-angle:-angle;
  sample+=((1-cross)*sine(f,t)+cross*filterGain(f,cutoff,type)*Math.sin(tau*f*t+phase))/Math.sqrt(harmonic);
 }
 return sample;
}
add('Spectral Filtering',[
 P('Filter cutoff',150,3200,25,925,'Hz'),select('Filter shape',['Low-pass','High-pass']),P('Source fundamental',90,350,5,175,'Hz')
],String.raw`|H_{\rm LP}(f)|=\frac1{\sqrt{1+(f/f_c)^2}},\quad |H_{\rm HP}(f)|=\frac{f/f_c}{\sqrt{1+(f/f_c)^2}}`,
 'Move the cutoff through a bank of source harmonics. Compare the fixed input bars with the changing output bars, then watch the waveform round off under low-pass filtering. Playback switches from bypass to filtered sound at a common gain. Either first-order filter is down 3.01 dB at the cutoff.',
 ([cutoff,type,f0])=>{
  const harmonics=Array.from({length:10},(_,i)=>({f:(i+1)*f0,amp:1/Math.sqrt(i+1)}));
  const fx=(f:number)=>-.87+1.7*Math.log2(Math.max(60,f)/60)/Math.log2(3600/60), fy=(y:number)=>.06+.65*y;
  const controlX=(f:number)=>-.84+1.64*(f-150)/3050;
  const magnitude=S('First-order gain (Hz, amplitude ratio)',3600,f=>filterGain(f,cutoff,type));
  const probe:ViewHandle={label:'the filter cutoff',parameter:0,at:[controlX(cutoff),-.78],min:[controlX(150),-.78],max:[controlX(3200),-.78]};
  return {lines:[L([[-.87,.055],[.83,.055]],guide),L([probe.min,probe.max],guide),
   ...harmonics.flatMap(({f,amp})=>[L([[fx(f),.055],[fx(f),fy(amp)]],dim,9),
    L([[fx(f),.055],[fx(f),fy(amp*filterGain(f,cutoff,type))]],cyan,4)]),
   L(magnitude.points.map(([f,y])=>[fx(f),fy(y)]),gold,2),
   L([[fx(cutoff),.05],[fx(cutoff),fy(1/Math.sqrt(2))]],violet),
   ...[0,1].map(filtered=>L(range(150,i=>{
    const t=i/149*2/f0;
    return [-.85+1.67*i/149,-.41+.077*filterSignal(t,cutoff,type,f0,filtered)];
   }),filtered?cyan:dim,filtered?2:1.4))],
   dots:[D(...probe.at,5,gold,'Cutoff'),D(-.83,.79,3,dim,'Input'),D(-.31,.79,3,cyan,'Filtered'),D(.21,.79,3,gold,'Gain'),
    ...[100,300,1000,3000].map(f=>D(fx(f),-.065,2,white,f+' Hz')),D(-.84,-.21,3,cyan,'Two periods in time')],
   metrics:[M('Gain at cutoff',db(filterGain(cutoff,cutoff,type)),'dB'),
    M('Gain of fundamental',db(filterGain(f0,cutoff,type)),'dB'),M('Gain of fifth partial',db(filterGain(5*f0,cutoff,type)),'dB')],
   data:[magnitude,{label:'Input harmonics (Hz, relative amplitude)',points:harmonics.map(({f,amp})=>[f,amp])},
    {label:'Filtered harmonics (Hz, relative amplitude)',points:harmonics.map(({f,amp})=>[f,amp*filterGain(f,cutoff,type)])}],handles:[probe]};
 },
 ([cutoff,type,f0],rate)=>sound(3.3,rate,t=>.095*filterSignal(t,cutoff,type,f0,clamp((t-1.6)/.1,0,1))));

add('Amplitude modulation sidebands',[
 P('Modulation depth',0,1.25,.01,.72),P('Modulation frequency',2,105,1,39,'Hz'),P('Carrier frequency',220,670,5,360,'Hz')
],String.raw`[1+m\cos(2\pi f_m t)]\sin(2\pi f_c t)=\sin(2\pi f_ct)+\tfrac m2[\sin(2\pi(f_c-f_m)t)+\sin(2\pi(f_c+f_m)t)]`,
 'Adjust the envelope height, then drag the right sideband to move both sidebands symmetrically. Try a few hertz to hear slow throbbing and then increase the rate to hear a change in tone color. The carrier remains fixed and each sideband has half the modulation depth as its relative amplitude. Above 100% modulation the signed envelope reverses phase.',
 ([m,fm,fc])=>{
  const signal=(t:number)=>(1+m*Math.cos(tau*fm*t))*sine(fc,t);
  const stop=Math.max(.062,1.15/fm);
  const count=Math.max(500,Math.ceil(stop*fc*10));
  const wave={label:'Modulated carrier (seconds, amplitude)',points:range(count,i=>[stop*i/(count-1),signal(stop*i/(count-1))])};
  const env=S('Signed envelope (seconds, amplitude)',stop,t=>1+m*Math.cos(tau*fm*t));
  const waveform=screen(-.86,.85,.13,.72,stop,-2.3,2.3);
  const spectrum:Series={label:'AM spectrum (Hz, relative amplitude)',points:[[fc-fm,m/2],[fc,1],[fc+fm,m/2]]};
  const sx=(f:number)=>(f-fc)/115*.72;
  const depthPoint=(v:number):Point=>waveform([0,1+v]);
  const probe:ViewHandle={label:'the modulation-envelope depth',parameter:0,at:depthPoint(m),min:depthPoint(0),max:depthPoint(1.25)};
  const spacing:ViewHandle={label:'the sideband spacing',parameter:1,at:[sx(fc+fm),-.73],min:[sx(fc+2),-.73],max:[sx(fc+105),-.73]};
  return {lines:[curve(waveform,wave,cyan),curve(waveform,env,gold),L(env.points.map(([t,y])=>waveform([t,-y])),gold),
   L([[-.83,-.63],[.83,-.63]],guide),...spectrum.points.map(([f,a],j)=>L([[sx(f),-.63],[sx(f),-.63+.55*a]],j===1?white:violet,5)),
   L([probe.min,probe.max],guide),L([spacing.min,spacing.max],guide)],
   dots:[D(-.84,.81,3,cyan,'Carrier and envelope'),...spectrum.points.map(([f,a],i)=>D(sx(f),-.63+.55*a,4,i===1?white:violet,i===1?'Carrier':undefined)),
    D(...probe.at,5,gold),D(...spacing.at,5,violet,'Spacing')],
   metrics:[M('Carrier',fc,'Hz'),M('Lower sideband',fc-fm,'Hz'),M('Upper sideband',fc+fm,'Hz'),
    M('Sideband spacing',fm,'Hz'),M('Each sideband amplitude',m/2)],
   data:[wave,env,spectrum],handles:[probe,spacing]};
 },
 ([m,fm,fc],rate)=>sound(2.2,rate,t=>.2*(1+m*Math.cos(tau*fm*t))*sine(fc,t)));

const intervals=[{name:'Major third (5:4)',upper:4,lower:5,semitones:4},{name:'Fifth (3:2)',upper:2,lower:3,semitones:7}];
function tunedOffset(offset:number,id:number,preset:number){
 const interval=intervals[id];
 return preset===0?offset:preset===1?0:interval.semitones*100-cents(interval.lower/interval.upper);
}
add('Just intonation beating',[
 P('Tuning deviation from just',-22,22,.1,13.7,'cents'),select('Interval',intervals.map(i=>i.name)),P('Lower tone',160,300,1,220,'Hz'),
 select('Tuning',['Manual','Just ratio','Equal temperament']),select('Listen to',['Interval and measured partials','Measured partials only'])
],String.raw`f_{\rm beat}=|n f_{\rm upper}-m f_{\rm lower}|,\quad f_{\rm upper}=f_{\rm lower}\frac mn\,2^{c/1200}`,
 'In Manual tuning, drag the marker to bring the nearby partials into alignment by ear. Compare exact just and equal-tempered presets. A just fifth aligns the second upper partial with the third lower partial, and a just major third aligns the fourth upper with the fifth lower. Solo the partials to hear how a frequency mismatch creates a pulsation.',
 ([offset,id,f0,preset])=>{
  const effective=tunedOffset(offset,id,preset);
  const {lower}=intervals[id], a=lower*f0,b=a*2**(effective/1200), beat=Math.abs(b-a);
  const env=S('Combined partial envelope (seconds, relative pressure)',1,t=>2*Math.abs(Math.cos(Math.PI*beat*t)));
  const point=([t,v]:Point):Point=>[-.83+1.65*t,-.41+v*.21];
  const x=(v:number)=>-.83+1.65*(v-a+27)/54;
  const probe=ruler('the tuning marker',0,effective,-22,22);
  return {lines:[L([[-.83,.48],[.82,.48]],guide),L([[x(a),.49],[x(a),.78]],cyan,6),L([[x(b),.46],[x(b),.17]],pink,6),
   curve(point,env,gold,3),L(env.points.map(([t,v])=>point([t,-v])),gold,2),L([probe.min,probe.max],guide)],
   dots:[D(-.82,.8,3,cyan,'Lower-tone partial'),D(-.82,.21,3,pink,'Upper-tone partial'),D(...probe.at,5,gold)],
   metrics:[M('Effective tuning deviation',effective,'cents'),M('First partial',a,'Hz'),M('Second partial',b,'Hz'),M('Beat rate',beat,'Hz')],
   data:[env,{label:'Selected partials (partial pair member, Hz)',points:[[1,a],[2,b]]}],handles:preset?[]:[probe]};
 },
 ([offset,id,f0,preset,solo],rate)=>{
  const {lower,upper}=intervals[id],u=f0*lower/upper*2**(tunedOffset(offset,id,preset)/1200);
  return sound(3,rate,t=>(solo?0:.12*(sine(f0,t)+sine(u,t)))+.12*(sine(lower*f0,t)+sine(upper*u,t)));
 });

function euclidean(steps:number,pulses:number,rotation:number){
 const hits=Math.min(steps,pulses);
 return Array.from({length:steps},(_,i)=>(((i+steps-rotation%steps)%steps)*hits)%steps<hits);
}
add('Euclidean rhythm distribution',[
 P('Cycle steps',3,18,1,8),P('Pulse count',1,18,1,3),P('Rotate pattern',0,17,1,0,'steps'),P('Step tempo',120,420,5,250,'bpm')
],String.raw`h_j=\mathbf1\left[((j-r)k)\bmod n<k\right]`,
 'Distribute k hits as evenly as possible across n steps. Rotate the hit pattern against a fixed downbeat. The marked arcs show the spacing between successive hits. Five hits across eight slots leave some one-step gaps and some two-step gaps. The effective hit count is bounded by the cycle size.',
 ([steps,pulses,rotation,bpm],time)=>{
  const hits=euclidean(steps,pulses,rotation), selection=Math.floor(time*bpm/60)%steps;
  const indexes=hits.flatMap((hit,i)=>hit?[i]:[]);
  const gap=(i:number)=>(indexes[(i+1)%indexes.length]-indexes[i]+steps)%steps||steps;
  const xy=(i:number,r=.52):Point=>[-.29+r*Math.sin(tau*i/steps),.1+r*Math.cos(tau*i/steps)];
  const circles=indexes.map((first,i)=>{
   const count=gap(i);
   return L(range(25,j=>xy(first+count*j/24,.65)),count===Math.ceil(steps/indexes.length)?violet:cyan,3);
  });
  const probe=ruler('the rotation index',2,rotation,0,17);
  return {lines:[...circles,L(ring(-.29,.1,.52),guide),L([[-.29,.1],xy(selection)],gold,2),L([probe.min,probe.max],guide)],
   dots:[...hits.map((h,i)=>D(...xy(i),i===selection?7:h?6:3,i===selection?gold:h?cyan:guide)),
    D(...probe.at,5,gold),D(.51,.59,3,white,'Gap sizes'),...indexes.slice(0,8).map((_,i)=>D(.54,.42-i*.115,3,cyan,String(gap(i))))],
   metrics:[M('Effective pulse count',indexes.length),M('Shortest gap',Math.min(...indexes.map((_,i)=>gap(i))),'steps'),
    M('Longest gap',Math.max(...indexes.map((_,i)=>gap(i))),'steps')],
   data:[{label:'Pulse pattern (step, hit)',points:hits.map((hit,i)=>[i+1,Number(hit)])}],handles:[probe]};
 },
 ([steps,pulses,rotation,bpm],rate)=>{
  const hits=euclidean(steps,pulses,rotation),dt=60/bpm;
  return sound(Math.min(6.8,steps*dt*2),rate,t=>{
   const absolute=Math.floor(t/dt),i=absolute%steps,local=t-absolute*dt;
   return Math.exp(-70*local)*((hits[i]?.33:.06)*sine(hits[i]?620:1430,local)+(i===0?.12*sine(180,local):0));
  });
 });

function triad(root:number,quality:number,inversion:number){
 const stack=[0,quality?3:4,7];
 return stack.slice(inversion).concat(stack.slice(0,inversion).map(n=>n+12)).map(i=>root+i);
}
add('Chord inversion voicing',[
 P('Inversion',0,2,1,1),select('Triad quality',['Major','Minor']),P('Chord root MIDI',48,62,1,55)
],String.raw`\{0,n,7\}\to\{n,7,12\}\to\{7,12,12+n\},\quad n\in\{3,4\}`,
 'Move the inversion handle and follow the voice shifted up an octave. A piano roll compares root position with the selected inversion. The chord identity stays the same because the pitch classes stay the same, while the lowest note and the spacing of voices change.',
 ([inversion,quality,root])=>{
  const original=triad(root,quality,0), turned=triad(root,quality,inversion), colors=[gold,cyan,violet];
  const py=(m:number)=>-.61+(m-root)*.067;
  const probe=ruler('the inversion index',0,inversion,0,2);
  return {lines:[...range(19,i=>[i,i]).map(([i])=>L([[-.78,py(root+i)],[.78,py(root+i)]],dim)),
   ...original.flatMap((m,i)=>{
    const dest=turned.find(n=>n%12===m%12)!;
    return [L([[-.68,py(m)],[-.28,py(m)]],colors[i],8),L([[-.27,py(m)],[.23,py(dest)]],colors[i],1),
     L([[.24,py(dest)],[.67,py(dest)]],colors[i],8)];
   }),L([probe.min,probe.max],guide)],
   dots:[D(-.79,.77,3,white,'Root position'),D(.23,.77,3,white,'Selected inversion'),D(...probe.at,5,gold),
    ...turned.map(m=>D(.68,py(m),4,white,note(m)))],
   metrics:[['Voiced notes',turned.map(note).join(' · ')],['Bass note',note(turned[0])],M('Outer interval',turned[2]-turned[0],'semitones')],
   data:[{label:'Selected inversion (voice number, MIDI note)',points:turned.map((m,i)=>[i+1,m])}],handles:[probe]};
 },
 ([inversion,quality,root],rate)=>{
  const chords=[triad(root,quality,0),triad(root,quality,inversion)];
  return sound(3.1,rate,t=>{
   const section=t<1.55?0:1,local=t%1.55;
   const env=Math.min(1,local/.045)*Math.exp(-1.7*local);
   return env*.15*chords[section].reduce((sum,m)=>sum+sine(pitch(m),local)+.18*sine(2*pitch(m),local),0);
  });
 });

const stftRate=2048, stftColumns=35, stftBands=43;
const stftSignal=(t:number,preset:number)=>t<0||t>1?0:(preset===0
 ? .52*sine(248,t)+.44*sine(296,t)
 : .66*Math.sin(tau*(135*t+230*t*t))+.32*sine(355,t)*Math.exp(-(((t-.69)/.125)**2)));
let lastStft: {ms:number;preset:number;matrix:number[][]}|undefined;
function computeStft(ms:number,preset:number){
 if(lastStft?.ms===ms&&lastStft.preset===preset)return lastStft.matrix;
 const size=Math.max(4,Math.round(ms*.001*stftRate));
 const delays=Array.from({length:size},(_,i)=>(i-(size-1)/2)/stftRate);
 const win=delays.map((_,i)=>(1-Math.cos(tau*i/(size-1)))*.5);
 const norm=win.reduce((a,b)=>a+b,0);
 const harmonics=Array.from({length:stftBands},(_,k)=>delays.map(d=>[Math.cos(tau*k*16*d),sine(k*16,d)]));
 const matrix=Array.from({length:stftColumns},(_,i)=>{
  const windowed=delays.map((d,j)=>win[j]*stftSignal(i/(stftColumns-1)+d,preset));
  return harmonics.map(phase=>{
   let real=0,imag=0;
   for(let j=0;j<size;j++){
    real+=windowed[j]*phase[j][0];
    imag+=windowed[j]*phase[j][1];
   }
   return 2*Math.hypot(real,imag)/norm;
  });
 });
 lastStft={ms,preset,matrix};
 return matrix;
}
add('Short-time Fourier spectrogram',[
 P('Analysis window',22,220,2,78,'ms'),select('Test signal',['Two close tones','Chirp and local tone']),P('Window center',0,100,1,50,'%')
],String.raw`X(t,f)=\sum_n x[n]w[n-t]e^{-2\pi i f n/F_s}`,
 'Move the analysis window through the signal and read the associated spectrum slice. A short Hann window localizes changes in time but spreads close frequencies over neighboring bins. A longer window separates the test tones more clearly and blurs rapid changes. DFT samples are computed on a fixed 16 Hz grid.',
 ([ms,preset,pick])=>{
  const matrix=computeStft(ms,preset), column=Math.round(pick*(stftColumns-1)/100);
  const x=(i:number)=>-.87+.99*i/(stftColumns-1),y=(i:number)=>-.69+1.21*i/(stftBands-1);
  const slice:Series={label:'Window spectrum (Hz, amplitude)',points:matrix[column].map((v,k)=>[16*k,v])};
  const palette=['#17192f','#262454','#433874','#7057a7','#3e83af','#47c2c4','#b5f7dc','#ffe298'];
  const probe=ruler('the analysis cursor',2,pick,0,100);
  const row=matrix[column],max=Math.max(...row);
  return {lines:[...matrix.flatMap((bins,i)=>bins.map((v,k)=>{
    const c=palette[clamp(Math.floor((db(v)+47)/6),0,palette.length-1)];
    return L([[x(i)-.012,y(k)],[x(i)+.012,y(k)]],c,5);
   })),
   L([[x(column),-.71],[x(column),.61]],white,2),L([[.27,-.69],[.27,.54]],guide),
   L(slice.points.map(([f,v])=>[.27+.52*v,y(f/16)]),gold,2),L([probe.min,probe.max],guide)],
   dots:[D(-.87,.77,3,cyan,'Time–frequency energy'),D(.26,.77,3,gold,'Spectrum slice'),D(...probe.at,5,gold)],
   metrics:[M('Analysis center',column/(stftColumns-1),'s'),M('Peak sampled frequency',16*row.indexOf(max),'Hz'),
    M('Natural frequency scale',1000/ms,'Hz')],
   data:[slice,{label:'Peak magnitude versus time (s, relative magnitude)',points:matrix.map((bins,i)=>[i/(stftColumns-1),Math.max(...bins)])}],handles:[probe]};
 },
 ([,preset],rate)=>sound(2.3,rate,t=>.5*stftSignal(t%1.15,preset)));

function bessel(order:number,index:number){
 let term=1;
 for(let n=1;n<=order;n++)term*=index/(2*n);
 let out=term;
 for(let k=1;k<=18;k++){
  term*=-index*index/(4*k*(k+order));
  out+=term;
 }
 return out;
}
add('Frequency modulation index',[
 P('FM index',0,7,.02,2.4),P('Modulator frequency',25,90,1,46,'Hz'),P('Carrier frequency',850,1120,5,925,'Hz')
],String.raw`s(t)=\cos[2\pi f_c t+\beta\sin(2\pi f_m t)],\qquad |A_n|=|J_n(\beta)|`,
 'Drag the modulation index and watch sideband energy spread across more orders. The carrier itself approaches a null near index 2.405. Its energy moves into other lines rather than making the signal silent. Each line remains spaced by the fixed modulator frequency.',
 ([index,fm,fc])=>{
  const amplitude=(n:number)=>Math.abs(bessel(Math.abs(n),index));
  const spectrum:Series={label:'FM spectrum (Hz, absolute coefficient)',points:range(19,i=>[fc+(i-9)*fm,amplitude(i-9)])};
  const at=(i:number)=>-.86+1.72*i/18;
  const path=S('Carrier coefficient magnitude by index',7,n=>Math.abs(bessel(0,n)));
  const px=(v:number)=>-.86+1.72*v/7, py=(v:number)=>-.77+.28*v;
  const control:ViewHandle={label:'the FM index',parameter:0,at:[px(index),-.84],min:[px(0),-.84],max:[px(7),-.84]};
  return {lines:[L([[-.86,.01],[.86,.01]],guide),...spectrum.points.map(([,a],i)=>L([[at(i),.01],[at(i),.01+.65*a]],i===9?gold:cyan,5)),
   L(path.points.map(([u,v])=>[px(u),py(v)]),violet,3),L([[px(2.405),-.77],[px(2.405),-.46]],guide),
   L([control.min,control.max],guide)],
   dots:[D(-.84,.78,3,cyan,'Carrier and sideband orders'),D(-.84,-.32,3,violet,'Carrier magnitude vs index'),
    D(px(index),py(amplitude(0)),5,gold),D(...control.at,5,gold)],
   metrics:[M('Carrier coefficient',amplitude(0)),M('Peak frequency deviation',index*fm,'Hz'),M('Line spacing',fm,'Hz')],
   data:[spectrum,path],handles:[control]};
 },
 ([index,fm,fc],rate)=>sound(2.6,rate,t=>.32*Math.cos(tau*fc*t+index*sine(fm,t))));

function pythagoreanStep(step:number,temper:number){
 return (1-temper/100)*step*(cents(3/2)-700);
}
add('Pythagorean tuning comma',[
 P('Fifths traversed',0,12,1,12),P('Shift toward equal temperament',0,100,1,0,'%'),P('Starting C frequency',180,350,1,261,'Hz')
],String.raw`\frac{(3/2)^{12}}{2^7}=\frac{531441}{524288},\qquad 1200\log_2(531441/524288)\simeq23.46\ \mathrm{cents}`,
 'Walk around the circle by pure fifths, then fold the last note back by seven octaves. A magnified tuning ruler shows why the two versions of C differ after twelve steps. Slide toward 700-cent fifths and compare an equal-tempered circle, whose endpoint closes exactly.',
 ([step,temper])=>{
  const angle=(i:number)=>tau*i/12-Math.PI/2, cx=-.46,cy=.035;
  const point=(i:number):Point=>[cx+.42*Math.cos(angle(i)),cy-.42*Math.sin(angle(i))];
  const data:Series={label:'Pitch drift from equal temperament (number of fifths, cents)',points:range(13,i=>[i,pythagoreanStep(i,temper)])};
  const drift=pythagoreanStep(step,temper), probe=ruler('the fifth count',0,step,0,12);
  const x=(drift:number)=>.17+.66*drift/24;
  const chain=Array.from({length:12},(_,i)=>point(i));
  return {lines:[L(ring(cx,cy,.42),guide),L(Array.from({length:step+1},(_,i)=>point(i)),cyan,3),
   L([[.17,-.11],[.83,-.11]],guide),L([[x(drift),-.31],[x(drift),.14]],pink,2),L([probe.min,probe.max],guide)],
   dots:[...chain.map((p,i)=>D(...p,3,i===step%12?gold:violet,roman[(i*7)%12])),
    D(.17,.43,3,gold,'Tuning error · magnified'),D(.17,-.11,5,white,'0 cents'),D(x(drift),.15,5,pink),D(...probe.at,5,gold)],
   metrics:[M('Drift vs equal temperament',drift,'cents'),M('Full circle gap',pythagoreanStep(12,temper),'cents'),M('Selected fifth size',700+pythagoreanStep(1,temper),'cents')],
   data:[data],handles:[probe]};
 },
 ([step,temper,root],rate)=>{
  const pitchClass=((step*7)%12)/12, target=root*2**pitchClass;
  const actual=target*2**(pythagoreanStep(step,temper)/1200);
  return sound(3.3,rate,t=>{
   const fade=Math.min(1,t*5);
   return .17*fade*(sine(target,t)+(t>1.05?Math.min(1,(t-1.05)*18)*sine(actual,t):0));
  });
 });

const progressions=[
 {name:'C → F',from:[60,64,67],to:[65,69,72]},
 {name:'F → G',from:[60,65,69],to:[55,59,62]},
 {name:'Am → Dm',from:[57,60,64],to:[62,65,69]}
];
function closeness(from:number[],to:number[]){
 let best=to, cost=Infinity;
 for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(let c=-1;c<=1;c++){
  const candidate=to.map((m,i)=>m+12*[a,b,c][i]).sort((x,y)=>x-y);
  const distance=candidate.reduce((sum,m,i)=>sum+Math.abs(m-from[i]),0);
  if(distance<cost){cost=distance;best=candidate;}
 }
 return best;
}
add('Voice-leading distance',[
 select('Chord change',progressions.map(p=>p.name)), P('Manual destination inversion',0,2,1,0),
 select('Voice assignment',['Manual sorted voicing','Minimum travel']),P('Transition scrub',0,100,1,47,'%')
],String.raw`d=\sum_{i=1}^3|n_i^{(B)}-n_i^{(A)}|`,
 'Compare a manual destination inversion with the nearest ordered three-voice voicing. Lines connect the corresponding parts from left to right. A common-tone line stays level and costs zero semitones. Minimum travel searches octave placements of the same three pitch classes within one octave of each reference pitch.',
 ([preset,inversion,automatic,phase])=>{
  const {from,to}=progressions[preset], manual=to.slice(inversion).concat(to.slice(0,inversion).map(m=>m+12));
  const dest=automatic?closeness(from,to):manual, colors=[cyan,gold,pink];
  const min=Math.min(...from,...dest)-1, max=Math.max(...from,...dest)+1;
  const y=(m:number)=>-.6+(m-min)*1.22/(max-min);
  const probe=ruler('the voice transition',3,phase,0,100);
  const changes=dest.map((m,i)=>m-from[i]);
  return {lines:[...range(max-min+1,i=>[i,i]).map(([i])=>L([[-.78,y(min+i)],[.78,y(min+i)]],dim)),
   ...dest.map((m,i)=>L([[-.63,y(from[i])],[.62,y(m)]],colors[i],3)),L([probe.min,probe.max],guide)],
   dots:[D(-.81,.8,3,white,'Original voices'),D(.39,.8,3,white,'Destination'),
    ...from.map((m,i)=>D(-.63,y(m),4,colors[i],note(m))),...dest.map((m,i)=>D(.62,y(m),4,colors[i],note(m))),
    ...dest.map((m,i)=>D(-.63+1.25*phase/100,y(from[i]+(m-from[i])*phase/100),5,colors[i])),D(...probe.at,5,gold)],
   metrics:[M('Total travel',changes.reduce((s,v)=>s+Math.abs(v),0),'semitones'),
    M('Common-tone voices',changes.filter(i=>i===0).length),['Destination voicing',dest.map(note).join(' · ')]],
   data:[{label:'Signed travel (voice number, semitones)',points:changes.map((d,i)=>[i+1,d])}],handles:[probe]};
 },
 ([preset,inversion,automatic],rate)=>{
  const {from,to}=progressions[preset];
  const dest=automatic?closeness(from,to):to.slice(inversion).concat(to.slice(0,inversion).map(m=>m+12));
  return sound(3.4,rate,t=>{
   const fraction=clamp((t-1.45)/.42,0,1), span=fraction*.42;
   return from.reduce((sum,m,i)=>{
    const start=pitch(m),finish=pitch(dest[i]),baseTime=clamp(t,0,1.45);
    const integrated=start*baseTime+start*span+(finish-start)*span**2/.84+finish*Math.max(0,t-1.87);
    return sum+.135*Math.sin(tau*integrated);
   },0);
  });
 });

const pitchSignal=(t:number,hz:number,preset:number)=>preset===0?sine(hz,t):.58*sine(2*hz,t)+.48*sine(3*hz,t);
function autocorrelation(hz:number,preset:number){
 const rate=8000, n=480,signal=Array.from({length:n+112},(_,i)=>pitchSignal(i/rate,hz,preset));
 const data=Array.from({length:113},(_,lag)=>{
  let dot=0,a=0,b=0;
  for(let i=0;i<n;i++){
   const x=signal[i],y=signal[i+lag];
   dot+=x*y;a+=x*x;b+=y*y;
  }
  return dot/Math.sqrt(a*b);
 });
 const estimate=data.findIndex((v,i)=>i>=20&&v>.75&&v>=data[i-1]&&v>data[i+1]);
 return {data,rate,estimate};
}
add('Pitch tracking by autocorrelation',[
 P('True repetition frequency',130,330,1,215,'Hz'),select('Waveform',['Single sine','Missing fundamental']),P('Shifted waveform lag',0,14,.1,4.7,'ms')
],String.raw`r[\ell]=\frac{\sum_n x[n]x[n+\ell]}{\sqrt{\sum_n x[n]^2\,\sum_n x[n+\ell]^2}},\qquad \hat f_0=F_s/\hat\ell`,
 'Slide one waveform copy until its peaks line up with the original. The first strong repeating peak in their normalized autocorrelation estimates the period. A synthetic tone containing only the second and third harmonics still repeats at their shared fundamental period. Zero lag is omitted from the estimate.',
 ([hz,preset,lag])=>{
  const {data,rate,estimate}=autocorrelation(hz,preset);
  const trace=(shift:number,y:number,color:string)=>L(range(190,i=>{
   const t=.014*i/189;
   return [-.83+1.65*i/189,y+.14*pitchSignal(t+shift,hz,preset)];
  }),color,2);
  const xy=(i:number):Point=>[-.83+1.65*i/112,-.45+data[i]*.22];
  const probe=ruler('the lag probe',2,lag,0,14);
  const cursor=Math.round(lag*rate/1000);
  return {lines:[trace(0,.56,cyan),trace(lag/1000,.21,violet),L([[-.83,-.45],[.82,-.45]],guide),L(data.map((_,i)=>xy(i)),gold,3),
   L([probe.min,probe.max],guide),L([[probe.at[0],-.79],xy(cursor)],white)],
   dots:[D(-.84,.83,3,cyan,'Original'),D(-.33,.83,3,violet,'Shifted copy'),D(-.83,-.18,3,gold,'Lag correlation'),
    D(...probe.at,5,gold),D(...xy(cursor),5,white),...(estimate>0?[D(...xy(estimate),5,pink,'First strong peak')]:[])],
   metrics:[M('Pitch estimate',estimate>0?rate/estimate:0,'Hz'),M('Correlation at probe',data[cursor]),M('Analyzed sample rate',rate,'Hz')],
   data:[{label:'Normalized autocorrelation (lag ms, coefficient)',points:data.map((n,i)=>[1000*i/rate,n])}],handles:[probe]};
 },
 ([hz,preset],rate)=>sound(2.4,rate,t=>.33*pitchSignal(t,hz,preset)));

add('Ring modulation products',[
 P('Modulating oscillator',85,510,5,305,'Hz'),P('Carrier oscillator',180,560,5,420,'Hz'),select('Mixer topology',['Balanced ring modulator','With carrier feedthrough'])
],String.raw`\cos(2\pi f_1t)\cos(2\pi f_2t)=\tfrac12[\cos 2\pi(f_1-f_2)t+\cos 2\pi(f_1+f_2)t]`,
 'Turn the modulator dial and follow the sum and difference products on the output spectrum. In a balanced multiplier the original carrier term cancels. Adding direct carrier feedthrough restores a center line. When the input frequencies match, the difference product becomes DC.',
 ([mod,carrier,leak])=>{
  const x=(f:number)=>-.79+1.58*f/1100, delta=Math.abs(carrier-mod), sum=carrier+mod;
  const raw:Point[]=[[delta,.5],[sum,.5],...(leak?[[carrier,.64] as Point]:[])];
  const spectrum:Series={label:'Output spectrum (Hz, relative coefficient)',points:[...new Set(raw.map(([f])=>f))].map(f=>[f,raw.filter(([at])=>at===f).reduce((total,[,a])=>total+a,0)])};
  const probe=ruler('the modulator dial',0,mod,85,510);
  return {lines:[L([[-.79,.33],[.79,.33]],guide),L([[x(mod),.33],[x(mod),.69]],cyan,4),
   L([[x(carrier),.33],[x(carrier),.47]],violet,4),...arrow([x(mod),.25],[x(delta),-.06],cyan),
   ...arrow([x(carrier),.19],[x(sum),-.08],violet),L([[-.79,-.65],[.8,-.65]],guide),
   ...spectrum.points.map(([f,a])=>L([[x(f),-.65],[x(f),-.65+.73*a]],gold,6)),L([probe.min,probe.max],guide)],
   dots:[D(-.83,.81,3,white,'Two input tones'),D(-.83,-.16,3,gold,'Mixed output'),
    ...spectrum.points.map(([f,a])=>D(x(f),-.65+.73*a,4,gold,f===0?'DC':String(f)+' Hz')),D(...probe.at,5,gold)],
   metrics:[M('Difference product',delta,'Hz'),M('Sum product',sum,'Hz'),['Direct carrier feedthrough',leak?'Enabled':'Disabled']],
   data:[spectrum],handles:[probe]};
 },
 ([mod,carrier,leak],rate)=>sound(2.4,rate,t=>.27*Math.cos(tau*carrier*t)*(Math.cos(tau*mod*t)+.64*leak)));

const partialPitch=(root:number,partial:number,extension:number)=>root*partial/(1+extension/100);
add('Overtone intonation of a trumpet',[
 P('Resonance to play',3,10,1,7),P('Effective tube extension',0,4,.05,.35,'%'),P('Reference open fundamental',100,145,1,116,'Hz')
],String.raw`f_n\simeq nf_0/(1+\delta),\qquad e_n=1200\log_2(f_n/f_{\mathrm{ET}})`,
 'Select a slot on the idealized trumpet resonance ladder. Compare each harmonic with the equal-tempered note nearest the unextended partial. The seventh partial sits noticeably flat. Extending the tube lowers the resonances. Real trumpet resonances are shaped by the bore, mouthpiece, bell, and the player’s lips.',
 ([selected,extension,root])=>{
  const reference=(n:number)=>Math.round(69+12*Math.log2(n*root/440));
  const error=(n:number)=>cents(partialPitch(root,n,extension)/pitch(reference(n)));
  const point=(n:number,y:number):Point=>[-.79+.22*(n-3),y];
  const probe=ruler('the harmonic selector',0,selected,3,10);
  const tracks=Array.from({length:8},(_,i)=>3+i);
  return {lines:[L([[-.85,.08],[.84,.08]],white,2),...tracks.map(n=>L([point(n,.08),point(n,.08+.0062*error(n))],n===selected?gold:cyan,n===selected?6:4)),
   L([probe.min,probe.max],guide)],
   dots:[D(-.84,.76,3,white,'Deviation from equal temperament'),D(.39,.2,3,white,'0 cents'),
    ...tracks.flatMap(n=>[D(...point(n,.08+.0062*error(n)),5,n===selected?gold:cyan),
     D(...point(n,-.69),3,n===selected?gold:violet,String(n)),...(n===selected?[D(...point(n,.48),3,gold,note(reference(n)))]:[])]),
    D(...probe.at,5,gold)],
   metrics:[M('Ideal resonance',partialPitch(root,selected,extension),'Hz'),['Reference note',note(reference(selected))],M('Tuning deviation',error(selected),'cents')],
   data:[{label:'Harmonic slots (partial number, cents from reference)',points:tracks.map(n=>[n,error(n)])},
    {label:'Ideal resonance frequencies (partial number, Hz)',points:tracks.map(n=>[n,partialPitch(root,n,extension)])}],handles:[probe]};
 },
 ([partial,extension,root],rate)=>{
  const actual=partialPitch(root,partial,extension), reference=pitch(Math.round(69+12*Math.log2(partial*root/440)));
  return sound(3.3,rate,t=>{
   const f=t<1.65?reference:actual,local=t%1.65;
   const env=Math.min(1,local/.08)*Math.exp(-.7*local);
   return env*(.23*sine(f,local)+.085*sine(2*f,local)+.028*sine(3*f,local)+.016*sine(4*f,local));
  });
 });


