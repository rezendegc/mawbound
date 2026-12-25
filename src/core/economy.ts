import { XP } from '../data/progression';
import { TALENTS } from '../data/talents';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { WEAPON_PRICES } from '../data/weapons';
import { freeHelper, passShift } from './helpers';
import { earnBoxes } from './loot';
import { flaskUses } from './flask';
import { award, creditRun } from './rewards';
import { isCheckpoint, type RunState } from './run';
import type { SaveData } from './save';
import { grant, holdWeapon } from './unlocks';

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

/** The new weapon goes in hand. Returns false, changing nothing, if it is owned, not for sale or too dear. */
export function buyWeapon(save: SaveData, id: string): boolean {
  const price = WEAPON_PRICES[id];
  if (price === undefined || save.weapons.includes(id) || save.gold < price) return false;
  save.gold -= price;
  save.weapons.push(id);
  holdWeapon(save, id);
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

/** Keeps the furthest checkpoint. Call when an arena is cleared; returns true if this opened a new one. */
export function reachCheckpoint(save: SaveData, run: RunState): boolean {
  const passed = run.arena + 1;
  if (!isCheckpoint(passed) || passed <= (save.checkpoints[run.map] ?? 0)) return false;
  save.checkpoints[run.map] = passed;
  return true;
}

/** Call once, when a run is over. Returns the names of the weapons and abilities it gave. */
export function applyRun(save: SaveData, run: RunState): string[] {
  if (run.stage !== 'over') return [];
  save.runs++;
  save.gold += run.gold;
  // Doors give building material: wood and ore.
  save.resources.wood += Math.ceil(run.materials / 2);
  save.resources.ore += Math.floor(run.materials / 2);
  save.xp += run.xp;
  earnBoxes(save, run);
  if (run.drank) save.flask = null;
  for (let i = 0; i < run.freed; i++) freeHelper(save);
  // The shift is worked in the town as it was, before this win moves the Maw.
  passShift(save);
  creditRun(save, run);
  if (!run.won) return [];
  if (!save.beaten.includes(run.map)) save.beaten.push(run.map);
  const gifts = grant(save, run.map);
  award(save);
  return gifts;
}

/** Call on a new run: the flask and whoever is waiting come along. */
export function outfit(save: SaveData, run: RunState): RunState {
  run.caged = save.helpers.filter((h) => h.caged).length;
  run.flask = save.flask;
  run.sips = save.flask ? flaskUses(save) : 0;
  return run;
}
