import { apply,measure,probabilities,sample,zeroState,type Operation } from '../../numerical-engine/quantum';
export type Step=Operation|{gate:'Measure';target:number};
export type Config={qubits:number;steps:Step[]};
export function isMeasurement(step:Step):step is {gate:'Measure';target:number}{return step.gate==='Measure';}

export function execute(config:Config,key:number,count:number){
 let state=zeroState(config.qubits),x=key>>>0;
 const outcomes:number[]=[];
 for(let i=0;i<Math.min(config.steps.length,count);i++){
   const op=config.steps[i];
   if(isMeasurement(op)){x=(Math.imul(1664525,x)+1013904223)>>>0;const draw=measure(state,op.target,x/4294967296);state=draw.state;outcomes.push(draw.outcome);}
   else apply(state,op);
 }
 return {state,outcomes};
}

export function measurementHistogram(config:Config,cursor:number,shots:number,key:number){
 const histogram=Array.from({length:2**config.qubits},()=>0);
 for(let k=0;k<shots;k++){
   const state=execute(config,(key+Math.imul(k+1,2654435761))>>>0,cursor).state;
   const draw=sample(probabilities(state),1,key+Math.imul(k+1,1597334677));
   histogram[draw.indexOf(1)]++;
 }
 return histogram;
}
