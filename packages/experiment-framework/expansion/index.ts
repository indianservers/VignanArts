import studios from '../../../catalogue/studios.json';
import {expansionFundamentals} from './fundamentals';
import {expansionPlanetSound} from './planet-sound';
import {expansionPerceptionMath} from './perception-math';
import {expansionApplied} from './applied';
import {expansionFundamentalsTwo} from './fundamentals-two';
import {expansionPlanetSoundTwo} from './planet-sound-two';
import {expansionPerceptionMathTwo} from './perception-math-two';
import {expansionAppliedTwo} from './applied-two';
import {expansionFundamentalsThree} from './fundamentals-three';
import {expansionPlanetSoundThree} from './planet-sound-three';
import {expansionMusicThree} from './music-three';
import {expansionPerceptionMathThree} from './perception-math-three';
import {expansionAppliedThree} from './applied-three';

const counters=new Map(studios.map(studio=>[studio.id,studio.target]));

// The base studio targets are the numbering boundaries for the original catalogue.
const batches=[
 {phase:11,entries:[...expansionFundamentals,...expansionPlanetSound,...expansionPerceptionMath,...expansionApplied]},
 {phase:12,entries:[...expansionFundamentalsTwo,...expansionPlanetSoundTwo,...expansionPerceptionMathTwo,...expansionAppliedTwo]},
 {phase:13,entries:[...expansionFundamentalsThree,...expansionPlanetSoundThree,...expansionMusicThree,...expansionPerceptionMathThree,...expansionAppliedThree]}
];
export const expansion=batches.flatMap(({phase,entries})=>entries.map(entry=>{
 const previous=counters.get(entry.studioId);
 if(previous===undefined)throw Error('Unknown expansion studio '+entry.studioId);
 const number=previous+1;
 counters.set(entry.studioId,number);
 return {...entry,id:entry.studioId+'.'+number,number,phase};
})).sort((a,b)=>a.phase-b.phase||a.studioId-b.studioId||a.number-b.number);

export function loadExpansion(id:string){
 const entry=expansion.find(lab=>lab.id===id);
 return entry&&{...entry.model,spatial:entry.spatial};
}
