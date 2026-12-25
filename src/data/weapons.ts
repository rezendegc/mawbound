import type { WeaponDef } from './types';

export const DAGGER: WeaponDef = {
  id: 'dagger',
  name: 'DAGGER',
  text: 'SHORT AND FAST. YOU KEEP YOUR FULL SPEED WHILE ATTACKING',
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

export const SWORD: WeaponDef = {
  id: 'sword',
  name: 'SWORD',
  text: 'HITS EVERYTHING IN A WIDE ARC. THE THIRD SWING IS WIDER',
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

export const SPEAR: WeaponDef = {
  id: 'spear',
  name: 'SPEAR',
  text: 'A LONG THRUST THROUGH EVERYTHING. FULL DAMAGE AT THE TIP ONLY',
  boss: 1,
  range: 52,
  dpsFactor: 1.15,
  pierce: Infinity,
  moveFactor: 0.7,
  knockback: 5,
  comboReset: 0.6,
  tip: { length: 20, near: 0.7 },
  combo: [{ windup: 0.08, active: 0.07, recover: 0.2, arc: 18, reach: 1, weight: 1 }],
};

export const CHAIN: WeaponDef = {
  id: 'chain',
  name: 'CHAIN',
  text: 'A SLOW, WIDE SWEEP THAT ERASES SMALL BULLETS',
  boss: 2,
  range: 76,
  dpsFactor: 1,
  pierce: Infinity,
  moveFactor: 0.5,
  knockback: 8,
  comboReset: 0.8,
  sweeps: true,
  combo: [{ windup: 0.2, active: 0.15, recover: 0.4, arc: 150, reach: 1, weight: 1 }],
};

export const GLAIVE: WeaponDef = {
  id: 'glaive',
  name: 'GLAIVE',
  text: 'FLIES OUT AND BACK, AND HITS BOTH WAYS',
  boss: 3,
  range: 110,
  dpsFactor: 0.9,
  pierce: Infinity,
  moveFactor: 0.9,
  knockback: 4,
  comboReset: 0.8,
  shot: { kind: 'glaive', speed: 380, radius: 7, returns: true },
  combo: [{ windup: 0.06, active: 0.02, recover: 0.77, arc: 30, reach: 1, weight: 1 }],
};

export const STAFF: WeaponDef = {
  id: 'staff',
  name: 'STAFF',
  text: 'BOLTS ACROSS THE ROOM. ITS HEAVY STRIKE COSTS LESS FOCUS',
  boss: 4,
  range: 240,
  dpsFactor: 0.75,
  pierce: 1,
  moveFactor: 0.7,
  knockback: 2,
  comboReset: 0.6,
  heavyCost: 20,
  shot: { kind: 'bolt', speed: 280, radius: 3 },
  combo: [{ windup: 0.06, active: 0.02, recover: 0.27, arc: 10, reach: 1, weight: 1 }],
};

export const GRIMOIRE: WeaponDef = {
  id: 'grimoire',
  name: 'GRIMOIRE',
  text: 'ITS PAGES STRIKE WHAT IS NEAR BY THEMSELVES. YOU ONLY DODGE',
  boss: 5,
  range: 60,
  dpsFactor: 0.65,
  pierce: 1,
  moveFactor: 1,
  knockback: 1,
  comboReset: 0.6,
  auto: true,
  combo: [{ windup: 0, active: 0, recover: 0.3, arc: 360, reach: 1, weight: 1 }],
};

export const WEAPONS: readonly WeaponDef[] = [DAGGER, SWORD, SPEAR, CHAIN, GLAIVE, STAFF, GRIMOIRE];

/** Weapons sold by the merchant. The dagger is owned from the start. */
export const WEAPON_PRICES: Readonly<Record<string, number>> = { sword: 120 };
