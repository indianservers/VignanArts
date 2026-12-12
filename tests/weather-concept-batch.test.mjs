import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';

const bundle=await build({
 stdin:{
  contents:[
   'export * from "./packages/experiment-framework/combined/field-process-geometry";',
   'export {combinedModels} from "./packages/experiment-framework/combined/models";'
  ].join('\n'),
  resolveDir:process.cwd()
 },
 bundle:true,platform:'node',format:'esm',write:false
});
const {radarBeamHeight,dryParcelState,gapRadius,canopyLight,seedlingHeights,radialTail,combinedModels}=
 await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol,a+' ≈ '+b);

test('Radar altitudes preserve the antenna datum, beam edge order and refraction geometry',()=>{
 near(radarBeamHeight(0,.75,4/3,.22),.22);
 const low=radarBeamHeight(120,.75-.475,4/3,.22);
 const middle=radarBeamHeight(120,.75,4/3,.22);
 assert(low<middle&&middle<radarBeamHeight(120,.75+.475,4/3,.22));
 assert(radarBeamHeight(240,.75,4/3,.22)>middle);
 assert(radarBeamHeight(120,.75,1,.22)>middle);
});

test('Unsaturated parcel buoyancy changes sign when its temperature crosses the environment',()=>{
 const neutral=dryParcelState(4/(9.8-6.5),6.5,4);
 near(neutral.parcel,neutral.environment);
 near(neutral.buoyancy,0);
 assert(dryParcelState(.5,6.5,4).buoyancy>0);
 assert(dryParcelState(2,6.5,4).buoyancy<0);
 near(dryParcelState(2,9.8,0).buoyancy,0);
});

test('Seasonal redistribution conserves annual litterfall and matched dispersal kernels have the same mean',()=>{
 const litter=combinedModels[8]['litterfall-seasonality'];
 for(const share of [0,70,100]){
  const series=litter.frame([share,292,8,420,263],0,[]).data[0].points;
  near(series.reduce((sum,[,daily])=>sum+daily,0),420);
 }
 for(const kernel of [0,1]){
  near(radialTail(0,26,kernel),1);
  let accumulated=0;
  for(let i=0;i<10000;i++)accumulated+=.1*radialTail((i+.5)*.1,26,kernel);
  near(accumulated,26,1e-5);
 }
 assert(radialTail(104,26,0)>radialTail(104,26,1));
});

test('Gap closure reduces floor light and edge sites favor the shade-tolerant learner cohort',()=>{
 assert(gapRadius(11,.07,12)<gapRadius(11,.07,0));
 assert(canopyLight(1,11,.07,12)<canopyLight(1,11,.07,0));
 const [sunIn,shadeIn]=seedlingHeights(0,11,.025,12);
 const [sunOut,shadeOut]=seedlingHeights(18,11,.025,12);
 assert(sunIn>shadeIn&&shadeOut>sunOut);
});

test('Weather controls recover physical limits in rotation, humidity, and pressure forcing',()=>{
 const weather=combinedModels[9];
 const coriolis=weather['coriolis-deflection'];
 const end=(latitude)=>coriolis.frame([latitude,20,5],0,[]).data.map(s=>s.points.at(-1)[1]);
 near(end(0)[0],0);
 near(end(45)[0],-end(-45)[0]);
 near(end(45)[1],end(-45)[1]);
 const bulb=weather['wet-bulb-temperature'];
 near(parseFloat(bulb.frame([30,100,100],0,[]).metrics[0][1]),30);
 assert(parseFloat(bulb.frame([30,40,100],0,[]).metrics[0][1])<30);
 const pressure=weather['pressure-gradient-acceleration'];
 const accel=(difference,span)=>parseFloat(pressure.frame([difference,span,1,20],0,[]).metrics[0][1]);
 near(accel(4,200),-accel(-4,200));
 near(accel(4,100),2*accel(4,200));
});
