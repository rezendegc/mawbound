import { PROJECTILE_PATTERNS } from '../src/data/patterns/projectile';
import { testFairness } from './helpers/fairness';

testFairness(PROJECTILE_PATTERNS.filter((_, i) => i % 3 === 1));
