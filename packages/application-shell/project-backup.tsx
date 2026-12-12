import {useRef,useState} from 'react';
import {downloadText} from '../export-engine';
import {projects,restoreProjects,readLocal,writeLocal} from '../local-storage';
import {builders,experiments} from '../experiment-registry';

const ids=new Set([...experiments,...builders].filter(e=>e.status!=='Upcoming').map(e=>e.id));
export default function ProjectBackup({onRestore}:{onRestore:()=>void}){
 const [status,setStatus]=useState(''),input=useRef<HTMLInputElement>(null);
 return <section className="panel info"><h2>Portable project backup</h2><p>Move saved experiment configurations and favorites between browser origins with a JSON file.</p><div className="action-row"><button onClick={async()=>{
  try{const data={version:1,projects:(await projects()).filter(p=>ids.has(p.experiment)),favorites:readLocal<string[]>('favorites',[]).filter(id=>ids.has(id))};downloadText('aimer-backup.json',JSON.stringify(data),'application/json');setStatus('Backup exported.');}
  catch{setStatus('Local project storage is unavailable.');}
 }}>Export project backup</button><button onClick={()=>input.current?.click()}>Restore project backup</button><input hidden type="file" accept=".json,application/json" ref={input} onChange={async e=>{
  const field=e.currentTarget,file=field.files?.[0];field.value='';
  if(!file)return;
  try{
   if(file.size>2_000_000)throw Error();
   const data=JSON.parse(await file.text());
   if(data?.version!==1||!Array.isArray(data.projects)||data.projects.length>2000||!Array.isArray(data.favorites)||data.favorites.length>Math.max(1500,ids.size)||
      !data.projects.every((p:unknown)=>p&&typeof p==='object'&&ids.has((p as {experiment:string}).experiment))||
      !data.favorites.every((id:unknown)=>typeof id==='string'&&ids.has(id)))throw Error();
   await restoreProjects(data.projects);
   const favorites=[...new Set([...readLocal<string[]>('favorites',[]),...data.favorites])];
   writeLocal('favorites',favorites);onRestore();setStatus('Backup merged into local projects.');
  }catch{setStatus('Invalid, oversized, or unsupported backup.');}
 }}/></div><p role="status">{status}</p></section>;
}
