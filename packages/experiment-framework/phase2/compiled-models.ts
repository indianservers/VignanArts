import { mechanics } from './mechanics';
import { fields } from './fields';
import { thermal } from './thermal';
import { optics } from './optics';
import { relativity } from './relativity';
import { advancedPhysics, circuitBuilder, fieldBuilder, forceBuilder } from './advanced-physics';
import { advancedOptics, opticalBench } from './advanced-optics';
import { advancedRelativity, scenarioBuilder } from './advanced-relativity';

// Used by catalogue generation and regression tests. The UI loads one domain chunk.
export const phase2Models:Record<string,import('../models').Model>={...mechanics,...fields,...thermal,...optics,...relativity,...advancedPhysics,...advancedOptics,...advancedRelativity,
  'PHY-FORCE':forceBuilder,'PHY-FIELD':fieldBuilder,'PHY-CIRCUIT':circuitBuilder,'OPT-BENCH':opticalBench,'REL-SCENARIO':scenarioBuilder};
