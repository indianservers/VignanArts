import {D,L,cyan,gold,white,type Model,type Point} from './tools';

const section=(points:Point[],fill:string,edge:string)=>({...L([...points,points[0]],edge,1.2),fill});
const sample=(n:number,project:(u:number)=>Point)=>Array.from({length:n+1},(_,i)=>project(i/n));
const frac=(x:number)=>x-Math.floor(x);

/** Preserve the original quantitative response series and give it a process view. */
export function earthProcess(model:Model, kind:'waves'|'groundwater'|'settling'|'moment'):Model{
 return {...model,frame:(values,time,interaction)=>{
  const original=model.frame(values,time,interaction);
  switch(kind){
   case 'waves': {
    const [distance,p,s]=values, station=-.74+1.47*distance/750;
    const elapsed=Math.min(300,time*25+8), offset=(speed:number)=>Math.min(1.46,1.47*speed*elapsed/750);
    const layers=['#9b745d','#765347','#55434b','#3a3c51'].map((color,i)=>{
     const y=.27-i*.21;
     const edge=sample(70,t=>[-.86+1.72*t,y+.018*Math.sin(t*19+i)+.02*Math.sin(t*8)]);
     const bottom=edge.map(([x,z]):Point=>[x,z-.23]).reverse();
     return section([...edge,...bottom],color,'#b68e71');
    });
    const ray=(radius:number)=>sample(64,u=>[-.74+radius*Math.cos(u*Math.PI/2),.14-radius*.53*Math.sin(u*Math.PI/2)]);
    const events=[p,s].map((speed,i)=>{
     const hit=distance/speed, cursor=-.77+1.54*hit/300;
     return D(cursor,-.65,5,i===0?gold:cyan,i===0?'P arrival':'S arrival');
    });
    return {...original,lines:[...layers,L(ray(offset(p)),gold,2.4),L(ray(offset(s)),cyan,2.4),
     L([[-.74,.14],[station,.14]],white,1),L([[-.77,-.65],[.77,-.65]],white,1)],
     dots:[D(-.74,.14,5,'#ff967d','Source'),D(station,.32,5,white,'Receiver'),
      D(-.75,.68,2,gold,'Compressional front'),D(.04,.68,2,cyan,'Shear front'),...events]};
   }
   case 'groundwater': {
    const [gradient,conductivity]=values, flow=gradient*conductivity;
    const head=(x:number)=>.42-(.10+gradient*1.6)*(x+.75);
    const upper=sample(90,u=>{
     const x=-.85+1.7*u;
     return [x,.53+.044*Math.sin(x*10)+.022*Math.cos(x*26)];
    });
    const lower=sample(90,u=>{
     const x=-.85+1.7*u;
     return [x,-.51+.052*Math.cos(x*7)];
    });
    const water=sample(90,u=>{const x=-.85+1.7*u;return [x,head(x)];});
    const streams=Array.from({length:8},(_,i)=>sample(65,u=>[-.84+1.68*u,head(-.84+1.68*u)-.10-i*.066+.02*Math.sin(u*13+i)]));
    const tracers=Array.from({length:40},(_,i)=>{
     const u=frac(i*.613+time*Math.min(.24,flow*.11)), index=i%streams.length;
     return D(...streams[index][Math.round(u*65)],i%5===0?3:1.8,cyan);
    });
    return {...original,lines:[section([...upper,...lower.slice().reverse()],'#88684d','#ad9774'),
     section([...water,...lower.slice().reverse()],'#285c76','#58b2cb'),
     section([...lower,[.85,-.72],[-.85,-.72]],'#4e3f48','#9e795f'),
     ...streams.map(path=>L(path,'#96e4f66e',1.1)),
     ...[-.68,.65].flatMap(x=>[L([[x-.025,.68],[x-.025,-.29]],white,2),L([[x+.025,.68],[x+.025,-.29]],white,2),
      L([[x,head(x)],[x,-.28]],cyan,4)])],
     dots:[...tracers,D(-.66,.74,2,white,'Upgradient head'),D(.53,.65,2,white,'Downgradient head'),D(-.64,-.62,2,gold,'Low-permeability bed')]};
   }
   case 'settling': {
    const [radius,density]=values, velocity=2*(radius*1e-6)**2*(density-1000)*9.80665/.009;
    const cross:Point[]=[[-.57,.49],[.56,.49],[.56,-.6],[-.57,-.6]];
    const grains=Array.from({length:50},(_,i)=>{
     const x=-.52+1.02*frac(i*.618), depth=frac(i*.383+time*velocity*75);
     return D(x,.44-depth*1.02,1.2+radius*.068,i%3?'#c59d6c':'#f5d8a6');
    });
    const layers=Array.from({length:5},(_,i)=>L(sample(56,u=>[-.57+1.13*u,-.59+i*.011+.008*Math.sin(u*27+i)]),'#865f51',2.7));
    return {...original,lines:[section(cross,'#214b66','#8fd0e8'),...layers],
     dots:[...grains,D(-.56,.62,2,cyan,'Settling column'),D(-.52,-.68,2,gold,'Sediment bed')]};
   }
   default: {
    const [magnitude]=values, amplitude=(magnitude-1)/8;
    const fault=(x:number)=>.07*Math.sin(x*11)+.023*Math.sin(x*30);
    const edge=sample(128,u=>[-.85+1.7*u,fault(-.85+1.7*u)]);
    const left=section([...edge,[.85,.56],[-.85,.56]],'#9c7358','#d6a77b');
    const right=section([...edge,[.85,-.37],[-.85,-.37]],'#5f494d','#b08573');
    const pulses=sample(240,u=>[-.84+1.68*u,-.62+(.02+.15*amplitude)*Math.exp(-8*Math.abs(u-.45))*Math.sin(u*102-time*1.4)]);
    const strain=(sign:number)=>Array.from({length:6},(_,i)=>L(sample(80,u=>{
     const x=-.82+1.64*u;
     return [x,fault(x)+sign*(.05+i*.048)+.018*sign*amplitude*Math.sin(x*17+2*i)];
    }),sign>0?'#eac5a05c':'#bf93735c',1.2));
    return {...original,lines:[left,right,...strain(1),...strain(-1),L(edge,'#ffae70',2),L(pulses,cyan,2)],
     dots:[D(-.7,.66,2,gold,'Fault source illustration'),D(-.68,-.76,2,cyan,'Qualitative seismic trace')]};
   }
  }
 }};
}
