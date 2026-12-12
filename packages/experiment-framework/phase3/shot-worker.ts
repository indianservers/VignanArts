import { measurementHistogram,type Config } from './circuit-execution';
self.onmessage=({data}:{data:{config:Config;cursor:number;shots:number;seed:number}})=>{
 try{
   self.postMessage({counts:measurementHistogram(data.config,data.cursor,data.shots,data.seed)});
 }catch{
   self.postMessage({error:'Unable to simulate these measurement shots.'});
 }
};
