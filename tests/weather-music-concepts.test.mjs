import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';

const {outputFiles}=await build({
 stdin:{
  contents:[
   'export {deformationGradient,dropFall,saturatedAscent,saturationPressure,squallLineState} from "./packages/experiment-framework/combined/weather-music-geometry";',
   'export {roomAcoustics} from "./packages/experiment-framework/late/weather-music-fundamentals";',
   'export {earlyReflections} from "./packages/experiment-framework/late/weather-music-room";',
   'export {pistonResponse} from "./packages/experiment-framework/late/weather-music-listening";',
   'export {renderPreview} from "./packages/experiment-framework/late/music-preview";',
   'export {combinedModels} from "./packages/experiment-framework/combined/models";',
   'export {lateModels} from "./packages/experiment-framework/late/models";'
  ].join('\n'),
  resolveDir:process.cwd()
 },
 bundle:true,platform:'node',format:'esm',write:false
});
const {deformationGradient,dropFall,saturatedAscent,saturationPressure,squallLineState,
 roomAcoustics,earlyReflections,pistonResponse,renderPreview,combinedModels,lateModels}=
 await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<=tol,a+' ≈ '+b);
const readings=(studio,slug,values)=>{
 const model=(studio===9?combinedModels:lateModels)[studio][slug];
 return Object.fromEntries(model.frame(values,0,[]).metrics);
};

test('Live Weather routes conserve meltwater and scale gust-front timing with distance',()=>{
 const snow=compress=>readings(9,'snow-to-liquid-ratio',[10,100,200,compress]);
 assert.equal(snow(0)['Water from either melted core'],'10 mm');
 assert.equal(snow(25)['Water from either melted core'],'10 mm');
 assert.ok(parseFloat(snow(25)['Your snow depth'])<parseFloat(snow(0)['Your snow depth']));
 const front=readings(9,'cold-pool-gust-fronts',[6,.65,4,8,8,2]);
 near(parseFloat(front['Station B arrival']),2*parseFloat(front['Station A arrival']),1e-4);
 near(parseFloat(front['Station C arrival']),parseFloat(front['Station A arrival'])/2,1e-4);
});

test('Live Music routes preserve mode frequency and predict audible timing and folds',()=>{
 const mode=probe=>readings(10,'room-modal-frequencies',[6,4,3,0,probe]);
 assert.equal(mode(0)['Mode frequency'],mode(.5)['Mode frequency']);
 near(parseFloat(mode(.5)['Microphone amplitude']),0);
 assert.equal(readings(10,'directivity-of-a-loudspeaker',[.22,1700,0])['Off-axis level'],'0 dB');
 assert.equal(readings(10,'aliasing-in-downsampling',[9000,2,0,0])['Folded tone'],'3,000 Hz');
 assert.equal(readings(10,'tuplet-alignment',[4,6,1.5,0,0])['Coincidences per repeated cycle'],'2');
 assert.equal(readings(10,'tempo-ramp',[60,120,4,50])['Beats elapsed over ramp'],'6 beats');
});

test('Weather parcel and deformation models reproduce physical limiting cases',()=>{
 near(saturationPressure(0),6.112);
 assert(saturationPressure(25)-saturationPressure(20)>saturationPressure(5)-saturationPressure(0));
 for(const start of [0,20,30]){
  const plume=saturatedAscent(start,1000);
  near(plume(0).moist,plume(0).dry);
  assert(plume(5).moist>plume(5).dry);
  assert(plume(5).lapse>plume(0).lapse);
 }
 assert(deformationGradient(.03,5,0).factor>1&&deformationGradient(.03,5,Math.PI/2).factor<1);
 near(deformationGradient(0,5,.73).factor,1);
 near(dropFall(1.1,100,2).diameter,1.1);
 assert.equal(dropFall(.7,30,2).diameter,0);
 const balanced=squallLineState(4,.8,1).speed;
 near(squallLineState(4,.8,balanced).tilt,0);
});

test('Room acoustics preserve image-path lengths and piston response at the first null',()=>{
 assert(roomAcoustics(185,2,.58).decay>roomAcoustics(185,0,.58).decay);
 const room=earlyReflections(7.5,5.8,.61,.74,.31);
 assert(room.paths.slice(1).every(p=>p.seconds>room.paths[0].seconds&&p.gain<room.paths[0].gain));
 for(const {bounce,distance} of room.paths.slice(1)){
  near(Math.hypot(bounce[0]-room.source[0],bounce[1]-room.source[1])+
    Math.hypot(bounce[0]-room.listener[0],bounce[1]-room.listener[1]),distance);
 }
 const angle=Math.asin(3.83170597*343/(Math.PI*.4*2000));
 near(pistonResponse(.4,2000,0),1);
 near(pistonResponse(.4,2000,angle),0);
});

test('PCM preserves stereo separation, tapers endpoints, and bounds the sample amplitude',()=>{
 const {channels,sampleRate}=renderPreview(.2,t=>[2*Math.cos(t*2000),.5*Math.sin(t*2000)]);
 assert.equal(sampleRate,24000);
 assert.equal(channels.length,2);
 assert.equal(channels[0].length,4800);
 for(const data of channels){
  near(data[0],0);near(data.at(-1),0);
  assert(data.every(sample=>Number.isFinite(sample)&&Math.abs(sample)<=1));
 }
 const peak=data=>data.reduce((max,sample)=>Math.max(max,Math.abs(sample)),0);
 assert(peak(channels[0])>3.9*peak(channels[1]));
});

test('All 42 newly released Music Studio auditions generate audible PCM from their default parameters',async()=>{
 const catalogue=JSON.parse(await readFile('catalogue/experiments.json','utf8'));
 const selected=new Set('6 8 9 10 11 12 13 14 16 17 19 20 22 23 24 25 26 27 28 29 30 31 32 34 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 52 53 54'.split(' ').map(s=>'10.'+s));
 const entries=catalogue.filter(entry=>selected.has(entry.id));
 assert.equal(entries.length,42);
 for(const entry of entries){
  const model=lateModels[10][entry.slug];
  assert.equal(entry.status,'Beta',entry.id);
  assert.equal(typeof model?.audition,'function',entry.name);
  const {channels,sampleRate}=model.audition(model.parameters.map(p=>p.value));
  assert(sampleRate>=8000&&sampleRate<=48000,entry.name);
  assert(channels.length===1||channels.length===2,entry.name);
  const sizes=new Set(channels.map(c=>c.length));
  assert(sizes.size===1&&channels[0].length>=1000,entry.name);
  assert(channels.every(c=>c.every(v=>Number.isFinite(v)&&Math.abs(v)<=1)),entry.name);
  assert(channels.some(c=>c.some(v=>Math.abs(v)>.004)),entry.name);
 }
});
