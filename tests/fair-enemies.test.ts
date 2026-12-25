import { LAMPFISH, SPROUT } from '../src/data/enemies';
import { testFairness } from './helpers/fairness';

testFairness([SPROUT, LAMPFISH].map((e) => ({ id: e.id, kind: 'projectile' as const, easy: e.steps, hard: e.steps })));
