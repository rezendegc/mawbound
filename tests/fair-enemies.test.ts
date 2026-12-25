import { LAMPFISH, PRISM, SPROUT, THORNBACK } from '../src/data/enemies';
import { testFairness } from './helpers/fairness';

testFairness([{ id: 'thornback answer', kind: 'projectile', easy: THORNBACK.answer, hard: THORNBACK.answer }]);
testFairness([PRISM, SPROUT, LAMPFISH].map((e) => ({ id: e.id, kind: 'projectile' as const, easy: e.steps, hard: e.steps })));
