import {verifyConceptBatch} from './concept-batch-browser.mjs';

const selected = [
 '6.79','6.80',
 ...'3 4 5 6 7 8 9 11 12 13 15 16 17 18 21 22 24 25 26 27 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56'
  .split(' ').map(n=>'7.'+n)
];
await verifyConceptBatch({
 selected,
 capture:process.env.EARTH_BATCH_SCREENSHOTS,
 imageIds:['6.79','6.80','7.3','7.18','7.27','7.31','7.41','7.46','7.55'],
 drags:[
  {id:'6.80',equal:true,from:[.32+.115*1.175,-.01],to:[.32,-.01]},
  {id:'7.3',equal:false,from:[-.77+160*.00475,.45],to:[.52,.45]},
  {id:'7.42',equal:false,from:[-.56,.61-.078*7.4],to:[-.56,-.41]}
 ]
});
