import {D,L,M,P,S,cyan,gold,lab,select,violet,white,type Bank,type Frame,type Model,type Point} from '../combined/tools';
import {pitch} from './music-models';
import {renderPreview} from './music-preview';
import {interauralGeometry} from './music-illusion-signal-geometry';

export const signalMusic:Bank={};

const tau=2*Math.PI;
const guide='#526687';
const dim='#324562';
const mint='#87efbc';
const coral='#ff8f9f';
const notes=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const mod12=(n:number)=>(n%12+12)%12;
const note=(midi:number)=>notes[mod12(midi)]+(Math.floor(midi/12)-1);
const tone=(frequency:number,time:number)=>Math.sin(tau*frequency*time);
const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v));
const db=(gain:number)=>20*Math.log10(Math.max(1e-6,gain));
const gain=(level:number)=>10**(level/20);
const trace=(count:number,point:(u:number)=>Point)=>Array.from({length:count+1},(_,i)=>point(i/count));
const label=(text:string,x:number,y:number,color=white)=>D(x,y,0,color,text);
const handle=(text:string,parameter:number,at:Point,min:Point,max:Point)=>({label:text,parameter,at,min,max});
const fill=(x1:number,y1:number,x2:number,y2:number,color:string,edge=color)=>({
 ...L([[x1,y1],[x2,y1],[x2,y2],[x1,y2],[x1,y1]],edge,1),fill:color
});
const add=(name:string,parameters:Model['parameters'],formula:string,explanation:string,frame:Model['frame'],
 audition:NonNullable<Model['audition']>)=>lab(signalMusic,name,{parameters,formula,explanation,frame,audition});
const fade=(time:number,duration:number,edge=.026)=>clamp(Math.min(time,duration-time)/edge,0,1);
const timeX=(u:number)=>-.83+1.66*u;

// A subset of the ISO 226:2003 preferred frequencies and Table 1 coefficients.
const contour=[
 [25,.506,-27.2,68.7],[40,.455,-19.1,51.1],[63,.409,-13,37.5],[100,.367,-8.1,26.5],
 [160,.330,-4.5,17.9],[250,.301,-2,11.4],[400,.276,-.4,6.2],[630,.259,.3,3],
 [1000,.25,0,2.4],[1600,.244,-4.1,1.7],[2500,.243,1.7,-4.2],[4000,.242,1.2,-5.4],
 [6300,.245,-7.1,6],[10000,.271,-10.7,13.9]
];
function contourLevel(row:number[],phon:number){
 const [,alpha,lu,threshold]=row;
 const a=4.47e-3*(10**(.025*phon)-1.15)+(0.4*10**((threshold+lu)/10-9))**alpha;
 return 10*Math.log10(a)/alpha-lu+94;
}
const contourX=(f:number)=>timeX(Math.log(f/25)/Math.log(10000/25));
const contourY=(level:number)=>-.66+level/110*1.33;
add('Equal-loudness contours',[
 P('Probe frequency band',0,contour.length-1,1,4),
 P('Loudness level',20,80,5,45,'phon'),
 select('Audition pair',['Same electrical amplitude','Contour-relative amplitude'])
],String.raw`L_p=\frac{10}{\alpha_f}\log_{10} A_f-L_U+94`,
 'Drag the frequency probe along an equal-loudness contour. The connected points follow the ISO 226:2003 population model for pure tones. A 100 Hz tone needs more sound pressure than a 1 kHz tone on the same contour. The two-tone audio illustrates relative gains without calibrating playback SPL.',
 ([band,phon,mode])=>{
  const row=contour[band], hz=row[0], level=contourLevel(row,phon), reference=contourLevel(contour[8],phon);
  const at:Point=[contourX(hz),-.75];
  const plotted=(p:number)=>contour.map((item):Point=>[contourX(item[0]),contourY(contourLevel(item,p))]);
  return {lines:[
   ...[0,20,40,60,80,100].map(p=>L([[contourX(25),contourY(p)],[contourX(10000),contourY(p)]],dim,1)),
   L(plotted(20),violet,1.45),L(plotted(80),cyan,1.45),L(plotted(phon),gold,3),
   L([at,[at[0],contourY(level)]],white,1.25),L([[contourX(25),-.75],[contourX(10000),-.75]],guide,1.5)
  ],dots:[
    label('Sound pressure · dB SPL',-.83,.75),label('Selected contour',.29,.75,gold),
    label('25 Hz',-.83,-.96),label('1 kHz',contourX(1000)-.08,-.96),label('10 kHz',.68,-.96),
    D(contourX(1000),contourY(reference),5,cyan),D(at[0],contourY(level),6,gold)
   ],handles:[handle('the frequency band',0,at,[-.83,-.75],[.83,-.75])],
   metrics:[M('Tone',hz,'Hz'),M('Equal-loudness sound pressure',level,'dB SPL'),M('Difference from 1 kHz',level-reference,'dB'),
    ['Audition',mode?'Relative contour gain':'Matched amplitudes']],
   data:[{label:'Selected contour (dB SPL) vs frequency (Hz)',points:contour.map(item=>[item[0],contourLevel(item,phon)])}]};
 },([band,phon,mode])=>{
  const hz=contour[band][0];
  const delta=contourLevel(contour[band],phon)-contourLevel(contour[8],phon);
  const first=mode?.24*gain(-Math.max(0,delta)):.2,second=mode?.24*gain(Math.min(0,delta)):.2;
  return renderPreview(1.74,t=>t<.65?first*tone(1000,t)*fade(t,.65):second*tone(hz,t-.93)*fade(t-.93,.72));
 });

function stringModes(location:number,n:number){
 return 2*Math.sin(n*Math.PI*location)/(Math.PI**2*n*n*location*(1-location));
}
add('Physical plucked-string approximation',[
 P('Pluck position',10,90,1,28,'% of string'),P('Included modes',1,18,1,12),
 P('Release phase',0,100,1,18,'% of fundamental period'),P('Fundamental frequency',98,392,1,147,'Hz')
],String.raw`a_n=\frac{2\sin(n\pi p)}{\pi^2n^2p(1-p)},\quad y(x,t)=\sum_n a_n\sin(n\pi x)\cos(2\pi nf_0t)`,
 'Move the pluck along a fixed string and inspect the modal amplitudes under the string. The initial triangular displacement is reconstructed with a finite sine series. A pluck at a mode’s node leaves that mode silent. The audio uses the same coefficients with frequency-dependent decay.',
 ([position,count,phase,fundamental],time)=>{
  const p=position/100,phi=phase/100+time*.32;
  const coefficients=Array.from({length:count},(_,i)=>stringModes(p,i+1));
  const displacement=(x:number)=>coefficients.reduce((sum,a,i)=>sum+a*Math.sin((i+1)*Math.PI*x)*Math.cos(tau*(i+1)*phi),0);
  const bins=coefficients.map((a,i):Point=>[fundamental*(i+1),Math.abs(a)]);
  const px=timeX(p);
  return {lines:[
    L([[-.83,.23],[.83,.23]],guide),L([[-.83,.23],[px,.63],[.83,.23]],violet,1.4),
    L(trace(172,u=>[timeX(u),.23+.4*displacement(u)]),cyan,3),
    ...[-.83,.83].map(x=>L([[x,.1],[x,.42]],white,3)),
    L([[-.83,-.65],[.83,-.65]],guide),
    ...Array.from({length:18},(_,i)=>{const x=timeX((i+.5)/18),a=Math.abs(coefficients[i]??0);return L([[x,-.65],[x,-.65+.52*a]],i===0?gold:cyan,3);}),
    L([[-.664,.03],[.664,.03]],dim)
   ],dots:[D(px,.63,5,gold),label('Initial triangle and moving string',-.83,.81),label('Modal displacement amplitude',-.83,-.11),
    label('1',-.82,-.82),label('18',.68,-.82)],
    handles:[handle('the pluck position',0,[px,.03],[-.664,.03],[.664,.03])],
    metrics:[M('Fundamental',fundamental,'Hz'),M('Second-mode amplitude',count>=2?Math.abs(coefficients[1]):0),
     M('Pluck position',position,'%'),M('Fundamental phase',((phi%1)+1)%1,'periods')],
    data:[{label:'Modal displacement amplitude vs frequency (Hz)',points:bins},
     S('Instantaneous displacement vs normalized string position',1,displacement)]};
 },([position,count,,frequency])=>{
  const modes=Array.from({length:count},(_,i)=>stringModes(position/100,i+1));
  return renderPreview(1.8,t=>.37*modes.reduce((v,a,i)=>v+a*Math.exp(-t*(2+i*.43))*tone(frequency*(i+1),t),0)*fade(t,1.8,.009));
 });

const centsRatio=(cents:number)=>2**(cents/1200);
function sympatheticGain(driver:number,receiver:number,q:number){
 const ratio=driver/receiver;
 return 1/Math.hypot(q*(1-ratio*ratio),ratio);
}
add('Sympathetic string tuning',[
 P('Receiver detuning',-120,120,1,38,'cents'),P('Driver frequency',150,440,1,220,'Hz'),
 P('Receiver quality factor',6,45,1,20),select('Audition',['Source then receiver','Receiver only'])
],String.raw`H(r)=\frac{1}{\sqrt{Q^2(1-r^2)^2+r^2}},\quad r=f_d/f_r`,
 'Tune the receiver toward the driven string and compare their motion. In this one-mode weak-coupling model the driver holds its frequency. A receiver close to resonance responds more strongly, with higher Q giving a narrower resonance. The traces show steady-state motion.',
 ([detuning,frequency,q],time)=>{
  const receiver=frequency*centsRatio(detuning);
  const response=(cents:number)=>sympatheticGain(frequency,frequency*centsRatio(cents),q);
  const strength=response(detuning),ratio=frequency/receiver;
  const lag=Math.atan2(ratio,q*(1-ratio*ratio));
  const probe=(cents:number):Point=>[timeX((cents+120)/240),-.68+.48*response(cents)];
  const cycle=tau*(.16+time*.6);
  return {lines:[
    L([[-.8,.57],[.8,.57]],dim),L([[-.8,.33],[.8,.33]],dim),
    L(trace(120,u=>[-.8+1.6*u,.57+.075*Math.sin(cycle)*Math.sin(Math.PI*u)]),cyan,2.7),
    L(trace(120,u=>[-.8+1.6*u,.33+.11*strength*Math.sin(cycle-lag)*Math.sin(Math.PI*u)]),gold,2.7),
    L([[-.83,-.68],[.83,-.68]],guide),L([[0,-.68],[0,-.16]],dim),
    L(trace(200,u=>probe(-120+240*u)),violet,2.8),
    L([[probe(detuning)[0],-.68],probe(detuning)],gold,1.1)
   ],dots:[label('Driven string',-.81,.76,cyan),label('Sympathetic response',-.81,.46,gold),
    label('Detuning · cents',-.81,-.85),label('Matched',-.11,-.85),D(...probe(detuning),5,gold)],
   handles:[handle('the receiving string tuning',0,[probe(detuning)[0],-.68],[-.83,-.68],[.83,-.68])],
   metrics:[M('Receiver frequency',receiver,'Hz'),M('Relative response',strength),M('Phase lag',lag*180/Math.PI,'°')],
   data:[S('Receiver response vs detuning (cents)',120,response,-120)]};
 },([detuning,frequency,q,solo])=>{
  const receiver=frequency*centsRatio(detuning);
  const strength=sympatheticGain(frequency,receiver,q);
  const phase=Math.atan2(frequency/receiver,q*(1-(frequency/receiver)**2));
  return renderPreview(solo?1.1:2.05,t=>{
   if(!solo&&t<.77)return .28*tone(frequency,t)*fade(t,.7);
   const elapsed=t-(solo?0:.91);
   return .3*strength*Math.sin(tau*frequency*elapsed-phase)*fade(elapsed,1.06);
  });
 });

const pedalProgressions=[
 [{name:'I',notes:[0,4,7]},{name:'IV',notes:[5,9,12]},{name:'V',notes:[7,11,14]},{name:'I',notes:[0,4,7]}],
 [{name:'I',notes:[0,4,7]},{name:'vi',notes:[9,12,16]},{name:'ii',notes:[2,5,9]},{name:'V',notes:[7,11,14]},{name:'I',notes:[0,4,7]}]
];
const durationX=(t:number,length:number)=>timeX(t/length);
add('Bass pedal over chord changes',[
 P('Pedal pitch class',0,11,1,0),select('Progression',['I–IV–V–I','I–vi–ii–V–I']),
 select('Bass part',['Sustain the pedal','Follow chord roots']),P('Selected chord',0,100,1,40,'% of progression')
],String.raw`b(t)=p,\qquad \mathrm{membership}_k=[p\bmod12\in C_k]`,
 'Move the bass note through the fixed harmony. The upper chords advance while one pitch stays beneath them. The strip shows exactly where the pedal belongs to a chord and where it becomes a non-chord tone. Listen again with the bass following the roots.',
 ([pedal,pattern,bass,fraction],time)=>{
  const events=pedalProgressions[pattern];
  const current=time===0?fraction/100:(fraction/100+time*.15)%1;
  const index=Math.min(events.length-1,Math.floor(current*events.length));
  const focus=events[index];
  const bassY=(pc:number)=>-.68+.027*pc;
  const onset=(i:number)=>durationX(i,events.length);
  const member=(i:number)=>events[i].notes.some(n=>mod12(n)===(bass?mod12(events[i].notes[0]):pedal));
  const bars:Frame['lines']=[];
  const dots:Frame['dots']=[label('Upper voices',-.83,.77),label('Bass membership',-.83,-.85),label(notes[pedal],-.91,bassY(pedal)+.05,gold)];
  for(let i=0;i<events.length;i++){
   const left=onset(i),right=onset(i+1),center=(left+right)/2;
   bars.push(fill(left+.009,-.73,right-.009,.66,i===index?'#283850':'#202a40'));
   for(const interval of events[i].notes){
    const y=-.06+.034*interval;
    bars.push(fill(left+.035,y-.023,right-.035,y+.023,i===index?'#65bac3':'#385688',i===index?cyan:guide));
   }
   const lower=bass?mod12(events[i].notes[0]):pedal,y=bassY(lower);
   bars.push(L([[left+.012,y],[right-.012,y]],member(i)?mint:coral,4));
   dots.push(label(events[i].name,center-.025,.55,i===index?gold:white),D(center,y,4,member(i)?mint:coral));
  }
  const phase=timeX(current);
  bars.push(L([[phase,-.73],[phase,.66]],white,1.25));
  return {lines:bars,dots,
   handles:[handle('the held bass pitch',0,[-.9,bassY(pedal)],[-.9,bassY(0)],[-.9,bassY(11)]),
    handle('the chord cursor',3,[timeX(fraction/100),.66],[-.83,.66],[.83,.66])],
   metrics:[['Chord',focus.name],['Current bass',notes[bass?mod12(focus.notes[0]):pedal]],
    ['Bass membership',member(index)?'Chord tone':'Non-chord tone'],M('Chord-tone spans',events.filter((_,i)=>member(i)).length)],
   data:[{label:'Bass MIDI pitch by chord index',points:events.map((event,i)=>[i+1,36+(bass?mod12(event.notes[0]):pedal)])},
    {label:'Chord membership (1 = in chord) by chord index',points:events.map((_,i)=>[i+1,Number(member(i))])}]};
 },([pedal,pattern,bass])=>{
  const events=pedalProgressions[pattern], sustain=.66,length=events.length*sustain;
  return renderPreview(length,t=>{
   const index=Math.min(events.length-1,Math.floor(t/sustain)),event=events[index],local=t-index*sustain;
   const lower=bass?mod12(event.notes[0]):pedal;
   const top=event.notes.reduce((sum,n)=>sum+tone(pitch(60+n),local)+.13*tone(2*pitch(60+n),local),0);
   const bottom=tone(pitch(36+lower),bass?local:t)*(bass?fade(local,sustain):fade(t,length));
   return .085*top*fade(local,sustain)+.24*bottom;
  });
 });

function mixSignal(time:number,transients:number,compression:number){
 const measure=1.2,section=Math.min(3,Math.floor(time/measure)),local=time%measure;
 const pad=[.06,.16,.11,.22][section]*(.75*tone([151,173,129,201][section],time)+.25*tone(373,time));
 const lastBeat=Math.floor(local/.3)*.3;
 const age=local-lastBeat;
 const transient=transients/100*Math.exp(-18*age)*(.72*tone(91,age)+.28*tone(513,age));
 const sample=pad+transient;
 const threshold=.17, level=Math.abs(sample);
 return Math.sign(sample)*(level<=threshold?level:threshold+(level-threshold)/(1+compression*.09));
}
const mixLength=4.8;
function mixMeasurements(transients:number,compression:number){
 const rows=Array.from({length:48},(_,i)=>{
  const start=i*.1;
  let squares=0,peak=0;
  for(let j=0;j<600;j++){
   const s=mixSignal(start+j/6000,transients,compression);
   squares+=s*s;
   peak=Math.max(peak,Math.abs(s));
  }
  return {time:start+.05,rms:Math.sqrt(squares/600),peak};
 });
 const values=rows.map(r=>db(r.rms)).sort((a,b)=>a-b);
 const p10=values[Math.floor(.1*(values.length-1))], p90=values[Math.floor(.9*(values.length-1))];
 const peak=Math.max(...rows.map(r=>r.peak));
 const rms=Math.sqrt(rows.reduce((a,r)=>a+r.rms*r.rms,0)/rows.length);
 return {rows,p10,p90,crest:db(peak/rms)};
}
add('Dynamic range of a mix',[
 P('Transient drive',10,80,1,57,'%'),P('Peak shaping',0,100,1,18,'%'),
 P('Inspect time',0,48,1,16,'tenths of a second'),
 select('Listen to',['Processed mix','Unprocessed reference'])
],String.raw`D=P_{90}(L_{\rm RMS})-P_{10}(L_{\rm RMS}),\quad C=20\log_{10}(x_{\rm peak}/x_{\rm RMS})`,
 'Compare transient peaks with 100 ms block levels. The percentile bracket reports variation between relatively quiet and loud blocks, and crest factor reports peaks relative to overall RMS. The mix uses four original synthetic sections and a memoryless peak-shaping curve. The reported spread is this lab’s RMS measure.',
 ([drive,compression,inspect,reference])=>{
  const amount=reference?0:compression;
  const {rows,p10,p90,crest}=mixMeasurements(drive,amount),index=Math.min(rows.length-1,inspect), selected=rows[index];
  const x=(t:number)=>-.83+1.19*t/mixLength;
  const y=(level:number)=>-.58+.99*clamp((level+42)/42,0,1);
  const marker:Point=[x(inspect/10),-.72];
  const start=.52,end=.83;
  return {lines:[...[0,-12,-24,-36].map(level=>L([[-.83,y(level)],[.36,y(level)]],dim,1)),
    ...rows.map(r=>L([[x(r.time),y(db(r.rms))],[x(r.time),y(db(r.peak))]],violet,1.4)),
    L(rows.map(r=>[x(r.time),y(db(r.rms))]),cyan,2.6),
    L([marker,[marker[0],.51]],white,1.2),
    fill(start,y(p10),end,y(p90),'#324f63',mint),L([[start,y(p90)],[end,y(p90)]],gold,2),
    L([[start,y(p10)],[end,y(p10)]],gold,2),L([[-.83,-.72],[.36,-.72]],guide)],
   dots:[label('Peak and block RMS',-.83,.68),label('Block spread',.5,.68,gold),
    label('P90',.53,y(p90)+.085,gold),label('P10',.53,y(p10)-.09,gold),
    D(x(selected.time),y(db(selected.peak)),4,violet),D(x(selected.time),y(db(selected.rms)),5,cyan)],
   handles:[handle('the level-meter cursor',2,marker,[-.83,-.72],[.36,-.72])],
   metrics:[M('P90–P10 block spread',p90-p10,'dB'),M('Crest factor',crest,'dB'),
    M('Selected block peak',db(selected.peak),'dBFS'),M('Selected block RMS',db(selected.rms),'dBFS')],
   data:[{label:'Block peak (dBFS) vs time (s)',points:rows.map(r=>[r.time,db(r.peak)])},
    {label:'Block RMS (dBFS) vs time (s)',points:rows.map(r=>[r.time,db(r.rms)])}]};
 },([drive,compression,,reference])=>renderPreview(mixLength,t=>.62*mixSignal(t,drive,reference?0:compression)));

function interauralPulse(t:number){
 if(t<0||t>.072)return 0;
 return fade(t,.072,.006)*Math.exp(-30*t)*(.58*tone(460,t)+.25*tone(1250,t)+.17*tone(3130,t));
}
add('Head-related interaural delay',[
 P('Source azimuth',-90,90,1,44,'°'),P('Head radius',6,12,.1,8.8,'cm'),
 select('Listening comparison',['Model delay','Aligned reference','Reference then model'])
],String.raw`\Delta t=\frac{a}{c}\bigl(\theta+\sin\theta\bigr),\qquad -\pi/2\leq\theta\leq\pi/2`,
 'Move the source around the front half of a spherical head. The shadow-side path reaches the tangent point and follows the head’s surface. Arrival ticks show which ear leads. The headphone preview changes only arrival time. Real localization also uses level and spectral cues.',
 ([azimuth,centimeters,mode])=>{
  const radius=centimeters/100,model=interauralGeometry(azimuth,radius),scale=3.2;
  const xy=(p:Point):Point=>[-.33+scale*p[0],.08+scale*p[1]];
  const pos=(p:Point,d:number):Point=>[p[0]+d*model.direction[0],p[1]+d*model.direction[1]];
  const marker:Point=[timeX((azimuth+90)/180),-.77];
  const leftDelay=Math.max(0,model.delay)*1e6,rightDelay=Math.max(0,-model.delay)*1e6;
  const leftColor=azimuth>0?gold:mint,rightColor=azimuth>0?mint:gold;
  const timeline=(microseconds:number)=>.33+.49*microseconds/920;
  return {lines:[L(trace(100,u=>xy([radius*Math.cos(tau*u),radius*Math.sin(tau*u)])),guide,2.6),
    L([xy(model.rayStart(model.near,.14)),xy(model.near)],mint,2.2),
    L([xy(model.rayStart(model.tangent,.14)),xy(model.tangent)],gold,2.2),
    L([xy(model.rayStart(model.near,.14)),xy(model.rayStart(model.tangent,.14))],violet,1.45),
    L(trace(65,u=>xy(model.arc(u))),gold,2.8),
    ...[.31,-.08].map(y=>L([[.33,y],[.84,y]],guide,1.25)),
    L([[-.83,-.77],[.83,-.77]],guide)],
   dots:[D(...xy(model.near),5,mint),D(...xy(model.far),5,gold),D(...xy(pos([0,0],.20)),7,violet),
    label('Wave source',-.82,.82,violet),label('Left ear',.33,.48,leftColor),label('Right ear',.33,.09,rightColor),
    D(timeline(leftDelay),.31,6,leftColor),D(timeline(rightDelay),-.08,6,rightColor),
    label('0',.33,-.27),label('920 μs',.70,-.27),label('Ear arrival',.33,-.45),
    label('−90°',-.83,-.89),label('0°',-.04,-.89),label('+90°',.69,-.89)],
   handles:[handle('the source azimuth',0,marker,[-.83,-.77],[.83,-.77])],
   metrics:[M('Left arrival relative to first',leftDelay,'μs'),M('Right arrival relative to first',rightDelay,'μs'),
    M('Left minus right arrival',model.delay*1e6,'μs'),['Audition',['Modeled delay','Aligned timing','Aligned then modeled'][mode]]],
   data:[S('Left minus right delay (μs) by source azimuth (degrees)',90,angle=>interauralGeometry(angle,radius).delay*1e6,-90)]};
 },([azimuth,centimeters,mode])=>{
  const delay=interauralGeometry(azimuth,centimeters/100).delay;
  return renderPreview(mode===2?2.4:1.2,t=>{
   const inComparison=mode===2&&t<1.2;
   const phase=(t%1.2)-.13;
   const left=mode===1||inComparison?0:Math.max(0,delay);
   const right=mode===1||inComparison?0:Math.max(0,-delay);
   const channel=(offset:number)=>.72*(interauralPulse(phase-offset)+interauralPulse(phase-.28-offset)+interauralPulse(phase-.58-offset));
   return [channel(left),channel(right)];
  },48000);
 });

function partialsAt(fundamental:number,duration:number,brightening:number,time:number){
 const sweep=.5-.5*Math.cos(Math.PI*clamp(time/duration,0,1));
 const tilt=3.3-(2.95*brightening/100)*sweep;
 return Array.from({length:14},(_,i)=>({frequency:fundamental*(i+1),weight:1/((i+1)**tilt)}));
}
function centroidAt(fundamental:number,duration:number,brightening:number,time:number){
 const weights=partialsAt(fundamental,duration,brightening,time);
 return weights.reduce((sum,p)=>sum+p.weight*p.frequency,0)/weights.reduce((sum,p)=>sum+p.weight,0);
}
add('Spectral centroid tracking',[
 P('Inspect time',0,100,1,62,'% of sweep'),P('Fundamental',110,330,1,196,'Hz'),
 P('Ending brightness',0,100,1,88,'%'),P('Sweep duration',1,3,.1,2,'s')
],String.raw`f_c=\frac{\sum_k f_k |X_k|}{\sum_k |X_k|}`,
 'Scrub through a synthetic tone while its upper harmonics grow. The spectrum’s center of mass moves toward the strengthened partials while the fundamental stays fixed. The audio and centroid trace use the same changing harmonic weights.',
 ([inspect,fundamental,brightness,duration],time)=>{
  const moment=duration*inspect/100,spectrum=partialsAt(fundamental,duration,brightness,moment);
  const centroid=centroidAt(fundamental,duration,brightness,moment);
  const x=(n:number)=>timeX((n-1)/13);
  const y=(hz:number)=>-.65+.47*clamp(hz/(fundamental*9),0,1);
  const marker:Point=[timeX(inspect/100),-.74];
  const pulse=1.2+Math.sin(time*3)*.35;
  return {lines:[L([[-.83,.03],[.83,.03]],guide),
    ...spectrum.map((p,i)=>L([[x(i+1),.03],[x(i+1),.03+.62*p.weight]],i===0?cyan:violet,4)),
    L([[x(centroid/fundamental),.02],[x(centroid/fundamental),.68]],gold,pulse),
    L(trace(120,u=>[timeX(u),y(centroidAt(fundamental,duration,brightness,u*duration))]),cyan,3),
    L([marker,[marker[0],y(centroid)]],gold,1.4),L([[-.83,-.74],[.83,-.74]],guide)],
   dots:[label('Harmonic weights',-.83,.78,violet),label('Centroid over time',-.83,-.12,cyan),
    D(x(centroid/fundamental),.68,5,gold),D(marker[0],y(centroid),5,gold),label('Time',-.83,-.88)],
   handles:[handle('the spectrum snapshot',0,marker,[-.83,-.74],[.83,-.74])],
   metrics:[M('Fundamental',fundamental,'Hz'),M('Centroid',centroid,'Hz'),M('Snapshot time',moment,'s')],
   data:[{label:'Magnitude weight by harmonic frequency (Hz)',points:spectrum.map(p=>[p.frequency,p.weight])},
    S('Centroid frequency (Hz) vs time (s)',duration,t=>centroidAt(fundamental,duration,brightness,t))]};
 },([,fundamental,brightness,duration])=>renderPreview(duration,t=>{
  const spectrum=partialsAt(fundamental,duration,brightness,t);
  const weight=spectrum.reduce((sum,p)=>sum+p.weight,0);
  return .54*fade(t,duration)*spectrum.reduce((sum,p)=>sum+p.weight*tone(p.frequency,t),0)/weight;
 }));

const drumTimes=[.13,.49,.88,1.18,1.52,1.84];
const drumGains=[.8,.25,.58,.38,.87,.44];
const drumLength=.16;
function drum(index:number,time:number,softness=0){
 if(time<0||time>=drumLength)return 0;
 const attack=.005+.028*softness;
 const decay=Math.exp(-time*(20+3*(index%3)));
 const timbre=.7*tone(89+39*(index%3),time)+.23*tone(320+251*(index%3),time)+.07*tone(1837+137*(index%2),time);
 return drumGains[index]*fade(time,drumLength,attack)*decay*timbre;
}
function drumPhrase(time:number,softness=0){
 return drumTimes.reduce((sum,onset,index)=>sum+drum(index,time-onset,softness),0);
}
function onsetTrack(source:(t:number)=>number,threshold:number){
 const hop=.008, sampleRate=7200;
 const rows=Array.from({length:251},(_,i)=>{
  const t=i*hop;
  let energy=0;
  for(let j=0;j<72;j++)energy+=source(t+j/sampleRate)**2;
  return {t,energy:Math.sqrt(energy/72),flux:0};
 });
 rows.forEach((r,i)=>{r.flux=Math.max(0,r.energy-(rows[i-1]?.energy??0));});
 const hits:number[]=[];
 for(let i=1;i<rows.length-1;i++){
  const {t,flux}=rows[i];
  if(flux>=threshold&&flux>rows[i-1].flux&&flux>=rows[i+1].flux&&t-(hits.at(-1)??-1)>.07)hits.push(t);
 }
 return {rows,hits};
}
add('Rhythmic onset detection',[
 P('Novelty threshold',.007,.12,.001,.047,'relative RMS'),P('Attack softness',0,100,1,24,'%'),
 select('Listen to',['Drums with detection ticks','Drums only','Detection ticks only'])
],String.raw`d_k=\max(0,\operatorname{RMS}_k-\operatorname{RMS}_{k-1})`,
 'Raise the detector threshold until quiet strikes are missed. The upper trace shows the sample waveform. The lower trace shows how much short-time RMS increased since the previous hop. A detection requires a local peak and a short refractory gap. The marks show estimated attacks on an original synthetic phrase.',
 ([threshold,softness,mode])=>{
  const signal=(t:number)=>drumPhrase(t,softness/100);
  const {rows,hits}=onsetTrack(signal,threshold);
  const x=(t:number)=>timeX(t/2), y=(v:number)=>-.68+2.7*v;
  const marker:Point=[.86,y(threshold)];
  return {lines:[L([[-.83,.39],[.83,.39]],guide),
    L(trace(1024,u=>[timeX(u),.39+.43*signal(u*2)]),cyan,1.45),
    ...drumTimes.map(t=>L([[x(t),.23],[x(t),.54]],dim,1)),
    ...hits.map(t=>L([[x(t),-.72],[x(t),.61]],mint,1.45)),
    L(rows.map(r=>[x(r.t),y(r.flux)]),violet,2),
    L([[-.83,marker[1]],marker],gold,1.7)],
   dots:[label('Waveform and estimated attacks',-.83,.72,cyan),label('Positive RMS change',-.83,-.17,violet),
    label('Threshold',.42,marker[1]+.10,gold),...hits.map(t=>D(x(t),.62,4,mint))],
   handles:[handle('the detection threshold',0,marker,[.86,y(.007)],[.86,y(.12)])],
   metrics:[M('Detected attacks',hits.length),M('Source attacks',drumTimes.length),M('Hop duration',8,'ms'),
    ['Audition',['Drums and markers','Original drums','Markers'][mode]]],
   data:[{label:'Novelty (relative RMS) vs time (s)',points:rows.map(r=>[r.t,r.flux])},
    {label:'Estimated attack time (s) by detection index',points:hits.map((t,i)=>[i+1,t])}]};
 },([threshold,softness,mode])=>{
  const signal=(t:number)=>drumPhrase(t,softness/100);
  const hits=onsetTrack(signal,threshold).hits;
  return renderPreview(2,t=>{
   const ticks=hits.reduce((a,onset)=>{
    const age=t-onset;
    return age>=0&&age<.04?a+.22*tone(1400,age)*fade(age,.04,.003)*Math.exp(-52*age):a;
   },0);
   return (mode===2?0:.72*signal(t))+(mode===1?0:ticks);
  });
 });

function midiAt(hz:number,reference:number){
 return 69+12*Math.log2(hz/reference);
}
const keyboard=[-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6];
add('Frequency-to-note conversion',[
 P('Measured frequency',95,1050,.1,447,'Hz'),P('Reference A4',400,480,.5,440,'Hz'),
 select('Listen to',['Measured tone then nearest key','Both tones together'])
],String.raw`m=69+12\log_2(f/A_4),\quad c=100(m-\operatorname{round}m)`,
 'Sweep the frequency along the tuner rail. The nearest equal-tempered key snaps at the halfway point between semitones, and the cents pointer shows the signed deviation from that key. Changing the A4 reference shifts the note boundaries without changing the input tone.',
 ([hz,reference,mode])=>{
  const midi=midiAt(hz,reference),target=Math.round(midi),cents=100*(midi-target),targetHz=pitch(target,reference);
  const at:Point=[timeX((hz-95)/955),-.76];
  const needle:Point=[timeX((cents+50)/100),.4];
  const tickColor=Math.abs(cents)<2?mint:gold;
  const black=[1,3,6,8,10];
  const keys=keyboard.map((step,i)=>{
   const x1=-.83+i*1.66/13,x2=x1+1.66/13-.012;
   const sharp=black.includes(mod12(target+step));
   return fill(x1,-.46,x2,sharp?-.03:.086,step===0?'#657b9a':sharp?'#2b3450':'#c7d8e9',step===0?gold:guide);
  });
  return {lines:[...keys,L([[-.83,.28],[.83,.28]],guide),
    ...[-50,-25,0,25,50].map(value=>L([[timeX((value+50)/100),.24],[timeX((value+50)/100),.33]],value===0?mint:dim,2)),
    L([[needle[0],.23],needle],tickColor,3),L([[-.83,-.76],[.83,-.76]],guide)],
   dots:[label('Flat',-.83,.53),label('In tune',-.12,.53,mint),label('Sharp',.62,.53),
    D(...needle,5,tickColor),label(note(target),-.085,-.58,gold),
    label('Input frequency',-.83,-.89),label('1,050 Hz',.59,-.89)],
   handles:[handle('the input frequency',0,at,[-.83,-.76],[.83,-.76])],
   metrics:[['Nearest note',note(target)],M('Key frequency',targetHz,'Hz'),M('Deviation',cents,'cents'),
    ['Audition',mode?'Listen for beating':'Compare successive tones']],
   data:[S('Fractional MIDI note by input frequency (Hz)',1050,f=>midiAt(f,reference),95)]};
 },([measured,reference,mode])=>{
  const nearest=pitch(Math.round(midiAt(measured,reference)),reference);
  return renderPreview(mode?1.9:1.72,t=>mode
   ? .20*(tone(measured,t)+tone(nearest,t))*fade(t,1.9)
   : t<.72?.24*tone(measured,t)*fade(t,.70):.24*tone(nearest,t-.90)*fade(t-.90,.72));
 });

const grooveOffsets=[
 [0,25,-8,27,-4,33,-8,23],
 [0,3,16,-14,8,3,12,-12],
 [0,49,3,42,-5,57,1,51]
];
function grooveEvents(pattern:number,bpm:number,swing:number){
 const beat=60/bpm;
 const reference=Array.from({length:8},(_,i)=>i/2*beat+(i%2)*swing/1000);
 const played=grooveOffsets[pattern].map((offset,i)=>i/2*beat+offset/1000);
 return {reference,played,length:4*beat};
}
const grooveClick=(i:number,t:number)=>t<0||t>.08?0:fade(t,.08,.004)*Math.exp(-38*t)*tone(i%2?627:392,t);
add('Groove timing analysis',[
 P('Reference offbeat delay',0,70,1,18,'ms'),select('Performance',['Pocket eighths','Variable timing','Swung eighths']),
 P('Tempo',75,145,1,104,'BPM'),select('Audition',['Performance','Reference then performance'])
],String.raw`e_i=1000(t_i-t_i^{\rm grid}),\qquad e_{\rm rms}=\sqrt{N^{-1}\sum_i e_i^2}`,
 'Slide the reference offbeats later until the timing errors shrink. The upper lane links each performed attack to its reference slot. The lower lane shows signed errors, with positive values marking a late attack. Changing the reference tests a timing hypothesis while leaving the performance intact.',
 ([swing,pattern,bpm,audition])=>{
  const {reference,played,length}=grooveEvents(pattern,bpm,swing);
  const x=(t:number)=>durationX(t,length);
  const error=played.map((t,i)=>1000*(t-reference[i]));
  const phase=(v:number)=>-.31+.0037*v;
  const slider:Point=[timeX(swing/70),-.76];
  return {lines:[L([[-.83,.57],[.83,.57]],guide,1.3),L([[-.83,.19],[.83,.19]],guide,1.3),
    ...reference.map((t,i)=>L([[x(t),.57],[x(played[i]),.19]],i%2?violet:dim,1.5)),
    L([[-.83,-.31],[.83,-.31]],guide,1.35),
    ...played.map((t,i)=>L([[x(t),-.31],[x(t),phase(error[i])]],error[i]>=0?gold:cyan,5)),
    L([[-.83,-.76],[.83,-.76]],guide)],
   dots:[label('Reference grid',-.83,.79),label('Played attacks',-.83,.34),
    ...reference.map(t=>D(x(t),.57,4,white)),...played.map(t=>D(x(t),.19,5,violet)),
    label('Timing error · early / late',-.83,-.11),
    label('Offbeat delay',-.83,-.9),label('70 ms',.67,-.9,gold)],
   handles:[handle('the reference swing delay',0,slider,[-.83,-.76],[.83,-.76])],
   metrics:[M('Mean signed error',error.reduce((a,v)=>a+v,0)/error.length,'ms'),
    M('RMS timing error',Math.hypot(...error)/Math.sqrt(error.length),'ms'),
    M('Mean played offbeat delay',grooveOffsets[pattern].filter((_,i)=>i%2).reduce((a,v)=>a+v,0)/4,'ms'),
    ['Audition',audition?'Grid then performance':'Performance']],
   data:[{label:'Timing error (ms) by slot',points:error.map((v,i)=>[i+1,v])}]};
 },([swing,pattern,bpm,audition])=>{
  const {reference,played,length}=grooveEvents(pattern,bpm,swing);
  const split=length+.24;
  return renderPreview(audition?split+length:length,t=>{
   const grid=audition&&t<split;
   const times=grid?reference:played;
   const local=t-(audition&&!grid?split:0);
   return .68*times.reduce((sum,onset,i)=>sum+grooveClick(i,local-onset),0);
  });
 });

const cantus=[60,62,64,65,62,60];
const upperLines=[[72,71,72,69,71,72],[72,69,71,69,71,72]];
const consonance=[0,3,4,7,8,9];
const intervalNames=['unison / octave','minor second','major second','minor third','major third','fourth','tritone','fifth','minor sixth','major sixth','minor seventh','major seventh'];
function counterpoint(pattern:number,middle:number){
 const upper=[...upperLines[pattern]];
 upper[2]=middle;
 const intervals=upper.map((n,i)=>n-cantus[i]);
 const parallels=intervals.map((n,i)=>{
  if(!i||![0,7].includes(mod12(n))||mod12(n)!==mod12(intervals[i-1]))return false;
  const lowerMovement=Math.sign(cantus[i]-cantus[i-1]);
  return lowerMovement!==0&&Math.sign(upper[i]-upper[i-1])===lowerMovement;
 });
 return {upper,intervals,parallels};
}
add('Counterpoint interval rules',[
 P('Third note in upper voice',66,79,1,71,'MIDI'),select('Upper-voice pattern',['Stepwise approach','Approach from a fifth']),
 select('Audition',['Both voices','Upper only','Lower only'])
],String.raw`I_i=u_i-l_i,\quad \Delta u_i\Delta l_i>0\ \text{for similar motion}`,
 'Drag the highlighted upper note against the fixed melody. Rungs identify consonant and dissonant vertical intervals. A separate flag marks consecutive perfect fifths or octaves moving in the same direction. This first-species exercise checks those two rules in isolation.',
 ([middle,pattern,solo])=>{
  const {upper,intervals,parallels}=counterpoint(pattern,middle);
  const x=(i:number)=>timeX(i/5);
  const y=(m:number)=>-.63+(m-60)*.062;
  return {lines:[
    ...[60,64,67,72,76,79].map(m=>L([[-.83,y(m)],[.83,y(m)]],dim,1)),
    ...intervals.map((n,i)=>L([[x(i),y(cantus[i])],[x(i),y(upper[i])]],
     parallels[i]?gold:consonance.includes(mod12(n))?'#54717f':coral,parallels[i]?3:1.35)),
    L(cantus.map((n,i)=>[x(i),y(n)]),cyan,2.7),L(upper.map((n,i)=>[x(i),y(n)]),violet,2.7)],
   dots:[label('Upper voice',-.82,.77,violet),label('Cantus firmus',-.83,-.84,cyan),
    ...cantus.map((n,i)=>D(x(i),y(n),4,cyan)),...upper.map((n,i)=>D(x(i),y(n),i===2?7:4,i===2?gold:violet)),
    ...parallels.flatMap((flag,i)=>flag?[label('Parallel',x(i)-.05,(y(upper[i])+y(cantus[i]))/2,gold)]:[])],
   handles:[handle('the upper note',0,[x(2),y(middle)],[x(2),y(66)],[x(2),y(79)])],
   metrics:[['Edited interval',intervalNames[mod12(intervals[2])]],M('Dissonant rungs',intervals.filter(i=>!consonance.includes(mod12(i))).length),
    M('Parallel fifths or octaves',parallels.filter(Boolean).length),['Audition',['Both melodies','Upper melody','Cantus firmus'][solo]]],
   data:[{label:'Vertical interval (semitones) by note',points:intervals.map((n,i)=>[i+1,n])},
    {label:'Forbidden parallel (1 = flagged) by upper note',points:parallels.map((flag,i)=>[i+1,Number(flag)])}]};
 },([middle,pattern,solo])=>{
  const {upper}=counterpoint(pattern,middle),beat=.58;
  return renderPreview(beat*upper.length,t=>{
   const i=Math.min(upper.length-1,Math.floor(t/beat)),local=t-i*beat;
   return fade(local,beat)*((solo!==2?.24*tone(pitch(upper[i]),local):0)+(solo!==1?.27*tone(pitch(cantus[i]),local):0));
  });
 });

const sliceDuration=2.18;
const sliceBeats=[.06,.39,.70,1.08,1.41,1.79];
function sliceSource(time:number){
 return sliceBeats.reduce((sum,at,i)=>{
  const t=time-at;
  if(t<0||t>.29)return sum;
  const f=[166,222,196,277,247,184][i];
  return sum+.72*fade(t,.29,.007)*Math.exp(-12*t)*(tone(f,t)+.18*tone(3*f,t));
 },0);
}
function sampleSlices(threshold:number,cutIndex:number,shiftMs:number){
 const hop=.005,points=Array.from({length:437},(_,i)=>{
  const t=i*hop;
  let energy=0;
  for(let j=0;j<60;j++)energy+=sliceSource(t+j/10000)**2;
  return {t,level:Math.sqrt(energy/60)};
 });
 const cuts:number[]=[];
 for(let i=1;i<points.length;i++){
  if(points[i-1].level<threshold&&points[i].level>=threshold&&points[i].t-(cuts.at(-1)??-1)>.16)cuts.push(points[i].t);
 }
 const selected=Math.min(cutIndex,cuts.length-1);
 if(selected>=0){
  const previous=cuts[selected-1]??0, next=cuts[selected+1]??sliceDuration;
  cuts[selected]=clamp(cuts[selected]+shiftMs/1000,previous+.015,next-.015);
 }
 return {cuts,selected};
}
const sliceColors=['#4b7597','#62769c','#866ea1','#527b82'];
add('Onset-based sample slicing',[
 P('Cut trim',-60,90,1,-12,'ms'),P('Selected cut',0,5,1,2),P('Leading-level trigger',.022,.18,.001,.074),
 select('Audition sequence',['Original order','Reverse slice order'])
],String.raw`s_i[n]=x[n_i+n],\qquad 0\leq n<n_{i+1}-n_i`,
 'Trim one boundary and inspect whether it lands before or after the attack. The detector proposes cuts from short-time RMS crossings. Reverse the order of the resulting slices to hear a new phrase. Each slice still plays forward, with small boundary fades to reduce clicks.',
 ([trim,index,threshold,reverse])=>{
  const {cuts,selected}=sampleSlices(threshold,index,trim);
  const boundaries=[0,...cuts,sliceDuration];
  const x=(t:number)=>durationX(t,sliceDuration);
  const colors=boundaries.slice(0,-1).map((_,i)=>sliceColors[i%sliceColors.length]);
  const plots:Frame['lines']=[];
  const dots:Frame['dots']=[label('Source sample and cut boundaries',-.83,.72),
   label(reverse?'Playback order · slices reversed':'Playback order · original sequence',-.83,-.18)];
  for(let i=0;i<boundaries.length-1;i++){
   const a=x(boundaries[i]),b=x(boundaries[i+1]),color=colors[i];
   plots.push(fill(a,.04,b,.53,color,dim));
   if(b-a>.18)dots.push(label(String(i+1),(a+b)/2-.02,.49));
  }
  plots.push(L(trace(1100,u=>[timeX(u),.285+.27*sliceSource(u*sliceDuration)]),white,1.2));
  cuts.forEach((t,i)=>plots.push(L([[x(t),.04],[x(t),.55]],i===selected?gold:dim,i===selected?3:1.2)));
  const order=colors.map((_,i)=>reverse?colors.length-1-i:i);
  let elapsed=0;
  order.forEach(i=>{
   const length=boundaries[i+1]-boundaries[i];
   plots.push(fill(x(elapsed)+.003,-.52,x(elapsed+length)-.003,-.29,colors[i],dim));
   if(length>.18)dots.push(label(String(i+1),x(elapsed+length/2)-.02,-.43));
   elapsed+=length;
  });
  const marker:Point=[timeX((trim+60)/150),-.72];
  plots.push(L([[-.83,-.72],[.83,-.72]],guide,1.5));
  dots.push(label('Trim before / after estimate',-.83,-.98));
  return {lines:plots,dots,handles:[handle('the selected cut trim',0,marker,[-.83,-.72],[.83,-.72])],
   metrics:[M('Detected cut boundaries',cuts.length),M('Slices',boundaries.length-1),
    ['Selected cut',selected>=0?(cuts[selected]*1000).toFixed(0)+' ms':'No cut'],
    M('Longest slice',Math.max(...boundaries.slice(0,-1).map((b,i)=>boundaries[i+1]-b))*1000,'ms')],
   data:[{label:'Cut boundary time (s) by source index',points:boundaries.map((t,i)=>[i,t])},
    S('Source sample amplitude vs time (s)',sliceDuration,sliceSource)]};
 },([trim,index,threshold,reverse])=>{
  const {cuts}=sampleSlices(threshold,index,trim);
  const bounds=[0,...cuts,sliceDuration];
  const pieces=bounds.slice(0,-1).map((start,i)=>({start,length:bounds[i+1]-start}));
  if(reverse)pieces.reverse();
  return renderPreview(sliceDuration,t=>{
   let elapsed=0;
   for(const piece of pieces){
    if(t<elapsed+piece.length)return .82*sliceSource(piece.start+t-elapsed)*fade(t-elapsed,piece.length,.004);
    elapsed+=piece.length;
   }
   return 0;
  });
 });
