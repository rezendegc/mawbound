import { LAMPFISH, PENDULUM, PRISM, SPROUT, THORNBACK, TICKER } from '../src/data/enemies';
import { testFairness } from './helpers/fairness';

testFairness([{ id: 'thornback answer', kind: 'projectile', easy: THORNBACK.answer, hard: THORNBACK.answer }]);
testFairness([PRISM, SPROUT, LAMPFISH, TICKER].map((e) => ({ id: e.id, kind: 'projectile' as const, easy: e.steps, hard: e.steps })));
testFairness([{ id: PENDULUM.id, kind: 'big', easy: PENDULUM.steps, hard: PENDULUM.steps }]);
