import { SPROUT } from '../src/data/enemies';
import { testFairness } from './helpers/fairness';

testFairness([{ id: SPROUT.id, kind: 'projectile', easy: SPROUT.steps, hard: SPROUT.steps }]);
