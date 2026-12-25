/** Boxes, items, dust and crafting. Nothing here draws. */
import { AFFIX_MAX, type AffixStat, type Item } from '../data/equipment';
import { BOXES, ITEMS, itemDef, RARITIES, RARITY, SAFETY, type ItemDef, type Rarity } from '../data/items';
import { DEPTH } from '../data/depth';
import { clampDepth } from './depth';
import { slotResource, staffed } from './helpers';
import { Rng } from './rng';
import type { RunState } from './run';
import type { SaveData } from './save';

const STATS = Object.keys(AFFIX_MAX) as AffixStat[];

/** Boxes opened since the last one this good. */
export interface SafetyCount {
  epic: number;
  legendary: number;
}

/** The published odds, before the safety net. Depth moves some of common upwards. */
export function oddsAt(depth = 0): Record<Rarity, number> {
  const d = clampDepth(depth);
  const up = DEPTH.odds;
  return {
    common: RARITY.common.chance - d * (up.rare + up.epic + up.legendary),
    uncommon: RARITY.uncommon.chance,
    rare: RARITY.rare.chance + d * up.rare,
    epic: RARITY.epic.chance + d * up.epic,
    legendary: RARITY.legendary.chance + d * up.legendary,
  };
}

export function rollRarity(rng: Rng, depth = 0): Rarity {
  let left = rng.next();
  const odds = oddsAt(depth);
  for (const r of RARITIES) {
    left -= odds[r];
    if (left < 0) return r;
  }
  return 'common';
}

/** The odds, raised when the safety net is due. Updates the count. */
export function boxRarity(rng: Rng, count: SafetyCount, depth = 0): Rarity {
  let rarity = rollRarity(rng, depth);
  if (count.epic + 1 >= SAFETY.epic && rarity !== 'legendary') rarity = 'epic';
  if (count.legendary + 1 >= SAFETY.legendary) rarity = 'legendary';
  count.legendary = rarity === 'legendary' ? 0 : count.legendary + 1;
  count.epic = rarity === 'legendary' || rarity === 'epic' ? 0 : count.epic + 1;
  return rarity;
}

export function makeItem(rng: Rng, def: ItemDef): Item {
  const stats = [...STATS];
  const affixes = Array.from({ length: RARITY[def.rarity].affixes }, () => {
    const stat = stats.splice(rng.int(0, stats.length - 1), 1)[0]!;
    const share = BOXES.lowRoll + (1 - BOXES.lowRoll) * rng.next();
    return { stat, value: Math.max(0.001, Math.round(AFFIX_MAX[stat] * share * 1000) / 1000) };
  });
  return { def: def.id, slot: def.slot, tier: def.map, affixes, ...(def.hearts ? { hearts: def.hearts } : {}) };
}

/** Each use moves the save's own seed on, so loading a save again cannot change what a box holds. */
function saveRng(save: SaveData): Rng {
  const rng = new Rng(save.boxSeed);
  save.boxSeed = rng.int(1, 0x7fffffff);
  return new Rng(save.boxSeed);
}

export const dustFor = (item: Item): number => RARITY[itemDef(item.def)!.rarity].dust;

export interface Opened {
  item: Item;
  rarity: Rarity;
  /** The bag was full, so it became this much dust. */
  dust: number;
}

function keep(save: SaveData, item: Item): number {
  if (save.bag.length < BOXES.bag) {
    save.bag.push(item);
    return 0;
  }
  save.dust += dustFor(item);
  return dustFor(item);
}

/** Opens the oldest box. Null if there is none. */
export function openBox(save: SaveData): Opened | null {
  const box = save.boxes.shift();
  if (!box) return null;
  const rng = saveRng(save);
  const rarity = boxRarity(rng, save.safety[box.kind], box.depth);
  const item = makeItem(rng, rng.pick(ITEMS.filter((i) => i.map === box.map && i.rarity === rarity)));
  if (!save.pools.includes(box.map)) save.pools.push(box.map);
  return { item, rarity, dust: keep(save, item) };
}

/** Maps that have items yet. */
const hasItems = (map: number): boolean => ITEMS.some((i) => i.map === map);

/** Pays the boxes for a finished run. Call before the map counts as beaten. Returns how many. */
export function earnBoxes(save: SaveData, run: RunState): number {
  if (save.runs % BOXES.refresh === 0) save.stock = BOXES.stock + (staffed(save, 'merchant') ? 1 : 0);
  if (!run.won || !hasItems(run.map)) return 0;
  const count = save.beaten.includes(run.map) ? BOXES.perWin : BOXES.firstWin;
  for (let i = 0; i < count; i++) save.boxes.push({ kind: 'boss', map: run.map, ...(run.depth ? { depth: run.depth } : {}) });
  return count;
}

export const boxPrice = (map: number): number => Math.round(BOXES.price * BOXES.priceGrowth ** (map - 1));

/** What the merchant's box can hold: the best map beaten that has items. */
export const merchantMap = (save: SaveData): number | null =>
  save.beaten.filter(hasItems).reduce<number | null>((best, m) => Math.max(best ?? 0, m), null);

export function buyBox(save: SaveData, map: number): boolean {
  if (!save.beaten.includes(map) || !hasItems(map) || save.stock <= 0 || save.gold < boxPrice(map)) return false;
  save.gold -= boxPrice(map);
  save.stock--;
  save.boxes.push({ kind: 'merchant', map });
  return true;
}

/** Puts on an item from the bag; what was worn there goes into the bag. */
export function wear(save: SaveData, item: Item): boolean {
  const at = save.bag.indexOf(item);
  if (at < 0) return false;
  save.bag.splice(at, 1);
  takeOff(save, item.slot);
  save.equipment.push(item);
  return true;
}

export function takeOff(save: SaveData, slot: Item['slot']): boolean {
  const at = save.equipment.findIndex((i) => i.slot === slot);
  if (at < 0) return false;
  // Always goes back, even into a full bag: taking something off never destroys it.
  save.bag.push(save.equipment.splice(at, 1)[0]!);
  return true;
}

/** Turns an item from the bag into dust. */
export function grind(save: SaveData, item: Item): boolean {
  const at = save.bag.indexOf(item);
  if (at < 0) return false;
  save.bag.splice(at, 1);
  save.dust += dustFor(item);
  return true;
}

/** Items that can be crafted: everything from maps whose boxes have been opened. */
export const craftable = (save: SaveData): ItemDef[] => ITEMS.filter((i) => save.pools.includes(i.map));

export function craft(save: SaveData, id: string): Item | null {
  const def = craftable(save).find((i) => i.id === id);
  if (!def || save.bag.length >= BOXES.bag) return null;
  const cost = RARITY[def.rarity].craft;
  const resource = slotResource(save, def.slot);
  if (save.dust < cost.dust || save.resources[resource] < cost.materials) return null;
  save.dust -= cost.dust;
  save.resources[resource] -= cost.materials;
  const item = makeItem(saveRng(save), def);
  save.bag.push(item);
  return item;
}

const AFFIX_NAMES: Record<AffixStat, string> = {
  damage: 'DAMAGE', attackSpeed: 'ATTACK SPEED', moveSpeed: 'MOVE SPEED', focusGain: 'FOCUS', goldGain: 'GOLD',
};

export const affixText = (item: Item): string =>
  item.affixes.map((a) => `+${Math.round(a.value * 1000) / 10}% ${AFFIX_NAMES[a.stat]}`).join(', ');
