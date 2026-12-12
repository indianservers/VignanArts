import {D,L,M,P,model,select,type Model,type Point} from '../combined/tools';
import type {ExpansionLab} from './types';

export const expansionMusicThree:ExpansionLab[]=[];
const add=(name:string,category:string,objective:string,definition:Model,audition:NonNullable<Model['audition']>)=>
 expansionMusicThree.push({studioId:10,name,category,objective,model:{...definition,audition}});
const midnight='#162339',dim='#6986a3',ice='#73e6cf',amber='#f7d488',iris='#be9eff',paper='#e8eef5';
const tau=2*Math.PI;
const trace=(n:number,f:(u:number)=>Point):Point[]=>Array.from({length:n+1},(_,i)=>f(i/n));
const polygon=(points:Point[],fill:string,color=fill)=>({...L([...points,points[0]],color,1),fill});
const rect=(x:number,y:number,w:number,h:number,fill:string)=>polygon([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],fill);
const text=(x:number,y:number,s:string,color=paper)=>D(x,y,1,color,s);
const mark=(p:Point)=>D(...p,5,amber);
const grip=(label:string,parameter:number,at:Point,min:Point,max:Point)=>({label,parameter,at,min,max});
const sampleRate=24000;
const pcm=(seconds:number,fs:((t:number)=>number)[])=>({
 sampleRate,channels:fs.map(f=>Float32Array.from({length:Math.round(sampleRate*seconds)},(_,i)=>f(i/sampleRate)))
});
const gate=(t:number,start:number,end:number,fade=.024)=>Math.max(0,Math.min(1,(t-start)/fade,(end-t)/fade));

const partials=(f0:number,bass:number,last:number)=>Array.from({length:last},(_,i)=>({
 n:i+1,frequency:(i+1)*f0,amplitude:i===0?bass/100:.74/(i+1)**.48
}));
const complex=(tones:ReturnType<typeof partials>,t:number)=>tones.reduce((sum,h)=>sum+h.amplitude*Math.sin(tau*h.frequency*t),0);
add('Missing fundamental pitch','Periodicity and pitch','Remove the first spectral peak and listen for the pitch that remains in the repeating waveform.',model([
 P('Fundamental amplitude',0,100,1,0,'%'),P('Harmonic spacing',130,360,1,210,'Hz'),P('Highest harmonic',3,9,1,6)
],String.raw`s(t)=\sum_{n=1}^N A_n\sin(2\pi nf_0t),\qquad s(t+1/f_0)=s(t)`,
 'Listen to a pure reference tone followed by a complex tone. Drag the lowest harmonic down to zero. The first spectral peak disappears, but the surviving integer harmonics still form a waveform with the same repeating period. Listeners often hear a pitch near that shared repetition frequency. Compare the spectral gap with the gold period markers.',
 ([bass,f0,last])=>{
  const tones=partials(f0,bass,last),norm=tones.reduce((sum,h)=>sum+h.amplitude,0);
  const stem=(n:number,a:number):Point=>[-.79+(n-1)*.083,-.32+.94*a];
  const h=grip('fundamental peak',0,stem(1,bass/100),stem(1,0),stem(1,1));
  const plot=(periods:number,value:number):Point=>[.10+.69*periods/2.25,.13+.5*value/norm];
  const brackets=[.08,1.08,2.08];
  return {lines:[rect(-.86,-.50,.78,1.19,midnight),rect(.03,-.50,.82,1.19,midnight),
    L([stem(1,0),stem(9,0)],dim,1),...tones.map(({n,amplitude})=>L([stem(n,0),stem(n,amplitude)],n===1?amber:iris,n===1?4:3)),
    L([plot(0,0),plot(2.25,0)],dim,1),
    ...brackets.map(x=>L([plot(x,-norm*.75),plot(x,norm*.85)],amber,1)),
    L(trace(150,u=>plot(2.25*u,complex(tones,2.25*u/f0))),ice,2.4)],
   dots:[text(-.84,.83,'Spectral lines'),text(.04,.83,'Waveform repeat'),text(-.81,-.66,'Drag the first peak',amber),
    text(.06,-.66,'Gold: one period',amber),mark(h.at)],
   handles:[h],metrics:[M('Fundamental line amplitude',bass,'%'),M('Harmonic spacing',f0,'Hz'),
    M('Signal repetition period',1000/f0,'ms')],
   data:[{label:'Harmonic amplitude by frequency (Hz)',points:tones.map(z=>[z.frequency,z.amplitude])},
    {label:'Waveform amplitude by elapsed time (s)',points:trace(150,u=>[2.25*u/f0,complex(tones,2.25*u/f0)])}]};
 }),([bass,f0,last])=>{
 const tones=partials(f0,bass,last),norm=tones.reduce((sum,h)=>sum+h.amplitude,0);
 return pcm(2.25,[t=>.31*gate(t,.12,.91)*Math.sin(tau*f0*t)+.60*gate(t,1.15,2.06)*complex(tones,t)/norm]);
});

const packet=(t:number)=>gate(t,0,.03,.008)*Math.exp(-48*t)*
 (.40*Math.sin(tau*510*t)+.26*Math.sin(tau*1373*t)+.17*Math.sin(tau*2211*t));
add('Precedence effect and stereo echo','Binaural listening','Drag the repeat away from the direct pulse and listen at short and long delays.',model([
 P('Repeat delay',0,140,1,8,'ms'),P('Repeat level',.1,1,.01,.68),select('Direct pulse side',['Left leads','Right leads'])
],String.raw`L(t)=a\,p(t)+b\,g\,p(t-\Delta),\qquad R(t)=b\,p(t)+a\,g\,p(t-\Delta)`,
 'Listen in stereo. Each direct pulse comes from one side and a delayed copy comes from the other. With a short gap the pair may fuse and favor the leading side. At a longer gap the repeat can become a separate echo. Move the timing marker and compare the two colored traces. Playback conditions and listeners affect the transition.',
 ([ms,level,side])=>{
  const lead=side?.26:.90,lag=side?.90:.26;
  const x=(ms:number)=>-.78+1.56*ms/178;
  const plot=(ms:number,gain:number,y:number):Point=>[x(ms),y+.31*gain];
  const y=(i:number)=>i===0?.30:-.31;
  const h=grip('delayed pulse start',0,[x(ms),-.68],[x(0),-.68],[x(140),-.68]);
  const gainAt=(i:number)=>i===0?lead:lag,delayed=(i:number)=>i===0?lag:lead;
  return {lines:[rect(-.86,-.52,1.70,1.11,midnight),...([0,1].flatMap(i=>[
    L([plot(0,0,y(i)),plot(178,0,y(i))],dim,1),
    L(trace(88,u=>plot(u*30,packet(u*.03)*gainAt(i),y(i))),ice,2),
    L(trace(88,u=>plot(ms+u*30,packet(u*.03)*level*delayed(i),y(i))),iris,2)
   ])),L([[x(ms),-.48],[x(ms),.54]],iris,1),L([h.min,h.max],dim,1)],
   dots:[text(-.84,.82,'Opposite stereo pulses'),text(-.83,.53,'Left channel'),text(-.83,-.06,'Right channel'),
    text(-.82,-.84,'Direct',ice),text(.28,-.84,'Delayed copy',iris),mark(h.at)],
   handles:[h],metrics:[M('Repeat delay',ms,'ms'),M('Repeat / direct amplitude',level),['Direct side',side?'Right':'Left']],
   data:[{label:'Left signal by elapsed time (ms)',points:trace(450,u=>[178*u,lead*packet(u*.178)+lag*level*packet(u*.178-ms/1000)])},
    {label:'Right signal by elapsed time (ms)',points:trace(450,u=>[178*u,lag*packet(u*.178)+lead*level*packet(u*.178-ms/1000)])}]};
 }),([ms,level,side])=>{
 const sides=side?[.26,.90]:[.90,.26],delay=ms/1000;
 return pcm(2.04,sides.map((gain,i)=>(t:number)=>[.12,.73,1.34].reduce((sum,start)=>
   sum+gain*packet(t-start)+sides[1-i]*level*packet(t-start-delay),0)));
});

const names=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
const name=(n:number)=>names[(n%12+12)%12];
const moveNames=['Parallel','Leading-tone','Relative'];
export function tonnetzMove(root:number,move:number){
 const base=[root,root+4,root+7],next=base.slice(),changed=[1,0,2][move],step=[-1,-1,2][move];
 next[changed]+=step;
 return {base,next,changed,step,rootMinor:next[move]};
}
add('Tonnetz triad transformations','Common-tone harmony','Walk across one edge of a major chord triangle and listen for the single note that changes.',model([
 select('Triangle edge',['P · Parallel','L · Leading-tone exchange','R · Relative'],1),
 P('Starting root class',0,11,1,0,'semitones from C'),select('Audition style',['Sustain common tones','Rearticulate both chords'])
],String.raw`P:(0,4,7)\mapsto(0,3,7),\qquad L:(0,4,7)\mapsto(-1,4,7),\qquad R:(0,4,7)\mapsto(0,4,9)`,
 'A Tonnetz places pitch classes at lattice points and major and minor chords in triangles. Each highlighted edge connects two chords that keep its two notes. Select a parallel, leading-tone or relative transformation and hear the note opposite that edge move by one or two semitones.',
 ([move,transpose])=>{
  const data=tonnetzMove(transpose,move),x=(q:number,r:number):Point=>[(q+r*.5-.5)*.66,.08+r*.46];
  const center:Point[]=[x(0,0),x(0,1),x(1,0)],outer:Point[]=[x(1,-1),x(1,1),x(-1,1)];
  const neighbors=outer.map((p,i)=>[p,...center.filter((_,j)=>j!==[1,0,2][i])]);
  const common=center.filter((_,i)=>i!==data.changed),slots:[Point,Point,Point]=[[-.63,-.70],[0,-.70],[.63,-.70]];
  const h=grip('choose triangle edge',0,slots[move],slots[0],slots[2]);
  return {lines:[...neighbors.map((p,i)=>polygon(p,i===move?'#3d406e':midnight,dim)),polygon(center,'#21535e',ice),
    L(common,amber,4),L([center[data.changed],outer[move]],iris,2),
    L([slots[0],slots[2]],dim,1)],
   dots:[text(-.85,.85,'Shared-edge chord map'),...center.map((p,i)=>D(...p,5,i===data.changed?ice:amber,name(data.base[i]))),
    ...outer.map((p,i)=>D(...p,4,i===move?iris:dim,name(tonnetzMove(transpose,i).next[[1,0,2][i]]))),
    ...slots.map(([x,y],i)=>text(x-.085,y-.12,['P','L','R'][i],i===move?amber:dim)),mark(h.at)],
   handles:[h],metrics:[['Move',moveNames[move]],['Starting chord',name(transpose)+' major'],['Destination chord',name(data.rootMinor)+' minor'],
    ['Common pitch classes',data.base.filter((_,i)=>i!==data.changed).map(name).join(' and ')],M('Changed voice',data.step,'semitones')],
   data:[{label:'Starting pitch class by voice index',points:data.base.map((p,i)=>[i,p%12])},
    {label:'Transformed pitch class by voice index',points:data.next.map((p,i)=>[i,(p+12)%12])}]};
 }),([move,transpose,articulate])=>{
 const {base,next,changed}=tonnetzMove(transpose,move);
 const note=(p:number,t:number)=>{const a=tau*261.626*2**(p/12)*t;return Math.sin(a)+.18*Math.sin(2*a);};
 return pcm(2.35,[t=>.15*base.reduce((sum,p,i)=>{
  if(!articulate&&i!==changed)return sum+.68*gate(t,.11,2.16,.07)*note(p,t);
  return sum+.78*gate(t,.11,1.145,.060)*note(p,t)+.78*gate(t,1.16,2.16,.060)*note(next[i],t);
 },0)]);
});
