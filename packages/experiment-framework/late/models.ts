import {music} from './music-models';
import {fundamentalMusic} from './weather-music-fundamentals';
import {weatherMusicProduction} from './weather-music-production';
import {weatherMusicMiddle} from './weather-music-middle';
import {listeningMusic} from './weather-music-listening';
import {finalMusic} from './weather-music-final';
import {musicIllusionHarmony} from './music-illusion-harmony';
import {signalMusic} from './music-illusion-signals';
import {perceptionIllusions} from './music-illusion-perception';
import {illusionStudioGrouping} from './music-illusion-grouping';
import {illusionNextGeometry} from './illusion-next-geometry';
import {illusionNextSurfaces} from './illusion-next-surfaces';
import {illusionNextViewpoints} from './illusion-next-viewpoints';
import {illusionNextPerception} from './illusion-next-perception';
import {cueMeasurementIllusions} from './illusion-contour-measurement';
import {illusionFinalBatch} from './illusion-final-batch';
import {ai,transformer,reinforcement} from './ai-models';
import {aiScoreDiagnostics} from './upcoming-ai-score-diagnostics';
import {aiNextFoundations} from './ai-next-foundations';
import {aiNextLearning} from './ai-next-learning';
import {aiNextInspection} from './ai-next-inspection';
import {aiCompletionModels} from './ai-completion-models';
import {aiCompletionDiagnostics} from './ai-completion-diagnostics';
import {illusions,illusionBuilder} from './illusion-models';
import {models} from '../models';
import {lab,type Bank,type Model} from '../combined/tools';

const illusionStimuli=Object.fromEntries(Object.entries({
 ...illusionNextGeometry,...illusionNextSurfaces,...illusionNextViewpoints,...illusionNextPerception,...cueMeasurementIllusions,...illusionFinalBatch
}).map(([slug,definition])=>[slug,{...definition,stimulus:true}]));

export const lateModels:Record<number,Bank>={
 10:{...music,...fundamentalMusic,...weatherMusicProduction,...weatherMusicMiddle,...listeningMusic,...finalMusic,...musicIllusionHarmony,...signalMusic},
 11:{...illusions,...perceptionIllusions,...illusionStudioGrouping,...illusionStimuli},
 17:{...ai,...aiScoreDiagnostics,...aiNextFoundations,...aiNextLearning,...aiNextInspection,...aiCompletionModels,...aiCompletionDiagnostics}
};
export const lateBuilders:[number,string,string,string,string,Model?][]=[
 [10,'MUS-COMPOSE','Music Composition Studio','Schedule a multitrack composition, audition notes, and export audio or MIDI.','f=440\x5c,2^{(n-69)/12}'],
 [10,'MUS-CLASSICAL','Indian Classical Music Laboratory','Hear and compare selected swara structures with an adjustable tonic.','f_n/f_0=2^{n/12}'],
 [10,'MUS-TALA','Rhythm and Tala Builder','Compare subdivisions and two clock-synchronized pulse patterns.','T=60N/BPM'],
 [11,'ILL-PLAY','Illusion Playground',illusionBuilder.explanation,illusionBuilder.formula,illusionBuilder],
 [11,'ILL-GEOMETRY','Impossible Geometry Laboratory','Rotate the procedural triangle and inspect its construction from different angles.',models['11.2'].formula,models['11.2']],
 [11,'ILL-PERCEPTION','Line Length Perception Test','Make a static length judgment and compare it with the actual geometry.','L_2-L_1'],
 [13,'MAT-FORMULA','Custom Formula Laboratory','Plot bounded user-entered mathematics with the MATHVERSE expression parser.','y=f(x)'],
 [13,'MAT-ART','Mathematical Art Generator','Compose and export layered procedural mathematics in MATHVERSE.','\\mathbf p(t)=(x(t),y(t))'],
 [17,'AI-NET','Neural Network Builder','Train and inspect a seeded multilayer binary classifier in the browser.','p=\\sigma(Wx+b)'],
 [17,'AI-VISION','Computer Vision Laboratory','Apply computed image filters and inspect pixels using local images.','G=K*I'],
 [17,'AI-ATTENTION','Transformer and LLM Explorer',transformer.explanation,transformer.formula,transformer],
 [17,'AI-RL','Reinforcement Learning Playground',reinforcement.explanation,reinforcement.formula,reinforcement]
];
for(const [id,,name,,,definition] of lateBuilders)if(definition)lab(lateModels[id],name,definition);
