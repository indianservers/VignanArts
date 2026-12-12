import { circle,curve } from '../../geometry-engine';
import { apply,circuit,fourier,matrix,measure,probabilities,reduced,sample,single,tensor,type Gate,type Operation } from '../../numerical-engine/quantum';
import { D,L,M,P,S,cyan,gold,graph,model,pink,rad,violet,white,type Frame,type Model,type Point } from '../phase2/tools';
const theta=P('Polar angle',0,180,1,72,'°');
const phi=P('Relative phase',0,360,1,43,'°');
const angle=P('Rotation angle',0,360,1,90,'°');
const shots=P('Shots',16,2048,16,256);
const seed=P('Sampling seed',1,100,1,7);
const polar='|\\psi\\rangle=\\cos(\\theta/2)|0\\rangle+e^{i\\phi}\\sin(\\theta/2)|1\\rangle';
const gates:Gate[]=['I','X','Y','Z','H','S','T','Rx','Ry','Rz'];

export function stateFrame(state:Float64Array,reference?:Float64Array):Frame{
  const p=probabilities(state),count=p.length;
  const bars=p.map((v,i)=>{const x=-.86+(i+.5)*1.72/count;return L([[x,-.62],[x,-.62+1.30*v]],i%2?pink:cyan,Math.min(22,140/count));});
  const names=p.map((_,i)=>i.toString(2).padStart(Math.log2(count),'0'));
  const dots=names.map((name,i)=>D(-.86+(i+.5)*1.72/count,-.75,1,white,'|'+name+'⟩'));
  const {purity,bloch}=reduced(state,0);
  if(reference)bars.push(...probabilities(reference).map((v,i)=>{
    const x=-.89+(i+.5)*1.72/count;return L([[x,-.62],[x,-.62+1.30*v]],violet,3);
  }));
  return {lines:[L([[-.94,-.62],[.94,-.62]],white,1),...bars],dots,metrics:[
    M('Total probability',p.reduce((a,b)=>a+b,0)),M('Wire 0 purity',purity),M('Wire 0 ⟨X⟩',bloch[0]),M('Wire 0 ⟨Y⟩',bloch[1]),M('Wire 0 ⟨Z⟩',bloch[2]),
    ...p.map((v,i)=>M('P('+names[i]+')',v)),...p.map((_,i):[string,string]=>['Amplitude '+names[i],state[2*i].toFixed(4)+' '+(state[2*i+1]<0?'−':'+')+' '+Math.abs(state[2*i+1]).toFixed(4)+'i'])
  ],data:[{label:'Measurement probability by basis index',points:p.map((v,i)=>[i,v])}]};
}
function blochFrame(state:Float64Array,previous?:Float64Array):Frame{
 const frame=stateFrame(state),at=(q:Float64Array):Point=>{const [x,y,z]=reduced(q,0).bloch;return [.65*(.87*x+.44*y),.65*(z-.16*y)];};
 const endpoint=at(state);
 return {...frame,lines:[L(circle(0,0,.7),cyan,2),L(curve(110,u=>[.7*Math.cos(u*2*Math.PI),.22*Math.sin(u*2*Math.PI)]),violet),L([[0,-.83],[0,.83]],white,1),L([[0,0],endpoint],pink,3),...(previous?[L([[0,0],at(previous)],gold,2)]:[])],dots:[D(...endpoint,8,pink),D(0,.83,2,white,'Z')]};
}
const quantum:Record<string,Model>={};
function assign(i:number,m:Model){quantum['QTM-'+String(i).padStart(3,'0')]=m;}
for(let i=2;i<=10;i++){
 const names=['Classical bit comparison','Represent a normalized state','Amplitude to probability','Normalize a complex state','Superposition of basis states','Relative phase changes interference','Global phase leaves predictions invariant','Sample a projective measurement','Change the measurement basis'];
 const parameters=i===2?[theta,P('Classical bit',0,1,1,0)]:i===5?[P('First real amplitude',.1,3,.05,1),P('Second imaginary amplitude',.1,3,.05,.7)]:i===9?[theta,phi,shots,seed]:i===10?[theta,phi,P('Basis rotation',0,180,1,45,'°')]:[theta,phi];
 assign(i,model(parameters,polar,names[i-2]+'. Probabilities come from squared complex magnitudes. Wire 0 is the least-significant basis bit.',([a,b,c,d])=>{
   const state=i===5?Float64Array.from([a/Math.hypot(a,b),0,0,b/Math.hypot(a,b)]):single(a*rad,(i===2?0:b)*rad);
   if(i===9){
     const frame=stateFrame(state),p=probabilities(state),counts=sample(p,c,d),collapsed=measure(state,0,((Math.imul(1664525,d)+1013904223)>>>0)/4294967296);
     frame.metrics.push(M('Measured zero',counts[0]),M('Measured one',counts[1]),M('Example collapsed result',collapsed.outcome));return frame;
   }
   if(i===2)return stateFrame(state,single(b*Math.PI,0));
   if(i===7){const output=apply(state.slice(),{gate:'H',target:0});return stateFrame(output,state);}
   if(i===8){
     const reference=single(a*rad,0);
     const output=reference.slice();
     for(let j=0;j<output.length;j+=2){const r=output[j];output[j]=r*Math.cos(b*rad);output[j+1]=r*Math.sin(b*rad);}
     return stateFrame(output,reference);
   }
   if(i===10)return stateFrame(apply(state.slice(),{gate:'Ry',target:0,angle:-c*rad}),state);
   return blochFrame(state);
 }));
}
for(let i=12;i<=20;i++){
 const gate=gates[i-11],rotation=i>=18;
 assign(i,model(rotation?[theta,phi,angle]:[theta,phi],'|\\psi_{out}\\rangle=U|\\psi_{in}\\rangle',
 `The ${gate} matrix acts on the normalized complex input. Gold marks the input projection; pink marks the resulting state.`,
 ([a,b,c=0])=>{
   const input=single(a*rad,b*rad),state=apply(input.slice(),{gate,target:0,angle:c*rad});
   const frame=blochFrame(state,input);
   frame.metrics.push(['Gate matrix',matrix(gate,c*rad).map(([r,j])=>`${r.toFixed(3)} + ${j.toFixed(3)}i`).join(' · ')]);
   return frame;
 }));
}
for(let i=21;i<=30;i++){
 const settings=i===28?[phi,shots,seed]:i===26?[P('Basis input',0,7,1,3)]:i===30?[P('Analyzer angle',0,90,1,45,'°'),shots,seed]:[theta,phi];
 assign(i,model(settings,i===30?'S=E(a,b)+E(a,b\u005cprime)+E(a\u005cprime,b)-E(a\u005cprime,b\u005cprime)':'P(k)=|\\langle k|\\psi\\rangle|^2',
 'An ideal state-vector model. Correlations use joint probabilities and reduced states. Entanglement does not transmit usable information between observers.',
 ([a,b,c])=>{
   if(i===26)return stateFrame(circuit(3,[{gate:'X',target:2,controls:[0,1]}],a));
   if(i===30){
     const calc=(y:number,z:number)=>-Math.cos((y-z)*rad);
     const values=[calc(0,a),calc(0,-a),calc(90,a),calc(90,-a)];
     const estimates=values.map((v,k)=>{const obs=sample([(1+v)/2,(1-v)/2],b,c+k);return (obs[0]-obs[1])/b;});
     const chsh=(q:number[])=>q[0]+q[1]+q[2]-q[3];
     return {lines:values.map((v,k)=>L([[-.64+k*.43,0],[-.64+k*.43,v*.68]],cyan,17)),dots:[],metrics:[M('Exact |S|',Math.abs(chsh(values))),M('Sampled |S|',Math.abs(chsh(estimates))),M('Classical bound',2)],data:[{label:'Exact and sampled correlations',points:values.map((v,k)=>[k,v])}]};
   }
   const input=i>=27?circuit(2,[{gate:'H',target:0},{gate:'X',target:1,controls:[0]},{gate:'Rz',target:0,angle:(i===28?a:b)*rad}]):tensor(single(a*rad,b*rad),i===21?single(0,0):single(a*rad/2,0));
   const state=input.slice();
   if(i===23)apply(state,{gate:'X',target:1,controls:[0]});
   if(i===24)apply(state,{gate:'Z',target:1,controls:[0]});
   if(i===25)apply(state,{gate:'SWAP',target:0,controls:[1]});
   const frame=stateFrame(state,i===29?tensor(single(Math.PI/2,0),single(Math.PI/2,0)):input);
   if(i===28){const counts=sample(probabilities(state),b,c);counts.forEach((n,k)=>frame.metrics.push(M('Sample count '+k,n)));}
   return frame;
 }));
}
const length=P('Well length',1,8,.05,4,'normalized units');
const level=P('Eigenstate',1,6,1,2);
const coefficient=P('State mixing angle',0,90,1,35,'°');
for(const i of [31,32,33,34,35,36,37,38,39,40]){
 assign(i,model(i===36?[P('Incident energy',.05,1,.01,.35),P('Barrier width',.1,3,.05,.8),P('Barrier height',1.1,4,.05,2)]:i===37?[P('Slit spacing',1,10,.1,4),P('Wavelength',.1,2,.05,.6),P('Screen distance',2,20,.1,8)]:i===35||i===38?[P('Initial width',.2,2,.05,.6),P('Mean momentum',-3,3,.05,1.1)]:i===34?[P('Oscillator frequency',.4,2,.05,1),P('Eigenstate',0,2,1,1)]:[length,level,...(i===40||i===31?[coefficient]:[])],
 i===36?'T=[1+V_0^2\\sinh^2(\\kappa a)/(4E(V_0-E))]^{-1}':i===37?'I=\\cos^2(\\pi d\\sin\\theta/\\lambda)':i===35||i===38?'\\sigma_x(t)=\\sqrt{\\sigma_0^2+t^2/(4\\sigma_0^2)}':i===34?'E_n=(n+1/2)\\omega':'E_n=n^2\\pi^2/(2L^2)',
 'Ideal one-dimensional models use dimensionless units with mass and reduced Planck constant equal to one. The wave and probability density are distinct. The display is not a particle trajectory.',
 ([a,b,c=0],t)=>{
   if(i===36){
     const at=(w:number)=>1/(1+c*c*Math.sinh(Math.sqrt(2*(c-a))*w)**2/(4*a*(c-a)));
     return graph(S('Barrier transmission vs width',3,at),[b,at(b)],[M('Transmission probability',at(b)),M('Reflection probability',1-at(b))]);
   }
   if(i===37){
     const at=(x:number)=>Math.cos(Math.PI*a*x/(b*Math.hypot(x,c)))**2;
     return graph(S('Relative screen intensity',5,at,-5),[0,1],[M('Paraxial fringe separation',b*c/a)]);
   }
   if(i===35||i===38){
     const clock=i===38?0:t%4,width=Math.hypot(a,clock/(2*a)),center=b*clock;
     const at=(x:number)=>Math.exp(-(((x-center)/width)**2)/2)/(width*Math.sqrt(2*Math.PI));
     return graph(S('Probability density',center+5*width,at,center-5*width),[center,at(center)],[M('Position uncertainty',width),M('Momentum uncertainty',1/(2*a)),M('Uncertainty product',width/(2*a))]);
   }
   const oscillator=i===34,lo=oscillator?-7/Math.sqrt(a):0,hi=oscillator?-lo:a;
   const energy=(n:number)=>oscillator?(n+.5)*a:n*n*Math.PI**2/(2*a*a);
   const wave=(x:number,n:number)=>{
     if(!oscillator)return Math.sqrt(2/a)*Math.sin(n*Math.PI*x/a);
     const z=x*Math.sqrt(a),base=(a/Math.PI)**.25*Math.exp(-z*z/2);
     return base*(n===0?1:n===1?Math.sqrt(2)*z:(2*z*z-1)/Math.sqrt(2));
   };
   const at=(x:number):Point=>{
     const first=wave(x,b)*Math.cos(c*rad),second=wave(x,b+1)*Math.sin(c*rad);
     return [first*Math.cos(energy(b)*t)+second*Math.cos(energy(b+1)*t),-first*Math.sin(energy(b)*t)-second*Math.sin(energy(b+1)*t)];
   };
   const density=(x:number)=>{const [r,j]=at(x);return r*r+j*j;};
   const frame=graph(S('Probability density',hi,density,lo),[(lo+hi)/2,density((lo+hi)/2)],[M('First eigenenergy',energy(b)),M('Second eigenenergy',energy(b+1)),M('Integrated probability',curve(360,u=>[u,density(lo+(hi-lo)*(u+.5/360))]).slice(0,-1).reduce((s,[,d])=>s+d*(hi-lo)/360,0))]);
   frame.data?.push(S('Real component',hi,x=>at(x)[0],lo),S('Imaginary component',hi,x=>at(x)[1],lo));
   return frame;
 }));
}

export const hadamard=(target:number):Operation=>({gate:'H',target});
export function algorithm(code:number,marked:number){
 const x=(target:number):Operation=>({gate:'X',target}),cx=(control:number,target:number):Operation=>({gate:'X',target,controls:[control]});
 if(code===42)return {n:1,ops:[hadamard(0),{gate:'Rz',target:0,angle:marked*Math.PI/3} as Operation,hadamard(0)]};
 if(code===44)return {n:2,ops:[hadamard(0),cx(0,1),...(marked&1?[x(0)]:[]),...(marked&2?[{gate:'Z',target:0} as Operation]:[]),cx(0,1),hadamard(0)]};
 if(code===45||code===46||code===47){
   const inputs=code===45?1:3,mask=marked%(2**inputs),ops=[x(inputs),...Array.from({length:inputs+1},(_,j)=>hadamard(j))];
   for(let j=0;j<inputs;j++)if(mask&(1<<j))ops.push(cx(j,inputs));
   ops.push(...Array.from({length:inputs},(_,j)=>hadamard(j)));
   return {n:inputs+1,ops};
 }
 if(code===48){
   const flips=[0,1].filter(j=>!(marked&(1<<j))).map(x);
   const cz:Operation={gate:'Z',target:1,controls:[0]};
   return {n:2,ops:[hadamard(0),hadamard(1),...flips,cz,...flips,hadamard(0),hadamard(1),x(0),x(1),cz,x(0),x(1),hadamard(0),hadamard(1)]};
 }
 return {n:3,ops:fourier(3)};
}
for(const i of [42,44,45,46,47,48,49]){
 assign(i,model([P(i===49?'Input basis index':i===45||i===46||i===47?'Linear oracle mask':i===48?'Marked index':'Encoding control',0,i===46||i===47||i===49?7:i===45?1:3,1,1)],
 'P(k)=|\\langle k|U|\\psi_0\\rangle|^2',
 i===44?'A Bell pair encodes two classical bits by a local Pauli operation. The receiver decodes after physically obtaining the second wire.':i===46?'The oracle is restricted to linear Boolean functions. The all-zero mask is constant; any other allowed mask is balanced.':'Gates execute on complex amplitudes in circuit order. Playback reveals the intermediate state at each gate.',
 ([index],t)=>{
  const {n,ops}=algorithm(i,index),count=Math.min(ops.length,Math.floor(t*5)+1);
  const final=circuit(n,ops,i===49?index:0);
  const frame=stateFrame(circuit(n,ops.slice(0,count),i===49?index:0),final);
  frame.metrics.push(M('Operations applied',count),M('Total operations',ops.length));
  return frame;
 }));
}
assign(43,model([theta,phi,seed],polar,'Teleportation requires a shared Bell pair, two projective measurements, and transmission of the two classical bits before correction. The output is a quantum state, not matter or instantaneous communication.',([a,b,key],time)=>{
 const input=single(a*rad,b*rad),start=tensor(circuit(2,[hadamard(0),{gate:'X',target:1,controls:[0]}]),input);
 const state=start.slice();
 apply(state,{gate:'X',target:1,controls:[0]});apply(state,hadamard(0));
 const first=measure(state,0,(key%11)/11),second=measure(first.state,1,(key%7)/7);
 const output=second.state;
 if(time>1&&second.outcome)apply(output,{gate:'X',target:2});
 if(time>1&&first.outcome)apply(output,{gate:'Z',target:2});
 const actual=reduced(output,2),frame=stateFrame(output);
 frame.metrics.push(M('Classical bit 0',first.outcome),M('Classical bit 1',second.outcome),M('Receiver P(0)',actual.a),M('Receiver P(1)',actual.b),['Correction',time>1?'Both classical bits received':'Awaiting classical bits']);
 return frame;
}));
export { quantum };

assign(50,model([{...P('Base modulo 15',0,1,1,0),choices:['2','4']},seed],
 'f(x)=a^x\\bmod 15',
 'Compiled example for N=15. Eight phase inputs and a four-bit work register support the reversible modular map. An inverse three-qubit Fourier circuit precedes sampling. Classical post-processing can reject an uninformative sample.',
 ([choice,key])=>{
  const a=choice?4:2,state=circuit(7,[hadamard(0),hadamard(1),hadamard(2)],8),entangled=state.slice();entangled.fill(0);
  for(let x=0;x<8;x++){
    let work=1;for(let j=0;j<x;j++)work=work*a%15;
    entangled[(x+8*work)*2]=state[(x+8)*2];
  }
  for(const op of fourier(3).reverse())apply(entangled,{...op,angle:-(op.angle??0)});
  const phase=[0,0,0,0,0,0,0,0];probabilities(entangled).forEach((p,i)=>{phase[i%8]+=p;});
  const observed=sample(phase,1,Math.imul(key,2654435761)).indexOf(1);
  const gcd=(x:number,y:number):number=>y?gcd(y,x%y):x;
  const candidate=observed?8/gcd(observed,8):0;
  const valid=candidate>=2&&candidate%2===0&&a**candidate%15===1;
  const factors=valid?[gcd(a**(candidate/2)-1,15),gcd(a**(candidate/2)+1,15)].filter(f=>f>1&&f<15):[];
  return {lines:phase.map((p,i)=>L([[-.78+.22*i,-.55],[-.78+.22*i,-.55+2.2*p]],cyan,10)),dots:phase.map((_,i)=>D(-.78+.22*i,-.67,2,i===observed?gold:white,String(i))),metrics:[M('Measured phase register',observed),M('Candidate period',candidate),['Classical post-processing',factors.length?factors.join(' × '):'Inconclusive sample']],data:[{label:'Phase register probabilities',points:phase.map((p,i)=>[i,p])}]};
 }));
