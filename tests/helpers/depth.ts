import { deepen } from '../../src/core/depth';
import type { BossDef } from '../../src/data/boss-types';
import { DEPTH } from '../../src/data/depth';
import { testBoss } from './boss';

/** The whole fairness check at the deepest tier. One file per boss, so they run at the same time. */
export const testDeepest = (def: BossDef): void => testBoss(deepen(def, DEPTH.max), 0.2, 0.13, true);
