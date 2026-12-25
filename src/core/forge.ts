/** Forging items +1 to +10 and moving levels. It never fails and never breaks anything. */
import { type Item } from '../data/equipment';
import { FORGE } from '../data/forge';
import { HELPERS, type Resource, type Resources } from '../data/helpers';
import { placeOpen, slotResource, staffed } from './helpers';
import type { SaveData } from './save';

export const levelOf = (item: Item): number => item.level ?? 0;

/** How much stronger an item's own effect is at a level. */
export const forgeScale = (level: number): number => 1 + FORGE.perLevel * Math.min(FORGE.max, level);

export type Cost = Partial<Resources>;

/** Materials to go from `level` to the next, before any discount. */
function step(save: SaveData, item: Item, level: number, tier: number): Cost {
  const grown = FORGE.tierGrowth ** (tier - 1);
  const next = level + 1;
  const main = slotResource(save, item.slot);
  const cost: Cost = { [main]: Math.round((FORGE.base + FORGE.step * level) * grown) };
  if (next >= FORGE.essenceFrom) {
    cost.essence = (cost.essence ?? 0) + Math.round((next - FORGE.essenceFrom + 1) * FORGE.essence * grown);
  }
  return cost;
}

const discounted = (save: SaveData, cost: Cost): Cost => Object.fromEntries(Object.entries(cost)
  .map(([r, n]) => [r, Math.max(1, Math.round(n * (staffed(save, 'forge') ? 1 - HELPERS.forgeDiscount : 1)))]));

export const forgeCost = (save: SaveData, item: Item): Cost | null =>
  levelOf(item) >= FORGE.max ? null : discounted(save, step(save, item, levelOf(item), item.tier));

export const canPay = (save: SaveData, cost: Cost): boolean =>
  Object.entries(cost).every(([r, n]) => save.resources[r as Resource] >= n);

function pay(save: SaveData, cost: Cost): void {
  for (const [r, n] of Object.entries(cost)) save.resources[r as Resource] -= n;
}

export function forge(save: SaveData, item: Item): boolean {
  const cost = forgeCost(save, item);
  if (!cost || !placeOpen(save, 'forge') || !canPay(save, cost)) return false;
  pay(save, cost);
  item.level = levelOf(item) + 1;
  return true;
}

/** 20% of the materials those levels take, at the higher tier of the two. */
export function transferCost(save: SaveData, from: Item, to: Item): Cost {
  const tier = Math.max(from.tier, to.tier);
  const total: Cost = {};
  for (let level = 0; level < levelOf(from); level++) {
    for (const [r, n] of Object.entries(step(save, to, level, tier))) total[r as Resource] = (total[r as Resource] ?? 0) + n;
  }
  return discounted(save, Object.fromEntries(Object.entries(total).map(([r, n]) => [r, n * FORGE.transfer])));
}

/** Moves a level onto a lower item of the same slot. */
export function transfer(save: SaveData, from: Item, to: Item): boolean {
  if (from === to || from.slot !== to.slot || levelOf(from) <= levelOf(to) || !placeOpen(save, 'forge')) return false;
  const cost = transferCost(save, from, to);
  if (!canPay(save, cost)) return false;
  pay(save, cost);
  to.level = levelOf(from);
  delete from.level;
  return true;
}
