import {builders,experiments,studioUrl} from './index';

type Bridge={a:string;b:string;concept:string;inputs?:readonly (readonly [number,number])[]};
const bridges:Bridge[]=[
 {a:'13.2',b:'builder.cosmic-motion-lab',concept:'Orbital trails and reference frames',inputs:[[1,4]]},
 {a:'6.3',b:'12.1',concept:'Astronomical observations and reference frames'},
 {a:'PHY-003',b:'3.1',concept:'Comparing linear and rotational speed'},
 {a:'builder.four-finger-radial-cam-gripper',b:'builder.chess-gantry-and-gripper',concept:'Radial followers and gantry pickup'},
 {a:'4.2',b:'9.2',concept:'Comparing flow around an obstacle and idealized rotating wind'},
 {a:'builder.interactive-ocean-simulator',b:'builder.weather-sandbox',concept:'Air and sea scenarios'},
 {a:'2.2',b:'14.1',concept:'Molecular and cellular structure'},
 {a:'CHEM-031',b:'15.1',concept:'Orbital shape and quantum state'},
 {a:'19.2',b:'3.13',concept:'Elastic displacement in beams and bars'},
 {a:'19.30',b:'OPT-001',concept:'Incident angles in daylight and reflection'},
 {a:'10.4',b:'13.3',concept:'Harmonic series and Fourier decomposition'},
 {a:'10.1',b:'1.1',concept:'Oscillation and waveform frequency'},
 {a:'11.1',b:'OPT-001',concept:'Visual angle and ray geometry'},
 {a:'17.21',b:'16.2',concept:'Learned policies and grid path planning'},
 {a:'builder.dynamic-earth-simulator',b:'builder.create-your-own-ecosystem',concept:'Geological and ecological timescales'},
 {a:'4.2',b:'builder.virtual-wind-tunnel',concept:'Velocity around a cylinder',inputs:[[1,1]]}
];
const byId=new Map([...experiments,...builders].map(entry=>[entry.id,entry]));
export function relatedBridges(id:string){
 return bridges.flatMap(bridge=>{
  const forward=bridge.a===id;
  if(!forward&&bridge.b!==id)return [];
  const target=byId.get(forward?bridge.b:bridge.a);
  if(!target||target.status==='Upcoming')return [];
  return [{target,concept:bridge.concept,inputs:bridge.inputs?.map(([a,b])=>forward?[a,b] as const:[b,a] as const)}];
 });
}
export function bridgedUrl(target:typeof experiments[number],pairs:readonly (readonly [number,number])[]|undefined,values?:number[]){
 const inputs=pairs?.flatMap(([source,destination])=>Number.isFinite(values?.[source])?[[destination,values![source]]]:[])??[];
 const query=inputs.length?'?configuration='+encodeURIComponent(JSON.stringify({version:1,experiment:target.id,inputs})):'';
 return studioUrl(target.studioId,'/experiment/'+target.slug+query);
}
export function parseBridge(raw:string|null,id:string):[number,number][]{
 if(!raw||raw.length>1400)return [];
 try{
  const data=JSON.parse(raw);
  if(data?.version!==1||data.experiment!==id||!Array.isArray(data.inputs)||data.inputs.length>24)return [];
  if(!data.inputs.every((p:unknown)=>Array.isArray(p)&&p.length===2&&Number.isInteger(p[0])&&p[0]>=0&&p[0]<24&&Number.isFinite(p[1])))return [];
  return data.inputs;
 }catch{return [];}
}
