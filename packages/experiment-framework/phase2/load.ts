import type { Model } from '../models';
const cached=new Map<string,Promise<Model|undefined>>();
const advancedPhysics=new Set(['036','037','060','061','088','FORCE','FIELD','CIRCUIT']);
const advancedOptics=new Set(['018','019','020','040','058','059','060','BENCH']);
const advancedRelativity=new Set(['027','028','029','031','035','036','037','038','045','048','049','050','SCENARIO']);
export function loadPhase2(code:string):Promise<Model|undefined>{
  const loaded=cached.get(code);
  if(loaded)return loaded;
  const [studio,number]=code.split('-');
  const group:Promise<Record<string,Model>>=studio==='OPT'?(advancedOptics.has(number)?import('./advanced-optics').then(m=>({...m.advancedOptics,'OPT-BENCH':m.opticalBench})):import('./optics').then(m=>m.optics)):
    studio==='REL'?(advancedRelativity.has(number)?import('./advanced-relativity').then(m=>({...m.advancedRelativity,'REL-SCENARIO':m.scenarioBuilder})):import('./relativity').then(m=>m.relativity)):
    advancedPhysics.has(number)?import('./advanced-physics').then(m=>({...m.advancedPhysics,'PHY-FORCE':m.forceBuilder,'PHY-FIELD':m.fieldBuilder,'PHY-CIRCUIT':m.circuitBuilder})):
    Number(number)<=40?import('./mechanics').then(m=>m.mechanics):Number(number)<=80?import('./fields').then(m=>m.fields):import('./thermal').then(m=>m.thermal);
  const result=group.then(m=>m[code]).catch(error=>{cached.delete(code);throw error;});
  cached.set(code,result);
  return result;
}
