import { BIG_PATTERNS } from '../src/data/patterns/area';
import { testFairness } from './helpers/fairness';

testFairness(BIG_PATTERNS.filter((_, i) => i % 2 === 1));
