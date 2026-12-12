import type { Model } from '../models';
const pending=new Map<string,Promise<Model|undefined>>();
export function loadPhase3(code:string){
  const current=pending.get(code);if(current)return current;
  const group:Promise<Record<string,Model>>=/^BIO-(051|052|054|055|057|059|060)$/.test(code)?import('./physiology').then(m=>m.physiology):
    code==='BIO-BODY'||/^BIO-(036|04[1-9]|050|056|064|065|069)$/.test(code)?import('./anatomy').then(m=>({...m.anatomy,'BIO-BODY':m.body})):
    code.startsWith('BIO-')?import('./biology').then(m=>({...m.biology,'BIO-CELL':m.cellExplorer,'BIO-MICRO':m.microscope,'BIO-CROSS':m.crosses})):
    /^CHEM-(011|013|014|015|019|02[6-9]|030|03[7-9]|040|07[4-6])$/.test(code)?import('./chemistry-extra').then(m=>m.chemistryExtra):
    code.startsWith('CHEM-')?import('./chemistry').then(m=>({...m.experiments,'CHEM-ORBITAL':m.orbital(),'CHEM-CRYSTAL':m.crystal,'CHEM-MOLECULE':m.moleculeModel})):import('./quantum').then(m=>({...m.quantum,'QTM-BLOCH':m.quantum['QTM-010']}));
  const result=group.then(m=>m[code]).catch(error=>{pending.delete(code);throw error;});
  pending.set(code,result);
  return result;
}
