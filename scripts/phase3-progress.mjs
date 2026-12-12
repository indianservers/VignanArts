import { readFile,writeFile } from 'node:fs/promises';
const optional=async file=>readFile(file,'utf8').catch(error=>error.code==='ENOENT'?'':Promise.reject(error));
const [catalogue,builders,conformers]=await Promise.all(['catalogue/experiments.json','catalogue/builders.json','assets/scientific-data/pubchem-conformers.json'].map(async f=>JSON.parse(await readFile(f,'utf8'))));
const [math,baseline,build,browser,metrics,phase1,phase2]=await Promise.all(['phase3-model-tests.log','phase3-baseline-build.log','phase3-production-build.log','phase3-browser.log','phase3-browser-metrics.json','phase3-phase1-regression.log','phase3-phase2-regression.log'].map(f=>optional('artifacts/'+f)));
const runs=(s)=>(s.match(/built in \d/g)??[]).length;
const studioResults=Object.fromEntries(['CHEM','BIO','QTM'].map(prefix=>{
 const items=catalogue.filter(e=>e.code?.startsWith(prefix+'-'));
 const count=status=>items.filter(x=>x.status===status).length;
 return [prefix,{target:items.length,available:count('Available'),beta:count('Beta'),experimental:count('Experimental'),upcoming:count('Upcoming'),builders:builders.filter(e=>e.phase===3&&e.code.startsWith(prefix+'-')).length}];
}));
const verification={
 testsPassed:Number(math.match(/pass (\d+)/)?.[1]??0),testsFailed:Number(math.match(/fail (\d+)/)?.[1]??0),baselineBuilds:runs(baseline),productionBuilds:runs(build),
 phase3BrowserPassed:browser.includes('Verified Phase 3 online and offline'),
 phase1RegressionPassed:phase1.includes('Verified portal, 19 studios'),
 phase2RegressionPassed:phase2.includes('Verified 210 flagship experiments online and offline'),
 browserMetrics:metrics?JSON.parse(metrics):null
};
const batches=[
 ['3A','implemented','Audit, shared scientific algorithms, lazy loading and procedural WebGL.'],
 ['3B','beta','Atomic accounting, shape demonstrations, bonding and periodic trends.'],
 ['3C','beta','Molecular editor, reference conformers, orbital projections and phase-colored point clouds.'],
 ['3D','beta','Neutral equation balancing, kinetics, solutions and crystal geometry.'],
 ['3E','beta','Conceptual cells, diffusion, process views, 3D cell explorer and simulated microscope.'],
 ['3F','beta','Short classroom motifs, translation, inheritance probabilities and population-genetics models.'],
 ['3G','beta','Labeled schematic anatomy and illustrative physiological models.'],
 ['3H','beta','Typed complex state, gates, sampling, measurement, reduced states and correlations.'],
 ['3I','beta','Circuit editor, small algorithms, analytical potential examples and free Gaussian wave visualization.'],
 ['3J',verification.phase3BrowserPassed&&verification.phase1RegressionPassed&&verification.phase2RegressionPassed&&verification.productionBuilds===20?'verified':'in-progress','Builds, mathematical tests, browser/offline tests and screenshot comparisons.']
].map(([batch,status,summary])=>({batch,status,summary}));
const data={phase:3,studioResults,localComputedConformers:conformers.length,verification,batches,remaining:[
 'Promote Beta routes after targeted scientific and teaching review.',
 'Extend anatomical meshes and process stories, device performance benchmarks, and richer per-experiment learning material.',
 'Add validated orbital surface meshing, general wave-potential editor and additional chemistry file formats.',
 'Extend editor-local projects with named configurations and import/export support where absent.'
]};
await writeFile('catalogue/phase3-progress.json',JSON.stringify(data,null,2)+'\n');
console.log(JSON.stringify({studioResults,verification},null,2));
