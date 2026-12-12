import { circle,curve } from '../../geometry-engine';
import { D,L,M,P,S,cyan,gold,graph,model,pink,violet,white,type Model,type Point } from '../phase2/tools';
const models:Record<string,Model>={};
models['BIO-051']=model([P('Heart rate',45,150,1,72,'beats/min'),P('End-diastolic volume',70,160,1,120,'mL'),P('Ejection fraction',.25,.80,.01,.58)],
 'Q=\u005cmathrm{HR}\u005ctimes\u005cmathrm{SV},\u005cqquad\u005cmathrm{SV}=V_{ED}-V_{ES}',
 'Piecewise smooth ventricular volume waveform with adjustable heart rate and stroke volume. These are educational inputs; outputs are not clinical interpretations.',
 ([rate,filled,fraction],time)=>{
  const timePerBeat=60/rate,stroke=filled*fraction;
  const at=(t:number)=>filled-stroke*(1-Math.cos(2*Math.PI*t/timePerBeat))/2;
  const timeInCycle=time%timePerBeat;
  return graph(S('Ventricular volume (mL) vs time (s)',timePerBeat,at),[timeInCycle,at(timeInCycle)],[M('Ventricular volume',at(timeInCycle),'mL'),M('Stroke volume',stroke,'mL'),M('Model cardiac output',rate*stroke/1000,'L/min')]);
 });
models['BIO-052']=model([P('Cycle frequency',.25,3,.05,1,'Hz'),P('Pulmonary transit fraction',.12,.70,.01,.34)],
 '\u005ctext{Right heart}\u005cto\u005ctext{lungs}\u005cto\u005ctext{left heart}\u005cto\u005ctext{body}',
 'Two connected circulation loops. Colors indicate oxygenation qualitatively. Marker speed and transit fraction are illustrative, not physiological flow measurements.',
 ([speed,division],time)=>{
  const loop=(u:number,s:number):Point=>[s*.43*(1-Math.cos(u*2*Math.PI)),.39*Math.sin(u*2*Math.PI)];
  const phase=time*speed%1,first=phase<division,p=first?loop(phase/division,-1):loop((phase-division)/(1-division),1);
  return {lines:[L(curve(100,u=>loop(u,-1)),cyan,3),L(curve(100,u=>loop(u,1)),pink,3)],dots:[D(...p,8,gold),D(0,0,9,white,'Heart'),D(-.72,.22,3,cyan,'Lungs'),D(.72,.22,3,pink,'Body')],metrics:[['Marker region',first?'Pulmonary loop':'Systemic loop'],M('Illustrative transit fraction',division)]};
 });
models['BIO-054']=model([P('Breathing rate',6,32,1,15,'breaths/min'),P('Tidal volume',.1,1,.01,.48,'L'),P('Resting volume',.8,3,.05,2.0,'L')],
 '\u005cdot V_E=f V_T',
 'Illustrative symmetric breathing waveform. Minute ventilation is respiratory rate times tidal volume; the model does not account for dead space.',
 ([rate,tidal,rest],time)=>{
   const period=60/rate,at=(t:number)=>rest+tidal*(1-Math.cos(2*Math.PI*t/period))/2,x=time%period;
   return graph(S('Lung volume (L) vs time (s)',period,at),[x,at(x)],[M('Model lung volume',at(x),'L'),M('Minute ventilation',tidal*rate,'L/min')]);
 });
models['BIO-055']=model([P('Blood-side initial gas level',0,.9,.01,.22),P('Alveolar gas level',.1,1,.01,.78),P('Effective transfer coefficient',.05,2,.05,.48)],
 'C_b(t)=C_a+(C_{b0}-C_a)e^{-kt}',
 'A normalized single-compartment diffusion analogy. Alveolar level is held fixed; gas gradients drive equilibration. Hemoglobin binding and ventilation–perfusion variation are omitted.',
 ([initial,alveolar,k],time)=>{
  const at=(x:number)=>alveolar+(initial-alveolar)*Math.exp(-k*x),x=time%8;
  return graph(S('Normalized blood-side gas level',8,at),[x,at(x)],[M('Blood-side gas level',at(x)),M('Current gradient',alveolar-at(x)),M('Normalized transfer',k*(alveolar-at(x)))]);
 });
models['BIO-057']=model([P('Capillary pressure',25,65,1,48,'mmHg'),P('Capsular back pressure',6,22,1,13,'mmHg'),P('Oncotic pressure',12,32,1,23,'mmHg'),P('Illustrative filtration coefficient',.5,7,.1,4,'mL/(min·mmHg)')],
 'J=K_f(P_c-P_b-\u005cpi_c)',
 'A simplified driving-force model. Capsular oncotic pressure and variation along the capillary are omitted. Inputs are illustrative.',
 ([cap,back,oncotic,k])=>{
  const at=(x:number)=>k*(x-back-oncotic);
  return graph(S('Net idealized filtration vs capillary pressure',65,at,25),[cap,at(cap)],[M('Net pressure',cap-back-oncotic,'mmHg'),M('Signed idealized flow',at(cap),'mL/min')]);
 });
models['BIO-059']=model([P('Rise constant',.1,1,.05,.25,'normalized time'),P('Decay constant',1.1,5,.1,2.4,'normalized time'),P('Response scale',.1,1,.05,.7)],
 'y(t)=A(e^{-t/\u005ctau_d}-e^{-t/\u005ctau_r})',
 'A phenomenological postsynaptic response to one isolated event. The parameters are normalized and do not characterize a real synapse.',
 ([rise,decay,a],t)=>{const at=(x:number)=>a*(Math.exp(-x/decay)-Math.exp(-x/rise));return graph(S('Normalized postsynaptic response',10,at),[t%10,at(t%10)],[M('Current response',at(t%10)),M('Decay constant',decay)]);});
models['BIO-060']=model([P('Activation',0,1,.01,.7),P('Optimal fiber length',.6,1.4,.02,1),P('Active profile width',.1,.55,.01,.25)],
 'F/F_0=Ae^{-(L-L_0)^2/(2\u005csigma^2)}',
 'Normalized active length–tension profile. The Gaussian is a teaching approximation of filament overlap; passive tension and fatigue are outside the model.',
 ([a,optimal,width],t)=>{
  const length=.6+.8*(1+Math.sin(t))/2,at=(x:number)=>a*Math.exp(-((x-optimal)**2)/(2*width*width));
  const frame=graph(S('Normalized active force vs fiber length',1.6,at,.4),[length,at(length)],[M('Normalized length',length),M('Normalized active force',at(length))]);
  frame.lines.push(L(circle(-.62,.61,.045),violet,2));
  return frame;
 });
export const physiology=models;
