import {D,L,M,P,S,arrow,cyan,gold,green,lab,model,pink,rad,select,white,type Bank,type Model,type Point} from '../combined/tools';
import {renderPreview} from './music-preview';
import {pitch} from './music-models';

export const listeningMusic:Bank={};
const tau=2*Math.PI;
const grid='#596487';
const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const add=(name:string,definition:Model,audition:Model['audition'])=>lab(listeningMusic,name,{...definition,audition});
const curve=(fn:(u:number)=>Point,n=96)=>Array.from({length:n+1},(_,i)=>fn(i/n));
const circle=(radius:number,x=0,y=0)=>curve(u=>[x+radius*Math.cos(tau*u),y+radius*Math.sin(tau*u)]);
const mix=(tones:number[],t:number)=>tones.reduce((sum,n)=>sum+Math.sin(tau*pitch(n)*t),0)/tones.length;
const label=(x:number,y:number,text:string,color=white)=>D(x,y,3,color,text);
const ramp=(t:number,off:number)=>Math.max(0,Math.min(1,t/.014,(off-t)/.06));
const stick=(x:number,bottom:number,height:number,color:string)=>L([[x,bottom],[x,bottom+height]],color,4);
const key=(title:string,value=0)=>select(title,names,value);
const sin=(f:number,t:number)=>Math.sin(tau*f*t);
function spectrum(signal:(phase:number)=>number){
 const size=1024;
 const samples=Array.from({length:size},(_,i)=>signal(tau*i/size));
 return Array.from({length:15},(_,i)=>{
  const n=i+1;
  const re=samples.reduce((sum,y,k)=>sum+y*Math.cos(tau*n*k/size),0);
  const im=samples.reduce((sum,y,k)=>sum+y*Math.sin(tau*n*k/size),0);
  return Math.hypot(re,im)*2/size;
 });
}

const filterCutoff=(t:number,base:number,peak:number,decay:number)=>base+(peak-base)*Math.exp(-t/decay);
add('Subtractive filter envelopes',model([P('Resting cutoff',200,1800,10,380,'Hz'),P('Opening cutoff',1900,6000,50,4200,'Hz'),
 P('Filter decay time',.05,1.2,.01,.28,'s'),P('Envelope time',0,2.4,.01,.22,'s')],
 String.raw`f_c(t)=f_{\rm rest}+(f_{\rm open}-f_{\rm rest})e^{-t/\tau}`,
 'Drag the time marker to watch a low-pass filter close over a bright harmonic source. The envelope sets the cutoff over time. Higher harmonics are attenuated more strongly. The audio resynthesizes partial amplitudes using the same one-pole magnitude response.',
 ([base,peak,decay,probe])=>{
  const cutoff=(t:number)=>filterCutoff(t,base,peak,decay);
  const gain=(frequency:number)=>1/Math.hypot(1,frequency/cutoff(probe));
  const partials=Array.from({length:15},(_,i)=>[(i+1)*220,gain((i+1)*220)/(i+1)] as Point);
  const x=(t:number)=>-.86+1.72*t/2.4, y=(t:number)=>.12+.55*cutoff(t)/6000;
  const marker:Point=[x(probe),y(probe)];
  return {lines:[L(curve(u=>[x(2.4*u),y(2.4*u)]),gold,3),L([[x(probe),.05],marker],gold,1),
   ...partials.flatMap(([,a],i)=>[stick(-.83+i*.113,-.71,.46/(i+1),grid),stick(-.83+i*.113,-.71,.46*a,cyan)])],
   dots:[D(...marker,5,gold),label(-.83,.78,'Cutoff versus time',gold),label(-.82,-.04,'Filtered harmonics',cyan)],
   handles:[{label:'the envelope time',at:marker,min:[-.86,.05],max:[.86,.05],parameter:3}],
   metrics:[M('Cutoff at probe',cutoff(probe),'Hz'),M('Sixth harmonic attenuation',20*Math.log10(gain(1320)),'dB')],
   data:[S('Filter cutoff (Hz) by time (s)',2.4,cutoff),{label:'Filtered partial amplitude by frequency',points:partials}]};
 }),([base,peak,decay])=>renderPreview(2.4,t=>{
  const c=filterCutoff(t,base,peak,decay);
  let signal=0;
  for(let i=1;i<=15;i++)signal+=sin(220*i,t)/(i*Math.hypot(1,220*i/c));
  return .26*ramp(t,2.4)*signal;
 }));

const pitchPoint=(pc:number,r:number):Point=>[r*Math.sin(tau*pc/12),r*Math.cos(tau*pc/12)];
add('Pitch-class circle',model([key('First pitch class'),P('Signed transposition',-12,12,1,7,'semitones'),
 select('Clock order',['Chromatic','Circle of fifths'])],
 String.raw`p'=(p+n)\bmod 12`,
 'Step around the chromatic circle or switch to a fifths ordering of the same twelve classes. Octaves share a position, so a twelve-semitone shift returns to the same pitch class even though its frequency doubles. The arrow marks the transposition from the selected pitch.',
 ([root,shift,order])=>{
  const place=(pc:number)=>(pc*(order?7:1)+120)%12;
  const destination=(root+shift+12)%12;
  const start=pitchPoint(place(root),.55),end=pitchPoint(place(destination),.55),same=root===destination;
  return {lines:[L(circle(.63),grid,2),L(circle(.44),grid,1),...(!same?arrow(start,end,gold):[L(circle(.08,...start),gold,2)])],
   dots:[...names.map((name,i)=>D(...pitchPoint(place(i),.73),i===root||i===destination?6:3,i===root?cyan:i===destination?gold:white,name)),D(...start,6,cyan),D(...end,same?3:6,gold)],
   handles:[{label:'transpose pitch class',parameter:1,at:[shift*.72/12,-.88],min:[-.72,-.88],max:[.72,-.88]}],
   metrics:[['Starting class',names[root]],['Resulting class',names[destination]],M('Frequency ratio',2**(shift/12),'×')],
   data:[{label:'Clock slot by pitch class',points:names.map((_,i)=>[i,place(i)])}]};
 }),([root,shift])=>renderPreview(1.5,t=>.44*sin(pitch(60+root+(t>=.75?shift:0)),t)*ramp(t%.75,.75)));

add('Triplet subdivision',model([P('Quarter-note tempo',50,180,1,120,'BPM'),P('Subdivision position',0,1,.005,.35),
 select('Guide accents',['Duple then triplet','Triplet then duple']),P('Second attack',.07,.48,.001,.333),
 P('Third attack',.52,.93,.001,.667),select('Triplet bracket',['Free positions','Locked triplets'],1)],
 't_j=jT/N,\\quad T=60/\\mathrm{BPM}',
 'Switch to free positions and fit the two interior hits into thirds. Lock the bracket to compare exact triplets with two equal eighth notes against a shared quarter-note reference.',
 ([bpm,position,order,second,third,locked],time)=>{
  const cycle=(position+time*bpm/60)%1,x=(u:number)=>-.83+1.66*u;
  const beats=locked?[0,1/3,2/3]:[0,second,third];
  const ticks=(offsets:number[],y:number,color:string)=>[...offsets,1].map(u=>stick(x(u),y-.1,u===0||u===1?.21:.13,color));
  const distance=Math.max(Math.abs(second-1/3),Math.abs(third-2/3))*60000/bpm;
  const marker=(id:number,description:string,value:number,min:number,max:number)=>({
   label:description,at:[x(value),-.26] as Point,parameter:id,min:[x(min),-.26] as Point,max:[x(max),-.26] as Point
  });
  return {lines:[L([[-.83,.32],[.83,.32]],grid),L([[-.83,-.36],[.83,-.36]],grid),...ticks([0,.5],.32,cyan),
    ...ticks([0,1/3,2/3],-.48,grid),...ticks(beats,-.36,gold),L([[x(cycle),-.58],[x(cycle),.54]],white,1)],
   dots:[label(-.82,.62,order?'Duple · second':'Duple · first',cyan),label(-.82,-.12,order?'Triplet · first':'Triplet · second',gold)],
   handles:[{label:'the beat cursor',at:[x(cycle),-.73],parameter:1,min:[-.83,-.73],max:[.83,-.73]},
    ...(!locked?[marker(3,'second triplet attack',second,.07,.48),marker(4,'third triplet attack',third,.52,.93)]:[])],
   metrics:[M('Duple spacing',30000/bpm,'ms'),M('Exact triplet spacing',20000/bpm,'ms'),
    ['Manual placement',locked?'Bracket locked':distance <= 10?'Within 10 ms of exact thirds':distance.toFixed(1)+' ms from exact thirds']],
   data:[{label:'Duple onsets (s)',points:[0,1,2].map(i=>[i,i*30/bpm])},{label:'Triplet onsets (s)',points:[...beats,1].map((f,i)=>[i,f*60/bpm])}]};
 }),([bpm,,order,second,third,locked])=>{
  const beat=60/bpm,triplet=locked?[0,1/3,2/3]:[0,second,third];
  return renderPreview(beat*6,t=>{
   const division=(t<3*beat)===Boolean(order)?3:2;
   const phase=t%beat;
   const click=(frequency:number,since:number)=>since<0?0:sin(frequency,since)*Math.exp(-since*76);
   return .30*click(170,phase)+.43*(division===3?triplet:[0,.5]).reduce((sum,f)=>sum+click(division===3?1000:750,phase-beat*f),0);
  });
 });

const scales=[[0,2,4,5,7,9,11],[0,2,3,5,7,9,10],[0,2,4,5,7,9,10],[0,1,3,5,7,8,10],[0,2,3,5,7,9,11]];
const chords=[[0,4,7,11],[0,3,7,10],[0,4,7,10],[0,3,6,10]];
add('Chord-scale pitch overlap',model([select('Scale',['Ionian','Dorian','Mixolydian','Phrygian','Melodic minor'],1),
 select('Chord',['Major seventh','Minor seventh','Dominant seventh','Half-diminished seventh'],1),key('Scale tonic',2),P('Chord root offset',0,11,1,0,'semitones'),
 P('Phrase probe',0,11,1,9,'semitones above C')],
 String.raw`C_{\rm inside}=C\cap S`,
 'Compare scale and chord pitch classes in aligned rows. Move the phrase probe to a note, then listen to it over the sustained chord. The connected points are pitches shared by both. Musical context determines how an outside pitch functions.',
 ([scale,chord,root,shift,probe])=>{
  const ss=scales[scale].map(p=>(p+root)%12), cs=chords[chord].map(p=>(p+root+shift)%12);
  const x=(p:number)=>-.88+1.75*p/11;
  return {lines:[L([[-.88,.31],[.87,.31]],grid),L([[-.88,-.31],[.87,-.31]],grid),...cs.filter(p=>ss.includes(p)).map(p=>L([[x(p),-.31],[x(p),.31]],green,3))],
   dots:[label(-.88,.73,'Scale tones',cyan),label(-.88,-.68,'Chord tones',gold),...names.map((n,i)=>label(x(i),.05,n)),
    ...ss.map(p=>D(x(p),.31,5,cyan)),...cs.map(p=>D(x(p),-.31,7,ss.includes(p)?green:pink)),D(x(probe),.49,4,white)],
   handles:[{label:'phrase probe note',parameter:4,at:[x(probe),.49],min:[x(0),.49],max:[x(11),.49]}],
   metrics:[M('Shared chord pitches',cs.filter(p=>ss.includes(p)).length),['Outside the scale',cs.filter(p=>!ss.includes(p)).map(p=>names[p]).join(', ')||'None'],
    ['Phrase probe',names[probe]+' · '+(cs.includes(probe)?'Chord tone':ss.includes(probe)?'Scale only':'Outside scale')]],
   data:[{label:'Scale membership by pitch class',points:names.map((_,i)=>[i,Number(ss.includes(i))])},{label:'Chord membership by pitch class',points:names.map((_,i)=>[i,Number(cs.includes(i))])}]};
 }),([scale,chord,root,shift,probe])=>{
  const notes=chords[chord].map(n=>48+root+shift+n);
  return renderPreview(3,t=>{
   const melody=t<1.75?60+root+scales[scale][Math.floor(t/.25)]:72+probe;
   return .28*mix(notes,t)*ramp(t,3)+.20*sin(pitch(melody),t)*ramp(t<1.75?t%.25:t-1.75,t<1.75?.25:1.25);
  });
 });

const clip=(x:number,level:number)=>Math.max(-level,Math.min(level,x));
add('Waveform clipping and harmonics',model([P('Clip ceiling',.2,1,.01,.58),P('Input peak',.3,2,.01,1),select('Clip symmetry',['Both polarities','Positive only']),
 select('Audition',['Clipped only','Dry then clipped · level matched'])],
 String.raw`y=\min(C,\max(-C,x))`,
 'Pull the clipping ceiling through a sine wave and watch flat peaks appear. Symmetric clipping retains half-wave symmetry and introduces odd harmonics. Clipping positive peaks alone breaks that symmetry and adds even harmonics. The spectrum is computed from the displayed wave.',
 ([level,drive,asymmetry])=>{
  const input=(p:number)=>drive*Math.sin(p), output=(p:number)=>asymmetry?Math.min(level,input(p)):clip(input(p),level);
  const xy=(u:number,v:number):Point=>[-.86+1.72*u,.30+v*.20];
  const harmonics=spectrum(output), marker=xy(.94,level);
  return {lines:[L(curve(u=>xy(u,input(tau*u))),grid,2),L(curve(u=>xy(u,output(tau*u))),cyan,3),
   L([xy(0,level),xy(1,level)],gold),...(!asymmetry?[L([xy(0,-level),xy(1,-level)],gold)]:[]),...harmonics.map((a,i)=>stick(-.82+i*.11,-.79,.4*a,i%2?pink:cyan))],
   dots:[D(...marker,5,gold),label(-.83,.77,'Input and clipped output'),label(-.83,-.24,'Computed harmonics',cyan),
    ...curve(u=>[u,input(tau*u)],64).filter(([,value])=>value>level||(!asymmetry&&value< -level)).
     map(([u,value])=>D(...xy(u,Math.sign(value)*level),2.3,gold))],
   handles:[{label:'the clipping ceiling',at:marker,parameter:0,min:xy(.94,.2),max:xy(.94,1)}],
   metrics:[M('Third harmonic',harmonics[2]),M('Second harmonic',harmonics[1])],
   data:[S('Clipped waveform by phase (radians)',tau,output),{label:'Harmonic amplitude by harmonic number',points:harmonics.map((a,i)=>[i+1,a])}]};
 }),([level,drive,asymmetry,compare])=>{
  const output=(s:number)=>asymmetry?Math.min(level,s):clip(s,level);
  const samples=curve(u=>[u,output(drive*Math.sin(tau*u))],512).slice(0,-1);
  const energy=samples.reduce((sum,[,s])=>sum+s*s,0)/samples.length;
  const match=Math.sqrt(2*energy)/drive;
  return renderPreview(2.2,t=>{
   const dry=drive*sin(196,t);
   return .38*(compare?ramp(t%1.1,1.1):ramp(t,2.2))*(compare&&t<1.1?match*dry:output(dry));
  },48000);
 });

export function pistonResponse(diameter:number,frequency:number,angle:number){
 if(angle>Math.PI/2)return 0;
 const x=Math.PI*diameter*frequency/343*Math.sin(angle);
 if(x<1e-8)return 1;
 let sum=1,term=1;
 for(let k=1;k<=36;k++){term*=-x*x/(4*k*(k+1));sum+=term;}
 return Math.abs(sum);
}
add('Directivity of a loudspeaker',model([P('Radiator diameter',.04,.45,.005,.22,'m'),P('Tone frequency',150,4000,25,1700,'Hz'),P('Listener angle',0,90,1,32,'°')],
 String.raw`D(\theta)=|2J_1(ka\sin\theta)/(ka\sin\theta)|`,
 'Move the listener off axis and compare received pressure with the radiation lobe. Larger radiators and higher frequencies narrow the main lobe and may introduce nulls and side lobes. The audition plays an on-axis reference followed by the selected angle at the same distance. This is the far-field magnitude of a circular piston in an infinite rigid baffle.',
 ([diameter,frequency,listener])=>{
  const response=(a:number)=>pistonResponse(diameter,frequency,Math.abs(a));
  const place=(a:number,r:number):Point=>[-.49+r*Math.cos(a),r*Math.sin(a)];
  const polar=curve(u=>{const a=(u-.5)*Math.PI;return place(a,1.27*response(a));},180);
  const a=listener*rad,x=(degrees:number)=>.37+.48*degrees/90;
  const marker:Point=[x(listener),-.62+.86*response(a)];
  return {lines:[L([[-.49,-.8],[-.49,.8]],grid,4),{...L([[-.49,0],...polar,[-.49,0]],cyan,3),fill:'#45bcdc29'},...arrow([-.49,0],place(a,1.32),gold),
   L([[.37,.30],[.37,-.62],[.87,-.62]],grid),L(curve(u=>[x(u*90),-.62+.86*response(u*Math.PI/2)]),pink,2)],
   dots:[D(...place(a,1.27*response(a)),5,gold),label(-.83,.63,'Piston'),label(.32,.46,'Off-axis response',pink),D(...marker,5,gold)],
   handles:[{label:'the listener angle',at:marker,parameter:2,min:[.37,-.62],max:[.85,-.62]}],
   metrics:[M('Relative pressure',response(a)),M('Off-axis level',20*Math.log10(Math.max(1e-6,response(a))),'dB'),
    ['Off-axis readout floor','−120 dB']],
   data:[S('Normalized piston pressure by angle (degrees)',90,deg=>response(deg*rad))]};
 }),([diameter,frequency,angle])=>{
  const gain=.42*pistonResponse(diameter,frequency,angle*rad);
  return renderPreview(2.6,t=>t<1.2
   ? .42*sin(frequency,t)*ramp(t,1.1)
   : gain*sin(frequency,t)*ramp(t-1.35,1.15));
 });

function granularLayout(stretch:number,grainMs:number,overlap:number){
 const grain=grainMs*.001;
 const outputHop=2/440*Math.max(1,Math.round(grain*(1-overlap/100)*440/2));
 const inputHop=outputHop/stretch;
 const count=Math.floor((1.5-grain)/inputHop)+1;
 return {grain,outputHop,inputHop,count,length:(count-1)*outputHop+grain};
}
add('Granular time stretching concept',model([P('Stretch factor',.6,2.6,.05,2,'×'),P('Grain length',30,160,5,70,'ms'),P('Overlap',35,80,5,65,'%'),P('Grain to inspect',0,100,1,44,'%'),
 select('Audition',['Granular stretch','Slow resampling'])],
 String.raw`T_{\rm out}\approx T_{\rm in}\, H_{\rm out}/H_{\rm in}`,
 'Select a grain to connect its input and output positions. The frames preserve sample spacing inside each window. Compare the Hann overlap-add result with ordinary resampling. The 440 Hz test pitch is phase-aligned at 1× and 2× by rounding the output hop to an even number of tone periods.',
 ([stretch,grainMs,overlap,probe])=>{
  const {grain,outputHop,inputHop,count,length}=granularLayout(stretch,grainMs,overlap);
  const selected=Math.round((count-1)*probe/100),extent=Math.max(1.5,length),x=(t:number)=>-.86+1.72*t/extent;
  const draw=(i:number,hop:number,y:number)=>L(curve(u=>[x(i*hop+u*grain),y+.22*Math.sin(Math.PI*u)**2],12),i===selected?gold:cyan,i===selected?3:1);
  const surrounding=Array.from({length:Math.min(19,count)},(_,i)=>Math.round(i*(count-1)/Math.max(1,Math.min(19,count)-1)));
  const marker:Point=[-.86+1.72*probe/100,-.74];
  return {lines:[L([[-.86,-.74],[.86,-.74]],grid),L([[x(selected*inputHop),.29],[x(selected*outputHop),-.35]],gold,1),
   ...[...new Set([...surrounding,selected])].flatMap(i=>[draw(i,inputHop,.29),draw(i,outputHop,-.35)])],
   dots:[D(...marker,5,gold),label(-.85,.68,'Source grains',cyan),label(-.85,-.04,'Output grains',cyan)],
   handles:[{label:'the grain selector',at:marker,min:[-.86,-.74],max:[.86,-.74],parameter:3},
    {label:'spread output grain spacing',at:[-.86+1.72*(stretch-.6)/2,-.55],min:[-.86,-.55],max:[.86,-.55],parameter:0}],
   metrics:[M('Input hop',1000*inputHop,'ms'),M('Output hop',1000*outputHop,'ms'),M('Rendered duration',length,'s'),
    M('Actual output overlap',100*(1-outputHop/grain),'%')],
   data:[{label:'Input grain onset by index',points:Array.from({length:count},(_,i)=>[i,i*inputHop])},{label:'Output grain onset by index',points:Array.from({length:count},(_,i)=>[i,i*outputHop])}]};
 }),([stretch,grainMs,overlap,,mode])=>{
  const {grain,outputHop,inputHop,count,length}=granularLayout(stretch,grainMs,overlap);
  const source=(t:number)=>sin(440,t)*(.45+.25*Math.cos(tau*3*t))+.15*sin(880,t);
  return renderPreview(length,t=>{
   if(mode)return .65*source(t*1.5/length);
   let sum=0,weight=0;
   for(let i=Math.max(0,Math.ceil((t-grain)/outputHop));i<=Math.min(count-1,Math.floor(t/outputHop));i++){
    const u=t-i*outputHop, window=Math.sin(Math.PI*u/grain)**2;
    sum+=window*source(i*inputHop+u);weight+=window;
   }
   return weight>1e-9?.65*sum/weight:0;
  });
 });

