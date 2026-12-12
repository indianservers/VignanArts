import {useRef,useState} from 'react';
import {Canvas,stroke} from '../../canvas-engine';
import './late.css';

export default function Perception(){
 const [trial,setTrial]=useState<number|null>(null),[result,setResult]=useState<{ms:number;correct:boolean;offset:number}|null>(null);
 const started=useRef(0);
 function answer(choice:number){
  if(trial===null)return;
  setResult({ms:Math.round(performance.now()-started.current),correct:choice===Math.sign(trial),offset:trial});
  setTrial(null);
 }
 return <section className="panel late-lab"><h2>Which line appears longer?</h2>
  <p>Run a static line-length trial. Your answer and elapsed time describe this interaction on this device.</p>
  <Canvas className="late-visual" label="Line length perception stimulus" running={false} paint={(ctx,w,h)=>{
   ctx.fillStyle='#120c2d';ctx.fillRect(0,0,w,h);const value=trial??result?.offset;
   if(value===undefined)return;
   [0,value].forEach((offset,index)=>{
    const y=(index?.68:.32)*h,size=.25*w+offset*.005*w;
    const a=(w-size)*.5,b=a+size;
    stroke(ctx,[[a,y],[b,y]],'#faf1ff',2.5);
    for(const [x,i] of [[a,-1],[b,1]]){const shift=i*(index?1:-1)*Math.min(25,w*.06);stroke(ctx,[[x+shift,y-15],[x,y],[x+shift,y+15]],'#dd8aff',2.5);}
    if(trial===null){ctx.fillStyle='#ffd77b';ctx.font='14px sans-serif';ctx.fillText((50+offset)+' relative units',a,y+25);}
   });
  }}/>
  <div className="action-row">{trial===null?<button onClick={()=>{setResult(null);setTrial([-14,-8,0,8,14][crypto.getRandomValues(new Uint32Array(1))[0]%5]);started.current=performance.now();}}>Start trial</button>:<><button onClick={()=>answer(-1)}>Top is longer</button><button onClick={()=>answer(0)}>Equal</button><button onClick={()=>answer(1)}>Bottom is longer</button><button onClick={()=>setTrial(null)}>Cancel trial</button></>}<button onClick={()=>{setTrial(null);setResult(null);}}>Reset</button></div>
  <p role="status">{result&&(result.correct?'Your answer matched the physical lengths. ':'Your answer differed from the physical lengths. ')+result.ms+' ms from trial start to response.'}</p>
 </section>;
}
