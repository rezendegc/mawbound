/** Equipment as stats see it. The items are in `items/`. */
export const SLOTS = ['weapon', 'armor', 'boots', 'charm', 'relic'] as const;
export type Slot = (typeof SLOTS)[number];

/** Affixes and their largest value. No affix may reduce damage taken, regenerate or protect. */
export const AFFIX_MAX = {
  damage: 0.01,
  attackSpeed: 0.01,
  moveSpeed: 0.04,
  focusGain: 0.04,
  goldGain: 0.04,
} as const;
/** The most each stat can gain from everything worn together. */
export const AFFIX_TOTAL: Readonly<Record<keyof typeof AFFIX_MAX, number>> = {
  damage: 0.02,
  attackSpeed: 0.02,
  moveSpeed: 0.04,
  focusGain: 0.1,
  goldGain: 0.2,
};
export type AffixStat = keyof typeof AFFIX_MAX;

export interface Item {
  /** Id in `ITEMS`. The simulator uses items without one. */
  def?: string;
  slot: Slot;
  /** The map it came from. A higher tier brings new effects, not more damage. */
  tier: number;
  affixes: readonly { stat: AffixStat; value: number }[];
  /** Armor only: at most 1. */
  hearts?: number;
  /** Forge level, 0 to 10. */
  level?: number;
}

export const MAX_AFFIXES = 3;
/** No kit goes above this, or takes more than this into a boss fight. */
export const MAX_HEARTS = 7;
export const MAX_BOSS_HEARTS = 5;
