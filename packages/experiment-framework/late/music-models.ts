import {D,L,M,P,S,lab,model,rad,response,select,cyan,gold,violet,type Bank} from '../combined/tools';

export const music:Bank={};
const tau=2*Math.PI;
export const pitch=(midi:number,a=440)=>a*2**((midi-69)/12);
export const sabine=(volume:number,absorption:number)=>.161*volume/absorption;
lab(music,'Beating Frequencies',model([P('First frequency',20,140,1,55,'Hz'),P('Frequency separation',1,20,.1,5,'Hz')],String.raw`s=2\cos(\pi\Delta f t)\sin(2\pi\bar f t)`,'The sum exhibits an amplitude envelope. Beat frequency is the frequency difference.',([f,d],time)=>{
 const signal=S('Pressure (relative units)',.6,t=>Math.sin(tau*f*t)+Math.sin(tau*(f+d)*t));
 const envelope=S('Envelope (relative units)',.6,t=>2*Math.abs(Math.cos(Math.PI*d*t)));
 const project=(series:typeof signal,color:string)=>L(series.points.map(([x,y])=>[3*x-.9,.32*y]),color);
 return {lines:[project(signal,cyan),project(envelope,gold)],dots:[D(-.9+(time%.6)*3,0,4)],metrics:[M('Beat frequency',d,'Hz'),M('Beat period',1/d,'s')],data:[signal,envelope]};
}));
lab(music,'Harmonic Series',model([P('Fundamental',55,880,1,220,'Hz'),P('Harmonics',2,16,1,8),P('Amplitude exponent',.5,3,.05,1)],String.raw`f_n=n f_0,\quad A_n=n^{-p}`,'Harmonic spacing stays constant. Increase the exponent to attenuate the higher partials.',([f,n,p])=>{
 const data={label:'Relative harmonic amplitude vs frequency (Hz)',points:Array.from({length:n},(_,i):[number,number]=>[f*(i+1),(i+1)**-p])};
 const lines=data.points.map(([,y],i)=>{const x=-.8+1.6*i/(n-1);return L([[x,-.72],[x,-.72+1.36*y]],i===0?gold:cyan,4);});
 return {lines,dots:[],metrics:[M('Fundamental',f,'Hz'),M('Highest harmonic',n*f,'Hz')],data:[data]};
}));
lab(music,'String Resonance',response([P('Length',.2,2,.01,.65,'m'),P('Tension',10,110,1,60,'N'),P('Linear density',.1,10,.1,2,'g/m')],String.raw`f_1=\sqrt{T/\mu}/(2L)`,'Uniform ideal string with two fixed ends.','m','Fundamental','Hz',([,t,m],x)=>Math.sqrt(1000*t/m)/(2*x)));
lab(music,'Standing waves in air columns',response([P('Tube length',.1,2,.01,.6,'m'),P('Mode number',1,8,1,1),select('Ends',['Open–open','Closed–open'])],String.raw`f_n=nc/(2L),\quad f_{n,\rm stopped}=(2n-1)c/(4L)`,'The end correction is omitted. Sound speed is fixed at 343 m/s.','m','Mode frequency','Hz',([,n,m],x)=>343*(m?(2*n-1)/4:n/2)/x));
lab(music,'Equal Temperament',response([P('MIDI note',36,96,1,69),P('Reference A',400,460,1,440,'Hz')],String.raw`f=f_A 2^{(n-69)/12}`,'The equal-tempered semitone is a constant frequency ratio.','MIDI','Frequency','Hz',([,a],x)=>pitch(x,a)));
lab(music,'Sabine reverberation estimate',response([P('Room volume',40,2000,1,200,'m³'),P('Equivalent absorption',5,400,1,50,'m²')],String.raw`T_{60}=0.161V/A`,'Sabine’s diffuse-field approximation estimates decay time.','m³','Reverberation time','s',([,a],v)=>sabine(v,a)));
lab(music,'Helmholtz resonator',response([P('Cavity volume',.1,5,.01,1,'L'),P('Neck radius',.5,3,.05,1.2,'cm'),P('Effective neck length',1,12,.1,4,'cm')],String.raw`f=(c/2\pi)\sqrt{A/(VL)}`,'A lumped air spring and neck mass describe the lowest resonance.','L','Resonance','Hz',([,r,l],v)=>343/tau*Math.sqrt(Math.PI*(r*.01)**2/(v*.001*l*.01))));
lab(music,'Microtonal equal divisions',response([P('Octave divisions',5,53,1,22),P('Tonic',100,500,1,240,'Hz')],String.raw`f_1=f_0\,2^{1/n}`,'The first step in an equal division of the octave. This mathematical tuning is distinct from a performance tradition.','divisions','First step frequency','Hz',([,f],n)=>f*2**(1/n)));
lab(music,'Comb filtering by delay',response([P('Frequency',0,2000,5,450,'Hz'),P('Delay',1,18,.1,4,'ms'),P('Delayed gain',0,1,.01,.7)],String.raw`|H|=\sqrt{1+a^2+2a\cos(\omega T)}`,'Comb magnitude from a direct signal plus one delayed copy.','Hz','Amplitude gain','',([,t,a],f)=>Math.sqrt(Math.max(0,1+a*a+2*a*Math.cos(tau*f*t*.001)))));
lab(music,'Doppler shift in audio',response([P('Approaching source speed',-80,80,1,25,'m/s'),P('Source frequency',110,880,1,440,'Hz')],String.raw`f_o=f_s\,c/(c-v_s)`,'Fixed listener and a source moving directly along the line of sight.','m/s','Received frequency','Hz',([,f],v)=>f*343/(343-v)));
lab(music,'Polyrhythm phase wheels',model([P('First divisions',1,12,1,3),P('Second divisions',1,12,1,4),P('Tempo',40,200,1,100,'bpm'),P('Relative rotation',0,360,1,0,'°')],String.raw`\theta_j=2\pi j/n+\phi`,'Counts subdivide the same cycle. Align the starting markers and compare coincidences.',([a,b,bpm,angle],time)=>{
 const points=(n:number,r:number,phase:number)=>Array.from({length:n},(_,i):[number,number]=>[r*Math.cos(i*tau/n+phase),r*Math.sin(i*tau/n+phase)]);
 const wheel=(r:number)=>L(points(65,r,0).concat([[r,0]]),violet,1);
 const at=tau*(time*bpm/60)%tau;
 return {lines:[wheel(.72),wheel(.52),L([[0,0],[.8*Math.cos(at),.8*Math.sin(at)]],gold)],dots:[...points(a,.72,0).map(p=>D(...p,7,cyan)),...points(b,.52,angle*rad).map(p=>D(...p,6,gold))],metrics:[M('Cycle duration',60/bpm,'s'),M('First divisions',a),M('Second divisions',b)],data:[S('Phase in degrees',60/bpm,t=>360*t*bpm/60)]};
}));
