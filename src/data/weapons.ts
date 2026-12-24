import type { MeleeWeaponDef } from './types';

export const DAGGER: MeleeWeaponDef = {
  id: 'dagger',
  name: 'DAGGER',
  range: 22,
  dpsFactor: 1.6,
  pierce: 1,
  moveFactor: 1,
  knockback: 2,
  comboReset: 0.4,
  combo: [
    { windup: 0.03, active: 0.06, recover: 0.11, arc: 60, reach: 1, weight: 1 },
    { windup: 0.03, active: 0.06, recover: 0.11, arc: 60, reach: 1, weight: 1 },
  ],
};

export const SWORD: MeleeWeaponDef = {
  id: 'sword',
  name: 'SWORD',
  range: 34,
  dpsFactor: 1.35,
  pierce: Infinity,
  moveFactor: 0.6,
  knockback: 6,
  comboReset: 0.6,
  combo: [
    { windup: 0.07, active: 0.08, recover: 0.2, arc: 120, reach: 1, weight: 1 },
    { windup: 0.07, active: 0.08, recover: 0.2, arc: 120, reach: 1, weight: 1 },
    { windup: 0.12, active: 0.1, recover: 0.28, arc: 200, reach: 1.15, weight: 1.8 },
  ],
};

export const WEAPONS: readonly MeleeWeaponDef[] = [DAGGER, SWORD];
