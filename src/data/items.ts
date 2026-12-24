/** Every item, the box odds and what boxes and crafting cost. See "Equipment" and "Boxes" in progression.md. */
import type { Slot } from './equipment';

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

export const ITEMS: readonly ItemDef[] = [
  { id: 'whetstone', name: 'FIELD WHETSTONE', slot: 'weapon', rarity: 'common', map: 1,
    text: 'HITS GIVE FOCUS FROM 12 PX FURTHER AWAY', traits: { closeRange: 12 } },
  { id: 'patched', name: 'PATCHED COAT', slot: 'armor', rarity: 'common', map: 1,
    text: 'BEING HIT WIPES A LARGER CIRCLE OF BULLETS', traits: { hurtClear: 20 } },
  { id: 'straw', name: 'STRAW BOOTS', slot: 'boots', rarity: 'common', map: 1,
    text: 'DASH GOES 10 PX FURTHER', traits: { dashDistance: 10 } },
  { id: 'nail', name: 'BENT NAIL', slot: 'charm', rarity: 'common', map: 1,
    text: 'HITS PUSH SMALL ENEMIES TWICE AS FAR', traits: { knockback: 1 } },
  { id: 'crowfeather', name: 'CROWFEATHER', slot: 'charm', rarity: 'uncommon', map: 1,
    text: 'GRAZE FROM 3 PX FURTHER AWAY', traits: { grazeRange: 3 } },
  { id: 'apron', name: 'MILLER\'S APRON', slot: 'armor', rarity: 'uncommon', map: 1,
    text: 'BURST CLEARS A LARGER CIRCLE', traits: { burstRadius: 12 } },
  { id: 'seedpouch', name: 'SEED POUCH', slot: 'relic', rarity: 'uncommon', map: 1,
    text: 'START EVERY FIGHT WITH 30 FOCUS', traits: { startFocus: 30 } },
  { id: 'vest', name: 'SCARECROW\'S VEST', slot: 'armor', rarity: 'rare', map: 1,
    text: '+1 HEART. BOSSES ALLOW ONE EXTRA', hearts: 1 },
  { id: 'weathervane', name: 'WEATHERVANE BOOTS', slot: 'boots', rarity: 'rare', map: 1,
    text: 'GRAZING DURING A DASH SPEEDS UP THE NEXT ONE', rule: 'recoil' },
  { id: 'thresheredge', name: 'THRESHER\'S EDGE', slot: 'weapon', rarity: 'epic', map: 1,
    text: 'THE FIRST SWING AFTER A DASH REACHES 30% FURTHER', rule: 'lunge' },
  { id: 'bellshard', name: 'BELL SHARD', slot: 'relic', rarity: 'epic', map: 1,
    text: 'BURST COSTS 35 LESS FOCUS, BUT IS WEAKER', traits: { burstCost: -35 } },
  { id: 'grudge', name: 'OLD GRUDGE', slot: 'charm', rarity: 'epic', map: 1,
    text: 'LOSING A HEART GIVES 40 FOCUS', rule: 'grudge' },
  { id: 'reaper', name: 'REAPER\'S STRIDE', slot: 'boots', rarity: 'legendary', map: 1,
    text: 'YOUR DASH LEAVES A TRAIL THAT CUTS BULLETS', rule: 'trail' },
  { id: 'crowbell', name: 'CROW KING\'S BELL', slot: 'relic', rarity: 'legendary', map: 1,
    text: 'A BURST THAT CLEARS 20 BULLETS RETURNS 50 FOCUS', rule: 'refund' },
  { id: 'laststraw', name: 'THE LAST STRAW', slot: 'charm', rarity: 'legendary', map: 1,
    text: 'AT 1 HEART, GRAZE RANGE DOUBLES', rule: 'lastStraw' },
];

export const itemDef = (id: string | undefined): ItemDef | undefined => ITEMS.find((i) => i.id === id);
