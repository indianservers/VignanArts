export function readLocal<T>(key: string, fallback: T): T {
  try { const value = localStorage.getItem('aimer.v1.' + key); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
}
export function writeLocal<T>(key: string, data: T) {
  try { localStorage.setItem('aimer.v1.' + key, JSON.stringify(data)); return true; }
  catch { return false; }
}
type Project = { version: 1; id: string; experiment: string; name: string; values: number[]; points?: [number,number][] };
function connect(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('aimer-projects', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('projects', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export async function projects(project?: Project): Promise<Project[]> {
  const database = await connect();
  return new Promise((resolve, reject) => {
    const tx = database.transaction('projects', project ? 'readwrite' : 'readonly');
    const store = tx.objectStore('projects');
    if (project) store.put(project);
    const request = store.getAll();
    tx.oncomplete = () => { database.close(); resolve(request.result); };
    tx.onabort = () => { database.close(); reject(tx.error); };
  });
}
export async function restoreProjects(input:unknown[]) {
  function valid(p:unknown):p is Project{
    if(!p||typeof p!=='object')return false;
    const v=p as Project;
    return v.version===1&&typeof v.id==='string'&&v.id.length>0&&v.id.length<=180&&typeof v.experiment==='string'&&v.experiment.length<=100
      &&typeof v.name==='string'&&v.name.length>0&&v.name.length<=250&&Array.isArray(v.values)&&v.values.length<=120
      &&v.values.every(n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e15)
      &&(v.points===undefined||Array.isArray(v.points)&&v.points.length<=143&&v.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1)));
  }
  if(input.length>2000||!input.every(valid))throw Error('Invalid project backup');
  const database=await connect();
  return new Promise<void>((resolve,reject)=>{
    const tx=database.transaction('projects','readwrite'), store=tx.objectStore('projects');
    for(const {version,id,experiment,name,values,points} of input){
      const check=store.getKey(id);
      check.onsuccess=()=>{if(check.result===undefined)store.put({version,id,experiment,name,values,points});};
    }
    tx.oncomplete=()=>{database.close();resolve();};
    tx.onabort=()=>{database.close();reject(tx.error);};
  });
}
