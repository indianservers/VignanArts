import assert from 'node:assert/strict';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const selected=[
 ...Array.from({length:6},(_,i)=>'8.'+(55+i)),
 ...'3 4 5 7 8 10 13 14 17 18 19 20 21 22'.split(' ').map(n=>'9.'+n),
 ...Array.from({length:30},(_,i)=>'9.'+(23+i))
];
assert.equal(selected.length,50);
const radarX=range=>-.79+1.58*range/280;
await verifyConceptBatch({
 selected,
 capture:process.env.WEATHER_BATCH_SCREENSHOTS,
 imageIds:['8.55','8.57','8.59','8.60','9.3','9.10','9.18','9.22','9.25','9.28','9.36','9.42','9.45','9.49','9.51','9.52'],
 drags:[
  {id:'8.60',from:[-.36+.0185*4,0],to:[-.36+.0185*16,0]},
  {id:'9.51',from:[radarX(125),-.71],to:[radarX(240),-.71]},
  {id:'9.52',from:[-.76,-.57+.99*.5/4],to:[-.76,-.57+.99*3.4/4]}
 ]
});
