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
    { windup: 0.025, active: 0.05, recover: 0.085, arc: 60, reach: 1, weight: 1 },
    { windup: 0.025, active: 0.05, recover: 0.085, arc: 60, reach: 1, weight: 1 },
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
    { windup: 0.05, active: 0.07, recover: 0.14, arc: 120, reach: 1, weight: 1 },
    { windup: 0.05, active: 0.07, recover: 0.14, arc: 120, reach: 1, weight: 1 },
    { windup: 0.09, active: 0.08, recover: 0.2, arc: 200, reach: 1.15, weight: 1.8 },
  ],
};

export const WEAPONS: readonly MeleeWeaponDef[] = [DAGGER, SWORD];

/** Weapons sold by the merchant. The dagger is owned from the start. */
export const WEAPON_PRICES: Readonly<Record<string, number>> = { sword: 120 };
