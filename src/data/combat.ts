import type { BurstDef, FieldDef, FocusDef } from './types';

export const FOCUS: FocusDef = {
  max: 100,
  graze: 5,
  grazePerSecond: 40,
  grazeRange: 14,
  closeHit: 3,
  closeRange: 40,
};

export const BURST: BurstDef = { cost: 100, radius: 48, damage: 0.9 };

export const FIELD: FieldDef = { maxBullets: 2000, spawnGap: 40, hurtClear: 32, dotRange: 40 };

/** `freeze`: px/s that count as moving, and seconds after the eye opens in which it forgives. */
export const GAZE = { speed: 8, grace: 0.12 };

/** Limits every attack is tested against. See "Hard but fair" in docs/design/combat.md. */
export const FAIR = {
  /** Shortest telegraph: maps 1-3 and maps 4-6. */
  telegraph: { easy: 0.6, hard: 0.45 },
  /** px/s: first map and last fight. */
  bulletSpeed: { easy: 90, hard: 160 },
  opening: { min: 1, max: 2.5 },
  liveBullets: 1500,
};
