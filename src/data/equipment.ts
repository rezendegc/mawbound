/** Equipment as stats see it. Items themselves arrive with loot. */
export const SLOTS = ['weapon', 'armor', 'boots', 'charm', 'relic'] as const;
export type Slot = (typeof SLOTS)[number];

/** Affixes and their largest value. No affix may reduce damage taken, regenerate or protect. */
export const AFFIX_MAX = {
  damage: 0.04,
  attackSpeed: 0.04,
  moveSpeed: 0.04,
  focusGain: 0.04,
  goldGain: 0.04,
} as const;
export type AffixStat = keyof typeof AFFIX_MAX;

export interface Item {
  slot: Slot;
  /** The map it came from. Only the weapon's tier changes damage. */
  tier: number;
  affixes: readonly { stat: AffixStat; value: number }[];
  /** Armor only: at most 1. */
  hearts?: number;
}

export const MAX_AFFIXES = 3;
/** No kit goes above this. */
export const MAX_HEARTS = 7;
