import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{contents:"export * from './packages/experiment-framework/combined/architecture-next-site'; export * from './packages/experiment-framework/combined/architecture-next-structures';",
  resolveDir:process.cwd()},
 bundle:true,write:false,platform:'node',format:'esm'
});
const lab=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tolerance=1e-8)=>assert(Math.abs(a-b)<tolerance,a+' vs '+b);

test('Insulation reduces the slab thermal bridge and the uniform wall matches the reference',()=>{
 const open=lab.solveThermalBridge(1,0,.23),covered=lab.solveThermalBridge(1,.22,.23),uniform=lab.solveThermalBridge(1,.43,.23);
 assert(open.heat>covered.heat);
 near(uniform.heat,uniform.reference);
});

test('The screen can only shrink a fixed sight cone',()=>{
 const open=lab.isovist(-.28,-.41,48,145,0),closed=lab.isovist(-.28,-.41,48,145,1);
 assert(closed.area<open.area);
 assert(open.area<1.82*1.42);
 assert(open.boundary.every(([x,y])=>Math.abs(x)<.91001&&y>=-.72001&&y<=.70001));
});

test('Retarder placement changes interface pressure while preserving boundary conditions',()=>{
 const a=lab.wallMoisture(61,-7,4.75,0),b=lab.wallMoisture(61,-7,4.75,1);
 near(a[0].p,b[0].p);near(a.at(-1).p,b.at(-1).p);
 assert(a[1].p<b[1].p);
 for(const [i,v] of a.entries())near(v.t,b[i].t);
});

test('A network closure does not improve any shortest travel time',()=>{
 const a=lab.accessibilityRoute(0,.09,0),b=lab.accessibilityRoute(0,.09,1);
 assert(a.distances.every((cost,i)=>b.distances[i]>=cost-1e-9));
 near(b.distances[0],0);
});

test('Roof cells trace a strictly descending route to one sink',()=>{
 for(const blocked of [0,1]){
  const grid=lab.drainageGrid(.055,.025,blocked);
  assert(grid.sinks.every((s,i)=>s===-1||grid.heights[s]<grid.heights[i]));
  assert(grid.out.every(s=>grid.sinks[s]===-1));
  if(!blocked)assert(grid.out.every(s=>grid.drains.includes(s)));
  else assert(grid.out.some(s=>!grid.drains.includes(s)));
 }
});

test('Geodesic full-sphere triangles and clipped dome obey their construction',()=>{
 for(const frequency of [1,2,3,7]){
  const whole=lab.domeMesh(frequency,5,0),half=lab.domeMesh(frequency,5,1);
  assert.equal(whole.faces.length,20*frequency**2);
  assert.equal(whole.vertices.length,10*frequency**2+2);
  for(const p of whole.vertices)near(Math.hypot(...p),5);
  assert(half.vertices.every(p=>p[1]>=0&&Math.hypot(...p)<=5+1e-8));
 }
});

test('Equal-span beam satisfies the reactions and imposed support movement',()=>{
 const p=[5.5,11,30500,15],beam=lab.settledBeam(p),unsettled=lab.settledBeam([...p.slice(0,3),0]);
 near(beam.moment(0),0);near(beam.moment(11),0);near(beam.deflection(5.5),-.015);
 near(beam.outer*2+beam.center,2*5.5*11);
 near(unsettled.mid,-11*5.5**2/8);
});

test('The gridshell boundary stays pinned and relaxation decreases its last update',()=>{
 const early=lab.relaxedGridshell(8,1,.4,2),late=lab.relaxedGridshell(8,150,.4,2);
 assert(late.movement<early.movement);
 for(let i=0;i<9;i++)assert.deepEqual(late.vertices[i],early.vertices[i]);
});

test('The portal displacement responds to beam stiffness and reverses with load',()=>{
 const a=lab.portalSway(40,3.6,5.5,38000,38000),b=lab.portalSway(40,3.6,5.5,38000,76000);
 assert(b.drift<a.drift);
 near(a.displacement(0),0);near(a.displacement(1),a.drift);
 near(lab.portalSway(-40,3.6,5.5,38000,38000).drift,-a.drift);
});

test('Concrete heat generation warms the center while uniform no-heat curing stays uniform',()=>{
 const base=lab.cureProfile(.68,19,0,.48,28),warm=lab.cureProfile(.68,19,28,.48,28);
 assert(base.temps.every(t=>Math.abs(t-19)<1e-10));
 assert(warm.temps[11]>warm.temps[0]);
 near(warm.temps[0],warm.temps.at(-1));
});
