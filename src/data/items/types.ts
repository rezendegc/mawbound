/** Box odds, prices and what items can do. See "Equipment" and "Boxes" in progression.md. */
import type { Slot } from '../equipment';

export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const;
export type Rarity = (typeof RARITIES)[number];

/** Chance out of 1, as shown on the box, and how many affixes come with it. */
export const RARITY: Readonly<Record<Rarity, { chance: number; affixes: number; dust: number; craft: { dust: number; materials: number } }>> = {
  common: { chance: 0.55, affixes: 0, dust: 1, craft: { dust: 4, materials: 2 } },
  uncommon: { chance: 0.27, affixes: 1, dust: 2, craft: { dust: 8, materials: 4 } },
  rare: { chance: 0.12, affixes: 2, dust: 5, craft: { dust: 20, materials: 8 } },
  epic: { chance: 0.05, affixes: 2, dust: 15, craft: { dust: 60, materials: 16 } },
  legendary: { chance: 0.01, affixes: 3, dust: 50, craft: { dust: 200, materials: 32 } },
};

/** The safety net, counted per kind of box: at least one this good in every so many. */
export const SAFETY = { epic: 12, legendary: 60 };

export type BoxKind = 'boss' | 'merchant';

export const BOXES = {
  /** Boss boxes per win, and for the first win on a map. */
  perWin: 1,
  firstWin: 2,
  /** Merchant box: price on map 1, its growth per map, and the stock. */
  price: 80,
  priceGrowth: 1.4,
  stock: 3,
  /** Runs between refills. */
  refresh: 3,
  /** Items kept at most, besides what is worn. Anything more turns into dust. */
  bag: 60,
  /** An affix rolls between this share of its largest value and all of it. */
  lowRoll: 0.5,
};

/** Numbers an item changes. Everything is added to the base value. */
export interface Traits {
  /** px. */
  dashDistance: number;
  grazeRange: number;
  closeRange: number;
  burstRadius: number;
  /** Bullets this much further away vanish when the player is hit. */
  hurtClear: number;
  /** Share added to how far hits push enemies. */
  knockback: number;
  /** Focus at the start of each arena and boss. */
  startFocus: number;
  /** Focus a Burst costs, and its damage by the same share, so it adds no damage over time. */
  burstCost: number;
}

/** Effects that need code: see `core/gear.ts`. */
export type RuleId = 'recoil' | 'lunge' | 'grudge' | 'trail' | 'refund' | 'lastStraw';

export const RULES = {
  /** A graze during a dash takes this many seconds off the recharge, once per dash. */
  recoil: 0.4,
  /** Reach of the first swing after a dash. */
  lunge: 1.3,
  /** Focus for losing hearts. */
  grudge: 40,
  /** The dash trail: how long it cuts bullets, how wide it is, and px between its parts. */
  trail: { time: 0.7, radius: 7, gap: 6 },
  /** A Burst that clears this many bullets returns this much Focus. */
  refund: { bullets: 20, focus: 50 },
  /** Graze range factor at 1 heart. */
  lastStraw: 2,
};

export interface ItemDef {
  id: string;
  name: string;
  slot: Slot;
  rarity: Rarity;
  /** The map whose boxes hold it. */
  map: number;
  text: string;
  traits?: Partial<Traits>;
  rule?: RuleId;
  /** Armor only: at most 1. */
  hearts?: 1;
}
