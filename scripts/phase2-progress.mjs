import { readFile, writeFile } from 'node:fs/promises';
const read=async path=>readFile(path,'utf8').catch(error=>error.code==='ENOENT'?'':Promise.reject(error));
const [catalogueRaw,buildersRaw,math,build,baseline,phase1,phase2,timingRaw]=await Promise.all([
  'catalogue/experiments.json','catalogue/builders.json','artifacts/phase2-model-tests.log','artifacts/phase2-production-build.log',
  'artifacts/phase2-baseline-build.log','artifacts/phase2-phase1-regression.log','artifacts/phase2-browser.log','artifacts/phase2-browser-metrics.json'
].map(read));
const entries=JSON.parse(catalogueRaw);
const builders=JSON.parse(buildersRaw);
const codes=['PHY','OPT','REL'];
const studioResults=Object.fromEntries(codes.map(code=>{
  const items=entries.filter(e=>e.code?.startsWith(code+'-'));
  const count=status=>items.filter(e=>e.status===status).length;
  return [code,{target:items.length,available:count('Available'),beta:count('Beta'),experimental:count('Experimental'),upcoming:count('Upcoming'),builders:builders.filter(b=>b.code.startsWith(code+'-')).length}];
}));
const metric=(pattern)=>Number(math.match(pattern)?.[1]??0);
const measurements=timingRaw?JSON.parse(timingRaw):null;
const buildCount=(value)=>(value.match(/built in \d/g)??[]).length;
const completed={
  baselineBuilds:buildCount(baseline),
  productionBuilds:buildCount(build),
  mathematicalChecksPassed:metric(/pass (\d+)/),
  mathematicalChecksFailed:metric(/fail (\d+)/),
  phase1RegressionPassed:phase1.includes('Verified portal, 19 studios'),
  phase2BrowserPassed:phase2.includes('Verified 210 flagship experiments online and offline'),
  browserMeasurements:measurements
};
const batches=[
 ['2A','implemented','Baseline audit, registry assumptions corrected, phase-specific model loading, numerical tools, visual profiles.'],
 ['2B','beta','Physics mechanics, collisions, rotation, coupled and driven oscillators. Broader interaction and scientific review remain.'],
 ['2C','beta','Physics gravitational trajectories, softened fields, magnetism and analytical circuit models.'],
 ['2D','beta','Thermal and modern physics models. Builder topology and visual depth remain limited.'],
 ['2E','beta','Ray-surface intersection, reflection and refraction, paraxial lenses.'],
 ['2F','beta','Wave and polarization models, thin-ray optical bench and instrument approximations. Expansion of bench component library remains.'],
 ['2G','beta','Inertial event and clock models, relativistic momentum and kinematics. Multi-object scenario editing remains.'],
 ['2H','beta','Schwarzschild observables, deflection, point-mass lensing, RK4 null geodesics and educational advanced diagrams.'],
 ['2I','partial','Parameter presets, local prediction checks, comparison, classroom and exports. Comprehensive authored learning content and challenge coverage remain.'],
 ['2J',completed.phase1RegressionPassed&&completed.phase2BrowserPassed&&completed.productionBuilds===20?'verified':'in-progress','Document observed test results, offline behavior, performance and visual checks.']
].map(([batch,status,summary])=>({batch,status,summary}));
const result={phase:2,studioResults,verification:completed,batches,remaining:[
  'Strengthen high-fidelity reference artwork and model-specific 3D beyond the selected views.',
  'Expand optical components, circuit topology, mechanical construction and arbitrary worldline editing.',
  'Add authored scenario presets, complete per-experiment learning content and more mechanism-specific challenges.',
  'Add chart and equation artwork export, 2D pinch/pan, annotation and advanced scientific measurement tools.',
  'Promote Beta experiments only after focused independent scientific and device validation.'
]};
await writeFile('catalogue/phase2-progress.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({studioResults,verification:completed},null,2));
