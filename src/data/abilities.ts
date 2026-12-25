/** What the prologue takes away and the bosses give back. See "Abilities" in docs/design/combat.md. */

export type AbilityId = 'heavy' | 'swap' | 'parry' | 'spells' | 'blink' | 'dawn';
export type SpellId = 'nova' | 'frost' | 'spark';

export interface AbilityDef {
  id: AbilityId;
  name: string;
  /** The map whose boss gives it back. */
  boss: number;
  text: string;
}

export const ABILITIES: readonly AbilityDef[] = [
  { id: 'heavy', name: 'HEAVY STRIKE', boss: 1, text: 'HOLD {attack}, THEN LET GO' },
  { id: 'swap', name: 'SECOND WEAPON', boss: 2, text: '{swap} SWAPS. RIGHT AFTER A HIT: +30% ON THE NEXT SWING' },
  { id: 'parry', name: 'PARRY', boss: 3, text: '{parry} SENDS SMALL BULLETS BACK' },
  { id: 'spells', name: 'SPELLS', boss: 4, text: 'F CASTS THE SPELL CHOSEN IN YOUR KIT' },
  { id: 'blink', name: 'BLINK', boss: 5, text: 'YOUR DASH CROSSES ROCKS AND LASERS' },
  { id: 'dawn', name: 'DAWN', boss: 6, text: '{dawn}, ONCE PER FIGHT: DOUBLE DAMAGE, NOTHING COSTS FOCUS' },
];

/**
 * Times in seconds, distances in px. `damage` is counted in seconds of the held weapon's normal attacks,
 * so an ability is worth the same with every weapon.
 */
export const HEAVY = {
  hold: 0.6, cost: 25, damage: 1.2, knockback: 3,
  windup: 0.06, active: 0.1, recover: 0.22, reach: 1.25, arc: 1.6,
};

export const SWAP = { cooldown: 1, window: 0.5, bonus: 1.3 };

export const PARRY = { window: 0.15, cooldown: 4, reach: 16, speed: 260, range: 300, damage: 0.25 };

export const SPELL_COOLDOWN = 3;

export const SPELLS = {
  nova: { name: 'NOVA', cost: 40, text: 'A BLAST AROUND YOU', radius: 80, damage: 1.4 },
  frost: { name: 'FROST FIELD', cost: 35, text: 'BULLETS FLY AT HALF SPEED IN A CIRCLE FOR 4 SECONDS', radius: 60, time: 4, slow: 0.5 },
  spark: { name: 'CHAIN SPARK', cost: 30, text: 'STRIKES THE NEAREST ENEMY AND JUMPS TO 3 MORE', range: 130, jump: 80, jumps: 3, damage: 1 },
} as const;

export const SPELL_IDS = Object.keys(SPELLS) as SpellId[];

export const BLINK = { invuln: 0.26 };

export const DAWN = { time: 4, power: 2, burstEvery: 1 };

/** Bullets up to this radius can be erased by the chain and parried. */
export const SMALL_BULLET = 4;
