import { biology,cellExplorer,crosses,microscope } from './biology';
import { crystal,experiments,moleculeModel,orbital } from './chemistry';
import { quantum } from './quantum';
import { anatomy,body } from './anatomy';
import { physiology } from './physiology';
import { chemistryExtra } from './chemistry-extra';
import type { Model } from '../models';
export const phase3Models:Record<string,Model>={...biology,...anatomy,...physiology,...experiments,...chemistryExtra,...quantum,'CHEM-ORBITAL':orbital(),'CHEM-CRYSTAL':crystal,'CHEM-MOLECULE':moleculeModel,'BIO-CELL':cellExplorer,'BIO-MICRO':microscope,'BIO-CROSS':crosses,'BIO-BODY':body,'QTM-BLOCH':quantum['QTM-010']};
