import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { ArrowDownToLine, Bookmark, Maximize, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { Canvas, orb, stroke } from '../canvas-engine';
import { Equation } from '../equation-engine';
import { Chart } from '../chart-engine';
import { download, downloadCanvas, downloadText, escapeXml, exportName } from '../export-engine';
import { projects, readLocal, writeLocal } from '../local-storage';
import { listen,playPreview } from '../audio-engine';
import { models, type Frame, type Model, type Parameter, type ViewHandle } from './models';
import { experiments, studioUrl, type Experiment } from '../experiment-registry';
import { bridgedUrl,parseBridge,relatedBridges } from '../experiment-registry/bridges';
import { transferValues } from './release-config';
import { loadPhase2 } from './phase2/load';
import { loadPhase3 } from './phase3/load';
import { loadCombined } from './combined/load';
import { loadLate } from './late/load';
import { Phase2Learning } from './phase2/learning';
import type { Point } from '../geometry-engine';
import Periodic from './periodic';
import { drawEarthSection, drawEarthInterior, shadeEarthSurface, inspectEarthSection } from './earth-section';

const cosmicSelection = new Set(['6.60','6.66']);
const interactive = new Set(['4.1','5.1','6.2','8.2','12.2','16.1','16.2','PHY-042','PHY-052','PHY-053','PHY-054','PHY-055','OPT-001','OPT-002','OPT-003','OPT-004','OPT-010','OPT-012','OPT-013','OPT-014','OPT-015','OPT-016','OPT-021','OPT-022','OPT-023','OPT-024','OPT-025','OPT-026','OPT-027','OPT-028','OPT-029','OPT-030','REL-012','REL-013','REL-014','REL-015','REL-016','REL-017','REL-018','REL-039','REL-040']);
const threeModels=new Set(['2.2','6.1','6.7','6.8','6.58','6.77','6.50','6.71','6.75','6.78','6.80','7.1','7.9','7.18','7.25','7.58','7.59','8.54','8.60','9.25','9.51','9.55','10.6','10.27','10.39','10.45','10.75','11.2','11.5','11.9','11.21','11.25','11.29','11.33','11.49','11.54','11.57','11.69','11.81','11.89','11.93','11.97','14.1','14.2','15.1','16.28','16.38','16.44','16.45','16.46','16.52','16.56','16.64','16.70','16.77','17.58','18.4','18.8','18.9','18.26','18.29','18.34','18.52','18.54','19.1','19.5','19.6','19.8','19.10','19.21','19.22','19.28','19.34','19.39','19.41','19.45','19.46','19.52','19.56','19.58','cross.6','cross.9','cross.11','cross.13','PHY-024','PHY-028','OPT-021','OPT-022','REL-035','REL-036','REL-049','BIO-CELL','BIO-002','BIO-003','CHEM-ORBITAL','CHEM-031','CHEM-032','CHEM-033','CHEM-034','CHEM-035','CHEM-036','CHEM-CRYSTAL','CHEM-071','CHEM-072','CHEM-073','CHEM-077','QTM-BLOCH','ARC-BUILDER','EAR-DYNAMIC','OCN-SIM']);
const ScientificView=lazy(()=>import('../webgl-engine/view'));
const Laboratory=lazy(()=>import('./phase3/laboratories'));
const Mathverse=lazy(()=>import('./late/mathverse'));
const lateWorkspaces:Record<string,React.LazyExoticComponent<()=>React.JSX.Element>>={
 'MUS-COMPOSE':lazy(()=>import('./late/composition')),
 'MUS-CLASSICAL':lazy(()=>import('./late/classical')),
 'MUS-TALA':lazy(()=>import('./late/rhythm')),
 'ILL-PERCEPTION':lazy(()=>import('./late/perception')),
 'AI-NET':lazy(()=>import('./late/neural')),
 'AI-VISION':lazy(()=>import('./late/vision')),
 'AI-ATTENTION':lazy(()=>import('./late/transformer'))
};
const specialized=new Set(['CHEM-022','CHEM-041','CHEM-BUILDER','CHEM-EQUATION','QTM-041','QTM-CIRCUIT','BIO-GENETICS']);
const workerModels=new Set(['PHY-031','PHY-032','PHY-033','PHY-034','PHY-037','PHY-050','PHY-060','PHY-061','OPT-040','REL-045']);
const equalAxisModels=new Set([
  'MUS-012','MUS-041','ROB-086','AI-085','AI-086','ILL-107','ILL-108','ILL-109','MAT-085',
  'ILL-033','ILL-042','ILL-051','ILL-054','ILL-063','ILL-064','ILL-067','ILL-074','ILL-076','ILL-078','ILL-081','ILL-082','ILL-085','ILL-089','ILL-091','ILL-094','ILL-096','ILL-097','ILL-100','ILL-101','ILL-105','MAT-083','REL-053','ROB-045','ROB-046','ROB-048','ROB-053','ROB-054','ROB-058','ROB-059','ROB-060','ROB-065','ROB-075','AI-003','AI-016','AI-018','AI-022','AI-023','AI-041','AI-047','AI-058','OCN-017','OCN-026','OCN-036','ARC-020','ARC-022','ARC-034','ARC-039','ARC-056','CROSS-6','CROSS-12',
  'COS-080','EAR-018','EAR-045','EAR-053',
  'COS-005','COS-006','COS-007','COS-008','COS-009','COS-012','COS-016','COS-022','COS-050','COS-053','COS-058','COS-077','COS-078',
  'PHY-021','PHY-022','PHY-023','PHY-024','PHY-025','PHY-026','PHY-027','PHY-028','PHY-029','PHY-050','PHY-060','PHY-061','PHY-065','PHY-066','PHY-067',
  'OPT-019','REL-011','REL-012','REL-013','REL-014','REL-015','REL-016','REL-017','REL-018','REL-039','REL-040','REL-041','REL-042','REL-043','REL-044','REL-045','REL-046','REL-047','REL-050','REL-SCENARIO'
]);
type Props={experiment:Experiment;initial?:number[];initialPoints?:Point[];favorite:boolean;toggleFavorite:()=>void};
const dragDefaults:Record<string,Point[]>={
  'OPT-BENCH':[[.5-.42*.43,.5],[.5+.02*.43,.5],[.5+.45*.43,.5]],
  'PHY-FIELD':[[-.46,-.2],[.46,-.2],[0,.5],[0,-.55]].map(([x,y])=>[.5+x/2.25,.5-y/2.25]),
};
function validPoints(input:unknown):input is Point[]{
  return Array.isArray(input)&&input.length<=143&&input.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>typeof n==='number'&&Number.isFinite(n)&&n>=0&&n<=1));
}
export default function Workspace(props:Props) {
  const {experiment}=props;
  const model=models[experiment.id];
  const LateWorkspace=lateWorkspaces[experiment.code??''];
  const custom=Boolean(experiment.mathverseRoute||LateWorkspace||experiment.code&&specialized.has(experiment.code));
  const phase3=/^(CHEM|BIO|QTM)-/.test(experiment.code??'');
  const [pending,setPending]=useState<Model>();
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(model||custom||!experiment.code||experiment.id==='2.1')return;
    let alive=true;
    const request=experiment.phase>=11
      ?import('./expansion').then(module=>module.loadExpansion(experiment.id))
      :experiment.phase===9
      ?import('./release-cross').then(module=>module.crossModels[experiment.id])
      :experiment.phase===7||experiment.phase===8
      ?loadLate(experiment.studioId,experiment.slug)
      :experiment.phase>=4&&experiment.phase<=6
      ?loadCombined(experiment.studioId,experiment.slug)
      :(phase3?loadPhase3:loadPhase2)(experiment.code);
    void request.then(result=>{if(alive){setPending(result);setError(!result);}}).catch(()=>{if(alive)setError(true);});
    return ()=>{alive=false;};
  },[custom,phase3,model,experiment.code,experiment.id,experiment.phase,experiment.slug,experiment.studioId]);
  if(experiment.id==='2.1')return <Periodic/>;
  if(experiment.mathverseRoute)return <Suspense fallback={<p>Loading MATHVERSE…</p>}><Mathverse route={experiment.mathverseRoute}/></Suspense>;
  if(LateWorkspace)return <Suspense fallback={<p>Loading laboratory…</p>}><LateWorkspace/></Suspense>;
  if(custom)return <Suspense fallback={<p>Loading laboratory…</p>}><Laboratory code={experiment.code!}/></Suspense>;
  if(!model&&!pending)return <p className="panel empty">{error?'The model could not be loaded. Reload this page to try again.':'Loading numerical model…'}</p>;
  return <Simulation {...props} model={(model??pending)!}/>;
}
function snapParameter(p:Parameter,value:number){
  const steps=Math.floor((p.max-p.min)/p.step+1e-8);
  const index=Math.max(0,Math.min(steps,Math.round((value-p.min)/p.step)));
  return Number((p.min+index*p.step).toFixed(9));
}
function Simulation({experiment,initial,initialPoints,favorite,toggleFavorite,model}:Props&{model:Model}) {
  const defaults=()=>model.parameters.map(p=>p.value);
  const fieldId=useId();
  const earthBuilder=experiment.code==='EAR-DYNAMIC';
  const earthStudio=experiment.studioId===7;
  const phase2=earthBuilder||Boolean(experiment.code)&&!(experiment.phase===1&&/^(MEC|FLU|COS|EAR|ECO|WTH|ROB|OCN|ARC|MUS|ILL|MAT|AI)-/.test(experiment.code??''));
  const sceneId=experiment.code==='ILL-GEOMETRY'?'11.2':model.spatial||threeModels.has(experiment.id)?experiment.id:experiment.code??experiment.id;
  const equalAxes=equalAxisModels.has(experiment.code??'');
  const pointerEnabled=cosmicSelection.has(experiment.id)||interactive.has(experiment.code??experiment.id)||interactive.has(experiment.id)||experiment.code==='MEC-GRIPPER'||experiment.code==='ROB-BUILDER'||experiment.slug==='three-link-redundant-arm';
  const validate=(input:unknown):input is number[]=>Array.isArray(input)&&input.length===model.parameters.length&&input.every((n,i)=>typeof n==='number'&&Number.isFinite(n)&&n>=model.parameters[i].min&&n<=model.parameters[i].max&&Math.abs((n-model.parameters[i].min)/model.parameters[i].step-Math.round((n-model.parameters[i].min)/model.parameters[i].step))<.000001);
  const [values,setValues]=useState(()=>{
    if(validate(initial))return initial;
    const inputs=parseBridge(new URLSearchParams(location.hash.split('?')[1]).get('configuration'),experiment.id);
    return inputs.length?transferValues(model.parameters,inputs):defaults();
  });
  const [time,setTime]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1),[loop,setLoop]=useState(true);
  const layout=dragDefaults[experiment.code??''];
  const [mode,setMode]=useState(model.stimulus?'Scientific':'Artistic'),[points,setPoints]=useState<Point[]>(()=>validPoints(initialPoints)?initialPoints:[]),[status,setStatus]=useState('');
  const dragged=useRef(0);
  function drag(at:Point,phase:'start'|'move'){
    if(!layout)return;
    if(phase==='start'){
      const current=layout.map((p,i)=>points[i]??p);
      const distance=(p:Point)=>Math.hypot(at[0]-p[0],at[1]-p[1]);
      dragged.current=current.reduce((close,p,i)=>distance(p)<distance(current[close])?i:close,0);
    }
    setPoints(previous=>layout.map((p,i)=>i===dragged.current?at:previous[i]??p));
  }
  const [filename,setFilename]=useState(experiment.slug),[resolution,setResolution]=useState(0),[background,setBackground]=useState('Current canvas'),[branding,setBranding]=useState(false);
  const [sound,setSound]=useState(false);
  const audioProgress=useRef<HTMLProgressElement>(null);
  const previewClock=useRef<Awaited<ReturnType<typeof playPreview>> | null>(null);
  const [tab,setTab]=useState('Measurements');
  const [reference,setReference]=useState<number[]|null>(null);
  const [classroom,setClassroom]=useState(false);
  const [recording,setRecording]=useState(false);
  const video=useRef<{recorder:MediaRecorder;stream:MediaStream;stopTimer:number}|null>(null);
  const [zoom,setZoom]=useState(1);
  const [showGrid,setShowGrid]=useState(!model.stimulus);
  const [showLabels,setShowLabels]=useState(true);
  const [showVectors,setShowVectors]=useState(true);
  const [sectionPoint,setSectionPoint]=useState<Point|null>(null);
  const presets=useMemo(()=>{
    const origin=model.parameters.map(p=>p.value);
    const unique=new Map([[JSON.stringify(origin),{name:'Default conditions',values:origin}]]);
    for(const i of [0,1,2,3]){
      const p=model.parameters[i];if(!p)continue;
      for(const [label,raw] of [['Low',p.min+(p.max-p.min)*.15],['High',p.min+(p.max-p.min)*.85]] as const){
        const next=origin.map((v,j)=>i===j?snapParameter(p,raw):v);
        const key=JSON.stringify(next);
        if(!unique.has(key))unique.set(key,{name:label+' '+p.label.toLowerCase(),values:next});
      }
    }
    return [...unique.values()].slice(0,5);
  },[model]);
  const applyValues=(next:number[])=>{stopSound();setValues(next);setPoints([]);setTime(0);};
  const [spatial,setSpatial]=useState(false);
  const [earthView,setEarthView]=useState('Terrain');

  const [webgl,setWebgl]=useState(true);
  const fallback=useCallback(()=>{setWebgl(false);setSpatial(false);setStatus('WebGL is unavailable on this device. Showing the projection.');},[]);
  const audio=useRef<(()=>void)|null>(null),starting=useRef(false),audioEpoch=useRef(0),alive=useRef(true);
  const canvas=useRef<HTMLCanvasElement>(null), viewport=useRef<HTMLDivElement>(null),upload=useRef<HTMLInputElement>(null);
  const [workerFailed,setWorkerFailed]=useState(false);
  const costly=!workerFailed&&(experiment.id==='18.2'||experiment.id==='17.2'||workerModels.has(experiment.code??''));
  const inputTime=Math.round(time*15)/15;
  const nextFrame=useMemo(()=>!costly?model.frame(values,inputTime,points):null,[costly,model,values,inputTime,points]);
  const [workerFrame,setWorkerFrame]=useState<Frame|null>(null);
  const worker=useRef<Worker|null>(null), pending=useRef(false), sent=useRef('');
  useEffect(()=>{
    if(!costly)return;
    const instance=new Worker(new URL('./worker.ts',import.meta.url),{type:'module'});
    worker.current=instance;
    return ()=>{instance.terminate(); worker.current=null; pending.current=false;};
  },[costly]);
  useEffect(()=>{
    const instance=worker.current;
    const request=JSON.stringify([experiment.id,values,inputTime,points]);
    if(!instance||pending.current||sent.current===request)return;
    sent.current=request;
    pending.current=true;
    const fallback=()=>{pending.current=false;setWorkerFailed(true);setStatus('Using the main thread for this calculation.');};
    instance.onmessage=e=>{pending.current=false;if(e.data.error)fallback();else setWorkerFrame(e.data.frame as Frame);};
    instance.onerror=fallback;
    instance.postMessage({id:experiment.id,code:experiment.code,values,time:inputTime,points});
  },[experiment.id,experiment.code,values,inputTime,points,workerFrame]);
  const frame=nextFrame??workerFrame;
  const region=earthBuilder&&!spatial&&sectionPoint?inspectEarthSection(...sectionPoint,zoom,values,inputTime):null;
  const handles=frame?.handles;
  const activeHandle=useRef<ViewHandle | undefined>(undefined);
  function dragHandle(at:Point,phase:'start'|'move'){
    const box=canvas.current?.getBoundingClientRect();
    if(!box?.width||!box.height)return;
    const span=Math.min(box.width,box.height);
    const sx=(equalAxes?span:box.width)*.43*zoom,sy=(equalAxes?span:box.height)*.43*zoom;
    const x=(at[0]-.5)*box.width,y=(.5-at[1])*box.height;
    if(phase==='start'){
      const nearest=handles?.map(handle=>({handle,distance:Math.hypot(x-sx*handle.at[0],y-sy*handle.at[1])}))
        .sort((a,b)=>a.distance-b.distance)[0];
      activeHandle.current=nearest&&nearest.distance<=28?nearest.handle:undefined;
      return;
    }
    const handle=activeHandle.current;
    if(!handle)return;
    const [ax,ay]=handle.min,[bx,by]=handle.max;
    const dx=(bx-ax)*sx,dy=(by-ay)*sy;
    const lengthSquared=dx*dx+dy*dy;
    if(!lengthSquared)return;
    const fraction=((x-ax*sx)*dx+(y-ay*sy)*dy)/lengthSquared;
    const parameter=model.parameters[handle.parameter];
    setParameter(handle.parameter,parameter.min+fraction*(parameter.max-parameter.min));
  }
  useEffect(()=>{
    if(!playing)return;
    let last=performance.now(), id=0, visible=true;
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});
    if(viewport.current)observer.observe(viewport.current);
    function tick(now:number){const dt=Math.min((now-last)/1000,.06);last=now;if(visible&&!document.hidden)setTime(t=>loop?(t+dt*speed)%12:Math.min(12,t+dt*speed));id=requestAnimationFrame(tick);}
    id=requestAnimationFrame(tick);
    return ()=>{observer.disconnect();cancelAnimationFrame(id);};
  },[playing,speed,loop]);
  useEffect(()=>{alive.current=true;return ()=>{alive.current=false;audio.current?.();};},[]);
  useEffect(()=>()=>{
    const session=video.current;if(!session)return;
    session.recorder.onstop=null;
    clearTimeout(session.stopTimer);
    if(session.recorder.state!=='inactive')session.recorder.stop();
    session.stream.getTracks().forEach(track=>track.stop());
    video.current=null;
  },[]);
  useEffect(()=>{
    if(!sound||!previewClock.current)return;
    const clock=previewClock.current;
    let frameId=0;
    const tick=()=>{
      const elapsed=clock.elapsed();
      if(audioProgress.current)audioProgress.current.value=elapsed;
      frameId=requestAnimationFrame(tick);
    };
    frameId=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frameId);
  },[sound]);
  function stopSound(){audioEpoch.current++;audio.current?.();audio.current=null;previewClock.current=null;setSound(false);}
  function setParameter(index:number,value:number) {
    const p=model.parameters[index];
    const snapped=snapParameter(p,value);
    const next=values.map((v,i)=>i===index?snapped:v);
    stopSound();if(pointerEnabled&&(cosmicSelection.has(experiment.id)||phase2||['5.1','12.2','16.1'].includes(experiment.id)))setPoints([]);
    setValues(next);
  }
  async function audioToggle(){
    if(sound){stopSound();return;}
    if(starting.current)return;
    starting.current=true;
    const epoch=++audioEpoch.current;
    try {
      const preview=model.audition
        ?await playPreview(model.audition(values),()=>{
          if(alive.current&&epoch===audioEpoch.current){audio.current=null;previewClock.current=null;setSound(false);}
        })
        :null;
      const cleanup=preview?.stop??await listen(experiment.id==='10.2',values[0],values[1]);
      if(!alive.current||epoch!==audioEpoch.current){cleanup();return;}
      previewClock.current=preview;
      audio.current=cleanup;
      setSound(true);
      if(!model.audition)setPlaying(true);
    } catch { if(alive.current&&epoch===audioEpoch.current)setStatus('Audio could not start on this device.'); }
    finally { starting.current=false; }
  }
  function reset(){stopSound();setPlaying(false);setTime(0);setValues(defaults());setPoints([]);}
  const lightCanvas=mode==='Scientific'&&!model.stimulus;
  const paint=useMemo(()=>(c:CanvasRenderingContext2D,w:number,h:number,includeBackground=true,drawing=frame,source=values)=>{
    if(experiment.id==='7.1'){
      drawEarthInterior(c,w,h,source[0],inputTime,{scientific:lightCanvas,grid:showGrid,labels:showLabels,zoom,background:includeBackground});
      return;
    }
    if(earthBuilder||experiment.id==='7.2'){
      drawEarthSection(c,w,h,source,inputTime,{scientific:lightCanvas,grid:showGrid,labels:showLabels,zoom,background:includeBackground,vectors:showVectors},!earthBuilder);
      return;
    }
    if(includeBackground){c.fillStyle=lightCanvas?'#f5f7fd':'#0c0c28';c.fillRect(0,0,w,h);}
    const span=Math.min(w,h);
    const x=(u:number)=>w*.5+(equalAxes?span:w)*u*.43*zoom;
    const y=(v:number)=>h*.5-(equalAxes?span:h)*v*.43*zoom;
    const grid=lightCanvas?'#dae1f2':'#292447';
    if(includeBackground&&showGrid)for(let i=-5;i<=5;i++){stroke(c,[[x(-1),y(i/5)],[x(1),y(i/5)]],grid,.6,0);stroke(c,[[x(i/5),y(-1)],[x(i/5),y(1)]],grid,.6,0);}
    const color=(hex:string)=>{
      if(!lightCanvas)return hex;
      if(drawing?.handles?.length){
        if(!/^#[\da-f]{6}$/i.test(hex))return hex;
        const rgb=[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*.62));
        return 'rgb('+rgb.join(',')+')';
      }
      return hex==='#e4e8ff'?'#24304f':hex==='#ffd16d'?'#9e5500':'#5441a1';
    };
    drawing?.lines.forEach(l=>{
      const points=l.points.map(([u,v]):Point=>[x(u),y(v)]);
      if(l.fill&&points.length>=3){
        c.fillStyle=l.fill;c.beginPath();c.moveTo(...points[0]);
        for(const point of points.slice(1))c.lineTo(...point);
        c.closePath();c.fill();
        if(earthStudio&&!lightCanvas)shadeEarthSurface(c,points,l.fill,w);
      }
      stroke(c,points,color(l.color??'#b484ff'),l.width,mode==='Cinematic'?15:mode==='Scientific'?0:7);
    });
    drawing?.dots.forEach(d=>{
      const [u,v]=d.point, px=x(u),py=y(v);
      if(mode==='Scientific'||d.radius<=4){c.fillStyle=color(d.color??'#c099ff');c.beginPath();c.arc(px,py,d.radius,0,Math.PI*2);c.fill();}
      else orb(c,px,py,d.radius,d.color??'#c099ff');
      if(showLabels&&d.label){
        c.fillStyle=lightCanvas?'#273158':'#eeecff';
        c.font=(classroom?'16':'11')+'px Inter Variable, sans-serif';
        const left=drawing?.handles?.length&&px+7+c.measureText(d.label).width>w-4
          ?Math.max(4,px-7-c.measureText(d.label).width):px+7;
        c.fillText(d.label,left,py-8);
      }
    });
    drawing?.handles?.forEach(handle=>{
      const [u,v]=handle.at,px=x(u),py=y(v);
      c.save();c.lineWidth=1.6;c.strokeStyle=lightCanvas?'#3c287b':'#fff0ae';
      c.beginPath();c.arc(px,py,9,0,Math.PI*2);c.stroke();c.restore();
    });
  },[frame,mode,showGrid,showLabels,showVectors,classroom,zoom,equalAxes,lightCanvas,earthBuilder,earthStudio,experiment.id,values,inputTime]);
  const comparison=useMemo(()=>reference?model.frame(reference,inputTime,[]):null,[reference,model,inputTime]);
  const referencePaint=useCallback((c:CanvasRenderingContext2D,w:number,h:number)=>paint(c,w,h,true,comparison??undefined,reference??undefined),[paint,comparison,reference]);
  const previewPaint=useCallback((c:CanvasRenderingContext2D,w:number,h:number)=>paint(c,w,h),[paint]);
  const filenameBase=exportName(filename,experiment.slug);
  const videoAvailable=phase2&&!spatial&&!comparison&&!layout&&typeof MediaRecorder!=='undefined'&&MediaRecorder.isTypeSupported('video/webm')&&typeof HTMLCanvasElement.prototype.captureStream==='function';
  function captureVideo(){
    if(video.current?.recorder.state==='recording'){video.current.recorder.stop();return;}
    if(!canvas.current||!videoAvailable)return;
    const stream=canvas.current.captureStream(24);
    try{
      const recorder=new MediaRecorder(stream,{mimeType:'video/webm'});
      const chunks:Blob[]=[];
      const wasPlaying=playing;
      const finish=(exported:boolean)=>{
        stream.getTracks().forEach(track=>track.stop());
        if(video.current)clearTimeout(video.current.stopTimer);
        video.current=null;setRecording(false);setPlaying(wasPlaying);
        if(exported&&chunks.length){download(filenameBase+'.webm',new Blob(chunks,{type:'video/webm'}));setStatus('Animation exported.');}
        else setStatus('The browser could not capture the animation.');
      };
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};
      recorder.onstop=()=>{if(video.current?.recorder===recorder)finish(true);};
      recorder.onerror=()=>{if(video.current?.recorder===recorder)finish(false);};
      recorder.start();
      const stopTimer=window.setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},5000);
      video.current={recorder,stream,stopTimer};setRecording(true);setPlaying(true);setStatus('Capturing a five-second animation.');
    }catch{stream.getTracks().forEach(track=>track.stop());setStatus('The browser could not start video capture.');}
  }
  function png(){
    if(!canvas.current)return;
    if(!resolution&&background==='Current canvas'&&!branding){downloadCanvas(filenameBase+'.png',canvas.current);return;}
    const target=document.createElement('canvas'),dims=canvas.current.getBoundingClientRect();
    target.width=resolution||canvas.current.width;target.height=Math.round(target.width*dims.height/dims.width);
    const ctx=target.getContext('2d');if(!ctx)return;
    const scale=target.width/dims.width;ctx.scale(scale,scale);
    paint(ctx,dims.width,dims.height,background==='Current canvas');
    if(branding){ctx.font='12px sans-serif';ctx.fillStyle=lightCanvas?'#302449':'#ddd3f7';ctx.fillText('AIMER Discovery Studios',12,dims.height-12);}
    downloadCanvas(filenameBase+'.png',target);
  }
  function svg(){
    if(!frame)return;
    const width=resolution||960,height=width*.62;
    const x=(i:number)=>(width*.5+(equalAxes?height:width)*.43*i*zoom).toFixed(2),y=(i:number)=>(height*(.5-.43*i*zoom)).toFixed(2);
    const tint=(hex:string)=>lightCanvas?'#564293':hex;
    const lines=frame.lines.map(l=>'<polyline points="'+l.points.map(([a,b])=>x(a)+','+y(b)).join(' ')+'" fill="'+(l.fill??'none')+'" stroke="'+tint(l.color??'#b484ff')+'" stroke-width="'+(l.width??1.5)+'" stroke-linejoin="round"/>');
    const dots=frame.dots.map(d=>'<circle cx="'+x(d.point[0])+'" cy="'+y(d.point[1])+'" r="'+d.radius+'" fill="'+tint(d.color??'#c099ff')+'"/>'+(d.label?'<text x="'+(Number(x(d.point[0]))+8)+'" y="'+(Number(y(d.point[1]))-8)+'">'+escapeXml(d.label)+'</text>':''));
    const fill=lightCanvas?'#f5f7fd':'#0c0c28',text=lightCanvas?'#2b2444':'#eee9fe';
    const backdrop=background==='Current canvas'?'<rect width="100%" height="100%" fill="'+fill+'"/>':'';
    const mark=branding?'<text x="12" y="'+(height-12)+'">AIMER Discovery Studios</text>':'';
    downloadText(filenameBase+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' '+height+'"><title>'+escapeXml(experiment.name)+'</title>'+backdrop+'<g font-family="sans-serif" font-size="13" fill="'+text+'">'+lines.join('')+dots.join('')+mark+'</g></svg>','image/svg+xml');
  }
  function record(){return {version:1 as const,experiment:experiment.id,name:experiment.name,values,...(phase2&&points.length?{points}:{})};}
  async function save(){
    try { await projects({...record(),id:crypto.randomUUID()});setStatus('Project saved on this device.'); }
    catch { setStatus('Project storage is unavailable. Export JSON to save a copy.'); }
  }
  const DisplayOptions=earthBuilder?'details':'div';
  return <div className={'workspace'+(classroom?' classroom':'')+(phase2?' phase2-workspace':'')+(earthStudio?' earth-workspace':'')}>
    {!classroom&&<details className="panel parameters" open={typeof window==='undefined'||!phase2||window.innerWidth>720}><summary>Parameters</summary>{model.parameters.map((p,i)=><div className="parameter" key={p.label}><label htmlFor={fieldId+'range'+i}>{p.label} {p.unit&&<small>({p.unit})</small>}</label>{p.choices?<select id={fieldId+'range'+i} value={values[i]} onChange={e=>setParameter(i,Number(e.target.value))}>{p.choices.map((option,index)=><option value={index} key={option}>{option}</option>)}</select>:<div><input id={fieldId+'range'+i} type="range" min={p.min} max={p.max} step={p.step} value={values[i]} onChange={e=>setParameter(i,e.currentTarget.valueAsNumber)}/><input aria-label={p.label+' numeric value'} type="number" min={p.min} max={p.max} step={p.step} value={values[i]} onChange={e=>{if(Number.isFinite(e.currentTarget.valueAsNumber))setParameter(i,e.currentTarget.valueAsNumber);}}/></div>}</div>)}<button onClick={reset}><RotateCcw size={15}/> Reset parameters</button>{phase2&&<button className="phase2-random" onClick={()=>applyValues(model.parameters.map(p=>snapParameter(p,p.min+Math.random()*(p.max-p.min))))}>Randomize parameters</button>}</details>}
    <div className="panel experiment-view"><div className="view-toolbar"><span className="tag">Computed model</span>{webgl&&!comparison&&(model.spatial||threeModels.has(sceneId))&&<button aria-pressed={spatial} onClick={()=>setSpatial(!spatial)}>{spatial?'Return to 2D':'View in 3D'}</button>}{earthBuilder&&spatial&&<select aria-label="3D Earth view" value={earthView} onChange={e=>setEarthView(e.target.value)}><option>Terrain</option><option>Globe</option></select>}<select aria-label="Visualization mode" value={mode} onChange={e=>setMode(e.target.value)}>{['Scientific','Artistic','Cinematic'].map(v=><option key={v}>{v}</option>)}</select><button aria-label="Toggle fullscreen" title="Fullscreen" onClick={()=>void (document.fullscreenElement?document.exitFullscreen():viewport.current?.requestFullscreen())?.catch(()=>setStatus('Fullscreen is unavailable.'))}><Maximize size={16}/></button></div>
    <div className={'experiment-canvas'+(comparison?' compare-canvases':'')} ref={viewport}>{spatial?<Suspense fallback={<p className="webgl-loading">Loading 3D view…</p>}><ScientificView id={earthBuilder&&earthView==='Terrain'?'EAR-TERRAIN':sceneId} values={values} time={time} mode={mode} onFallback={fallback}/></Suspense>:<Canvas paint={previewPaint} label={experiment.name+' simulation'} running={false} canvasRef={canvas} onDrag={handles?.length?dragHandle:layout?drag:undefined} onPoint={earthBuilder?(x,y)=>setSectionPoint([x,y]):pointerEnabled||experiment.code==='REL-SCENARIO'||experiment.code==='PHY-FORCE'?(x,y)=>{
      const dimensions=canvas.current?.getBoundingClientRect();
      if(equalAxes&&dimensions?.width&&dimensions.height){
        const span=Math.min(dimensions.width,dimensions.height),clamp=(v:number)=>Math.max(0,Math.min(1,v));
        x=clamp(.5+(x-.5)*dimensions.width/span);y=clamp(.5+(y-.5)*dimensions.height/span);
      }
      setPoints(previous=>[...previous.slice(-142),[x,y]]);
    }:undefined}/>} {comparison&&<Canvas paint={referencePaint} label="Reference configuration simulation" running={false}/>}</div>
    {!!handles?.length&&!spatial&&<p className="scene-control-hint">Drag the highlighted markers in the scene or use the matching parameters.</p>}{phase2&&<DisplayOptions className="earth-view-options">{earthBuilder&&<summary>View and recording options</summary>}<div className="action-row phase2-display">{!spatial&&<><label><input type="checkbox" checked={showGrid} onChange={e=>setShowGrid(e.target.checked)}/> Grid</label><label><input type="checkbox" checked={showLabels} onChange={e=>setShowLabels(e.target.checked)}/> Labels</label>{earthBuilder&&<label><input type="checkbox" checked={showVectors} onChange={e=>setShowVectors(e.target.checked)}/> Motion arrows</label>}{!pointerEnabled&&!layout&&<label>Zoom <input aria-label="Visualization zoom" type="range" min="1" max="2.5" step=".1" value={zoom} onChange={e=>setZoom(e.currentTarget.valueAsNumber)}/></label>}</>}<button aria-pressed={classroom} onClick={()=>setClassroom(!classroom)}>{classroom?'Exit classroom':'Classroom'}</button>{!spatial&&!recording&&<button aria-pressed={Boolean(reference)} onClick={()=>setReference(reference?null:[...values])}>{reference?'End comparison':'Pin comparison'}</button>}{comparison&&<small>Left: current · Right: pinned · shared timeline</small>}{videoAvailable&&<button onClick={captureVideo}>{recording?'Stop recording':'Record WebM'}</button>}</div></DisplayOptions>}
    {phase2&&!classroom&&<div className="phase2-presets" aria-label="Parameter presets">{presets.map(p=><button key={p.name} onClick={()=>applyValues(p.values)}>{p.name}</button>)}</div>}
    <div className="play-controls"><button className="primary" onClick={()=>{if(playing)stopSound();setPlaying(!playing);}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pause':'Play'}</button><button aria-label="Single step" onClick={()=>{setPlaying(false);stopSound();setTime(t=>Math.min(12,t+1/15));}}><SkipForward size={16}/></button><button aria-label="Restart timeline" onClick={()=>setTime(0)}><RotateCcw size={16}/></button><select aria-label="Playback speed" value={speed} onChange={e=>setSpeed(Number(e.target.value))}>{[.25,.5,1,2,4].map(s=><option value={s} key={s}>{s}×</option>)}</select><label className="loop"><input type="checkbox" checked={loop} onChange={e=>setLoop(e.target.checked)}/> Loop</label><input type="range" aria-label="Timeline" min="0" max="12" step=".01" value={time} onChange={e=>setTime(e.target.valueAsNumber)}/>{earthBuilder&&<output className="earth-timeline-value">{time.toFixed(2)} / 12 Myr</output>}</div>
    {experiment.studioId===10&&<div className="action-row"><button onClick={()=>void audioToggle()}>{sound?<VolumeX size={16}/>:<Volume2 size={16}/>} {model.audition?(sound?'Stop audio preview':'Hear audio preview'):(sound?'Mute':'Enable audio')}</button>{sound&&previewClock.current&&<progress aria-label="Audio preview progress" max={previewClock.current.duration} ref={audioProgress}/>}</div>}
    <div className="action-row"><button aria-pressed={favorite} onClick={toggleFavorite}><Bookmark size={16}/> {favorite?'Favorited':'Favorite'}</button><button onClick={()=>void save()}>Save project</button><button onClick={()=>upload.current?.click()}>Import JSON</button><input type="file" accept=".json,application/json" hidden ref={upload} onChange={async e=>{
      const file=e.target.files?.[0];e.target.value='';if(!file)return;
      try{const v=JSON.parse(await file.text());if(v.version!==1||v.experiment!==experiment.id||!validate(v.values)||(v.points!==undefined&&!validPoints(v.points)))throw Error();stopSound();setValues(v.values);setPoints(v.points??[]);setTime(0);setStatus('Configuration loaded.');}
      catch{setStatus('Invalid configuration for this experiment.');}
    }}/><button onClick={()=>downloadText(filenameBase+'.json',JSON.stringify(record(),null,2),'application/json')}><ArrowDownToLine size={15}/> JSON</button>{!spatial&&<><button onClick={png}>PNG</button><button onClick={svg}>SVG</button></>}{!!frame?.data?.length&&<button onClick={()=>downloadText(filenameBase+'.csv','series,x,y\n'+frame.data!.flatMap(s=>s.points.map(([x,y])=>JSON.stringify(s.label)+','+x+','+y)).join('\n'),'text/csv')}>CSV</button>}{experiment.code==='ARC-BUILDER'&&<button onClick={async()=>{const [{pavilion},{obj}]=await Promise.all([import('./combined/architecture'),import('./combined/tools')]);downloadText(filenameBase+'.obj',obj(pavilion(values)),'text/plain');}}>OBJ</button>}</div>
    <details className="export-options"><summary>Export options</summary><div className="action-row"><label>Filename <input value={filename} onChange={e=>setFilename(e.target.value)}/></label>{!spatial&&<><select aria-label="Export resolution" value={resolution} onChange={e=>setResolution(Number(e.target.value))}><option value="0">Default size</option><option value="1920">1920 px wide</option><option value="3840">3840 px wide</option></select><select aria-label="Export background" value={background} onChange={e=>setBackground(e.target.value)}><option>Current canvas</option><option>Transparent</option></select><label><input type="checkbox" checked={branding} onChange={e=>setBranding(e.target.checked)}/> Add branding</label></>}</div></details>
    <div className="operation-status" role="status">{status}</div>
    </div>
    <aside className="panel inspector"><h2>Scientific inspector</h2>{earthStudio&&experiment.category==='Hazards and tectonics'&&<p className="earth-model-caption">Educational model. Real-world hazard forecasts require site-specific observations.</p>}{region&&<div className="earth-region"><strong>{region.name}</strong><p>{region.description}</p><button onClick={()=>setSectionPoint(null)}>Clear selection</button></div>}{relatedBridges(experiment.id).length>0&&<details><summary>Connected experiments</summary><ul>{relatedBridges(experiment.id).map(({target,concept,inputs})=><li key={target.id}><a href={bridgedUrl(target,inputs,values)} target="_blank" rel="noopener">{target.name}</a><small> · {concept}{inputs?" · transfers compatible inputs":""}</small></li>)}</ul></details>}{phase2&&<div className="phase2-tabs" aria-label="Inspector views">{['Measurements','Equations','Graphs','Data','Explanation','Try This','Related'].map(name=><button key={name} aria-pressed={tab===name} onClick={()=>setTab(name)}>{name}</button>)}</div>}
    {(!phase2||tab==='Equations'||tab==='Measurements'||classroom)&&<Equation formula={model.formula}/>}
    {!phase2&&<p>{model.explanation}</p>}
    {phase2&&tab==='Explanation'&&<Phase2Learning category={experiment.category} model={model} presets={presets}/>}
    {(!phase2||tab==='Measurements')&&<dl>{frame?.metrics.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl>}
    {comparison&&tab==='Measurements'&&<details><summary>Pinned measurements</summary><dl>{comparison.metrics.map(([name,value])=><div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></details>}
    {(!phase2||tab==='Graphs')&&(frame?.data?.length?frame.data.map(s=><Chart key={s.label} label={s.label} points={s.points}/>):<p>This model reports instantaneous measurements.</p>)}
    {phase2&&tab==='Data'&&(frame?.data?.length?frame.data.map(s=><details key={s.label}><summary>{s.label}</summary><table><thead><tr><th>Input</th><th>Output</th></tr></thead><tbody>{s.points.filter((_,i)=>i%8===0).map(([x,y],i)=><tr key={i}><td>{x.toPrecision(5)}</td><td>{y.toPrecision(5)}</td></tr>)}</tbody></table></details>):<p>Read the current computed values under Measurements.</p>)}
    {phase2&&tab==='Equations'&&<dl>{model.parameters.map(p=><div key={p.label}><dt>{p.label}</dt><dd>{p.unit||'dimensionless'}</dd></div>)}</dl>}
    {phase2&&tab==='Try This'&&<Challenges key={experiment.id} id={experiment.id} model={model} presets={presets}/>}
    {phase2&&tab==='Related'&&<ul>{experiment.related.flatMap(id=>{const item=experiments.find(e=>e.id===id);return item?[<li key={id}><a href={studioUrl(item.studioId,'/experiment/'+item.slug)}>{item.name}</a></li>]:[];})}</ul>}</aside>
  </div>;
}

function Challenges({id,model,presets}:{id:string;model:Model;presets:{name:string;values:number[]}[]}){
  const [responses,setResponses]=useState<Record<number,string>>({});
  const [progress,setProgress]=useState<Record<number,boolean>>(()=>readLocal('challenge:'+id,{}));
  const [feedback,setFeedback]=useState<Record<number,string>>({});
  const tasks=useMemo(()=>presets.slice(1).flatMap(preset=>{
    const measurement=model.frame(preset.values,0,[]).metrics.find(([label,v])=>/^[-+]?\d/.test(v)&&!v.includes(':')&&!/^(time|pressure at t=0|initial)/i.test(label));
    if(!measurement)return [];
    const [label,value]=measurement;
    const match=value.replaceAll(',','').match(/^([-+]?\d+(?:\.\d+)?(?:[eE][-+]?\d+)?)(.*)$/);
    if(!match||!Number.isFinite(Number(match[1])))return [];
    return [{preset,label,unit:match[2].trim(),answer:Number(match[1])}];
  }).slice(0,2),[model,presets]);
  return <div className="phase2-challenges"><p>Pause at the start, apply the specified inputs, and use the equation to predict the measurement.</p>{tasks.map(({preset,label,unit,answer},i)=><form key={preset.name} onSubmit={e=>{
    e.preventDefault();const response=Number(responses[i]);
    const correct=Boolean(responses[i]?.trim())&&Number.isFinite(response)&&Math.abs(response-answer)<=Math.max(1e-12,Math.abs(answer)*.02);
    setFeedback({...feedback,[i]:correct?'Correct.':'Try again. Check the units and use the initial state.'});
    if(correct){const next={...progress,[i]:true};setProgress(next);writeLocal('challenge:'+id,next);}
  }}><strong>{label}{unit?' ('+unit+')':''} · {preset.name}</strong><p>{model.parameters.map((p,k)=>p.label+' '+preset.values[k]+(p.unit?' '+p.unit:'')).join(' · ')}</p><label>Prediction <input type="number" step="any" required value={responses[i]??''} onChange={e=>setResponses({...responses,[i]:e.target.value})}/></label><button>Check</button><span aria-live="polite">{feedback[i]??(progress[i]?'Completed.':'')}</span></form>)}</div>;
}











