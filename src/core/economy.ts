import { XP } from '../data/progression';
import { TALENTS } from '../data/talents';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import type { RunState } from './run';
import type { SaveData } from './save';

const def = (id: UpgradeId) => UPGRADES.find((u) => u.id === id)!;

/** Price of the level after `level`. */
export const upgradeCost = (id: UpgradeId, level: number): number =>
  Math.round(def(id).base * def(id).growth ** level);

/** Returns false, changing nothing, if it is maxed, locked or too dear. */
export function buy(save: SaveData, id: UpgradeId): boolean {
  const level = save.upgrades[id] ?? 0;
  if (level >= def(id).max) return false;
  if ((id === 'extraDash' || id === 'recovery') && !save.upgrades.dash) return false;
  const cost = upgradeCost(id, level);
  if (save.gold < cost) return false;
  save.gold -= cost;
  save.upgrades[id] = level + 1;
  return true;
}

export function levelFor(xp: number): number {
  let level = 0;
  for (let left = xp; level < XP.maxLevel && left >= XP.base + XP.step * (level + 1); level++) {
    left -= XP.base + XP.step * (level + 1);
  }
  return level;
}

export const freePoints = (save: SaveData): number => levelFor(save.xp) - save.talents.length;

export function learn(save: SaveData, id: string): boolean {
  if (freePoints(save) <= 0 || save.talents.includes(id) || !TALENTS.some((t) => t.id === id)) return false;
  save.talents.push(id);
  return true;
}

export const respec = (save: SaveData): void => {
  save.talents = [];
};

/** Call once, when a run is over. */
export function applyRun(save: SaveData, run: RunState): void {
  if (run.stage !== 'over') return;
  save.runs++;
  save.gold += run.gold;
  save.materials += run.materials;
  save.xp += run.xp;
  if (run.won && !save.beaten.includes(run.map)) save.beaten.push(run.map);
}
