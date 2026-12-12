import { readFile } from 'node:fs/promises';
const plan=JSON.parse(await readFile(new URL('./phase2-plan.json',import.meta.url),'utf8'));
const studioCodes={1:'PHY',5:'OPT',12:'REL'};
const legacy=new Map([
 ['PHY-001','1.1'],['PHY-002','1.2'],['OPT-011','5.1'],['OPT-017','5.2'],['REL-001','12.1'],['REL-011','12.2']
]);
const slug=name=>name.normalize('NFKD').replace(/\p{M}|[’']/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export const flagshipCodes=studioCodes;

export function reconcilePhase2(studio,oldItems,modelDefinitions){
  const prefix=studioCodes[studio.id];
  if(!prefix)return oldItems;
  let sequence=0;
  return plan[prefix].flatMap(group=>group.experiments.map(name=>{
    sequence++;
    const code=prefix+'-'+String(sequence).padStart(3,'0');
    const previous=oldItems.find(e=>e.id===legacy.get(code))??oldItems.find(e=>e.slug===slug(name));
    const preserved=legacy.has(code);
    const model=modelDefinitions[code];
    return {
      id:previous?.id??code,code,studioId:studio.id,slug:previous?.slug??slug(name),name:preserved?previous.name:name,
      category:group.category,difficulty:sequence<=20?'Introductory':sequence<=40?'Intermediate':'Advanced',
      phase:preserved?1:2,status:preserved||model?'Beta':'Upcoming',description:preserved?previous.description:model?model.explanation:'Planned investigation in '+group.category.toLowerCase()+'.',
      model:model?.explanation??previous?.model??'The scientific implementation is planned.',
      renderer:'Canvas 2D',engineDependencies:['experiment-framework'],
      formulaMetadata:'Planned',parameters:[],presets:[],
      objectives:[model?'Change the inputs and compare the computed outputs for distinct configurations.':'Inspect the relationship defined by this scientific concept.'],
      exports:preserved||model?['PNG','SVG','JSON']:[],mobile:true,
      limitations:model?.explanation??'Scientific implementation and validation are pending.'
    };
  }));
}
