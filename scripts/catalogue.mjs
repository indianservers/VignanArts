import { readFile, writeFile } from 'node:fs/promises';
import { topics } from '../catalogue/topics.mjs';
import { moreTopics } from '../catalogue/more-topics.mjs';
import { crossStudio } from '../catalogue/cross-studio.mjs';
import { reconcilePhase2 } from '../catalogue/phase2.mjs';
import { reconcilePhase3 } from '../catalogue/phase3.mjs';
import { reconcileMathverse } from '../catalogue/mathverse.mjs';
import { build } from 'esbuild';
const studioData=JSON.parse(await readFile('catalogue/studios.json','utf8'));
const source=JSON.parse(await readFile('catalogue/experiment-seeds.json','utf8'));
const slug=name=>name.normalize('NFKD').replace(/\p{M}|[’']/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const catalogue=[];
const compiled=await build({stdin:{contents:"export {models} from './packages/experiment-framework/models'; export {phase2Models} from './packages/experiment-framework/phase2/compiled-models'; export {phase3Models} from './packages/experiment-framework/phase3/models'; export {combinedModels,combinedBuilders} from './packages/experiment-framework/combined/models'; export {crossModels} from './packages/experiment-framework/release-cross'; export {lateModels,lateBuilders} from './packages/experiment-framework/late/models'; export {expansion} from './packages/experiment-framework/expansion';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',write:false});
const {models,phase2Models,phase3Models,combinedModels,combinedBuilders,lateModels,lateBuilders,crossModels,expansion}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const combinedPrefixes={3:'MEC',4:'FLU',6:'COS',7:'EAR',8:'ECO',9:'WTH',10:'MUS',11:'ILL',13:'MAT',16:'ROB',17:'AI',18:'OCN',19:'ARC'};
const mathverse=JSON.parse(await readFile('catalogue/mathverse-source.json','utf8'));
for(const studio of studioData){
  let items=source.filter(e=>e.studioId===studio.id).map(e=>({...e,renderer:e.id==='2.1'?'HTML':'Canvas 2D',engineDependencies:e.status==='Upcoming'?[]:['experiment-framework'],formulaMetadata:e.status==='Upcoming'?'Planned':e.id==='2.1'?'Standard atomic weights':'KaTeX model equation',parameters:e.status==='Upcoming'?[]:null,presets:[],objectives:[e.status==='Upcoming'?'Explore the relationship described by the planned model.':'Change model inputs and interpret the computed result.'],exports:e.status==='Upcoming'||e.id==='2.1'?[]:['PNG','JSON'],mobile:true,limitations:e.status==='Upcoming'?'Scientific model and parameters to be validated during implementation.':'Uses the educational assumptions described in the workspace.'}));
  const names=new Set(items.map(i=>i.slug));
  const available=Object.entries((topics[studio.id]??moreTopics[studio.id])).map(([category,ideas])=>[category,ideas.split('|')]);
  for(let row=0;items.length<studio.target;row++){
    let added=false;
    for(const [category,ideas] of available){
      const name=ideas[row]; if(!name||names.has(slug(name))||items.length===studio.target)continue;
      const id=studio.id+'.'+(items.length+1);
      const difficulty=row<3?'Introductory':row<8?'Intermediate':'Advanced';
      const action=category.includes('data')||category.includes('Observa')?'Compare a reference case with a second set of inputs and interpret the differences.':category.includes('geometry')||category.includes('Geometry')?'Change the construction parameters and inspect how the result changes.':'Change model inputs independently and compare the predicted behavior across cases.';
      items.push({id,studioId:studio.id,slug:slug(name),name,category,difficulty,phase:studio.phase,status:'Upcoming',description:`${name} is a planned investigation in ${category.toLowerCase()}. ${action}`,model:'Educational model of '+name.toLowerCase(),renderer:'Canvas 2D',engineDependencies:['experiment-framework'],formulaMetadata:'Planned',parameters:[],presets:[],objectives:[action],exports:[],mobile:true,limitations:'Scientific model and parameters to be validated during implementation.'});
      names.add(slug(name));added=true;
    }
    if(!added&&row>=Math.max(...available.map(([,ideas])=>ideas.length))-1)throw Error(studio.name+' needs '+(studio.target-items.length)+' more topics');
  }
  items=reconcilePhase2(studio,items,phase2Models);
  items=reconcilePhase3(studio,items,phase3Models);
  if(studio.id===13)items=reconcileMathverse(items,mathverse);
  if(combinedPrefixes[studio.id]){
    for(const [index,item] of items.entries()){
      item.code=combinedPrefixes[studio.id]+'-'+String(index+1).padStart(3,'0');
      const definition=combinedModels[studio.id]?.[item.slug]??lateModels[studio.id]?.[item.slug];
      if(!definition||models[item.id])continue;
      Object.assign(item,{status:'Beta',description:definition.explanation,exports:['PNG','SVG','JSON'],objectives:['Change the inputs and explain the resulting measurement.']});
    }
  }
  for(const item of items){
    item.related=items.filter(e=>e.category===item.category&&e.id!==item.id).slice(0,3).map(e=>e.id);
    const demo=models[item.id]??phase2Models[item.code]??phase3Models[item.code]??combinedModels[item.studioId]?.[item.slug]??lateModels[item.studioId]?.[item.slug];
    if(!demo)continue;
    item.formulaMetadata=demo.formula; item.parameters=demo.parameters;
    item.presets=[{name:'Default',values:demo.parameters.map(p=>p.value)}];item.model=demo.explanation;item.limitations=demo.explanation;
    if(['2.2','6.1','6.7','6.8','6.58','6.77','6.50','6.71','6.75','6.78','6.80','7.1','7.9','7.18','7.25','7.58','7.59','8.54','8.60','9.25','9.51','9.55','10.6','10.27','10.39','10.45','10.75','11.2','11.5','11.9','11.21','11.25','11.29','11.33','11.49','11.54','11.57','11.69','11.81','11.89','11.93','11.97','14.1','14.2','15.1','16.28','16.38','16.44','16.45','16.46','16.52','16.56','16.64','16.70','16.77','17.58','18.4','18.8','18.9','18.26','18.29','18.34','18.52','18.54','19.1','19.5','19.6','19.8','19.10','19.21','19.22','19.28','19.34','19.39','19.41','19.45','19.46','19.52','19.56','19.58'].includes(item.id)){item.renderer='Canvas 2D / WebGL2';item.engineDependencies.push('webgl-engine');}
    if(demo.frame(demo.parameters.map(p=>p.value),0,[]).data?.length)item.exports.push('CSV');
  }
  catalogue.push(...items);
}
const existingBuilders=(JSON.parse(await readFile('catalogue/builders.json','utf8'))).filter(e=>e.phase<4||e.phase>8);
const newBuilders=combinedBuilders.map(([studioId,code,name,definition])=>{
  const phase=studioData.find(studio=>studio.id===studioId).phase;
  const related=catalogue.filter(e=>e.studioId===studioId&&e.status!=='Upcoming').slice(0,3).map(e=>e.id);
  return {id:'builder.'+slug(name),code,studioId,slug:slug(name),name,category:'Laboratory builders',difficulty:'Advanced',phase,status:'Beta',description:definition.explanation,model:definition.explanation,formulaMetadata:definition.formula,related};
});
const additionalBuilders=lateBuilders.map(([studioId,code,name,description,formulaMetadata])=>({
  id:'builder.'+slug(name),code,studioId,slug:slug(name),name,category:'Laboratory builders',difficulty:'Advanced',phase:studioData.find(s=>s.id===studioId).phase,status:'Beta',description,model:description,formulaMetadata,related:catalogue.filter(e=>e.studioId===studioId&&e.status!=='Upcoming').slice(0,3).map(e=>e.id),
  mathverseRoute:code==='MAT-FORMULA'?'/formula-lab':code==='MAT-ART'?'/art-studio':null
}));
await writeFile('catalogue/builders.json',JSON.stringify([...existingBuilders,...newBuilders.map(e=>({...e,mathverseRoute:null})),...additionalBuilders].map(e=>({mathverseRoute:null,...e})),null,2)+'\n');
const crossSpatial=new Set(['cross.6','cross.9','cross.11','cross.13']);
for(const [i,[studioId,name,description]] of crossStudio.entries()){
  const id='cross.'+(i+1),definition=crossModels[id];
  if(definition){
    const spatial=crossSpatial.has(id);
    catalogue.push({id,code:'CROSS-'+(i+1),studioId,slug:slug(name),name,category:'Cross-studio integration',difficulty:'Advanced',phase:9,status:'Beta',description,model:definition.explanation,renderer:spatial?'Canvas 2D / WebGL2':'Canvas 2D',engineDependencies:spatial?['experiment-framework','webgl-engine']:['experiment-framework'],formulaMetadata:definition.formula,parameters:definition.parameters,presets:[{name:'Default',values:definition.parameters.map(p=>p.value)}],objectives:[description],exports:['PNG','SVG','CSV','JSON'],mobile:true,limitations:definition.explanation,related:catalogue.filter(e=>e.studioId===studioId&&e.phase===1).map(e=>e.id)});
    continue;
  }
  catalogue.push({id,studioId,slug:slug(name),name,category:'Cross-studio integration',difficulty:'Advanced',phase:9,status:'Upcoming',description,model:'Coupled educational models across studios.',renderer:'To be selected',engineDependencies:['experiment-framework'],formulaMetadata:'Planned',parameters:[],presets:[],objectives:[description],exports:[],mobile:true,limitations:'Planned for development and validation in Phase 9.',related:catalogue.filter(e=>e.studioId===studioId&&e.phase===1).map(e=>e.id)});
}
for(const entry of expansion){
  const existing=catalogue.filter(item=>item.studioId===entry.studioId&&!item.id.startsWith('cross.'));
  const prefix=existing[0].code.split('-')[0],key=slug(entry.name);
  if(catalogue.some(item=>item.id===entry.id||(item.studioId===entry.studioId&&item.slug===key)))throw Error('Duplicate expansion entry '+entry.name);
  const values=entry.model.parameters.map(p=>p.value);
  const exports=['PNG','SVG','JSON'];
  if(entry.model.frame(values,0,[]).data?.length)exports.push('CSV');
  const near=existing.filter(e=>e.category===entry.category);
  catalogue.push({id:entry.id,code:prefix+'-'+String(entry.number).padStart(3,'0'),studioId:entry.studioId,slug:key,name:entry.name,
    category:entry.category,difficulty:'Intermediate',phase:entry.phase,status:'Beta',description:entry.model.explanation,model:entry.model.explanation,
    renderer:entry.spatial?'Canvas 2D / WebGL2':'Canvas 2D',engineDependencies:entry.spatial?['experiment-framework','webgl-engine']:['experiment-framework'],
    formulaMetadata:entry.model.formula,parameters:entry.model.parameters,presets:[{name:'Default',values}],objectives:[entry.objective],
    exports,mobile:true,limitations:entry.model.explanation,related:(near.length?near:existing).slice(0,3).map(e=>e.id)});
}
await writeFile('catalogue/experiments.json',JSON.stringify(catalogue,null,2)+'\n');
await writeFile('catalogue/experiment-index.json',JSON.stringify(catalogue.map(({id,code=null,studioId,slug,name,category,difficulty,phase,status,description,model,formulaMetadata,related,mathverseRoute=null})=>({id,code,studioId,slug,name,category,difficulty,phase,status,description,model,formulaMetadata,related,mathverseRoute})))+'\n');
const rows=catalogue.map(e=>`| ${studioData[e.studioId-1].name} | ${e.name} | ${e.category} | ${e.phase} | ${e.status} | ${e.model} | ${e.objectives[0]} |`);
await writeFile('docs/EXPERIMENT-CATALOGUE.md',['# Experiment catalogue','','The original studio targets total 1,380. The catalogue also includes '+crossStudio.length+' cross-studio projects and '+expansion.length+' expansion experiments, for '+catalogue.length.toLocaleString('en-US')+' entries. Beta entries are interactive educational demonstrations. Upcoming entries are planning records. See the [Phase 2 implementation report](PHASE-02-IMPLEMENTATION.md) for the flagship status and extra builder routes.','','| Studio | Experiment | Category | Phase | Status | Intended model | Interaction |','| --- | --- | --- | --- | --- | --- | --- |',...rows,''].join('\n'));
console.log('Generated '+catalogue.length+' experiment records.');





