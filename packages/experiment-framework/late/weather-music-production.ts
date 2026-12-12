import type {Model, ViewHandle} from '../models';
import {D,L,M,P,lab,model,select,cyan,gold,pink,violet,white,type Bank,type Point} from '../combined/tools';
import {roomModeFrequency,roomModePressure,roomModes,roomProbe} from './weather-music-room';

export const weatherMusicProduction:Bank={};
const tau=2*Math.PI, grid='#4e5e80', sampleRate=24000;
const clamp=(v:number)=>Math.min(1,Math.max(0,v));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const line=(a:Point,b:Point,color=grid,width=1)=>L([a,b],color,width);
const series=(label:string,points:Point[])=>({label,points});
const sample=(count:number,fn:(u:number)=>Point)=>Array.from({length:count+1},(_,i)=>fn(i/count));
const rect=(x:number,y:number,width:number,height:number,fill:string)=>({
 ...L([[x,y],[x+width,y],[x+width,y+height],[x,y+height],[x,y]],fill,.5), fill,
});
const handle=(label:string,parameter:number,min:Point,max:Point,fraction:number):ViewHandle=>({
 label,parameter,min,max,at:[mix(min[0],max[0],clamp(fraction)),mix(min[1],max[1],clamp(fraction))],
});
const track=(h:ViewHandle,color=gold)=>({line:line(h.min,h.max),dot:D(...h.at,6,color,h.label)});
const noteName=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const hz=(midi:number)=>440*2**((midi-69)/12);
const amplitude=(db:number)=>10**(db/20);
const db=(gain:number)=>20*Math.log10(Math.max(1e-5,gain));
const cents=(ratio:number)=>1200*Math.log2(ratio);
const timeEnv=(t:number,duration:number)=>Math.min(1,t/.014,(duration-t)/.027);
const tone=(t:number,f:number)=>Math.sin(tau*t*f);
function preview(duration:number,signal:(time:number)=>number){
 return {sampleRate,channels:[Float32Array.from({length:Math.ceil(duration*sampleRate)},(_,i)=>{
  const t=i/sampleRate;
  return .72*timeEnv(t,duration)*Math.max(-1,Math.min(1,signal(t)));
 })]};
}
function chordSound(notes:number[],t:number,duration:number,block=true){
 const span=block?0:.11;
 let pressure=0;
 for(const [i,n] of notes.entries()){
  const x=t-i*span;
  if(x<0||x>=duration-i*span) continue;
  const f=hz(n);
  pressure+=(tone(x,f)+.18*tone(x,2*f)+.08*tone(x,3*f))*timeEnv(x,duration-i*span)*Math.exp(-x/.92);
 }
 return pressure/(notes.length*1.26);
}
function hit(t:number,s:number,f:number,strength:number){
 const dt=t-s;
 return dt>=0&&dt<.085?strength*Math.min(dt/.003,1)*Math.exp(-dt/.02)*tone(dt,f):0;
}
function add(name:string,parameters:Model['parameters'],formula:string,explanation:string,frame:Model['frame'],audition:NonNullable<Model['audition']>){
 lab(weatherMusicProduction,name,{...model(parameters,formula,explanation,frame),audition});
}

const triadOffsets=[[0,4,7],[0,3,7],[0,3,6],[0,4,8]];
const triadNames=['Major','Minor','Diminished','Augmented'];
const triadNotes=(root:number,quality:number)=>triadOffsets[quality].map(n=>60+root+n);
add('Triad quality comparison',[select('Triad quality',triadNames),select('Root',noteName),select('Listen mode',['Together','Arpeggiated'])],
 String.raw`\Delta n=(0,4,7),\ (0,3,7),\ (0,3,6),\ (0,4,8)`,
 'Change the triad quality and watch its third and fifth jump to different keys while the root stays fixed. Compare the two stacked intervals and listen to those same three notes. Transposing the root moves all three notes without changing their semitone gaps.',
 ([quality,root,arpeggio],time)=>{
 const intervals=triadOffsets[quality], notes=triadNotes(root,quality);
 const x=(n:number)=>-.89+1.78*n/19;
 const selected=arpeggio?Math.floor(time*4)%3:-1;
 const keys=Array.from({length:20},(_,i)=>{
  const choice=notes.indexOf(i+60), black=[1,3,6,8,10].includes(i%12);
  const color=choice===selected&&choice>=0?white:choice===0?gold:choice===1?cyan:choice===2?pink:black?'#252541':'#435173';
  return rect(x(i)-.039,-.63,.078,black?.23:.34,color);
 });
 const offsets=intervals.slice(1).map((delta,i)=>delta-intervals[i]);
 const brackets=offsets.flatMap((_,i)=>{
  const y=.14+i*.2,a=x(root+intervals[i]),b=x(root+intervals[i+1]),color=i?pink:cyan;
  return [line([a,y],[b,y],color,2),line([a,y-.055],[a,y+.055],color,2),line([b,y-.055],[b,y+.055],color,2)];
 });
 return {lines:[...keys,...brackets],dots:[...notes.map((n,i)=>D(x(n-60),-.18,5,[gold,cyan,pink][i],noteName[n%12])),
  ...offsets.map((gap,i)=>D((x(root+intervals[i])+x(root+intervals[i+1]))/2,.22+i*.2,2,white,gap+' semitones'))],
  metrics:[['Quality',triadNames[quality]],M('Lower third',offsets[0],'semitones'),M('Upper third',offsets[1],'semitones')],
  data:[series('Triad interval vs frequency (Hz)',notes.map((n,i)=>[intervals[i],hz(n)]))]};
 },([quality,root,arpeggio])=>preview(1.65,t=>chordSound(triadNotes(root,quality),t,1.65,!arpeggio)));

add('Metric modulation',[P('Old quarter tempo',48,176,1,96,'bpm'),select('Shared note value',['Old eighth','Old quarter','Old dotted quarter','Old quarter triplet'],2),select('Show old and new as',['One after the other','Simultaneous'])],
 String.raw`d_{\rm shared}=k\,\frac{60}{B_{\rm old}},\quad B_{\rm new}=B_{\rm old}/k`,
 'Keep one note duration unchanged across a tempo boundary. Its length in the old beat grid becomes one quarter note in the new grid. The amber interval stays the same length in seconds while the grid above and below it uses a different beat.',
 ([tempo,unit,overlay],time)=>{
 const old=60/tempo,factor=[.5,1,1.5,2/3][unit], next=old*factor, split=old*3, span=split+next*3;
 const x=(t:number)=>-.86+1.72*t/span, guide=overlay?0:split;
 const x0=x(guide),x1=x(guide+next);
 const oldTimes=Array.from({length:overlay?Math.floor(span/old)+1:4},(_,i)=>i*old);
 const newTimes=Array.from({length:overlay?Math.floor(span/next)+1:4},(_,i)=>guide+i*next);
 const ticks=(times:number[],y:number,color:string)=>times.map(t=>line([x(t),y-.15],[x(t),y+.15],color,3));
 return {lines:[line([-.86,.38],[.86,.38]),line([-.86,-.34],[.86,-.34]),...ticks(oldTimes,.38,cyan),
  ...ticks(newTimes,-.34,pink),rect(x0,-.08,x1-x0,.16,'#856631'),line([x(time%span),-.55],[x(time%span),.64],white,1)],
  dots:[D(-.8,.7,2,cyan,'Old quarter beats'),D(-.8,-.64,2,pink,'New quarter beats'),D((x0+x1)/2,0,3,gold,'Shared duration')],
  metrics:[M('Shared note duration',1000*next,'ms'),M('New quarter tempo',60/next,'bpm')],
  data:[series('Old quarter beat onset (s)',oldTimes.map((t,i)=>[i,t])),series('New quarter beat onset (s)',newTimes.map((t,i)=>[i,t]))]};
 },([tempo,unit,overlay])=>{
 const old=60/tempo,next=old*[.5,1,1.5,2/3][unit],split=3*old,duration=Math.min(6.8,split+3*next+.12);
 return preview(duration,t=>{
  const prior=t<=split||overlay?hit(t,Math.floor(t/old)*old,820,.52):0, elapsed=t-(overlay?0:split);
  return prior+(elapsed>=0?hit(elapsed,Math.floor(elapsed/next)*next,475,.4):0);
 });
 });

const syllableLevel=(t:number)=>t>=.28&&t<.48?-12:t>=.65&&t<.75?-29:t>=1.02&&t<1.24?-10:t>=1.38&&t<1.48?-25:-43;
function gateGain(time:number,threshold:number,hold:number,floor:number){
 let elapsed=Infinity;
 for(const [a,b,level] of [[.28,.48,-12],[.65,.75,-29],[1.02,1.24,-10],[1.38,1.48,-25]]){
  if(level<threshold||time<a) continue;
  if(time<b) return 1;
  elapsed=Math.min(elapsed,time-b);
 }
 const fade=clamp((elapsed-hold)/.045);
 return mix(1,amplitude(-floor),fade);
}
add('Noise gate envelope',[P('Threshold',-52,-7,1,-32,'dBFS'),P('Hold time',0,300,5,85,'ms'),P('Closed attenuation',10,72,1,45,'dB')],
 String.raw`g(t)=\begin{cases}1 & L\ge T\ \text{or holding}\\g_{\rm closed}& \text{closed}\end{cases}`,
 'Drag the threshold across a synthetic recording to decide which syllables open the gate. Hold keeps it open briefly after a drop below threshold. The lower trace shows whether gaps are muted and whether a quiet syllable is lost. A steady bed above threshold keeps the gate open.',
 ([threshold,hold,floor],time)=>{
 const span=1.8,x=(t:number)=>-.88+1.76*t/span, top=(d:number)=>.03+.58*(d+54)/48,bottom=(v:number)=>-.62+.43*v;
 const gain=(t:number)=>syllableLevel(t)>=threshold?1:gateGain(t,threshold,hold/1000,floor);
 const cursor=handle('Gate threshold',0,[-.9,top(-52)],[-.9,top(-7)],(threshold+52)/45);
 const band=sample(210,u=>[u*span,syllableLevel(u*span)]);
 const g=sample(210,u=>[u*span,gain(u*span)]);
 return {lines:[line([-.88,.03],[.88,.03]),line([-.88,top(threshold)],[.88,top(threshold)],gold,2),
  L(band.map(([t,d])=>[x(t),top(d)]),cyan,2),L(g.map(([t,a])=>[x(t),bottom(a)]),pink,3),
  line([x(time%span),-.67],[x(time%span),.67],white,1),track(cursor).line],
  dots:[track(cursor).dot,D(-.81,.68,2,cyan,'Input level'),D(-.81,-.76,2,pink,'Gate gain')],
  metrics:[M('Gain at cursor',db(gain(time%span)),'dB'),M('Open or holding',100*g.reduce((sum,[,v])=>sum+Number(v>.98),0)/g.length,'% of window')],
  data:[series('Input envelope (dBFS) vs time (s)',band),series('Gate gain (linear) vs time (s)',g)],handles:[cursor]};
 },([threshold,hold,floor])=>preview(3.65,t=>{
 const s=t%1.825, level=syllableLevel(s), gate=t<1.825||level>=threshold?1:gateGain(s,threshold,hold/1000,floor);
 const deterministicNoise=Math.sin(127.1*Math.floor(s*sampleRate))*43758.5453;
 return gate*(amplitude(level)*tone(s,220+25*Math.sin(8*s))+.012*(2*(deterministicNoise-Math.floor(deterministicNoise))-1));
 }));

add('Room modal frequencies',[P('Room length',3,10,.1,6.2,'m'),P('Room width',2.5,8,.1,4.6,'m'),P('Room height',2.2,5,.05,2.8,'m'),select('Mode shape',roomModes.map(mode=>mode.label),4),P('Microphone along length',0,1,.01,.35,'× length')],
 String.raw`f_{n_xn_yn_z}=\frac c2\sqrt{(n_x/L)^2+(n_y/W)^2+(n_z/H)^2}\,,\quad p\propto\cos(k_x x)\cos(k_y y)\cos(k_z z)`,
 'Select a standing-wave mode of a hard-wall room. Opposite colors represent opposite pressure phase, with low-pressure nodes between them. Drag the microphone along the room length and compare pressure amplitude with the unchanged resonance frequency. The cutaway shows a horizontal slice, using sound speed 343 m/s.',
 ([length,width,height,mode,probe],time)=>{
 const x=(u:number)=>-.79+1.58*u,y=(v:number)=>-.1+.74*v;
 const h=handle('Microphone',4,[x(0),y(roomProbe.y)],[x(1),y(roomProbe.y)],probe);
 const at=(u:number)=>roomModePressure(mode,u,roomProbe.y,roomProbe.z);
 const tiles=Array.from({length:192},(_,i)=>{
  const col=i%16,row=Math.floor(i/16),v=roomModePressure(mode,(col+.5)/16,(row+.5)/12,roomProbe.z);
  const intensity=.13+.72*Math.abs(v), color=v<0?'129,111,252':'64,212,236';
  return rect(x(col/16),y(row/12),1.58/16,.74/12,'rgba('+color+','+intensity+')');
 });
 const shape=sample(100,u=>[u*length,at(u)]);
 const wave=Math.cos(tau*time*.65);
 return {lines:[...tiles,line([x(0),y(roomProbe.y)],[x(1),y(roomProbe.y)],white),
  line([-.79,-.51],[.79,-.51]),L(shape.map(([m,p])=>[x(m/length),-.51+.25*p*wave]),gold,3)],
  dots:[D(...h.at,6,gold,'Microphone'),D(-.78,.75,3,cyan,'Horizontal pressure slice'),D(-.78,-.86,3,gold,'Pressure along microphone path')],
  metrics:[M('Mode frequency',roomModeFrequency(length,width,height,mode),'Hz'),M('Microphone amplitude',Math.abs(at(probe)),'relative')],
  data:[series('Signed normalized modal pressure vs microphone position (m)',shape),
   series('Selected mode frequency (Hz)',[[mode,roomModeFrequency(length,width,height,mode)]])],handles:[h]};
 },([length,width,height,mode,probe])=>preview(2.7,t=>{
 const an=Math.abs(roomModePressure(mode,probe,roomProbe.y,roomProbe.z));
 const f=roomModeFrequency(length,width,height,mode);
 return .8*tone(t,f)*(t<1.28?.9:t>1.42?an:0);
 }));
const pwm=(k:number,duty:number)=>2*Math.abs(Math.sin(Math.PI*k*duty))/(Math.PI*k);
add('PWM harmonics',[P('Duty cycle',5,95,1,37,'%'),P('Pulse repetition frequency',55,700,1,165,'Hz'),P('Harmonics displayed',4,20,1,12)],
 String.raw`A_n=\frac{2\lvert\sin(n\pi D)\rvert}{n\pi}\,,\quad A_0=D`,
 'Drag the falling edge of the pulse. The time grid keeps the same period, but the spectrum redistributes amplitude as the pulse width changes. At 50% duty the even harmonics disappear. A shorter pulse has its first spectral zero farther from the fundamental.',
 ([percent,f,n])=>{
 const duty=percent/100,data=Array.from({length:n},(_,i):Point=>[(i+1)*f,pwm(i+1,duty)]);
 const x=(u:number)=>-.8+1.6*u;
 const edge=handle('Falling edge',0,[x(.05),.58],[x(.95),.58],(percent-5)/90);
 return {lines:[rect(x(0),.09,1.6*duty,.49,'#244851'),
  L([[x(0),.1],[x(0),.58],edge.at,[edge.at[0],.1],[x(1),.1]],cyan,3),
  line([-.8,-.67],[.82,-.67]),...data.map(([,a],i)=>{
   const xx=x((i+.5)/n);
   return line([xx,-.67],[xx,-.67+a*.99],i%2?pink:gold,6);
  })],dots:[D(...edge.at,6,cyan,'Falling edge'),D(-.82,.73,3,white,'One pulse period'),
  D(-.82,-.85,3,gold,'Odd partials'),D(.23,-.85,3,pink,'Even partials')],
  metrics:[M('Pulse width',1000*duty/f,'ms'),M('First harmonic',data[0][1]),M('Second harmonic',data[1][1])],
  data:[series('Harmonic amplitude vs frequency (Hz)',data),series('Pulse waveform vs time (s)',[[0,1],[duty/f,1],[duty/f,0],[1/f,0]])],handles:[edge]};
 },([percent,f])=>preview(2.1,t=>{
 const duty=percent/100, phase=t*f-.5*duty;
 let sum=0;
 for(let k=1;k<=Math.min(22,Math.floor(sampleRate*.46/f));k++)sum+=2*Math.sin(Math.PI*k*duty)/(Math.PI*k)*Math.cos(tau*k*phase);
 return .76*sum;
 }));

const justRatios=[1,16/15,9/8,6/5,5/4,4/3,45/32,3/2,8/5,5/3,9/5,15/8,2];
const fifthIndices=[0,7,2,-3,4,-1,6,1,-4,3,-2,5];
const pyth=(interval:number)=>interval===12?2:2**(((fifthIndices[interval]*Math.log2(1.5))%1+1)%1);
const ratios=(interval:number)=>[2**(interval/12),justRatios[interval],pyth(interval)];
const temperamentLabels=['Equal temperament','Five-limit just','Pythagorean'];
const temperamentColors=[cyan,gold,violet];
add('Temperament comparison',[P('Compare interval',0,12,1,4,'semitones'),P('Reference tonic',130,330,1,220,'Hz'),select('Audition tuning',temperamentLabels,1)],
 String.raw`\delta_n=1200\log_2(r_n)-100n`,
 'Drag a probe along an octave to see the equal, five-limit just, and Pythagorean positions for each interval. The right marker magnifies the difference from equal temperament at the selected note. All choices agree at the octave and use fixed spellings relative to the same tonic.',
 ([interval,tonic])=>{
 const x=(n:number)=>-.86+1.72*n/12;
 const selected=ratios(interval);
 const y=[.52,.25,-.02];
 const handlePosition=handle('Interval',0,[x(0),-.37],[x(12),-.37],interval/12);
 const magnify=(r:number)=>.02*(cents(r)-100*interval);
 const marks=Array.from({length:13},(_,n)=>ratios(n).map((ratio,i)=>D(x(cents(ratio)/100),y[i],n===interval?6:2.8,temperamentColors[i])));
 return {lines:[...y.map(Y=>line([-.86,Y],[.86,Y])),track(handlePosition).line,line([-.52,-.72],[.52,-.72]),
  line([0,-.8],[0,-.64],white)],dots:[...marks.flat(),track(handlePosition).dot,
  ...selected.map((r,i)=>D(magnify(r),-.61+.09*(i-1),5,temperamentColors[i])),
  ...temperamentLabels.map((name,i)=>D(-.85,y[i]+.12,2,temperamentColors[i],name)),D(-.52,-.86,2,white,'Magnified offset from equal (cents)')],
  handles:[handlePosition],metrics:selected.map((r,i)=>[temperamentLabels[i],M('',cents(r)-100*interval,'cents')[1]+' · '+M('',tonic*r,'Hz')[1]]),
  data:temperamentLabels.map((name,i)=>series(name+' offset (cents) vs interval (semitones)',Array.from({length:13},(_,n)=>[n,cents(ratios(n)[i])-100*n])))};
 },([interval,tonic,tuning])=>preview(4.15,t=>{
 const s=t<2?t:t-2.15,ratio=ratios(interval)[t<2?0:tuning];
 return s<0?0:.32*timeEnv(s,2)*(tone(s,tonic)+tone(s,tonic*ratio));
 }));

function rhythmPattern(shape:number,amount:number){
 return (shape?[0,3,6]:[0,2,4,6]).map(s=>(s+amount)%8).sort((a,b)=>a-b);
}
add('Syncopation and accent displacement',[P('Accent displacement',0,7,1,1,'eighth notes'),select('Accent pattern',['Four regular accents','3 + 3 + 2 pattern']),P('Tempo',56,180,1,102,'bpm')],
 String.raw`i_{\rm shifted}=(i+\Delta i)\bmod 8`,
 'Drag an accent pattern over a fixed quarter-note grid. The upper row keeps the meter audible. Where an accented offbeat rings across an unaccented beat, the accents compete with that grid. A two-eighth shift of the regular pattern puts the accents back on the beats.',
 ([shift,pattern,tempo],time)=>{
 const accents=rhythmPattern(pattern,shift),meter=[0,2,4,6],beatTime=30/tempo;
 const x=(n:number)=>-.84+1.68*n/8;
 const h=handle('Accent displacement',0,[x(0),-.63],[x(7),-.63],shift/7);
 const marker=x((time/beatTime)%8);
 return {lines:[...Array.from({length:9},(_,i)=>line([x(i),-.3],[x(i),.56],i%2===0?grid:'#2d3752',i%2===0?2:1)),
  ...accents.map(i=>rect(x(i)+.005,-.1,Math.min(.27,x(8)-x(i)-.005),.19,'#7c5a29')),
  line([marker,-.31],[marker,.57],white),track(h).line],
  dots:[...meter.map((i,n)=>D(x(i),.44,7,cyan,String(n+1))),...accents.map(i=>D(x(i),0,7,gold)),
  D(-.79,.67,3,cyan,'Steady quarter notes'),D(-.79,-.34,3,gold,'Shifted accents'),track(h).dot],
  metrics:[M('Accents off the quarter-note grid',accents.filter(n=>n%2).length),M('Accent delay per step',1000*beatTime,'ms')],
  data:[series('Metric beat onset (s)',meter.map((n,i)=>[i,n*beatTime])),series('Displaced accent onset (s)',accents.map((n,i)=>[i,n*beatTime]))],handles:[h]};
 },([shift,pattern,tempo])=>{
 const step=30/tempo,accents=rhythmPattern(pattern,shift);
 return preview(Math.min(6.8,16*step),t=>{
  const s=t%(8*step);
  return [0,2,4,6].reduce((sum,i)=>sum+hit(s,i*step,450,.34),0)+
   accents.reduce((sum,i)=>sum+hit(s,i*step,140,.54),0);
 });
 });

const cadences=[
 {name:'Authentic · IV–V7–I', labels:['IV','V7','I'], chunks:[[53,60,65,69],[55,59,65,74],[48,60,64,72]], function:['Predominant','Dominant','Tonic']},
 {name:'Deceptive · IV–V7–vi',labels:['IV','V7','vi'],chunks:[[53,60,65,69],[55,59,65,74],[57,60,64,72]],function:['Predominant','Dominant','Tonic substitute']},
 {name:'Plagal · I–IV–I',labels:['I','IV','I'],chunks:[[48,60,64,67],[53,60,65,69],[48,60,64,67]],function:['Tonic','Subdominant','Tonic']},
 {name:'Half · I–ii–V',labels:['I','ii','V'],chunks:[[48,60,64,67],[50,57,62,65],[55,59,62,67]],function:['Tonic','Predominant','Dominant']},
];
add('Harmonic function cadence',[select('Cadence',cadences.map(c=>c.name)),P('Progression cursor',1,3,1,2,'chord'),P('Transpose',-5,6,1,0,'semitones')],
 String.raw`\hat7\to\hat1,\quad\hat4\to\hat3\ \text{in }\mathrm{V}^7\to\mathrm{I}`,
 'Compare where the same dominant seventh goes in authentic and deceptive cadences. Follow the lines from the seventh scale degree to the tonic pitch and from scale degree four to three. In a deceptive cadence those tendencies can still resolve while the bass lands on scale degree six. The final column identifies the harmonic function.',
 ([choice,step,transpose])=>{
 const row=cadences[choice],y=(n:number)=>-.45+(n-48)*.038,x=(i:number)=>-.64+.64*i;
 const h=handle('Harmonic function',1,[x(0),-.71],[x(2),-.71],(step-1)/2);
 const colors=[gold,cyan,violet,pink];
 return {lines:[...row.chunks.map((_,i)=>line([x(i),-.54],[x(i),.57],step===i+1?'#808cae':grid,3)),
  ...colors.map((color,voice)=>L(row.chunks.map((notes,i)=>[x(i),y(notes[voice])]),color,3)),track(h).line],
  dots:[...row.chunks.flatMap((notes,i)=>notes.map((n,voice)=>D(x(i),y(n),i===step-1?7:4,colors[voice],noteName[(n+transpose+120)%12]))),
   ...row.labels.map((name,i)=>D(x(i),.67,3,white,name+' · '+row.function[i])),track(h).dot],
  metrics:[['Selected function',row.function[step-1]],['Cadence destination',row.labels[2]],['Bass note',noteName[(row.chunks[step-1][0]+transpose+120)%12]]],
  data:colors.map((_,voice)=>series('Voice '+(voice+1)+' MIDI pitch by chord position',row.chunks.map((notes,i)=>[i+1,notes[voice]+transpose]))),handles:[h]};
 },([choice,,transpose])=>preview(2.9,t=>{
 const index=Math.min(2,Math.floor(t/.92)),elapsed=t-.92*index;
 return chordSound(cadences[choice].chunks[index].map(n=>n+transpose),elapsed,index===2?1.06:.92);
 }));

const compressorLevels=[[0,-32],[.28,-6],[.72,-24],[1.01,-8],[1.14,-29],[1.57,-38]];
function compression(t:number,threshold:number,ratio:number,attack:number,release:number){
 let reduction=0,input=compressorLevels[0][1];
 for(const [i,[start,level]] of compressorLevels.entries()){
  if(t<start) break;
  input=level;
  const target=(1-1/ratio)*Math.max(0,level-threshold);
  const duration=Math.min(t,compressorLevels[i+1]?.[0]??t)-start;
  const tauMs=target>reduction?attack:release;
  reduction=target+(reduction-target)*Math.exp(-1000*duration/tauMs);
 }
 return {input,reduction};
}
add('Compressor attack and release',[P('Attack time',3,200,1,58,'ms'),P('Release time',15,550,5,165,'ms'),P('Threshold',-40,-7,1,-20,'dBFS'),P('Compression ratio',1,12,.25,4,':1')],
 String.raw`R_\ast=(1-1/q)[L-T]_+,\quad R(t)=R_\ast+(R(0)-R_\ast)e^{-t/\tau}\,.`,
 'Set the attack and release independently. Watch the gain-reduction trace lag behind a louder segment and linger after it ends. The second loud pulse is short enough that a slow attack can miss much of it. The model smooths decibel gain reduction and uses a prescribed level envelope.',
 ([attack,release,threshold,ratio],time)=>{
 const span=1.9,at=(s:number)=>compression(s,threshold,ratio,attack,release);
 const x=(t:number)=>-.86+1.72*t/span,y=(l:number)=>.025+.62*(l+53)/53,gr=(r:number)=>-.32-.33*r/33;
 const is=sample(220,u=>[u*span,at(u*span).input]);
 const os=sample(220,u=>{const t=u*span,s=at(t);return [t,s.input-s.reduction];});
 const rs=sample(220,u=>[u*span,at(u*span).reduction]);
 const thresholdHandle=handle('Threshold',2,[-.86,y(-40)],[-.86,y(-7)],(threshold+40)/33);
 const cursor=x(time%span);
 return {lines:[line([-.86,y(threshold)],[.86,y(threshold)],gold),L(is.map(([t,v])=>[x(t),y(v)]),cyan,2),
  L(os.map(([t,v])=>[x(t),y(v)]),pink,3),L(rs.map(([t,v])=>[x(t),gr(v)]),violet,3),
  line([-.86,gr(0)],[.86,gr(0)]),line([cursor,-.7],[cursor,.68],white)],
  dots:[D(...thresholdHandle.at,6,gold,'Threshold'),D(-.82,.77,2,cyan,'Input level'),D(.22,.77,2,pink,'Output level'),D(-.82,-.72,2,violet,'Gain reduction')],
  handles:[thresholdHandle],metrics:[M('Peak gain reduction',Math.max(...rs.map(([,r])=>r)),'dB'),M('Reduction at cursor',at(time%span).reduction,'dB')],
  data:[series('Input level (dBFS) vs time (s)',is),series('Output level (dBFS) vs time (s)',os),series('Gain reduction (dB) vs time (s)',rs)]};
 },([attack,release,threshold,ratio])=>preview(4,t=>{
 const s=t<2?t:t-2, {input,reduction}=compression(s,threshold,ratio,attack,release);
 return (t>1.9&&t<2.03)?0:amplitude(input-(t<2?0:reduction))*(.85*tone(s,240)+.13*tone(s,480));
 }));

const organPipes=[.5,1,1.5,2,3,4,5,6,8];
const pipeLabels=['16´','8´','5⅓´','4´','2⅔´','2´','1⅗´','1⅓´','1´'];
const presets=[[0,8,3,6,0,0,0,0,1],[8,8,0,0,0,2,0,0,0],[0,8,2,8,2,7,4,3,6]];
const organGains=(registration:number,drawbar:number,magnitude:number)=>presets[registration].map((a,i)=>i===drawbar?magnitude:a);
function organSignal(fundamentalPhase:number,gains:number[]){
 return gains.reduce((sum,gain,i)=>sum+gain*tone(fundamentalPhase,organPipes[i]),0)/48;
}
add('Additive organ synthesis',[select('Starting registration',['Principal','Sub-bass','Bright mixture']),select('Drawbar to override',pipeLabels,3),P('Selected drawbar level',0,8,1,6),P('Played note',36,79,1,57,'MIDI')],
 String.raw`s(t)=\sum_k a_k\sin(2\pi r_k f_0t)\,.`,
 'Pull one virtual drawbar out and hear its rank contribute to the combined sound. The controls show organ footages and the line below shows the resulting repeating waveform. The 16-foot rank lies an octave below the 8-foot reference. This model uses sine ranks and linear gain steps.',
 ([registration,drawbar,level,midi],time)=>{
 const f=hz(midi),gains=organGains(registration,drawbar,level),x=(i:number)=>-.84+.21*i;
 const h=handle(pipeLabels[drawbar]+' drawbar',2,[x(drawbar),.04],[x(drawbar),.57],level/8);
 const wave=sample(160,u=>[2*u/f,organSignal(2*u,gains)]);
 return {lines:[...gains.map((_,i)=>line([x(i),.04],[x(i),.57],grid,4)),
  ...gains.map((g,i)=>line([x(i),.04],[x(i),.04+.53*g/8],i===drawbar?gold:cyan,6)),
  line([-.86,-.46],[.88,-.46]),L(wave.map(([t,a])=>[-.86+.87*t*f,-.46+.35*a]),pink,2),
  line([-.86+1.74*((time*.34)%1),-.77],[-.86+1.74*((time*.34)%1),-.17],white)],
  dots:[...gains.map((g,i)=>D(x(i),.04+.53*g/8,7,i===drawbar?gold:cyan)),...pipeLabels.map((label,i)=>D(x(i)-.029,.69,2,white,label)),
  D(-.83,-.87,2,pink,'Sum of the selected pipe ranks')],
  metrics:[M('Selected pipe frequency',organPipes[drawbar]*f,'Hz'),M('Active pipe ranks',gains.filter(Boolean).length)],
  data:[series('Drawbar level vs frequency (Hz)',gains.map((g,i)=>[organPipes[i]*f,g])),series('Synthesized waveform vs seconds',wave)],handles:[h]};
 },([registration,drawbar,level,midi])=>{
 const gains=organGains(registration,drawbar,level),f=hz(midi);
 return preview(2.5,t=>.7*organSignal(t*f,gains));
 });

add('Swing ratio',[P('Offbeat position',50,75,.1,64.3,'% of beat'),P('Quarter-note tempo',50,180,1,112,'bpm'),select('Audition',['Compare straight then swung','Swung only'])],
 String.raw`t_{\rm offbeat}=\frac{60}{B}\,\frac{r}{1+r}\,.`,
 'Drag the offbeat later inside one quarter note. Follow the long and short intervals in the lower row and compare them with the equal pair above. The quarter clicks keep their original tempo. A ratio of two to one places the offbeat on the third eighth-note triplet subdivision.',
 ([percent,tempo],time)=>{
 const beat=60/tempo,actual=percent/100,x=(f:number)=>-.82+1.64*f;
 const h=handle('Swung offbeat',0,[x(.5),-.18],[x(.75),-.18],(percent-50)/25);
 const marker=x(actual),play=x((time/beat)%1);
 return {lines:[line([x(0),.41],[x(1),.41],cyan,3),line([x(0),-.18],[marker,-.18],gold,10),line([marker,-.18],[x(1),-.18],pink,10),
  ...[0,1/3,2/3,1].map(u=>line([x(u),-.31],[x(u),.54],grid)),line([play,-.45],[play,.58],white,1)],
  dots:[D(x(.5),.41,8,cyan,'Straight offbeat'),D(...h.at,8,gold,'Swung offbeat'),
  D(-.82,.69,2,cyan,'Straight subdivision'),D(-.82,-.47,2,white,'Same beat length')],
  metrics:[M('Long to short',actual/(1-actual),':1'),M('Long interval',1000*beat*actual,'ms'),M('Short interval',1000*beat*(1-actual),'ms')],
  data:[series('Straight onset times (s)',[[0,0],[1,beat/2],[2,beat]]),series('Swung onset times (s)',[[0,0],[1,beat*actual],[2,beat]])],handles:[h]};
 },([percent,tempo,mode])=>{
 const beat=60/tempo,duration=Math.min(6.8,6*beat),swung=percent/100;
 return preview(duration,t=>{
  const beatIndex=Math.floor(t/beat),s=t%beat,fraction=mode||beatIndex>=3?swung:.5;
  return hit(s,0,460,.58)+hit(s,beat*fraction,850,.33);
 });
 });

const modalRows=[
 {label:'IV → iv',normal:[53,57,60],borrow:[53,56,60],name:['IV','iv']},
 {label:'vi → ♭VI',normal:[57,60,64],borrow:[56,60,63],name:['vi','♭VI']},
 {label:'vii° → ♭VII',normal:[59,62,65],borrow:[58,62,65],name:['vii°','♭VII']},
];
add('Modal interchange',[select('Borrowed color',modalRows.map(r=>r.label)),select('Tonic',noteName),select('Candidate chord',['Diatonic','Borrowed'],1)],
 String.raw`C\text{ major: }4,6,1\quad\to\quad C\text{ minor: }4,\flat6,1\,.`,
 'Put a chord borrowed from the parallel minor between two major tonic chords. Compare the two pitch lanes to see which notes keep their pitch and which move by a semitone. Switching to the borrowed chord changes the middle harmony while the home key stays fixed.',
 ([row,root,borrowed])=>{
 const variant=modalRows[row],x=(pc:number)=>-.83+1.66*pc/11;
 const pc=(m:number)=>(m+root)%12;
 const normal=variant.normal.map(pc),altered=variant.borrow.map(pc);
 const color=borrowed?gold:cyan;
 return {lines:[line([-.84,.26],[.84,.26]),line([-.84,-.21],[.84,-.21]),...normal.map((n,i)=>line([x(n),.26],[x(altered[i]),-.21],n===altered[i]?grid:gold,n===altered[i]?1:3)),
  ...[0,4,7].map(p=>line([x(pc(p)),.52],[x(pc(p)),.64],violet,3))],
  dots:[...normal.map(p=>D(x(p),.26,7,borrowed?grid:color,noteName[p])),...altered.map(p=>D(x(p),-.21,7,borrowed?color:grid,noteName[p])),
  D(-.8,.75,2,violet,'Major tonic anchors'),D(-.8,.43,2,cyan,'Diatonic candidate'),D(-.8,-.42,2,gold,'Parallel minor candidate')],
  metrics:[['Home key',noteName[root]+' major'],['Middle chord',variant.name[borrowed]],M('Voices shifted',normal.filter((n,i)=>n!==altered[i]).length)],
  data:[series('Diatonic MIDI pitch by voice',variant.normal.map((p,i)=>[i+1,p+root])),
   series('Borrowed MIDI pitch by voice',variant.borrow.map((p,i)=>[i+1,p+root]))]};
 },([row,root,borrowed])=>preview(4.4,t=>{
 const index=Math.floor(t/1.42),elapsed=t%1.42;
 const notes=index===1?(borrowed?modalRows[row].borrow:modalRows[row].normal):[48,55,60,64];
 return chordSound(notes.map(p=>p+root),elapsed,1.4);
 }));
const limiterBuild=(drive:number,ceiling:number)=>{
 const limit=amplitude(ceiling);
 const at=(t:number)=>{
  const shape=.14+1.03*Math.exp(-(((t-.34)/.031)**2))+.64*Math.exp(-(((t-.78)/.112)**2));
  const peak=shape*amplitude(drive);
  const s=peak*tone(t,263), gain=Math.min(1,limit/peak);
  return {s,peak,out:s*gain,gain,limit};
 };
 return at;
};
add('Peak limiter threshold',[P('Output ceiling',-24,0,.5,-6,'dBFS'),P('Input drive',-9,12,.5,2,'dB'),select('Oscilloscope layer',['Input and limited output','Limited output only'])],
 String.raw`g(t)=\min\left(1,\frac{A_{\rm ceiling}}{A_{\rm env}(t)}\right),\quad y(t)=g(t)\,x(t)\,.`,
 'Drag the ceiling ruler beside a short transient. The lower layer shows when gain turns down, and the waveform above stays inside the ceiling. This idealized limiter knows each pulse’s amplitude envelope and scales the entire local wave. Detector or lookahead latency are omitted.',
 ([ceiling,drive,view],time)=>{
 const at=limiterBuild(drive,ceiling),span=1.18,x=(t:number)=>-.85+1.7*t/span;
 const trueY=(gain:number)=>.075+gain*.215/(1+amplitude(drive)*.2);
 const peak=Array.from({length:361},(_,i)=>at(i*span/360));
 const waveform=sample(780,u=>[u*span,at(u*span).out]);
 const input=sample(780,u=>[u*span,at(u*span).s]);
 const gain=sample(260,u=>[u*span,at(u*span).gain]);
 const circ=x(time%span);
 const ruler=handle('Ceiling',0,[.92,-.12],[.92,.48],(ceiling+24)/24);
 return {lines:[...([-1,1]).map(sign=>line([-.85,trueY(sign*at(0).limit)],[.85,trueY(sign*at(0).limit)],gold,2)),
  ...(!view?[L(input.map(([t,s])=>[x(t),trueY(s)]),grid,1.2)]:[]),L(waveform.map(([t,s])=>[x(t),trueY(s)]),cyan,2),
  L(gain.map(([t,s])=>[x(t),-.81+.3*s]),pink,3),line([circ,-.83],[circ,.65],white,1),line([-.85,-.51],[.85,-.51]),line(ruler.min,ruler.max)],
  dots:[D(-.82,.78,3,cyan,'Limited waveform'),D(.22,.78,3,gold,'Ceiling '+ceiling+' dBFS'),D(-.82,-.92,3,pink,'Linear limiter gain'),D(...ruler.at,6,gold)],
  metrics:[M('Input envelope peak',db(Math.max(...peak.map(p=>p.peak))),'dBFS'),
   M('Output envelope peak',db(Math.max(...peak.map(p=>p.peak*p.gain))),'dBFS'),M('Max gain reduction',-db(Math.min(...peak.map(p=>p.gain))),'dB')],
  data:[series('Limited wave amplitude vs time (s)',waveform),series('Input amplitude vs time (s)',input),series('Linear gain vs time (s)',gain)],handles:[ruler]};
 },([ceiling,drive])=>{
 const at=limiterBuild(drive,ceiling),audioScale=Math.max(1,at(.34).peak);
 return preview(2.8,t=>{
  const original=t<1.34, elapsed=t-(original?0:1.46);
  if(elapsed<0||elapsed>1.25) return 0;
  const v=at(elapsed);
  return timeEnv(elapsed,1.25)*(original?v.s:v.out)/audioScale;
 });
 });
