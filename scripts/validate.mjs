import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
const parse=async path=>JSON.parse(await readFile(path,'utf8'));
const [studios,experiments,roadmap]=await Promise.all(['studios','experiments','roadmap'].map(s=>parse('catalogue/'+s+'.json')));
assert.equal(studios.length,19);
const expansionPhases=[11,12,13];
for(const phase of expansionPhases)assert.equal(experiments.filter(e=>e.phase===phase).length,50);
assert.equal(experiments.length,1550);
assert.deepEqual(roadmap.map(r=>r.phase),Array.from({length:13},(_,i)=>i+1));
assert.equal(new Set(experiments.map(e=>e.id)).size,experiments.length);
for(const studio of studios){
 const items=experiments.filter(e=>e.studioId===studio.id);
 const added=studio.id<=12?3:2;
 for(const phase of expansionPhases)assert.equal(items.filter(e=>e.phase===phase&&e.status==='Beta').length,added);
 assert.equal(items.filter(e=>!e.id.startsWith('cross.')&&e.phase<=10).length,studio.target);
 const prefix={1:'PHY',2:'CHEM',3:'MEC',4:'FLU',5:'OPT',6:'COS',7:'EAR',8:'ECO',9:'WTH',10:'MUS',11:'ILL',12:'REL',13:'MAT',14:'BIO',15:'QTM',16:'ROB',17:'AI',18:'OCN',19:'ARC'}[studio.id];
 if(prefix){
   const sequence=items.filter(e=>e.code&&!e.id.startsWith('cross.')).map(e=>e.code);
   assert.deepEqual(sequence,Array.from({length:studio.target+expansionPhases.length*added},(_,i)=>prefix+'-'+String(i+1).padStart(3,'0')));
 }else assert.equal(items.filter(e=>e.status!=='Upcoming'&&!e.id.startsWith('cross.')).length,2);
 assert.equal(new Set(items.map(e=>e.slug)).size,items.length);
 assert.equal(studio.port,5700+studio.id);
 const root='studios/'+studio.slug+'/';
 for(const file of ['main.tsx','vite.config.ts','package.json','README.md','public/icon.svg','public/manifest.webmanifest'])await access(root+file);
 const manifest=await parse(root+'public/manifest.webmanifest');
 assert.equal(manifest.name,studio.name);
 assert.equal(manifest.start_url,'./');
 for(const icon of manifest.icons)await access(root+'public/'+icon.src);
}
const portal=await parse('portal/public/manifest.webmanifest');
assert.equal(portal.name,'AIMER Discovery Studios');
for(const icon of portal.icons)await access('portal/public/'+icon.src);
for(const item of experiments)for(const related of item.related)assert.ok(experiments.some(e=>e.id===related));
console.log('Validated '+studios.length+' studios, '+experiments.length+' experiments and '+roadmap.length+' roadmap phases.');
