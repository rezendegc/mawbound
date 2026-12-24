import type { PatternDef } from '../pattern-types';
import { BIG_PATTERNS, GROUND_PATTERNS } from './area';
import { PROJECTILE_PATTERNS, STRESS } from './projectile';

/** One practice version of every attack in docs/design/mechanics.md, sections 1-3. */
export const PATTERNS: readonly PatternDef[] = [...PROJECTILE_PATTERNS, ...GROUND_PATTERNS, ...BIG_PATTERNS];
export { STRESS };

export const findPattern = (id: string): PatternDef | undefined =>
  (id === STRESS.id ? STRESS : PATTERNS.find((p) => p.id === id));
