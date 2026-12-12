import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
const temporary=await mkdtemp(join(tmpdir(),'aimer-tests-'));
const entry=join(temporary,'models.mjs');
await build({stdin:{contents:"export * from './packages/experiment-framework/models.ts'; export * from './packages/experiment-framework/phase2/compiled-models.ts'; export {normalShock,areaMach,prandtlMeyer,friction} from './packages/experiment-framework/combined/fluid-hydraulics.ts'; export {piv,doubleGyre} from './packages/experiment-framework/combined/fluid-dynamics.ts'; export {ellipsePanels} from './packages/experiment-framework/combined/fluid-panel.ts'; export {crossModels} from './packages/experiment-framework/release-cross.ts'; export {loadExpansion} from './packages/experiment-framework/expansion'; export {decodeScene,atTime,transferValues} from './packages/experiment-framework/release-config.ts'; export {lateModels,lateBuilders} from './packages/experiment-framework/late/models.ts'; export {initialize,dataset,measure as measureNetwork,trainEpoch} from './packages/experiment-framework/late/network.ts'; export {attention,qGrid} from './packages/experiment-framework/late/ai-models.ts'; export {midiBytes,initialMix,isMix} from './packages/experiment-framework/late/audio.ts'; export {filterImage} from './packages/experiment-framework/late/vision.tsx'; export {combinedModels,combinedBuilders} from './packages/experiment-framework/combined/models.ts'; export {orbit,trophic} from './packages/experiment-framework/combined/space-earth-life.ts'; export {waveProperties,dewPoint} from './packages/experiment-framework/combined/water-air.ts'; export {inverseCCD,forward} from './packages/experiment-framework/combined/robotics.ts'; export {pavilion} from './packages/experiment-framework/combined/architecture.ts'; export {phase3Models} from './packages/experiment-framework/phase3/models.ts'; export {algorithm} from './packages/experiment-framework/phase3/quantum.ts'; export {nullGeodesic} from './packages/experiment-framework/phase2/advanced-relativity.ts'; export * from './packages/physics-engine/index.ts'; export * from './packages/physics-engine/phase2.ts'; export * from './packages/numerical-engine/index.ts'; export {angle as bondAngle,formula,balance,molarMass,excessPH,weakAcid} from './packages/numerical-engine/chemistry.ts'; export * from './packages/numerical-engine/biology.ts'; export {apply,circuit,probabilities,reduced,sample,measure,fourier} from './packages/numerical-engine/quantum.ts';",resolveDir:process.cwd()},bundle:true,platform:'node',format:'esm',outfile:entry});
const {models,combinedModels,combinedBuilders,orbit,trophic,waveProperties,dewPoint,inverseCCD,forward,pavilion, phase2Models,phase3Models,crossModels,loadExpansion,decodeScene,atTime,transferValues,lateModels,lateBuilders,normalShock,areaMach,prandtlMeyer,friction,piv,doubleGyre,ellipsePanels,initialize,dataset,measureNetwork,trainEpoch,attention,qGrid,midiBytes,initialMix,isMix,filterImage, projectile, refract, lorentz, pointLoad, integrate, astar, collision, boost, interval, addVelocity, properTime, schwarzschild, stationaryClock, pointLens, reflect, transmit, raySegment, malus, sinc, pointField, bisect,nullGeodesic,formula,balance,molarMass,bondAngle,weakAcid,excessPH,complement,codingRNA,translate,punnett,hardyWeinberg,exchange,drift,apply,circuit,probabilities,reduced,sample,measure,fourier,algorithm}=await import(pathToFileURL(entry).href);
await rm(temporary,{recursive:true});
const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,`${a} ≈ ${b}`);
test('projectile, refraction, relativity, beam, integration',()=>{
 const p=projectile(20,Math.PI/4,10);
 near(p.range,40); near(p.height,10); near(p.at(p.duration)[1],0);
 near(refract(Math.PI/6,1,1.5),Math.asin(1/3));
 assert.equal(refract(Math.PI/3,1.5,1),null);
 near(lorentz(.8),5/3);
 near(pointLoad(5,10,480,1000),10);
 near(integrate([1],1,([v])=>[v])[0],Math.E);
});
test('A* finds the shortest path and handles unreachable goals',()=>{
 assert.deepEqual(astar(3,0,8,new Set([1,4])),[0,3,6,7,8]);
 assert.deepEqual(astar(3,0,8,new Set([1,3])),[]);
});
test('Phase 2 contact impulses conserve momentum and respect restitution',()=>{
 const initial=collision([3,1],[0,-1],2,1,[1,0],1);
 near(2*initial.a[0]+initial.b[0],6);
 near(initial.a[0]**2+initial.a[1]**2+(initial.b[0]**2+initial.b[1]**2)/2,10.5);
 const sticky=collision([3,0],[0,0],2,1,[1,0],0);
 near(sticky.a[0],2);near(sticky.b[0],2);
 assert.ok(sticky.a[0]**2+sticky.b[0]**2/2<9);
});
test('Phase 2 ray intersections, TIR, diffraction and polarization',()=>{
 assert.deepEqual(raySegment([-1,0],[1,0],[0,-1],[0,1]),[0,0]);
 assert.deepEqual(reflect([1,0],[1,0]),[-1,0]);
 near(transmit([.5,-Math.sqrt(.75)],[0,1],1,1.5)[0],1/3);
 assert.equal(transmit([Math.sqrt(.75),-.5],[0,1],1.5,1),null);
 near(sinc(Math.PI),0);near(malus(Math.PI/3),.25);
});
test('Phase 2 invariant interval, curved-spacetime scales and lens roots',()=>{
 const [x,t]=boost(.3,.8,.7);
 near(interval(x,t),interval(.3,.8));near(addVelocity(.6,.6),1.2/1.36);
 near(properTime(10,.8),6);near(schwarzschild(1),2953.339,1);
 near(stationaryClock(2),Math.SQRT1_2);
 for(const image of pointLens(.2,1.3))near(image-1.3**2/image,.2);
});
test('Phase 2 multipole symmetry and bracketed roots',()=>{
 const a=pointField([0,0],[{position:[-1,0],strength:1},{position:[1,0],strength:1}],0);
 near(a.field[0],0);near(a.field[1],0);near(a.potential,2);
 near(bisect(x=>x*x-2,0,2),Math.SQRT2);
 assert.equal(bisect(x=>x*x+1,0,2),null);
});
const numeric=(frame,key)=>Number(frame.metrics.find(([label])=>label===key)?.[1].replaceAll(',','').split(' ')[0]);
test('Phase 2 selected model measurements match analytical limits',()=>{
 near(numeric(phase2Models['PHY-066'].frame([.4,2,1.5,1],0,[]),'Gyro-radius'),7.5);
 near(numeric(phase2Models['PHY-071'].frame([12,4],0,[]),'Current (A)'),3);
 near(numeric(phase2Models['PHY-081'].frame([300,24,1],0,[]),'Pressure'),8.314462618*300/24,.001);
 near(numeric(phase2Models['OPT-023'].frame([12,6,1],0,[]),'Image from last element'),12);
 near(numeric(phase2Models['OPT-044'].frame([60,.6,90],0,[]),'Normalized transmitted intensity'),.25);
 near(numeric(phase2Models['REL-032'].frame([10,2],0,[]),'Local clock rate'),Math.SQRT1_2,1e-6);
});
test('Phase 2 integrations distinguish capture from escape across the photon critical impact parameter',()=>{
 const captured=nullGeodesic(5),escaped=nullGeodesic(5.5);
 assert.match(captured.outcome,/horizon/);
 assert.match(escaped.outcome,/Escaped/);
 assert.ok(captured.radius<=2.01&&captured.radius>1.95);
 assert.ok(escaped.radius>=30);
});
test('Phase 2 builders resolve to real model definitions',async()=>{
 const builders=JSON.parse(await readFile('catalogue/builders.json','utf8')).filter(e=>e.phase===2);
 for(const entry of builders){
   const model=phase2Models[entry.code];assert.ok(model,entry.code);
   assert.ok(model.frame(model.parameters.map(p=>p.value),1,[]).metrics.length,entry.code);
 }
});
test('computed populations, qubit outcomes and neural training respond to the model',()=>{
 const pendulum=models['1.1'];
 const smooth=pendulum.frame([1.3,9.81,35,0],5,[]).data[1].points;
 near(smooth.at(-1)[1],smooth[0][1],1e-5);
 const decayed=pendulum.frame([1.3,9.81,35,.6],5,[]).data[1].points;
 assert.ok(decayed.at(-1)[1]<decayed[0][1]);
 const ecosystem=models['8.1'].frame([.72,.043,.57,.026],6,[]);
 assert.equal(ecosystem.data.length,2);
 assert.ok(ecosystem.data.every(series=>series.points.every(([,population])=>population>0)));
 for(let gate=1;gate<=5;gate++){
   const [a,b]=models['15.2'].frame([65,45,gate,30],0,[]).metrics;
   near(Number(a[1])+Number(b[1]),1,.0011);
 }
 const learning=models['17.2'].frame([95,.17,1],5,[]).data[0].points;
 assert.equal(learning.length,95);
 assert.ok(learning.at(-1)[1]<learning[0][1]);
});
test('Phase 3 exact composition, balancing, weak acid and bond geometry',()=>{
 assert.deepEqual(Object.fromEntries(formula('Ca(OH)2')),{Ca:1,O:2,H:2});
 for(const invalid of ['Uu','C0','(H2','H2O+','(H0)2','NaCl.2H2O'])assert.throws(()=>formula(invalid));
 assert.deepEqual(balance(['H2','O2'],['H2O']).coefficients,[2,1,2]);
 assert.deepEqual(balance(['Ca(OH)2','HCl'],['CaCl2','H2O']).coefficients,[1,2,1,2]);
 assert.throws(()=>balance(['O2'],['N2']));
 assert.equal(molarMass(formula('Og')),null);
 near(molarMass(formula('H2O')),18.015,.002);
 near(bondAngle([1,0,0],[0,0,0],[0,1,0]),90);
 near(excessPH(0),7); const h=weakAcid(.1,1e-5);near(h*h/(.1-h),1e-5);
});
test('Phase 3 classroom sequence algorithms, probabilities and conservation',()=>{
 assert.equal(complement('ATGGCTTAA'),'TACCGAATT');
 assert.deepEqual(translate(codingRNA('ATGGCTTAA')).map(r=>r.aminoAcid),['M','A','*']);
 assert.deepEqual(translate('AAUGGCUUAA',1).map(r=>r.aminoAcid),['M','A','*']);
 assert.deepEqual([...punnett('Aa','Aa').frequencies.values()],[.25,.5,.25]);
 near(hardyWeinberg(.3).reduce((a,b)=>a+b),1);
 near(exchange(.9,.1,.5,3).reduce((a,b)=>a+b),1);
 assert.deepEqual(drift(.5,50,10,17),drift(.5,50,10,17));
});
test('Phase 3 conformer cache has distinct PubChem CIDs and valid atomic geometry',async()=>{
 const records=JSON.parse(await readFile('assets/scientific-data/pubchem-conformers.json','utf8'));
 assert.ok(records.length>=50);
 assert.equal(new Set(records.map(r=>r.cid)).size,records.length);
 for(const r of records){
  assert.ok(Number.isInteger(r.cid)&&r.name.length);
  assert.ok(r.atoms.every(a=>formula(a.symbol).has(a.symbol)&&a.point.length===3&&a.point.every(Number.isFinite)));
  assert.ok(r.bonds.every(b=>b.a!==b.b&&r.atoms[b.a]&&r.atoms[b.b]&&[1,2,3].includes(b.order)));
 }
});
test('Phase 3 gate unitarity, Bell reductions, sampling, QFT and search',()=>{
 for(const gate of ['X','Y','Z','H']){
  const operations=[{gate,target:0},{gate,target:0}]; near(probabilities(circuit(1,operations))[0],1);
 }
 const bell=circuit(2,[{gate:'H',target:0},{gate:'X',target:1,controls:[0]}]);
 const p=probabilities(bell);near(p[0],.5);near(p[3],.5);near(p[1]+p[2],0);
 near(reduced(bell,0).purity,.5);near(probabilities(measure(bell,0,.9).state)[3],1);
 assert.deepEqual(sample(p,200,12),sample(p,200,12));
 const four=circuit(2,fourier(2),1); near(four[2],0);near(four[3],.5);near(four[4],-.5);near(four[7],-.5);
 for(let index=0;index<4;index++){const a=algorithm(48,index);near(probabilities(circuit(a.n,a.ops))[index],1);}
 assert.throws(()=>apply(bell,{gate:'X',target:0,controls:[0]}));
 const result=phase3Models['QTM-050'].frame([0,100],0,[]);near(result.data[0].points.reduce((s,[,p])=>s+p,0),1);
});
for(const spec of catalogue.filter(e=>e.status!=='Upcoming'&&!e.mathverseRoute&&e.id!=='2.1'&&!['CHEM-022','CHEM-041','QTM-041'].includes(e.code))){
 test(spec.name,()=>{
  const model=models[spec.id]??phase2Models[spec.code]??phase3Models[spec.code]??combinedModels[spec.studioId]?.[spec.slug]??lateModels[spec.studioId]?.[spec.slug]??crossModels[spec.id]??loadExpansion(spec.id);
  assert.ok(model);
  const defaults=model.parameters.map(p=>p.value);
  for(const values of [defaults,model.parameters.map(p=>p.min),model.parameters.map(p=>p.max)]){
    const frame=model.frame(values,2.75,[]);
    assert.ok(frame.lines.length||frame.dots.length);
    for(const value of [...frame.lines.flatMap(l=>l.points.flat()),...frame.dots.flatMap(d=>d.point),...(frame.data??[]).flatMap(s=>s.points.flat())]) assert.ok(Number.isFinite(value));
    assert.ok(frame.metrics.every(([,value])=>!value.includes('NaN')));
  }
 });
}
test('periodic data contains exactly elements 1–118 and leaves unknown weights null',async()=>{
 const rows=JSON.parse(await readFile('assets/scientific-data/elements.json','utf8'));
 assert.deepEqual(rows.map(r=>r.number),Array.from({length:118},(_,i)=>i+1));
 assert.equal(rows[0].weight,1.008);
 assert.equal(rows[117].weight,null);
});
test('Phases 4–6 flagship models render defaults and parameter extremes',()=>{
 for(const [,code,,definition] of combinedBuilders){
  for(const key of ['value','min','max']){
   const frame=definition.frame(definition.parameters.map(p=>p[key]),3,[]);
   assert.ok(frame.lines.length||frame.dots.length,code);
   assert.ok(frame.lines.flatMap(line=>line.points.flat()).every(Number.isFinite),code);
   assert.ok(frame.metrics.every(([,value])=>!value.includes('NaN')),code);
  }
 }
});
test('Phases 4–6 independent numerical properties',()=>{
 const target=[.5,.3],lengths=[.45,.36,.27],end=forward(lengths,inverseCCD(lengths,target,Math.PI)).at(-1);
 near(Math.hypot(end[0]-target[0],end[1]-target[1]),0,1e-4);
 const mesh=pavilion([5,8,100,0]);assert.equal(mesh.faces.length,1008);
 assert.ok(mesh.faces.flat().every(i=>i>=0&&i<mesh.vertices.length));
 const w=waveProperties(8,30);
 near(9.80665*w.k*Math.tanh(w.k*30),(Math.PI/4)**2,1e-9);
 near(waveProperties(5,200).group/waveProperties(5,200).phase,.5,1e-9);
 near(dewPoint(23,100),23,1e-9);
 const a=orbit(2,0),b=orbit(2,1);near(Math.hypot(a[0]-b[0],a[1]-b[1]),0,1e-9);
 for(const [,prey,predator] of trophic(50,0,.8,150,.02,.3,.2)){assert.ok(prey>=50&&prey<=150);assert.equal(predator,0);}
});
test('Cosmic Motion Lab has twenty finite views with distinct output',()=>{
 const definition=combinedModels[6]['cosmic-motion-lab'];
 const modes=definition.parameters[0].choices;
 assert.equal(modes.length,20);
 const signatures=modes.map((_,index)=>{
  const values=definition.parameters.map(parameter=>parameter.value);
  values[0]=index;
  values[1]=3;
  const frame=definition.frame(values,2,[]);
  assert.ok(frame.data.length>0);
  assert.ok(frame.data.every(series=>series.points.flat().every(Number.isFinite)));
  return JSON.stringify([frame.data,frame.lines,frame.metrics]);
 });
 assert.equal(new Set(signatures).size,modes.length);
});
test('Phases 7–8 fitted network, attention and Q-learning measurements',()=>{
 const layers=initialize([2,6,4,1],731),samples=dataset(0,181,144),validation=dataset(0,941,80);
 const initial=measureNetwork(layers,validation,'tanh').loss;
 for(let i=0;i<175;i++)trainEpoch(layers,samples,'tanh',.3,16);
 const result=measureNetwork(layers,validation,'tanh');
 assert.ok(result.loss<initial*.65);assert.ok(result.accuracy>=.85);
 attention(6,true,.45).forEach((row,i)=>{near(row.reduce((a,b)=>a+b,0),1);assert.ok(row.slice(i+1).every(v=>v===0));});
 const run=qGrid(64,180,.25,.4,.92,1);
 assert.deepEqual(run,qGrid(64,180,.25,.4,.92,1));
 assert.equal(run.path.at(-1),run.goal);
 assert.ok(run.path.every(cell=>!run.wall.has(cell)));
});
test('Phases 7–8 MIDI and image kernels use actual data',()=>{
 const mix=initialMix(),midi=midiBytes(mix);
 assert.ok(isMix(mix));assert.ok(!isMix({...mix,tempo:0}));
 assert.equal(Buffer.from(midi.subarray(0,4)).toString(),'MThd');
 assert.equal(new DataView(midi.buffer).getUint16(10),3);
 const flat=new Uint8ClampedArray([180,180,180,255,180,180,180,255]);
 assert.deepEqual(Array.from(filterImage(flat,2,1,1,128)),Array.from(flat));
 assert.deepEqual(Array.from(filterImage(flat,2,1,2,128)),[0,0,0,255,0,0,0,255]);
 for(const [,code,,,,definition] of lateBuilders)if(definition){
  const frame=definition.frame(definition.parameters.map(p=>p.value),1,[]);
  assert.ok(frame.lines.length||frame.dots.length,code);
 }
});
test('Phase 9 transfer bounds, project validation and timeline interpolation',()=>{
 const params=models['1.1'].parameters;
 const original=params.map(p=>p.value);
 assert.deepEqual(transferValues(params,[[0,1000000],[12,.5]]),original);
 const layer={id:'1.1',values:original,points:[],rotation:0,scale:1,opacity:1,caption:'',keys:[{parameter:0,end:params[0].max}]};
 const scene={version:1,layers:[layer],duration:8,art:false,blend:'screen',zoom:1};
 assert.deepEqual(decodeScene(JSON.stringify(scene),['1.1']),scene);
 assert.equal(decodeScene(JSON.stringify({...scene,layers:[layer,layer,layer,layer,layer]}),['1.1']),null);
 near(atTime(layer,params,.5)[0],(original[0]+params[0].max)/2);
});
test('Phase 9 cross-studio models match limiting cases',()=>{
 const energy=crossModels['cross.1'];
 assert.ok(energy.frame([.05,.5,0],0,[]).data[0].points.at(-1)[1]>0);
 assert.ok(Math.abs(energy.frame([.05,.5,2],0,[]).data[0].points.at(-1)[1])<1);
 const light=crossModels['cross.15'];near(light.frame([45,200],0,[]).data[0].points[24][1],.5);
 assert.equal(crossModels['cross.19'].frame([85,5,2,1,.5],0,[]).metrics[1][1],'0 W');
});
test('Continuation batch checks gas energy, bearing balance, and ideal Otto efficiency',()=>{
 const gas=crossModels['cross.2'];
 const energy=frame=>Number(frame.metrics.find(([name])=>name==='Mean translational energy')[1].split(' ')[0]);
 const speed=frame=>Number(frame.metrics.find(([name])=>name==='RMS speed')[1].split(' ')[0].replaceAll(',',''));
 const light=gas.frame([295,4],0,[]),heavy=gas.frame([295,16],0,[]);
 near(energy(light),energy(heavy));near(speed(light)/speed(heavy),2,1e-5);
 const bearing=combinedModels[3]['bearing-loads'];
 near(bearing.frame([.5,1000],0,[]).data[0].points[48][1],500);
 const otto=combinedModels[3]['otto-cycle-pressure-trace'].frame([9,2.7,1.4],0,[]);
 assert.deepEqual(otto.data[0].points[0],otto.data[0].points.at(-1));
});

test('Mechanical completion models preserve closed-form identities',()=>{
 const bank=combinedModels[3];
 const data=(name,v)=>bank[name].frame(v,0,[]).data[0].points;
 const rod=data('thermal-growth-allowance',[50,2,12]);near(rod.at(-1)[1],150*2*12/1000);
 const spring=(mode)=>data('spring-surge',[4,42,8,mode])[48][1];
 near(spring(0),2*spring(1),1e-9);
 const ellipse=data('elliptical-gears',[90,0,100]);assert.ok(ellipse.every(([,ratio])=>ratio===-1));
 const inversion=bank['peaucellier-straight-line-mechanism'];
 for(const angle of [-72,0,72]){
  const f=inversion.frame([angle,.23,.27],0,[]);
  assert.equal(f.metrics[0][1],f.metrics[2][1]);
 }
 const feedback=crossModels['cross.3'].frame([105,3,5,.38,.55],8,[]);
 assert.ok(Math.abs(feedback.data[0].points.at(-1)[1]-105)<6);
});

test('Fluid workshop analytical limits and numerical benchmarks',()=>{
 near(areaMach(1),1);
 near(normalShock(2).pressure,4.5);
 near(normalShock(1).density,1);
 near(prandtlMeyer(1),0);
 near(friction(1200,0),64/1200);
 for(const shift of [-7,0,5,7])assert.equal(piv(shift,.62).estimate[0],shift);
 for(const x of [0,2])near(doubleGyre(x,.41,2,.13,.19)[0],0,1e-10);
 for(const y of [0,1])near(doubleGyre(.61,y,2,.13,.19)[1],0,1e-10);
 const cylinder=ellipsePanels(1,0,64);
 near(Math.min(...cylinder.surface.map(p=>p.cp)),-3,.015);
 near(cylinder.residual,0,1e-10);
 near(cylinder.netSource,0,1e-10);
});
test('Conservative watershed pulse translates and approximately preserves its unit mass on the plotted window',()=>{
 const data=values=>crossModels['cross.4'].frame(values,0,[]).data[0].points;
 const points=data([.34,.13,12,11]);
 const peak=points.reduce((a,b)=>a[1]>b[1]?a:b);
 near(peak[0],.34*12,.2);
 const mass=points.slice(1).reduce((sum,[x,c],i)=>sum+(x-points[i][0])*(c+points[i][1])/2,0);
 near(mass,1,.005);
});

test('Cosmic observation models reproduce the limiting viewing geometries',()=>{
 const bank=combinedModels[6];
 const frame=(slug,values)=>bank[slug].frame(values,0,[]);
 const flux=(inclination)=>frame('eclipsing-binary-light-curve',[inclination,.65,.42,0]).data[0].points;
 near(flux(90)[0][1],1-.65**2/(1+.42*.65**2));
 assert.ok(flux(55).every(([,value])=>value===1));
 const asteroid=frame('asteroid-light-curve-rotation',[2.5,0,30]);
 assert.ok(asteroid.data[0].points.every(([,value])=>value===2.5));
 const doppler=(phase)=>parseFloat(frame('spectroscopic-radial-velocity',[120,90,phase]).metrics[1][1]);
 assert.ok(doppler(90)>0);
 near(doppler(90),-doppler(270));
 assert.ok(frame('pulsar-lighthouse',[35,35,5,0]).data[0].points.some(([,value])=>value===1));
 assert.ok(frame('pulsar-lighthouse',[35,70,5,0]).data[0].points.every(([,value])=>value===0));
});

test('Cosmic spatial diagrams agree with the geometry they illustrate',()=>{
 const bank=combinedModels[6];
 const frame=(slug,values)=>bank[slug].frame(values,0,[]);
 assert.equal(frame('lunar-phases',[0]).metrics[0][1],'0 %');
 assert.equal(frame('lunar-phases',[180]).metrics[0][1],'100 %');
 assert.equal(frame('tidal-locking',[0,170]).metrics[1][1],'Planet-facing');
 assert.equal(frame('tidal-locking',[1,170]).metrics[1][1],'Far side');
 const [left,right]=frame('parallax-triangulation',[6,1,0]).lines.slice(-2);
 for(const {points:[a,b,c]} of [left,right]){
  near((b[0]-a[0])*(c[1]-b[1]),(b[1]-a[1])*(c[0]-b[0]));
 }
});
