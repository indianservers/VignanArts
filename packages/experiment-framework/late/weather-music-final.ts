import {D,L,M,P,S,cyan,gold,lab,select,violet,white,type Bank,type Model,type Point} from '../combined/tools';
import {pitch} from './music-models';
import {renderPreview} from './music-preview';

export const finalMusic:Bank={};
const tau=2*Math.PI, guide='#4b6480', dim='#2b415d', active='#38586d';
const frac=(x:number)=>x-Math.floor(x);

const line=(n:number,fn:(f:number)=>Point)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const noteNames=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const mod12=(n:number)=>(n%12+12)%12;
const letters=['C','D','E','F','G','A','B'];
const naturalPitches=[0,2,4,5,7,9,11];
function spelledNote(key:number,pitchClass:number,degree:number){
 const rootLetter=letters.indexOf(noteNames[key][0]);
 const letter=(rootLetter+degree)%7;
 const accidental=mod12(pitchClass-naturalPitches[letter]+6)-6;
 return letters[letter]+(accidental>0?'♯'.repeat(accidental):'♭'.repeat(-accidental));
}
const tone=(frequency:number,t:number)=>Math.sin(tau*frequency*t);
const label=(title:string,x:number,y:number,color=white)=>D(x,y,2,color,title);
const box=(x:number,y:number,w:number,h:number,fill:string,color=guide)=>({
 ...L([[x,y],[x+w,y],[x+w,y+h],[x,y+h],[x,y]],color,1),fill
});
const add=(name:string,parameters:Model['parameters'],formula:string,explanation:string,frame:Model['frame'],
 audition:(values:number[])=>ReturnType<typeof renderPreview>)=>lab(finalMusic,name,{parameters,formula,explanation,frame,audition});
const handle=(title:string,parameter:number,at:Point,min:Point,max:Point)=>({label:title,parameter,at,min,max});
const pluck=(frequency:number,t:number,duration:number)=>{
 if(t<0||t>=duration)return 0;
 const envelope=Math.min(1,t/.012,(duration-t)/.035)*Math.exp(-2.3*t/duration);
 return envelope*(.72*tone(frequency,t)+.18*tone(2*frequency,t)+.1*tone(3*frequency,t));
};
const click=(frequency:number,t:number)=>{
 if(t<0||t>.09)return 0;
 return Math.min(1,t/.003)*Math.exp(-64*t)*tone(frequency,t);
};
const scheduled=(t:number,times:number[],frequency:number)=>times.reduce((sum,n)=>sum+click(frequency,t-n),0);
const clockPhase=(phase:number,elapsed:number)=>elapsed===0?phase/100:frac(phase/100+elapsed);

const rhythmX=(f:number)=>-.77+1.54*f;
const eventLane=(offsets:number[],y:number,color:string,emphasis?:(i:number)=>boolean)=>({
 lines:[L([[rhythmX(0),y],[rhythmX(1),y]],guide,1.5),...offsets.map((f,i)=>{
  const height=emphasis?.(i) ? .13 : .076;
  return L([[rhythmX(f),y-height],[rhythmX(f),y+height]],color,2.3);
 })],
 dots:offsets.map((f,i)=>D(rhythmX(f),y,emphasis?.(i)?7:4,color))
});
const roughness=(first:number,second:number)=>{
 const low=Math.min(first,second),x=.24*Math.abs(first-second)/(.021*low+19);
 return Math.exp(-3.5*x)-Math.exp(-5.75*x);
};
function strongestPair(base:number,upper:number,harmonic:number){
 const count=harmonic?3:1;
 let pair=[base,upper,1,1],score=-1;
 for(let i=1;i<=count;i++)for(let j=1;j<=count;j++){
  const next=roughness(i*base,j*upper)/(i*j);
  if(next>score){score=next;pair=[i*base,j*upper,i,j];}
 }
 return pair;
}
add('Interval roughness',[
 P('Lower frequency',140,680,5,260,'Hz'),P('Interval separation',0,1200,2,106,'cents'),
 select('Timbre',['Sine pair','Three partials']),select('Audition',['Complete pair','Strongest partial pair'])
],String.raw`d=e^{-3.5x}-e^{-5.75x},\quad x=0.24\,\frac{\Delta f}{0.021f_{\min}+19}`,
 'Drag the upper frequency through the roughness crest. The lower pair trace shows the beating amplitude for the strongest contributing partial pair. Three-partial tones add several potentially rough pairs. Compare the whole interval with the isolated pair. The score estimates sensory roughness.',
 ([base,cents,choice])=>{
  const combinations=(other:number)=>{
   const n=choice?3:1;
   let result=0;
   for(let i=1;i<=n;i++)for(let j=1;j<=n;j++)result+=roughness(i*base,j*other)/(i*j);
   return result;
  };
  const score=(c:number)=>combinations(base*2**(c/1200));
  const upper=base*2**(cents/1200), delta=upper-base, x=(c:number)=>-.77+1.54*c/1200;
  const samples=Array.from({length:121},(_,i)=>score(i*10));
  const peak=Math.max(...samples,1e-9);
  const y=(r:number)=>-.02+.48*r/peak;
  const crest=score(cents);
  const [f,g,i,j]=strongestPair(base,upper,choice);
  const pairEnvelope=(t:number)=>Math.hypot(1/i+Math.cos(tau*(f-g)*t)/j,Math.sin(tau*(f-g)*t)/j)/(1/i+1/j);
  return {lines:[L([[x(0),y(0)],[x(1200),y(0)]],guide),
   L(line(220,u=>[x(u*1200),y(score(u*1200))]),gold,2.6),
   L([[x(cents),-.11],[x(cents),y(crest)]],white),
   L(line(260,u=>[x(u*1200),-.64+.28*pairEnvelope(u*.3)]),cyan,2)],
   dots:[D(x(cents),y(crest),6,gold),label('Pair roughness',-.74,.61,gold),
    label('Strongest pair envelope · 300 ms',-.75,-.22,cyan)],
   handles:[handle('the interval',1,[x(cents),-.11],[x(0),-.11],[x(1200),-.11])],
   metrics:[M('Frequency separation',delta,'Hz'),M('Modeled roughness',crest),M('Upper frequency',upper,'Hz'),
    ['Strongest components',i+' × lower and '+j+' × upper']],
   data:[S('Roughness by interval (cents)',1200,score),S('Normalized pair envelope vs time (s)',.3,pairEnvelope)]};
 },([base,cents,choice,solo])=>{
  const upper=base*2**(cents/1200);
  const [f,g,i,j]=strongestPair(base,upper,choice);
  return renderPreview(1.95,t=>solo
   ? .26*(tone(f,t)/i+tone(g,t)/j)
   : (tone(base,t)+tone(upper,t)+(choice ? .5*(tone(2*base,t)+tone(2*upper,t))+(tone(3*base,t)+tone(3*upper,t))/3 : 0))*.26);
 });

const clock=(start:number,end:number,duration:number,t:number)=>(start*t+(end-start)*t*t/(2*duration))/60;
function rampBeats(start:number,end:number,duration:number){
 const beats:number[]=[];
 for(let n=0;n<=Math.floor(clock(start,end,duration,duration)+1e-9);n++){
  const slope=(end-start)/duration;
  beats.push(slope===0?60*n/start:120*n/(start+Math.sqrt(Math.max(0,start*start+120*n*slope))));
 }
 return beats;
}
add('Tempo ramp',[
 P('Initial tempo',48,176,1,72,'bpm'),P('Final tempo',48,176,1,136,'bpm'),P('Ramp duration',2,6,.25,4,'s'),
 P('Time probe',0,100,1,55,'%')
],String.raw`b(t)=\frac{B_0t+(B_1-B_0)t^2/(2T)}{60}`,
 'Change the ramp direction and listen to the beat spacing compress or widen. Beat times occur at whole numbers of the integrated tempo; uniformly spaced beat numbers do not produce uniform intervals while BPM is changing.',
 ([start,end,duration,probe],time)=>{
  const beats=rampBeats(start,end,duration), amount=clockPhase(probe,time/duration), at=duration*amount;
  const x=(t:number)=>rhythmX(t/duration), y=(bpm:number)=>.09+.47*(bpm-48)/128;
  const total=clock(start,end,duration,duration);
  const scoreX=(i:number)=>rhythmX(i/total);
  return {lines:[L([[x(0),y(start)],[x(duration),y(end)]],cyan,3),L([[x(0),-.35],[x(duration),-.35]],guide),
   L([[x(0),-.64],[x(duration),-.64]],guide),
   ...beats.flatMap((t,i)=>[L([[x(t),-.43],[x(t),-.27]],i%4===0?gold:cyan,i%4===0?3:1.5),
    L([[x(t),-.43],[scoreX(i),-.60]],guide,1),L([[scoreX(i),-.69],[scoreX(i),-.60]],gold,2)]),
   L([[x(at),-.44],[x(at),.62]],white,.8)],
   dots:[D(x(at),y(start+(end-start)*amount),5,cyan),label('Tempo in BPM',-.75,.71,cyan),
    label('Clock time',-.75,-.18,cyan),label('Score time',-.75,-.79,gold)],
   handles:[handle('the final tempo',1,[x(duration),y(end)],[x(duration),y(48)],[x(duration),y(176)]),
    handle('the tempo probe',3,[rhythmX(probe/100),-.09],[rhythmX(0),-.09],[rhythmX(1),-.09])],
   metrics:[M('Tempo at probe',start+(end-start)*amount,'bpm'),M('Beat phase at probe',clock(start,end,duration,at),'beats'),
    M('Beats elapsed over ramp',total,'beats')],
   data:[{label:'Beat onset (s) by beat index',points:beats.map((t,i)=>[i,t])},S('Tempo (BPM) by time (s)',duration,t=>start+(end-start)*t/duration)]};
 },([start,end,duration])=>{
  const beats=rampBeats(start,end,duration);
  return renderPreview(duration,t=>beats.reduce((sum,at,i)=>sum+.65*click(i%4===0?640:340,t-at),0));
 });

const roman=['I','ii','iii','IV','V','vi','vii°'];
const major=[0,2,4,5,7,9,11];
const progressions=[[0,5,3,4],[1,4,0,0],[0,3,0,4],[0,4,5,3]];
const degreeTriad=(d:number)=>{
 const from=(k:number)=>major[k%7]+12*Math.floor(k/7);
 return [from(d),from(d+2),from(d+4)];
};
add('Roman numeral progression map',[
 select('Tonic',noteNames,0),select('Progression',['I–vi–IV–V','ii–V–I–I','I–IV–I–V','I–V–vi–IV']),
 P('Highlighted chord',1,4,1,2),P('Tempo',60,144,1,95,'bpm')
],String.raw`C_d=\{s_d,s_{d+2},s_{d+4}\}`,
 'Transpose a short diatonic progression and compare the changing pitch positions with the unchanged Roman numerals. Each diatonic triad uses alternating scale degrees. Listen to the sequence or highlight a chord to inspect its spelling.',
 ([key,pattern,focus,tempo])=>{
  const sequence=progressions[pattern],x=(i:number)=>-.54+.39*i,y=(n:number)=>-.47+.034*n;
  const roles=['Tonic','Predominant','Tonic family','Predominant','Dominant','Tonic family','Dominant'];
  const triads=sequence.map(degreeTriad);
  const spelling=(n:number,j:number,chord:number)=>spelledNote(key,key+n,sequence[chord]+2*j);
  return {lines:[...triads.map((_,i)=>box(x(i)-.13,-.65,.28,1.19,i+1===focus?active:dim)),
   ...[0,7,12,19,24].map(n=>L([[-.72,y(n)],[.79,y(n)]],guide)),
   L(triads.map((notes,i)=>[x(i),y(key+notes[0])]),cyan,2),
   L(triads.map((notes,i)=>[x(i),y(key+notes[1])]),violet,2),
   L(triads.map((notes,i)=>[x(i),y(key+notes[2])]),gold,2)],
   dots:[...triads.flatMap((notes,i)=>[D(x(i),.45,3,white,roman[sequence[i]]),
    ...notes.map((n,j)=>D(x(i),y(key+n),i+1===focus?7:4,[cyan,violet,gold][j],spelling(n,j,i)))]),
    label('Diatonic chord sequence',-.74,.68,white)],
   handles:[handle('the highlighted chord',2,[x(focus-1),-.68],[x(0),-.68],[x(3),-.68])],
   metrics:[['Selected chord',roman[sequence[focus-1]]],['Harmonic role',roles[sequence[focus-1]]],
    ['Pitches',triads[focus-1].map((n,j)=>spelling(n,j,focus-1)).join(' · ')],M('Tempo',tempo,'bpm')],
   data:[...['Root','Third','Fifth'].map((name,i)=>({label:name+' MIDI pitch by chord index',points:triads.map((notes,j):Point=>[j+1,48+key+notes[i]])}))]};
 },([key,pattern,,tempo])=>{
  const span=120/tempo;
  return renderPreview(4*span,t=>{
   const index=Math.min(3,Math.floor(t/span));
   return degreeTriad(progressions[pattern][index]).reduce((sum,n)=>sum+.39*pluck(pitch(48+key+n),t-index*span,span*.84),0);
  });
 });

const stereo=(hz:number,phase:number,width:number,pan:number,t:number)=>{
 const sourceLeft=(1-Math.max(0,pan))*tone(hz,t);
 const sourceRight=(1+Math.min(0,pan))*Math.sin(tau*hz*t+phase*Math.PI/180);
 const m=(sourceLeft+sourceRight)/2,rawSide=(sourceLeft-sourceRight)/2,s=width*rawSide;
 return {l:m+s,r:m-s,m,s,sourceLeft,sourceRight,rawSide};
};
add('Stereo mid-side decomposition',[
 P('Channel phase difference',0,180,2,70,'°'),P('Side gain',0,1.5,.05,1,'×'),
 P('Source frequency',110,660,5,220,'Hz'),select('Audition routing',['Reconstructed stereo','Mid in both ears','Side only']),
 P('Source pan',-100,100,1,0,'%')
],String.raw`M=(L+R)/2,\quad S=(L-R)/2,\quad L^\prime=M+gS,\quad R^\prime=M-gS`,
 'Drag the source across the stereo stage and watch the mid/side vectorscope. Centered in-phase input collapses onto the mid axis. Centered antiphase input collapses onto the side axis and cancels when summed to mono. Switch among stereo, mid and side auditions.',
 ([phase,width,hz,route,pan],time)=>{
  const scope=(t:number):Point=>{
   const {m,s}=stereo(hz,phase,width,pan/100,t);
   return [-.43+.33*m,.45*s];
  };
  const wx=(p:number)=>.08+.67*p;
  const parts=(p:number)=>stereo(hz,phase,width,pan/100,p/hz);
  const channels=(part:'l'|'r',offset:number)=>L(line(160,u=>[wx(u),offset+.19*parts(u)[part]]),part==='l'?cyan:gold,2);
  const selected=scope(frac(time*.37)/hz);
  return {lines:[L([[-.79,0],[-.08,0]],guide),L([[-.43,-.68],[-.43,.68]],guide),
   L(line(130,u=>scope(u/hz)),violet,2.8),
   L([[wx(0),.32],[wx(1),.32]],dim),L([[wx(0),-.31],[wx(1),-.31]],dim),
   channels('l',.32),channels('r',-.31),L([[.10,-.76],[.74,-.76]],guide,2)],
   dots:[D(...selected,5,violet),label('M/S vectorscope',-.75,.73,violet),label('Mid',-.22,.06,white),label('Side',-.43,-.72,white),
    label('Decoded left',.08,.67,cyan),label('Decoded right',.08,-.62,gold)],
   handles:[handle('the source pan',4,[.42+.32*pan/100,-.76],[.10,-.76],[.74,-.76])],
   metrics:[M('Mid amplitude',Math.hypot(1-Math.max(0,pan/100)+(1+Math.min(0,pan/100))*Math.cos(phase*Math.PI/180),
    (1+Math.min(0,pan/100))*Math.sin(phase*Math.PI/180))/2,'FS'),
    M('Matrix round-trip error',Math.max(...line(120,u=>{
     const {m,rawSide,sourceLeft,sourceRight}=parts(u);
     return [u,Math.max(Math.abs(m+rawSide-sourceLeft),Math.abs(m-rawSide-sourceRight))];
    }).map(([,error])=>error)),'FS'),
    ['Audition',['Stereo','Mid only','Side only'][route]]],
   data:[S('Mid (FS) by one-cycle time (s)',1/hz,t=>stereo(hz,phase,width,pan/100,t).m),
    S('Side after gain (FS) by one-cycle time (s)',1/hz,t=>stereo(hz,phase,width,pan/100,t).s)]};
 },([phase,width,hz,route,pan])=>renderPreview(1.9,t=>{
  const {l,r,m,s}=stereo(hz,phase,width,pan/100,t);
  return route===1?[.64*m,.64*m]:route===2?[.64*s,-.64*s]:[.64*l,.64*r];
 }));

const fold=(frequency:number,rate:number)=>frequency-rate*Math.round(frequency/rate);
const sourceRate=48000;
const reducedRates=[24000,16000,12000,8000];
function decimatorGain(frequency:number,rate:number){
 const cutoff=.42*rate/sourceRate;
 let sum=0,response=0;
 for(let i=-80;i<=80;i++){
  const window=.42+.5*Math.cos(Math.PI*i/80)+.08*Math.cos(tau*i/80);
  const tap=window*(i===0?2*cutoff:Math.sin(tau*cutoff*i)/(Math.PI*i));
  sum+=tap;
  response+=tap*Math.cos(tau*frequency*i/sourceRate);
 }
 return response/sum;
}
add('Aliasing in downsampling',[
 P('Original tone',1000,19000,100,9000,'Hz'),select('Reduced sample rate',['24 kHz','16 kHz','12 kHz','8 kHz'],2),
 select('Prefilter',['No prefilter','Anti-alias low-pass']),select('Audition',['Downsampled output','Original tone'])
],String.raw`f_a=f-f_s\,\operatorname{round}(f/f_s),\quad |f_a|\le f_s/2`,
 'Move the input stem across the new Nyquist limit. The output stem folds back into the lower band. The white samples lie on the reconstructed tone. Engage a windowed-sinc low-pass before keeping every nth sample from the 48 kHz source. The predicted steady-state filter gain is used for both the trace and the audition.',
 ([frequency,rateIndex,filter,mode])=>{
  const rate=reducedRates[rateIndex],n=16,duration=n/rate,alias=fold(frequency,rate);
  const gain=filter?decimatorGain(frequency,rate):1;
  const x=(t:number)=>-.76+1.52*t/duration;
  const y=(a:number)=>-.25+.24*a;
  const bin=(f:number)=>-.76+1.52*f/19000;
  const original=(t:number)=>tone(frequency,t),output=(t:number)=>gain*tone(alias,t);
  const samples=Array.from({length:n+1},(_,i)=>i/rate);
  const foldMap=line(180,u=>[bin(u*19000),.08+.30*Math.abs(fold(u*19000,rate))/12000]);
  return {lines:[L([[x(0),y(0)],[x(duration),y(0)]],guide),L(foldMap,cyan,1.5),
   L([[bin(rate/2),.06],[bin(rate/2),.43]],gold,1),
   L([[bin(frequency),.06],[bin(frequency),.08+.30*Math.abs(alias)/12000]],white,2),
   L(line(600,u=>[x(u*duration),y(original(u*duration))]),cyan,1.15),
   L(line(320,u=>[x(u*duration),y(output(u*duration))]),gold,2.4),
   ...samples.map(t=>L([[x(t),y(0)],[x(t),y(output(t))]],guide,.75))],
   dots:[...samples.map(t=>D(x(t),y(output(t)),3,white)),
    label('Frequency folding',-.75,.72,cyan),label('Nyquist',bin(rate/2),.47,gold),
    label('Input and reconstructed output',-.75,-.60,white)],
   handles:[handle('the input frequency',0,[bin(frequency),.58],[bin(1000),.58],[bin(19000),.58])],
   metrics:[M('New Nyquist limit',rate/2,'Hz'),M('Folded tone',Math.abs(alias),'Hz'),
    M('Prefilter gain',20*Math.log10(Math.max(1e-8,Math.abs(gain))),'dB'),
    ['Audition',mode?'Original tone':'Downsampled result']],
   data:[{label:'Subsampled value by time (s)',points:samples.map(t=>[t,output(t)])},
    S('Folded output frequency (Hz) by input frequency (Hz)',19000,f=>Math.abs(fold(f,rate)),1000),
    S('Ideal reconstructed signal by time (s)',duration,output)]};
 },([frequency,rateIndex,filter,mode])=>{
  const rate=reducedRates[rateIndex], heard=mode?frequency:fold(frequency,rate);
  const gain=!mode&&filter?decimatorGain(frequency,rate):1;
  return renderPreview(1.6,t=>.55*gain*tone(heard,t),sourceRate);
 });

function pianoOvertone(first:number,stiffness:number){
 return 2*first*Math.sqrt((1+4*stiffness)/(1+stiffness));
}
add('Octave stretch in piano tuning',[
 P('Lower fundamental',110,440,5,220,'Hz'),P('String stiffness ×10⁻³',0,12,.1,4),
 P('Applied octave stretch',0,48,.25,3,'cents')
],String.raw`f_n=nf_1\sqrt{(1+Bn^2)/(1+B)},\quad c=1200\log_2(f_{\rm upper}/2f_1)`,
 'Tune the upper fundamental until it meets the lower string’s sharpened second partial. Listen for the beat to slow. This isolates the two partials involved in an octave comparison and omits register-dependent tuning curves and other piano strings.',
 ([first,scaled,stretch])=>{
  const second=pianoOvertone(first,scaled/1000),upper=2*first*2**(stretch/1200);
  const target=1200*Math.log2(second/(2*first)), x=(offset:number)=>-.75+1.5*offset/48;
  const plot=(f:number)=>x(1200*Math.log2(f/(2*first)));
  const diff=upper-second;
  const traces=line(240,u=>[x(u*48),-.32+.17*Math.abs(Math.cos(Math.PI*diff*u*1.5))]);
  return {lines:[L([[x(0),.2],[x(48),.2]],guide),L([[x(0),-.56],[x(48),-.56]],guide),
    L([[plot(second),.20],[plot(second),.48]],gold,3),L([[plot(upper),-.01],[plot(upper),.20]],cyan,3),L(traces,violet,2.4),
    ...[0,12,24,36,48].map(c=>L([[x(c),.16],[x(c),.24]],guide))],
   dots:[label('Lower string second partial',-.74,.69,gold),label('Upper fundamental',-.74,.59,cyan),
    label('Beating envelope over 1.5 s',-.74,-.5,violet)],
   handles:[handle('the upper note',2,[plot(upper),-.03],[x(0),-.03],[x(48),-.03])],
   metrics:[M('Target stretch',target,'cents'),M('Partial mismatch',diff,'Hz'),M('Beat rate',Math.abs(diff),'Hz')],
   data:[{label:'Fundamental and second partial by partial index (Hz)',points:[[1,first],[2,second]]},
    S('Absolute beating envelope by time (s)',1.5,t=>Math.abs(Math.cos(Math.PI*diff*t)))]};
 },([first,scaled,stretch])=>renderPreview(2.15,t=>.38*(tone(pianoOvertone(first,scaled/1000),t)+tone(2*first*2**(stretch/1200),t))));

function gcd(a:number,b:number):number{
 while(b){const next=a%b;a=b;b=next;}
 return a;
}
add('Tuplet alignment',[
 P('Upper group accents',2,9,1,5),P('Lower group accents',2,9,1,4),P('Cycle length',.8,2.4,.05,1.5,'s'),
 P('Cycle phase',0,100,1,46,'%'),P('Lower group offset',0,23,1,0,'24ths of cycle')
],String.raw`m=\operatorname{lcm}(n_1,n_2),\quad \text{overlaps per cycle}=\gcd(n_1,n_2)`,
 'Subdivide one duration in two ways. Slide the lower bracket to test whether offsetting one group creates or removes exact coincidences. The preview distinguishes groups by pitch and stereo position.',
 ([a,b,duration,phase,offset],time)=>{
  const shared=gcd(a,b),ticks=a*b/shared,x=rhythmX(clockPhase(phase,time/duration));
  const common=ticks*24;
  const lane=(n:number,shift=0)=>Array.from({length:n},(_,i)=>(i*(common/n)+shift*ticks)%common).sort((x,y)=>x-y);
  const first=lane(a),second=lane(b,offset),both=first.filter(i=>second.includes(i));
  const fraction=(i:number)=>i/common;
  const upper=eventLane(first.map(fraction),.35,cyan,i=>both.includes(first[i]));
  const lower=eventLane(second.map(fraction),-.14,gold,i=>both.includes(second[i]));
  const aligns=both.map(fraction);
  return {lines:[...Array.from({length:ticks+1},(_,i)=>L([[rhythmX(i/ticks),-.27],[rhythmX(i/ticks),.49]],dim,.7)),
   ...aligns.map(f=>L([[rhythmX(f),-.30],[rhythmX(f),.51]],violet,2)),
   ...upper.lines,...lower.lines,L([[x,-.50],[x,.59]],white,1.1)],
   dots:[...upper.dots,...lower.dots,label('Upper group',-.76,.68,cyan),label('Lower group',-.76,.12,gold),
    label('Coincidence',-.76,-.69,violet)],
   handles:[handle('the cycle phase',3,[rhythmX(phase/100),-.51],[rhythmX(0),-.51],[rhythmX(1),-.51]),
    handle('the lower group offset',4,[rhythmX(offset/23),-.37],[rhythmX(0),-.37],[rhythmX(1),-.37])],
   metrics:[M('Aligned grid subdivisions',ticks),M('Coincidences per repeated cycle',both.length),M('Cycle duration',duration,'s')],
   data:[{label:'Upper onset time (s) by accent index',points:first.map((f,i)=>[i,fraction(f)*duration])},
    {label:'Lower onset time (s) by accent index',points:second.map((f,i)=>[i,fraction(f)*duration])}]};
 },([a,b,duration,,offset])=>{
  const positions=(n:number,shift=0)=>Array.from({length:2*n},(_,i)=>(Math.floor(i/n)+frac((i%n)/n+shift/24))*duration);
  const at=positions(a), bt=positions(b,offset);
  return renderPreview(2*duration,t=>[.62*scheduled(t,at,610)+.18*scheduled(t,bt,314),
   .18*scheduled(t,at,610)+.62*scheduled(t,bt,314)]);
 });

