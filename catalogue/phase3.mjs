import { readFile } from 'node:fs/promises';
const plan=JSON.parse(await readFile(new URL('./phase3-plan.json',import.meta.url),'utf8'));
const studios={2:'CHEM',14:'BIO',15:'QTM'};
const anchors={'CHEM-001':'2.1','CHEM-021':'2.2','BIO-001':'14.1','BIO-021':'14.2','QTM-001':'15.1','QTM-011':'15.2'};
const custom={'CHEM-022':'Edit a molecular graph and measure its approximate geometry.','CHEM-041':'Balance neutral equations by exact elemental conservation.','QTM-041':'Place and execute gates on a complex state vector.'};
const slug=name=>name.normalize('NFKD').replace(/\p{M}|[’']/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
export function reconcilePhase3(studio,oldItems,definitions){
  const prefix=studios[studio.id];if(!prefix)return oldItems;
  const used=new Set(Object.values(anchors));
  let sequence=0;
  return plan[prefix].flatMap(({category,experiments})=>experiments.map(name=>{
    sequence++;
    const code=prefix+'-'+String(sequence).padStart(3,'0'),legacy=anchors[code];
    const previous=legacy?oldItems.find(e=>e.id===legacy):oldItems.find(e=>e.slug===slug(name)&&!used.has(e.id));
    if(previous)used.add(previous.id);
    const demo=definitions[code],description=demo?.explanation??custom[code]??previous?.description??'Planned investigation in '+category.toLowerCase()+'.';
    const live=Boolean(legacy||demo||custom[code]);
    return {id:previous?.id??code,code,studioId:studio.id,slug:previous?.slug??slug(name),name:legacy?previous.name:name,category,phase:legacy?1:3,
      difficulty:sequence<=20?'Introductory':sequence<=40?'Intermediate':'Advanced',status:live?'Beta':'Upcoming',description,
      model:live?description:'Scientific model and interaction remain in development.',renderer:legacy?previous.renderer:custom[code]?'Interactive workspace':'Canvas 2D',
      engineDependencies:live?['experiment-framework']:[],formulaMetadata:demo?.formula??(legacy?previous.formulaMetadata:'Planned'),
      parameters:[],presets:[],objectives:[description],exports:demo?['PNG','SVG','JSON']:[],mobile:true,limitations:live?description:'Awaiting implementation and scientific validation.'};
  }));
}
