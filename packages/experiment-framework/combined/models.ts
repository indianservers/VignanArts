import {architecture,architectureBuilder} from './architecture';
import {assembly,gripper,mechanical} from './mechanical';
import {robotBuilder,gantry,robotics} from './robotics';
import {roboticsNextFoundations} from './robotics-next-foundations';
import {roboticsNextMechanics} from './robotics-next-mechanics';
import {roboticsNextKinematics} from './robotics-next-kinematics';
import {roboticsNextControl} from './robotics-next-control';
import {roboticsCompletionCore} from './robotics-completion-core';
import {roboticsCompletionMotion} from './robotics-completion-motion';
import {oceanNextFoundations} from './ocean-next-foundations';
import {oceanNextProcesses} from './ocean-next-processes';
import {oceanCompletionCoast} from './ocean-completion-coast';
import {oceanCompletionDynamics} from './ocean-completion-dynamics';
import {architectureNextDesign} from './architecture-next-design';
import {architectureNextSite} from './architecture-next-site';
import {architectureNextStructures} from './architecture-next-structures';
import {architectureFinalA} from './architecture-final-a';
import {architectureFinalB} from './architecture-final-b';
import {architectureFinalC} from './architecture-final-c';
import {fluid,flowBuilder,ocean,waveBuilder,weather,weatherBuilder} from './water-air';
import {cosmic,cosmicBuilder,earth,earthBuilder,ecosystem,ecosystemBuilder} from './space-earth-life';
import {lab,type Bank,type Model} from './tools';
import './foundations';
import './mechanical-batch';
import './mechanical-batch-2';
import './mechanical-statics';
import './mechanical-dynamics';
import './fluid-hydraulics';
import './fluid-dynamics';
import './cosmic-motion-batch';
import './cosmic-observation-batch';
import './astronomy-distance';
import './astronomy-encounters';
import './astronomy-stellar';
import './astronomy-sky-survey';
import './astronomy-galaxies';
import './astronomy-observing';
import './astronomy-coral-observing';
import {cosmicNext01} from './cosmic-next-01';
import './cosmic-next-02';
import './cosmic-next-03';
import './cosmic-next-04';
import './cosmic-earth-transition';
import './earth-geology-batch';
import './earth-surface-batch';
import './earth-systems-batch';
import './earth-ecosystem-transition';
import './ecosystem-landscapes-batch';
import './ecosystem-fieldwork-batch';
import './ecosystem-dynamics-batch';
import './ecosystem-field-processes-batch';
import './weather-probes-batch';
import './weather-structure-batch';
import './weather-processes-batch';
import './weather-observation-batch';
import './weather-music-weather';
import './robotics-geometry-starter';
import './upcoming-ocean-labs';
import './upcoming-architecture-labs';

Object.assign(cosmic,cosmicNext01);
Object.assign(robotics,roboticsNextFoundations,roboticsNextMechanics,roboticsNextKinematics,roboticsNextControl,roboticsCompletionCore,roboticsCompletionMotion);
Object.assign(ocean,oceanNextFoundations,oceanNextProcesses,oceanCompletionCoast,oceanCompletionDynamics);
Object.assign(architecture,architectureNextDesign,architectureNextSite,architectureNextStructures,architectureFinalA,architectureFinalB,architectureFinalC);

export const combinedModels:Record<number,Bank>={3:mechanical,16:robotics,19:architecture,4:fluid,18:ocean,9:weather,6:cosmic,7:earth,8:ecosystem};
export const combinedBuilders:[number,string,string,Model][]=[
 [3,'MEC-ASSEMBLY','Mechanical Assembly Builder',assembly],
 [3,'MEC-GRIPPER','Four-Finger Radial Cam Gripper',gripper],
 [16,'ROB-BUILDER','Robot Builder',robotBuilder],
 [16,'ROB-GANTRY','Chess Gantry and Gripper',gantry],
 [19,'ARC-BUILDER','Parametric Architecture Builder',architectureBuilder],
 [4,'FLU-TUNNEL','Virtual Wind Tunnel',flowBuilder],
 [18,'OCN-SIM','Interactive Ocean Simulator',waveBuilder],
 [9,'WTH-SANDBOX','Weather Sandbox',weatherBuilder],
 [6,'COS-MOTION','Cosmic Motion Lab',cosmicBuilder],
 [7,'EAR-DYNAMIC','Dynamic Earth Simulator',earthBuilder],
 [8,'ECO-BUILD','Create Your Own Ecosystem',ecosystemBuilder]
];
for(const [id,,name,definition] of combinedBuilders)lab(combinedModels[id],name,definition);

