import {D,L,M,P,S,arrow,cyan,gold,green,lab,model,pink,select,violet,white,type Bank,type Model,type Point} from '../combined/tools';
import {pitch} from './music-models';
import {renderPreview} from './music-preview';

export const musicIllusionHarmony:Bank={};
const add=(name:string,definition:Model,audition:NonNullable<Model['audition']>)=>lab(musicIllusionHarmony,name,{...definition,audition});
const tau=2*Math.PI, dim='#475173', dark='#1a2344';
const notes=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const mod=(x:number,m:number)=>((x%m)+m)%m;
const cap=(value:number,min:number,max:number)=>Math.min(max,Math.max(min,value));
const text=(x:number,y:number,label:string,color=white)=>D(x,y,2.5,color,label);
const path=(fn:(u:number)=>Point,count=96)=>Array.from({length:count+1},(_,i)=>fn(i/count));
const box=(x:number,y:number,w:number,h:number,color:string,fill:string)=>({...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],color,1),fill});
const ramp=(t:number,length:number)=>cap(Math.min(t/.012,(length-t)/.055),0,1);
const tone=(freq:number,t:number)=>Math.sin(tau*freq*t);
const synth=(chord:number[],t:number)=>chord.reduce((sum,n)=>sum+tone(pitch(n),t),0)/chord.length;
const amplitudeDb=(x:number)=>20*Math.log10(Math.max(x,1e-8));
const pc=(n:number)=>notes[mod(n,12)];
const slider=(parameter:number,label:string,at:Point,min:Point,max:Point)=>({parameter,label,at,min,max});

const cadenceVoicing=(tonic:number,substitute:boolean)=>({
 bass:tonic-12+(substitute?1:7),
 guides:[tonic-1,tonic+5],
 colors:substitute?[tonic+4,tonic+8]:[tonic+2,tonic+7]
});
add('Tritone substitution',model([P('Tonic note above C',0,11,1,0,'semitones'),select('Cadence to hear',['V7 → I','♭II7 → I','Play both'],2),P('Resolution position',0,100,1,34,'%')],
 String.raw`V^7\to I\quad\longleftrightarrow\quad \flat II^7\to I`,
 'Slide through two dominant-to-tonic paths. The highlighted voices are the same pitch classes in both dominant chords and resolve by semitone. The substitute adds a chromatic bass approach from above, while the original dominant moves to the tonic by fifth. Enharmonic spelling follows the chord’s role.',
 ([key,listen,portion])=>{
  const tonic=60+key, original=cadenceVoicing(tonic,false), substitute=cadenceVoicing(tonic,true);
  const begin=-.69,end=.59, q=portion/100, x=begin+(end-begin)*q;
  const row=(notes:number[],targets:number[],center:number,color:string)=>{
   const lift=(n:number)=>center+(n-tonic+6)*.039;
   return {lines:notes.map((n,i)=>L([[begin,lift(n)],[end,lift(targets[i])]],i>0?gold:color,i>0?2.6:3.3)),
    dots:notes.flatMap((n,i)=>[D(x,lift(n)*(1-q)+lift(targets[i])*q,5,i>0?gold:color),text(begin-.14,lift(n),pc(n),i>0?gold:color),D(end,lift(targets[i]),3,white)])};
  };
  const a=row([original.bass,...original.guides],[tonic-12,tonic,tonic+4],.35,cyan);
  const b=row([substitute.bass,...substitute.guides],[tonic-12,tonic,tonic+4],-.42,violet);
  return {lines:[...a.lines,...b.lines,L([[begin,-.88],[end,-.88]],dim)],dots:[...a.dots,...b.dots,
   text(-.52,.88,'V7 → I',cyan),text(-.52,.12,'♭II7 → I',violet),text(.19,.88,'Gold · shared guides',gold),D(x,-.88,5,white)],
   handles:[slider(2,'cadence position',[x,-.88],[begin,-.88],[end,-.88])],
   metrics:[['Shared guide tones',original.guides.map(pc).join(' / ')],['Substitute bass',pc(substitute.bass)+' → '+pc(tonic)],['Preview',['Dominant','Substitute','Both cadences'][listen]]],
   data:[{label:'Original MIDI bass and guide tones',points:[original.bass,...original.guides].map((n,i)=>[i,n])},{label:'Substitute MIDI bass and guide tones',points:[substitute.bass,...substitute.guides].map((n,i)=>[i,n])}]};
 }),([key,mode])=>renderPreview(mode===2?3.2:1.6,t=>{
  const tonic=60+key,p=t%1.6,held=p%.8,voicing=cadenceVoicing(tonic,mode===1||mode===2&&t>=1.6);
  const chord=p<.8?[voicing.bass,...voicing.guides,...voicing.colors]:[tonic-12,tonic,tonic+4,tonic+7];
  return .47*synth(chord,held)*ramp(held,.8);
 }));

export function panGains(percent:number,rule:number):Point{
 const p=(percent+100)/200;
 return rule?[Math.cos(p*Math.PI/2),Math.sin(p*Math.PI/2)]:[1-p,p];
}
add('Pan law loudness',model([P('Pan position',-100,100,1,0,'%'),select('Gain rule',['Linear amplitude','Equal power'],1),select('Monitor',['Stereo','Mono sum'])],
 String.raw`P=g_L^2+g_R^2`,
 'Drag the source across the stereo stage and watch the left and right output meters. A linear crossfade keeps the amplitude sum fixed but loses 3 dB in summed channel power at center. Sine and cosine gains preserve summed electrical power. The mono monitor sums the coherent channels before applying a fixed level trim.',
 ([pan,rule,monitor])=>{
  const [left,right]=panGains(pan,rule), x=pan*.0072;
  const rails=[[-.60,left,cyan],[.36,right,violet]] as const;
  const bars=rails.map(([x,gain,color])=>[box(x,-.57,.23,.62,dim,dark),box(x,-.57,.23,.62*gain*gain,color,color)]);
  const color=rule?green:gold;
  return {lines:[L([[-.72,.52],[.72,.52]],dim,3),...arrow([x,.52],[-.49,.11],cyan),...arrow([x,.52],[.46,.11],violet),...bars.flat(),L([[-.69,-.74],[.69,-.74]],dim,2),L([[-.69,-.74],[-.69+1.38*(left*left+right*right),-.74]],color,5)],
   dots:[D(x,.52,7,gold),text(-.78,.76,'LEFT',cyan),text(.56,.76,'RIGHT',violet),text(-.71,-.89,'Summed channel power',color)],
   handles:[slider(0,'stereo pan position',[x,.52],[-.72,.52],[.72,.52])],
   metrics:[M('Summed channel power',left*left+right*right),M('Power change',10*Math.log10(left*left+right*right),'dB'),M('Mono amplitude before trim',left+right),['Monitor',monitor?'Mono':'Stereo']],
   data:[S('Left output gain',100,p=>panGains(p,rule)[0],-100),S('Right output gain',100,p=>panGains(p,rule)[1],-100),S('Summed channel power',100,p=>panGains(p,rule).reduce((a,g)=>a+g*g,0),-100)]};
 }),([pan,rule,monitor])=>{
  const [a,b]=panGains(pan,rule);
  return renderPreview(2.1,t=>{
   const signal=.45*(tone(196,t)+.21*tone(392,t))*ramp(t,2.1);
   return monitor?[signal*(a+b)*.68,signal*(a+b)*.68]:[signal*a,signal*b];
  });
 });

export function matchedReflectance(load:number,line:number,frequency:number){
 const phase=Math.PI/2*frequency/500,c=Math.cos(phase),s=Math.sin(phase);
 return ((c*(load-1))**2+(s*(line-load/line))**2)/((c*(load+1))**2+(s*(line+load/line))**2);
}
add('Acoustic impedance matching',model([P('Load / source impedance',.25,9,.01,4),P('Matching layer impedance ratio',.35,4,.01,1.4),P('Incident frequency',100,1500,5,500,'Hz')],
 String.raw`R=\left|\frac{Z_{\rm in}-Z_s}{Z_{\rm in}+Z_s}\right|^2`,
 'Match a lossless layer that is one quarter wavelength thick at 500 Hz. The returning waves can cancel at that frequency when layer impedance is the geometric mean of the surrounding impedances. Move the frequency probe to see why the match is frequency-specific. The animated wave packets encode reflected and transmitted power as squared amplitudes.',
 ([load,line,frequency],time)=>{
  const reflect=matchedReflectance(load,line,frequency), bare=((load-1)/(load+1))**2;
  const x=(f:number)=>-.83+1.66*(f-100)/1400, marker:Point=[x(frequency),-.7+.44*reflect];
  const wave=(lo:number,hi:number,y:number,amplitude:number,direction:number)=>path(u=>[lo+(hi-lo)*u,y+.15*amplitude*Math.sin(tau*(u*frequency/220-direction*time*.7))*Math.sin(Math.PI*u)**2]);
  return {lines:[box(-.17,.12,.34,.59,violet,'#282750'),
   L(wave(-.89,-.18,.53,1,1),cyan,3),L(wave(-.89,-.18,.25,Math.sqrt(reflect),-1),gold,2),L(wave(.18,.88,.39,Math.sqrt(1-reflect),1),green,3),
   L(path(u=>[x(100+1400*u),-.7+.44*matchedReflectance(load,line,100+1400*u)]),gold,2.7),
   L([[-.83,-.7],[.83,-.7]],dim),L([[x(500),-.71],[x(500),-.21]],violet,1)],
   dots:[text(-.86,.76,'Incident',cyan),text(-.86,.10,'Return',gold),text(.26,.64,'Transmitted',green),text(-.12,.78,'Layer',violet),text(-.84,-.16,'Reflected power vs frequency',gold),D(...marker,6,white)],
   handles:[slider(2,'frequency probe',marker,[-.83,-.7],[.83,-.7])],
   metrics:[M('Reflected power',100*reflect,'%'),M('Transmitted power',100*(1-reflect),'%'),M('Bare interface reflection',100*bare,'%'),M('Ideal layer ratio',Math.sqrt(load))],
   data:[S('Reflected power fraction',1500,f=>matchedReflectance(load,line,f),100)]};
 }),([load,line,f])=>{
  const power=matchedReflectance(load,line,f);
  return renderPreview(2.1,t=>{
   const phase=t%.7,pulse=tone(f,phase)*ramp(phase,.7)*.46;
   return [pulse*Math.sqrt(power),pulse*Math.sqrt(1-power)];
  });
 });

export function foldWave(input:number,threshold:number){
 return threshold-Math.abs(mod(input+threshold,4*threshold)-2*threshold);
}
add('Wave folding distortion',model([P('Input peak',.1,3,.01,1.78),P('Fold threshold',.3,1,.01,.7),P('Wave phase',0,360,1,48,'°')],
 String.raw`y=a-\left|((x+a)\bmod4a)-2a\right|`,
 'Push a sine wave through a reflective threshold. Each excess peak turns back toward the center, so the transfer trace forms new corners every time the input crosses another fold. With drive below threshold, the output follows the input. The preview compares clean and folded waveforms at a fixed level scale.',
 ([drive,edge,phase])=>{
  const map=(x:number,y:number):Point=>[-.49+x*.126,.28+y*.23];
  const sampled=(p:number)=>drive*Math.sin(p);
  const selected=sampled(phase*Math.PI/180),output=foldWave(selected,edge);
  const wave=(u:number,v:number):Point=>[.01+u*.86,.30+v*.13];
  const meter=S('Folded amplitude by phase (degrees)',360,x=>foldWave(sampled(x*Math.PI/180),edge));
  const marker:Point=[-.77+1.54*phase/360,-.67];
  return {lines:[L([map(-3,0),map(3,0)],dim),L([map(0,-1),map(0,1)],dim),L(path(u=>map(-3+u*6,foldWave(-3+u*6,edge)),160),violet,3),
   L(path(u=>wave(u,sampled(u*tau))),dim,1.6),L(path(u=>wave(u,foldWave(sampled(u*tau),edge))),cyan,3),L([[-.77,-.67],[.77,-.67]],dim)],
   dots:[text(-.84,.8,'Transfer curve',violet),text(.02,.8,'Folded waveform',cyan),D(...map(selected,output),6,gold),D(...wave(phase/360,output),6,gold),D(...marker,5,gold),text(-.84,-.82,'Wave phase',gold)],
   handles:[slider(2,'wave phase',marker,[-.77,-.67],[.77,-.67])],
   metrics:[M('Input at probe',selected),M('Folded output at probe',output),M('Positive folds crossed',drive<edge?0:1+Math.floor((drive-edge)/(2*edge)))],
   data:[meter,S('Transfer from input to output',3,x=>foldWave(x,edge),-3)]};
 }),([drive,edge])=>renderPreview(2.6,t=>{
  const p=t%1.3,input=drive*tone(196,p);
  return .25*(t<1.3?input:foldWave(input,edge))*ramp(p,1.3);
 }));

const modeNames=['Ionian','Dorian','Phrygian','Lydian','Mixolydian','Aeolian','Locrian'];
const major=[0,2,4,5,7,9,11];
export function modeSteps(mode:number){
 return [...major.slice(mode),...major.slice(0,mode).map(p=>p+12),major[mode]+12].map(p=>p-major[mode]);
}
add('Mode transposition',model([P('Tonic above C',0,11,1,2,'semitones'),select('Mode',modeNames,1),P('Selected scale degree',1,8,1,3)],
 String.raw`p_{\mathrm{absolute}}=(p_{\mathrm{tonic}}+s_{\mathrm{mode}})\bmod 12`,
 'Slide the tonic to transpose the entire interval pattern. The top piano strip shows the absolute pitches and the lower staircase shows distances from the chosen tonic. Changing tonic preserves the interval staircase. Changing mode changes the staircase even when the tonic stays fixed.',
 ([root,mode,degree])=>{
  const intervals=modeSteps(mode), absolute=intervals.map(n=>n+root);
  const x=(n:number)=>-.85+n*1.7/23, stepX=(i:number)=>-.80+i*.23, y=(n:number)=>-.64+n*.047;
  const keys=Array.from({length:24},(_,i)=>box(x(i)-.032,.24,.061,.26,dim,absolute.includes(i)?i===absolute[degree-1]?gold:cyan:dark));
  const stair=intervals.flatMap((n,i)=>[[stepX(i),y(n)],...(i<7?[[stepX(i+1),y(n)]]:[])] as Point[]);
  return {lines:[...keys,L(stair,violet,3),L([[stepX(0),-.77],[stepX(7),-.77]],dim)],
   dots:[text(-.84,.75,'Absolute pitch keys',cyan),text(-.83,.08,'Intervals from tonic',violet),D(x(absolute[degree-1]),.56,5,gold),D(stepX(degree-1),y(intervals[degree-1]),6,gold),D(stepX(degree-1),-.77,5,gold)],
   handles:[slider(2,'selected scale degree',[stepX(degree-1),-.77],[stepX(0),-.77],[stepX(7),-.77])],
   metrics:[['Mode',modeNames[mode]],['Selected note',pc(absolute[degree-1])],M('Selected degree above tonic',intervals[degree-1],'semitones')],
   data:[{label:'Relative semitones by scale degree',points:intervals.map((n,i)=>[i+1,n])},{label:'Transposed MIDI notes',points:absolute.map((n,i)=>[i+1,n+60])}]};
 }),([root,mode,degree])=>{
  const intervals=modeSteps(mode);
  return renderPreview(3.6,t=>{
   const beat=.36,i=Math.floor(t/beat),n=i<8?intervals[i]:intervals[degree-1];
   return (.3*tone(pitch(root+60+n),t)+.12*tone(pitch(root+48),t))*ramp(t%beat,beat);
  });
 });

const cyclePatterns=[[3,2,2],[3,3,2],[2,2,3,2]];
const startOfGroups=(groups:number[])=>groups.map((_,i)=>groups.slice(0,i).reduce((a,b)=>a+b,0));
function tickSound(hz:number,age:number){
 return age<0||age>.09?0:Math.min(age/.003,1)*Math.exp(-age*55)*tone(hz,age);
}
add('Cycle boundary recognition',model([select('Accent cycle',['3 + 2 + 2','3 + 3 + 2','2 + 2 + 3 + 2']),P('Candidate downbeat',1,9,1,3),P('Pulse tempo',82,155,1,120,'BPM'),P('Cycle phase',0,100,1,22,'%')],
 String.raw`T=\frac{60}{\mathrm{BPM}}\sum_j g_j`,
 'Move the candidate downbeat around an unevenly grouped pulse ring. The smaller accents mark group entrances, while one stronger attack and the repeated sequence identify the cycle return. The stereo preview repeats the reference pattern and adds your candidate marker in the other channel.',
 ([pattern,candidate,bpm,phase],time)=>{
  const groups=cyclePatterns[pattern], count=groups.reduce((a,b)=>a+b,0), accents=startOfGroups(groups);
  const point=(i:number,r:number):Point=>[-.37+r*Math.sin(tau*i/count),r*Math.cos(tau*i/count)];
  const picked=mod(candidate-1,count), current=mod(phase/100+time*bpm/(60*count),1)*count;
  const sectors=groups.map((g,i)=>L(path(u=>point(accents[i]+u*g,.59),32),[cyan,violet,pink,green][i],8));
  const strip=(p:number)=>.32+.51*p/100, marker:Point=[strip(phase),-.67], downbeatMarker:Point=[strip((candidate-1)*12.5),-.16];
  return {lines:[...sectors,L([point(current,.14),point(current,.59)],white,2),L([point(picked,.51),point(picked,.76)],gold,4),L([[.32,-.67],[.83,-.67]],dim,2),L([[.32,-.16],[.83,-.16]],dim,2)],
   dots:[...Array.from({length:count},(_,i)=>D(...point(i,.47),i===0?9:accents.includes(i)?6:3,i===0?green:white)),D(...marker,5,white),D(...downbeatMarker,5,gold),text(.29,.55,'Gold · your marker',gold),text(.29,.35,'Green · downbeat',green),text(.29,.04,'Candidate pulse',gold),text(.29,-.46,'Scrub one cycle')],
   handles:[slider(1,'candidate downbeat',downbeatMarker,[.32,-.16],[.83,-.16]),slider(3,'cycle phase',marker,[.32,-.67],[.83,-.67])],
   metrics:[M('Cycle length',count,'pulses'),M('Cycle duration',60*count/bpm,'s'),['Candidate',picked===0?'Aligned':'Offset by '+picked+' pulses']],
   data:[{label:'Accent weight by pulse',points:Array.from({length:count},(_,i)=>[i+1,i===0?3:accents.includes(i)?2:1])}]};
 }),([pattern,candidate,bpm])=>{
  const groups=cyclePatterns[pattern],count=groups.reduce((a,b)=>a+b,0),accents=startOfGroups(groups),beat=60/bpm;
  return renderPreview(2*count*beat,t=>{
   const i=Math.floor(t/beat)%count,age=t%beat, strong=accents.includes(i);
   const tap=tickSound(i===0?180:strong?370:660,age)*(i===0?.73:strong?.43:.28);
   return [tap,tap*.65+(i===mod(candidate-1,count)?.47*tickSound(1040,age):0)];
  });
 });

const suspensionCases=[
 {label:'4–3 over tonic',bass:48,prepareBass:53,hold:65,resolve:64,prepareChord:[53,57,60],support:[48,55,60]},
 {label:'7–6 over supertonic',bass:50,prepareBass:52,hold:60,resolve:59,prepareChord:[52,55],support:[50,57]},
 {label:'9–8 over tonic',bass:48,prepareBass:55,hold:62,resolve:60,prepareChord:[55,59,67],support:[48,55,64]}
];
add('Suspensions and resolutions',model([select('Suspension',suspensionCases.map(s=>s.label)),P('Resolution delay',.12,1.15,.01,.61,'s'),select('Preview',['Suspension','Resolve on chord change'])],
 String.raw`\text{preparation}\ \rightarrow\ \text{held dissonance}\ \rightarrow\ \text{stepwise resolution}`,
 'Hold a prepared upper note across a bass change, then drag where it resolves downward. The upper note stays fixed while the harmony underneath moves. The interval readout compares the pitch over the new bass before and after resolution.',
 ([choice,delay,preview])=>{
  const s=suspensionCases[choice], changeX=-.27,end=.85,resolve=changeX+.93*delay/1.15;
  const y=(note:number)=>-.65+.065*(note-48);
  const upper:Point[]=[[-.84,y(s.hold)],[resolve,y(s.hold)],[resolve,y(s.resolve)],[end,y(s.resolve)]];
  const bass:Point[]=[[-.84,y(s.prepareBass)],[changeX,y(s.prepareBass)],[changeX,y(s.bass)],[end,y(s.bass)]];
  return {lines:[box(changeX,-.67,resolve-changeX,1.33,'#71516d','#322644'),L(upper,gold,3),L(bass,cyan,3),
   L([[changeX,-.72],[changeX,.73]],dim),L([[resolve,-.70],[resolve,.73]],pink,1)],dots:[text(-.83,.76,'Preparation'),text(changeX+.03,.76,'Suspension',pink),text(.47,-.79,'Resolution →',gold),D(resolve,y(s.hold),6,gold),D(resolve,y(s.resolve),4,pink),text(-.84,-.86,'Bass voice',cyan)],
   handles:[slider(1,'resolution marker',[resolve,y(s.hold)],[changeX+.93*.12/1.15,y(s.hold)],[changeX+.93,y(s.hold)])],
   metrics:[M('Held note over new bass',s.hold-s.bass,'semitones'),M('Resolved interval',s.resolve-s.bass,'semitones'),M('Held duration shown',delay,'s'),['Audio comparison',preview?'Immediate resolution':'Suspension']],
   data:[{label:'Upper MIDI note over time',points:[[0,s.hold],[.64+delay,s.hold],[.64+delay,s.resolve],[2.45,s.resolve]]},{label:'Bass MIDI note over time',points:[[0,s.prepareBass],[.64,s.prepareBass],[.64,s.bass],[2.45,s.bass]]}]};
 }),([choice,delay,preview])=>{
  const s=suspensionCases[choice];
  return renderPreview(2.45,t=>{
   const held=t<.64+(preview?0:delay),support=t<.64?s.prepareChord:s.support;
   return (.30*tone(pitch(held?s.hold:s.resolve),t)+.24*synth(support,t))*ramp(t,2.45);
  });
 });

export function porousAbsorption(f:number,thickness:number,resistivity:number){
 const ratio=f/(resistivity*1000), harmonic=tau*f/343;
 const imp=Math.pow(ratio,-.632), wave=Math.pow(ratio,-.618);
 const real=1+.070*imp, imag=-.107*imp;
 const a=.160*harmonic*wave*thickness*.001, b=harmonic*(1+.109*wave)*thickness*.001;
 const q=Math.exp(-2*a), denom=1+q*q-2*q*Math.cos(2*b);
 const r=(1-q*q)/denom, i=-2*q*Math.sin(2*b)/denom;
 const zr=real*r-imag*i, zi=real*i+imag*r;
 return cap(1-((zr-1)**2+zi*zi)/((zr+1)**2+zi*zi),0,1);
}
add('Sound absorption by porous panels',model([P('Panel thickness',10,180,1,62,'mm'),P('Flow resistivity',4,20,.5,10,'kPa·s/m²'),P('Frequency under test',200,4000,10,530,'Hz')],
 String.raw`\alpha=1-\left|\frac{Z_{\rm surface}-Z_0}{Z_{\rm surface}+Z_0}\right|^2`,
 'Move the frequency probe through a simulated impedance-tube measurement. The porous slab dissipates energy before the rigid wall returns the sound. Greater depth typically improves lower-frequency absorption. The normal-incidence curve uses an empirical Miki equivalent-fluid model with no air gap.',
 ([thickness,resistivity,frequency],time)=>{
  const absorbed=porousAbsorption(frequency,thickness,resistivity), depth=.10+thickness*.0026;
  const x=(f:number)=>-.84+1.68*(f-200)/3800, marker:Point=[x(frequency),-.70+.51*absorbed];
  const fiber=Array.from({length:28},(_,i)=>{const off=mod(i*.38197,1),u=.39+depth*off,v=.21+mod(i*.534,1)*.36;return L([[u,v],[Math.min(.39+depth,u+.04),v+.05]],i%2?violet:cyan,1);});
  const signal=(y:number,a:number,dir:number)=>path(u=>[-.83+1.2*u,y+.064*a*Math.sin(tau*(5*u-dir*time*.55))]);
  return {lines:[box(.39,.16,depth,.50,violet,'#262948'),...fiber,L([[.39+depth,.14],[.39+depth,.71]],white,5),L(signal(.56,1,1),cyan,2.5),L(signal(.34,Math.sqrt(1-absorbed),-1),gold,2.5),
   L(path(u=>[x(200+3800*u),-.70+.51*porousAbsorption(200+3800*u,thickness,resistivity)],140),green,3),L([[-.84,-.70],[.84,-.70]],dim)],
   dots:[text(-.81,.72,'Incident',cyan),text(-.81,.19,'Reflected',gold),text(.39,.78,'Porous fibers',violet),text(-.83,-.16,'Absorption vs frequency',green),D(...marker,6,white)],
   handles:[slider(2,'impedance tube frequency',marker,[-.84,-.70],[.84,-.70])],
   metrics:[M('Absorbed power',absorbed*100,'%'),M('Reflected power',(1-absorbed)*100,'%'),M('Layer depth',thickness,'mm')],
   data:[S('Normal incidence absorption fraction',4000,f=>porousAbsorption(f,thickness,resistivity),200)]};
 }),([thickness,resistivity,f])=>{
  const reflected=Math.sqrt(1-porousAbsorption(f,thickness,resistivity));
  return renderPreview(1.8,t=>{
   const p=t%.9;
   return .53*(t<.9?1:reflected)*tone(f,p)*ramp(p,.9);
  });
 });

export function attackDecay(t:number,attack:number,decay:number,sustain:number){
 if(t<=attack)return t/attack;
 return sustain+(1-sustain)*Math.max(0,1-(t-attack)/decay)**2;
}
add('Envelope attack and decay',model([P('Attack time',15,620,5,85,'ms'),P('Decay time',50,1100,10,460,'ms'),P('Sustain amplitude',0,.85,.01,.25),P('Probe time',0,2000,5,275,'ms')],
 String.raw`A(t)=A_s+(1-A_s)(1-u)^2,\quad u=\frac{t-t_a}{t_d}`,
 'Drag the attack peak and decay endpoint on the envelope. The note reaches full level at the attack peak, then falls to the sustain level. The decorative carrier in the display follows the same envelope as the preview. Release is a short fixed fade at the end of playback.',
 ([attack,decay,sustain,probe])=>{
  const x=(t:number)=>-.85+1.7*t/2000, y=(a:number)=>-.44+a*1.03;
  const amp=(t:number)=>attackDecay(t,attack,decay,sustain);
  const at:Point=[x(attack),y(1)], dt:Point=[x(attack+decay),y(sustain)], marker:Point=[x(probe),y(amp(probe))];
  return {lines:[L(path(u=>[x(u*2000),y(amp(u*2000))]),gold,3),L(path(u=>[x(u*2000),y(amp(u*2000)*(.55+.4*Math.sin(tau*26*u)))],340),cyan,1.3),
   L([[x(attack),-.58],at],dim),L([[dt[0],-.58],dt],dim),L([[marker[0],-.58],marker],violet)],
   dots:[D(...at,7,gold),D(...dt,6,cyan),D(...marker,5,violet),text(-.82,.77,'Amplitude',gold),text(.46,-.73,'Time →')],
   handles:[slider(0,'attack peak',at,[x(15),y(1)],[x(620),y(1)]),slider(1,'decay endpoint',dt,[x(attack+50),y(sustain)],[x(attack+1100),y(sustain)]),slider(3,'envelope probe',marker,[x(0),-.58],[x(2000),-.58])],
   metrics:[M('Level at probe',amp(probe)),M('Sustain begins',attack+decay,'ms'),['Phase',probe<attack?'Attack':probe<attack+decay?'Decay':'Sustain']],
   data:[S('Amplitude by time (ms)',2000,amp)]};
 }),([attack,decay,sustain])=>renderPreview(2,t=>.57*attackDecay(t*1000,attack,decay,sustain)*tone(220,t)*cap((2-t)/.06,0,1)));

const shrutiPairs=[
 {label:'Low Re vicinity',a:256/243,b:16/15},
 {label:'Re vicinity',a:10/9,b:9/8},
 {label:'Ga vicinity',a:32/27,b:6/5},
 {label:'Dha vicinity',a:128/81,b:8/5},
 {label:'Ni vicinity',a:16/9,b:9/5}
];
const ratioCents=(ratio:number)=>1200*Math.log2(ratio);
add('Shruti interval comparison',model([select('Interval region',shrutiPairs.map(p=>p.label),1),P('Sa (tonic)',130,330,1,220,'Hz'),P('Tuning blend of candidate A to B',0,100,1,28,'%'),select('Preview',['A then B with drone','Coincident candidates'])],
 String.raw`c=1200\log_2(f/f_{\rm Sa})`,
 'Fine pitch distinctions called shrutis are discussed in Indian classical theory and can depend on melodic context. Move a tuning probe between two illustrative ratio candidates against an unchanged Sa drone. Compare the separation in cents and the interference between candidates. The pairs illustrate differences within a pitch region and are not performance prescriptions.',
 ([region,sa,blend,monitor])=>{
  const {a,b}=shrutiPairs[region], lo=ratioCents(a),hi=ratioCents(b), temp=lo+(hi-lo)*blend/100;
  const x=(c:number)=>-.72+1.44*(c-lo+8)/(hi-lo+16), marker:Point=[x(temp),.50],delta=sa*(b-a);
  const wave=path(u=>[-.82+1.64*u,-.52+.27*Math.abs(Math.cos(Math.PI*delta*u*.75))],160);
  return {lines:[L([[-.82,.5],[.82,.5]],dim,2),L([[x(lo),.5],[x(hi),.5]],violet,4),L(wave,cyan,3),L([[-.82,-.52],[.82,-.52]],dim),L([[marker[0],.48],[marker[0],.27]],gold)],
   dots:[D(x(lo),.5,7,violet),D(x(hi),.5,7,violet),D(...marker,6,gold),text(-.82,.78,'Two illustrative ratio positions'),text(x(lo)-.025,.68,'A',violet),text(x(hi)-.025,.68,'B',violet),text(-.84,-.07,'A–B beat envelope',cyan),text(-.83,-.71,monitor?'Preview · candidates together':'Preview · compare A, probe and B')],
   handles:[slider(2,'tuning probe',marker,[x(lo),.50],[x(hi),.50])],
   metrics:[M('Candidate A',lo,'cents'),M('Candidate B',hi,'cents'),M('A–B separation',hi-lo,'cents'),M('Probe frequency',sa*2**(temp/1200),'Hz'),M('Candidate beat rate',delta,'Hz')],
   data:[{label:'Illustrative pitch candidates and probe (cents)',points:[[0,lo],[1,temp],[2,hi]]},S('Candidate pair amplitude envelope',.75,t=>Math.abs(Math.cos(Math.PI*delta*t)))]};
 }),([region,sa,blend,monitor])=>{
  const {a,b}=shrutiPairs[region],probe=a*(b/a)**(blend/100);
  return renderPreview(3,t=>{
   const base=.15*tone(sa,t);
   if(monitor)return base+.24*(tone(sa*a,t)+tone(sa*b,t))*ramp(t,3);
   const interval=[a,probe,b][Math.min(2,Math.floor(t))];
   return base+.31*tone(sa*interval,t)*ramp(t%1,1);
  });
 });

const clapPatterns=[[0,2,3,6],[0,3,5,7],[1,3,4,7]];
const clapShift=(basis:number[],shift:number)=>basis.map(i=>mod(i+shift,8)).sort((a,b)=>a-b);
const noise=(i:number)=>((Math.imul(Math.imul(i+1,15731)^Math.imul(i+9,789221),1376312589)^(i<<12))>>>0)/2147483648-1;
const clapSound=(t:number)=>t<0||t>.135?0:noise(Math.floor(t*24000))*Math.exp(-t*34)*Math.min(1,t/.003);
add('Clapping pattern call and response',model([select('Caller rhythm',['Early double','Long-short-short','Offbeat double']),P('Response offset',-3,3,1,1,'subdivisions'),P('Pulse tempo',90,180,1,128,'BPM'),P('Response playhead',0,100,1,27,'%')],
 String.raw`e_i=t_i^{\rm reply}-t_i^{\rm call}`,
 'Listen to the caller and move your reply until the clap attacks line up with the caller’s rhythm. The ruler overlays the patterns within their own eight-subdivision spans. The preview plays the call first and your reply second. This activity synthesizes a response and does not use a microphone.',
 ([pattern,shift,bpm,probe],time)=>{
  const basis=clapPatterns[pattern], answer=clapShift(basis,shift), step=30/bpm;
  const x=(i:number)=>-.81+1.60*i/8, running=mod(probe/100+time/(8*step),1)*8;
  const hits=(positions:number[],y:number,color:string)=>positions.map(i=>[L([[x(i),y-.12],[x(i),y+.12]],color,5),D(x(i),y,6,color)] as const);
  const top=hits(basis,.39,cyan),lower=hits(answer,-.24,gold);
  const marker:Point=[x(4+shift),-.63];
  return {lines:[L([[x(0),.39],[x(8),.39]],dim),L([[x(0),-.24],[x(8),-.24]],dim),...top.map(p=>p[0]),...lower.map(p=>p[0]),
   ...basis.map(i=>L([[x(i),.25],[x(i),-.11]],answer.includes(i)?green:dim,answer.includes(i)?2.2:1)),
   L([[x(running),-.43],[x(running),.6]],white,1),L([[x(1),-.63],[x(7),-.63]],dim)],
   dots:[...top.map(p=>p[1]),...lower.map(p=>p[1]),text(-.84,.69,'Caller',cyan),text(-.84,-.07,'Your reply',gold),text(-.83,-.81,'Shift whole reply',gold),D(...marker,6,gold)],
   handles:[slider(1,'shift the reply pattern',marker,[x(1),-.63],[x(7),-.63])],
   metrics:[M('Matched attacks',basis.filter(i=>answer.includes(i)).length),M('Offset per hit',shift*step*1e3,'ms'),M('Subdivision duration',step*1e3,'ms')],
   data:[{label:'Call attack times (seconds)',points:basis.map((s,i)=>[i+1,s*step])},{label:'Reply attack times (seconds within reply span)',points:answer.map((s,i)=>[i+1,s*step])}]};
 }),([pattern,shift,bpm])=>{
  const basis=clapPatterns[pattern],answer=clapShift(basis,shift),step=30/bpm, segment=8*step;
  return renderPreview(segment*2,t=>{
   const pos=t%segment,pulses=t<segment?basis:answer;
   return .54*pulses.reduce((sum,i)=>sum+clapSound(pos-i*step),0);
  });
 });

const profiles=[
 [6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],
 [6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]
];
const phrases=[
 [60,64,67,65,62,67,71,72],
 [57,60,64,62,59,64,68,69],
 [60,62,64,65,67,69,71,72]
];
function correlation(x:number[],y:number[]){
 const mx=x.reduce((a,b)=>a+b,0)/x.length,my=y.reduce((a,b)=>a+b,0)/y.length;
 const dot=x.reduce((a,v,i)=>a+(v-mx)*(y[i]-my),0);
 return dot/Math.max(1e-9,Math.hypot(...x.map(v=>v-mx))*Math.hypot(...y.map(v=>v-my)));
}
function phraseNotes(phrase:number,ending:number){
 const sequence=phrases[phrase];
 return [...sequence.slice(0,-1),sequence[sequence.length-1]+ending];
}
add('Tonal center estimation',model([select('Melody',['C major cadence','A minor cadence','Ascending collection']),P('Ending note offset',-5,5,1,0,'semitones'),P('Ending duration weight',.25,5,.25,2.5,'×')],
 String.raw`r=\operatorname{corr}(\mathbf h,\mathbf k_{\rm tonic,mode})`,
 'Change the ending note or its duration and watch the leading tonal-center candidates reorder. A duration-weighted pitch-class histogram is correlated with rotated major and minor profiles. Candidate scores describe agreement with those templates. Melodic order and harmonic context can distinguish phrases that have nearly identical histograms.',
 ([phrase,ending,weight])=>{
  const sequence=phraseNotes(phrase,ending), histogram=Array.from({length:12},(_,i)=>sequence.reduce((sum,n,j)=>sum+(mod(n,12)===i?(j===7?weight:1):0),0));
  const sorted=profiles.flatMap((profile,mode)=>notes.map((name,key)=>({name:name+(mode?' minor':' major'),key,mode,r:correlation(histogram,notes.map((_,i)=>profile[mod(i-key,12)]))}))).sort((a,b)=>b.r-a.r);
  const x=(n:number)=>-.86+n*.068, y=(n:number)=>.21+.035*(n-57);
  const width=(j:number)=>j===7?Math.min(.25,.075*Math.sqrt(weight)):.071;
  const marker:Point=[.26+.54*(ending+5)/10,-.74];
  return {lines:[...sequence.map((n,i)=>box(-.84+.149*i,y(n),width(i),.032,i===7?gold:cyan,i===7?gold:cyan)),
   ...histogram.map((h,i)=>box(x(i),-.68,.052,.35*h/Math.max(...histogram),violet,i===sorted[0].key?gold:violet)),
   ...sorted.slice(0,4).map(({r},i)=>box(.16,-.26-.115*i,.56*Math.max(0,r),.041,dim,i===0?green:cyan)),L([[.26,-.74],[.80,-.74]],dim,2)],
   dots:[text(-.85,.78,'Melody · edit the last note',cyan),text(-.85,-.21,'Pitch durations',violet),text(.15,-.05,'Template candidates',green),
    ...sorted.slice(0,4).map(({name},i)=>text(.16,-.19-.115*i,name,i===0?green:white)),D(...marker,5,gold)],
   handles:[slider(1,'ending note offset',marker,[.26,-.74],[.80,-.74])],
   metrics:[['Top candidate',sorted[0].name],M('Template correlation',sorted[0].r),M('Lead over second candidate',sorted[0].r-sorted[1].r)],
   data:[{label:'Weighted duration by pitch class',points:histogram.map((h,i)=>[i,h])},{label:'Correlation by major 0–11 and minor 12–23 key index',points:sorted.map(k=>[k.key+12*k.mode,k.r] as Point).sort((a,b)=>a[0]-b[0])}]};
 }),([phrase,ending,weight])=>{
  const seq=phraseNotes(phrase,ending), length=.31;
  return renderPreview(length*(7+weight),t=>{
   const i=Math.min(7,Math.floor(t/length)),p=t-i*length,d=length*(i===7?weight:1);
   return .45*(tone(pitch(seq[i]),p)+.14*tone(pitch(seq[i])*2,p))*ramp(p,d);
  });
 });

const noiseGain=(level:number)=>Math.sqrt(3)*10**(level/20);
function testSignal(t:number,level:number,sustain:number){
 const tonePart=t>.16&&t<.71?sustain*ramp(t-.16,.55)*tone(230,t):0;
 return tonePart+noiseGain(level)*noise(Math.floor(t*24000));
}
add('Noise floor measurement',model([P('Background noise level',-65,-22,1,-41,'dBFS RMS'),P('Tone peak',.12,.72,.01,.46),P('Window center',.055,.945,.005,.84,'s'),P('Window width',20,100,5,75,'ms')],
 String.raw`L_{\rm RMS}=20\log_{10}\sqrt{\frac{1}{N}\sum_n x_n^2}`,
 'Drag the measurement window into a silent gap to estimate the noise floor, then move it over the tone to see how signal contaminates the reading. The upper waveform uses the full scale, the lower scope magnifies the measured window, and the meter uses dBFS RMS. The source is synthetic.',
 ([level,peak,center,width])=>{
  const half=width*.0005, lo=center-half, hi=center+half, n=Math.round(width*24);
  const start=Math.ceil(lo*24000);
  const windowPower=Array.from({length:n},(_,i)=>testSignal((i+start)/24000,level,peak)**2).reduce((a,b)=>a+b,0)/n;
  const meas=amplitudeDb(Math.sqrt(windowPower)), x=(t:number)=>-.83+1.66*t;
  const scope=(u:number)=>testSignal(lo+(hi-lo)*u,level,peak);
  const meter=Math.max(0,Math.min(1,(meas+75)/75));
  return {lines:[box(x(lo),.11,x(hi)-x(lo),.56,gold,'#4b3b47'),L(path(u=>[x(u),.39+.27*testSignal(u,level,peak)],430),cyan,1.3),
   L(path(u=>[-.83+u*1.12,-.26+.24*cap(scope(u)*14,-1,1)],310),violet,1.4),box(.48,-.56,.16,.60,dim,dark),box(.48,-.56,.16,.60*meter,green,green),
   L([[x(center),.11],[x(center),.67]],gold,2)],
   dots:[text(-.84,.79,'Full waveform',cyan),text(-.84,-.04,'Window view · 14×',violet),text(.39,.12,'Window RMS',green),D(x(center),.11,6,gold)],
   handles:[slider(2,'RMS window center',[x(center),.11],[x(.055),.11],[x(.945),.11])],
   metrics:[M('Window RMS',meas,'dBFS'),M('Nominal noise floor',level,'dBFS'),M('Nominal sine SNR',amplitudeDb(peak/Math.SQRT2)-level,'dB')],
   data:[S('Signal amplitude over one second',1,t=>testSignal(t,level,peak)),{label:'Window RMS and nominal noise floor (dBFS)',points:[[0,meas],[1,level]]}]};
 }),([level,peak])=>renderPreview(3,t=>testSignal(t%1,level,peak)));
