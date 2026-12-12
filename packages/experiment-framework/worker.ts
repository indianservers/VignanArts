import { models } from './models';
import { loadPhase2 } from './phase2/load';
import type { Point } from '../geometry-engine';
self.onmessage = async ({data}:{data:{id:string;code?:string;values:number[];time:number;points:Point[]}}) => {
  try {
    const model=models[data.id]??(data.code?await loadPhase2(data.code):undefined);
    if(!model)throw Error('Unknown calculation model');
    self.postMessage({frame:model.frame(data.values,data.time,data.points)});
  } catch {
    self.postMessage({error:true});
  }
};
