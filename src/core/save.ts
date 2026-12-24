import { AFFIX_MAX, MAX_AFFIXES, SLOTS, type Item } from '../data/equipment';
import { TALENTS } from '../data/talents';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { levelFor } from './economy';

export const SAVE_VERSION = 1;

export interface SaveData {
  version: number;
  gold: number;
  materials: number;
  xp: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  talents: string[];
  /** What is worn. */
  equipment: Item[];
  /** Runs ended. */
  runs: number;
  /** Maps whose boss has been reached (their gate is open), and beaten. */
  reached: number[];
  beaten: number[];
}

export const newSave = (): SaveData => ({
  version: SAVE_VERSION, gold: 0, materials: 0, xp: 0, upgrades: {}, talents: [], equipment: [],
  runs: 0, reached: [], beaten: [],
});

type Json = Record<string, unknown>;

/** `MIGRATIONS[n]` turns a version n save into version n + 1. Version 0 is a save without a number. */
const MIGRATIONS: readonly ((old: Json) => Json)[] = [
  (old) => ({ ...old, version: 1 }),
];

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const maps = (v: unknown): number[] => [...new Set(list(v).map(count).filter((n) => n > 0))];

function items(v: unknown): Item[] {
  const worn = new Map<string, Item>();
  for (const raw of list(v)) {
    if (!isObject(raw)) continue;
    const slot = SLOTS.find((s) => s === raw.slot);
    if (!slot) continue;
    const affixes = list(raw.affixes).flatMap((a) => {
      if (!isObject(a) || typeof a.value !== 'number' || !(a.value > 0)) return [];
      const stat = (Object.keys(AFFIX_MAX) as (keyof typeof AFFIX_MAX)[]).find((s) => s === a.stat);
      return stat ? [{ stat, value: Math.min(a.value, AFFIX_MAX[stat]) }] : [];
    }).slice(0, MAX_AFFIXES);
    worn.set(slot, {
      slot, tier: Math.min(7, Math.max(1, count(raw.tier))), affixes,
      ...(slot === 'armor' && count(raw.hearts) ? { hearts: 1 } : {}),
    });
  }
  return [...worn.values()];
}

/** Brings any older save up to date and drops what the game does not know. Throws on a newer or broken one. */
export function migrate(input: unknown): SaveData {
  if (!isObject(input)) throw new Error('Not a save.');
  let data = input;
  const from = data.version === undefined ? 0 : data.version;
  if (typeof from !== 'number' || !Number.isInteger(from) || from < 0) throw new Error('Not a save.');
  if (from > SAVE_VERSION) throw new Error('This save is from a newer version of the game.');
  for (let v = from; v < SAVE_VERSION; v++) data = MIGRATIONS[v]!(data);

  const upgrades: SaveData['upgrades'] = {};
  const owned = isObject(data.upgrades) ? data.upgrades : {};
  for (const u of UPGRADES) {
    const level = Math.min(u.max, count(owned[u.id]));
    if (level) upgrades[u.id] = level;
  }
  const xp = count(data.xp);
  const talents = [...new Set(list(data.talents))]
    .filter((id): id is string => TALENTS.some((t) => t.id === id))
    .slice(0, levelFor(xp));
  return {
    version: SAVE_VERSION, gold: count(data.gold), materials: count(data.materials), xp, upgrades, talents,
    equipment: items(data.equipment), runs: count(data.runs), reached: maps(data.reached), beaten: maps(data.beaten),
  };
}

export const exportSave = (save: SaveData): string => JSON.stringify(save);

export const importSave = (text: string): SaveData => migrate(JSON.parse(text));
