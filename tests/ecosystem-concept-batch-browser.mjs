import assert from 'node:assert/strict';
import {verifyConceptBatch} from './concept-batch-browser.mjs';

const selected = [
 '7.57','7.58','7.59','7.60',
 ...'3 4 5 6 7 9 11 12 14 15 16 17 18 19 21 22 23 24 26 27 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54'
  .split(' ').map(n=>'8.'+n)
];
assert.equal(selected.length,50);
await verifyConceptBatch({
 selected,
 capture:process.env.ECOSYSTEM_BATCH_SCREENSHOTS,
 imageIds:['7.57','7.58','7.59','7.60','8.3','8.7','8.18','8.26','8.27','8.32','8.37','8.45','8.54'],
 drags:[{id:'8.54',from:[-.29,.34+.50*.15],to:[-.29,.34+.50*.43]}]
});
