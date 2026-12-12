import {models,type Model} from './models';
import {loadPhase2} from './phase2/load';
import {loadPhase3} from './phase3/load';
import {loadCombined} from './combined/load';
import {loadLate} from './late/load';
import type {Experiment} from '../experiment-registry';
import {releaseModelIds} from '../experiment-registry/workbench';

export async function releaseModel(entry:Experiment):Promise<Model|undefined>{
 if(!releaseModelIds.includes(entry.id))return;
 if(models[entry.id])return models[entry.id];
 if(!entry.code)return;
 if(entry.phase===2)return loadPhase2(entry.code);
 if(entry.phase===3)return loadPhase3(entry.code);
 if(entry.phase===9)return (await import('./release-cross')).crossModels[entry.id];
 if(entry.phase<=6)return loadCombined(entry.studioId,entry.slug);
 return loadLate(entry.studioId,entry.slug);
}
