import { ABILITIES, SPELL_IDS, type SpellId } from '../data/abilities';
import { AFFIX_MAX, MAX_AFFIXES, type Item } from '../data/equipment';
import { BOXES, itemDef, SAFETY, type BoxKind } from '../data/items';
import { SCENES } from '../data/story';
import { FORGE, FLASKS, type FlaskKind } from '../data/forge';
import { RESOURCES, type Resources } from '../data/helpers';
import { TALENTS } from '../data/talents';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { DAGGER, WEAPONS } from '../data/weapons';
import { parseAchievements, parseBounties, parseFeats, noFeats, type Bounty, type Feats } from './rewards';
import { parseWardrobe } from './wardrobe';
import type { CosmeticKind } from '../data/cosmetics';
import { clampDepth } from './depth';
import { levelFor } from './economy';
import { noResources, parseHelpers, type Helper } from './helpers';
import type { SafetyCount } from './loot';
import { isCheckpoint } from './run';
import { fitLoadout, giftsOf, weaponSlots } from './unlocks';

export const SAVE_VERSION = 9;

export interface SaveData {
  version: number;
  gold: number;
  resources: Resources;
  helpers: Helper[];
  /** Decides who waits at the tavern and what befalls the helpers. */
  helperSeed: number;
  /** When the game was last open, in ms, for the shifts worked while away. 0 is never. */
  clock: number;
  /** The flask brewed for the next run. */
  flask: FlaskKind | null;
  xp: number;
  upgrades: Partial<Record<UpgradeId, number>>;
  talents: string[];
  /** Ids of the weapons owned. */
  weapons: string[];
  /** Ids of the weapons taken into fights: one, or two with the second slot. */
  loadout: string[];
  /** Ids of the abilities won back. */
  abilities: string[];
  spell: SpellId;
  /** What is worn. */
  equipment: Item[];
  /** Runs ended. */
  runs: number;
  /** Maps whose boss has been reached (their gate is open), and beaten. */
  reached: number[];
  beaten: number[];
  /** Furthest checkpoint per map id: how many arenas a run from it skips. */
  checkpoints: Record<string, number>;
  /** Items owned and not worn. */
  bag: Item[];
  /** Unopened, oldest first. */
  boxes: { kind: BoxKind; map: number; depth?: number }[];
  /** Boxes since the last good one, per kind. */
  safety: Record<BoxKind, SafetyCount>;
  /** Decides what the next box holds. */
  boxSeed: number;
  dust: number;
  /** Merchant boxes left. */
  stock: number;
  /** Maps whose boxes have been opened: their items can be crafted. */
  pools: number[];
  /** The prologue is over (or was skipped). */
  prologue: boolean;
  /** Vael fell in the prologue: a cape, a title and other dialogue. */
  firstDawn: boolean;
  /** Town scenes already played. */
  seen: string[];
  /** Deepest Depth tier cleared, per map id. */
  depth: Record<string, number>;
  /** Style tokens, the cosmetics they bought, and what is worn. */
  style: number;
  cosmetics: string[];
  wearing: Partial<Record<CosmeticKind, string>>;
  bounties: Bounty[];
  bountySeed: number;
  achievements: string[];
  feats: Feats;
}

export const newSave = (): SaveData => ({
  version: SAVE_VERSION, gold: 0, resources: noResources(), helpers: [], helperSeed: 1, clock: 0, flask: null, xp: 0, upgrades: {}, talents: [], weapons: [DAGGER.id], loadout: [DAGGER.id],
  abilities: [], spell: 'nova', equipment: [], runs: 0, reached: [], beaten: [], checkpoints: {}, bag: [], boxes: [], safety: { boss: { epic: 0, legendary: 0 }, merchant: { epic: 0, legendary: 0 } },
  boxSeed: 1, dust: 0, stock: BOXES.stock, pools: [],
  prologue: false, firstDawn: false, seen: [],
  depth: {}, style: 0, cosmetics: [], wearing: {}, bounties: [], bountySeed: 1, achievements: [], feats: noFeats(),
});

type Json = Record<string, unknown>;

/** `MIGRATIONS[n]` turns a version n save into version n + 1. Version 0 is a save without a number. */
const MIGRATIONS: readonly ((old: Json) => Json)[] = [
  (old) => ({ ...old, version: 1 }),
  // Weapons have to be bought now.
  (old) => ({ ...old, version: 2, weapons: [DAGGER.id] }),
  // Whoever has reached a boss has passed the checkpoint after arena 3.
  (old) => ({ ...old, version: 3, checkpoints: Object.fromEntries(maps(old.reached).map((id) => [id, 3])) }),
  // Boxes arrived. Bosses already beaten pay theirs now.
  (old) => ({ ...old, version: 4, equipment: [], stock: BOXES.stock,
    boxes: maps(old.beaten).flatMap((map) => Array.from({ length: BOXES.firstWin }, () => ({ kind: 'boss', map }))) }),
  // Bosses give weapons and abilities. Those already beaten give theirs now; the sword stays in hand.
  (old) => {
    const gifts = maps(old.beaten).map(giftsOf);
    return { ...old, version: 5, loadout: list(old.weapons).includes('sword') ? ['sword'] : [DAGGER.id],
      weapons: [...list(old.weapons), ...gifts.flatMap((g) => g.weapons.map((w) => w.id))],
      abilities: gifts.flatMap((g) => g.abilities) };
  },
  // The prologue arrived. Older saves are past it.
  (old) => ({ ...old, version: 6, prologue: true }),
  // Helpers arrived, and materials became wood and ore.
  (old) => ({ ...old, version: 7,
    resources: { wood: Math.ceil(count(old.materials) / 2), ore: Math.floor(count(old.materials) / 2) } }),
  // Helpers can wait at the last gate, and scenes of the ending count as seen. Nothing old changes.
  (old) => ({ ...old, version: 8 }),
  // Replay content arrived: Depth, bounties, achievements and the wardrobe start empty.
  (old) => ({ ...old, version: 9 }),
];

const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
const maps = (v: unknown): number[] => [...new Set(list(v).map(count).filter((n) => n > 0))];

const checkpoints = (v: unknown): Record<string, number> => Object.fromEntries(
  Object.entries(isObject(v) ? v : {}).filter(([map, at]) => count(Number(map)) > 0 && isCheckpoint(count(at)))
    .map(([map, at]) => [map, count(at)]),
);

const safety = (v: unknown): SafetyCount => {
  const at = isObject(v) ? v : {};
  return { epic: Math.min(SAFETY.epic - 1, count(at.epic)), legendary: Math.min(SAFETY.legendary - 1, count(at.legendary)) };
};

function items(v: unknown): Item[] {
  return list(v).flatMap((raw) => {
    if (!isObject(raw)) return [];
    const def = itemDef(typeof raw.def === 'string' ? raw.def : undefined);
    if (!def) return [];
    const affixes = list(raw.affixes).flatMap((a) => {
      if (!isObject(a) || typeof a.value !== 'number' || !(a.value > 0)) return [];
      const stat = (Object.keys(AFFIX_MAX) as (keyof typeof AFFIX_MAX)[]).find((s) => s === a.stat);
      return stat ? [{ stat, value: Math.min(a.value, AFFIX_MAX[stat]) }] : [];
    }).slice(0, MAX_AFFIXES);
    const level = Math.min(FORGE.max, count(raw.level));
    return [{ def: def.id, slot: def.slot, tier: def.map, affixes, ...(def.hearts ? { hearts: def.hearts } : {}), ...(level ? { level } : {}) }];
  });
}

/** One item per slot. The rest, such as after an item changed slot, goes back to the bag. */
function worn(v: unknown): { equipment: Item[]; spare: Item[] } {
  const all = items(v);
  const equipment = [...new Map(all.map((i) => [i.slot, i])).values()];
  return { equipment, spare: all.filter((i) => !equipment.includes(i)) };
}

const resources = (v: unknown): Resources => {
  const at = isObject(v) ? v : {};
  return Object.fromEntries(RESOURCES.map((r) => [r, count(at[r])])) as Resources;
};

const depths = (v: unknown): Record<string, number> => Object.fromEntries(
  Object.entries(isObject(v) ? v : {}).filter(([map, d]) => count(Number(map)) > 0 && count(d) > 0)
    .map(([map, d]) => [map, clampDepth(count(d))]),
);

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
  const weapons = WEAPONS.map((w) => w.id).filter((id) => id === DAGGER.id || list(data.weapons).includes(id));
  const { equipment, spare } = worn(data.equipment);
  const abilities = ABILITIES.map((a) => a.id).filter((id) => list(data.abilities).includes(id));
  return {
    version: SAVE_VERSION, gold: count(data.gold), resources: resources(data.resources), helpers: parseHelpers(data.helpers), helperSeed: count(data.helperSeed) || 1,
    clock: count(data.clock), flask: (Object.keys(FLASKS) as FlaskKind[]).find((f) => f === data.flask) ?? null, xp, upgrades, talents,
    weapons, abilities, loadout: fitLoadout(list(data.loadout), weapons, weaponSlots({ abilities })),
    spell: SPELL_IDS.find((s) => s === data.spell) ?? 'nova',
    equipment, runs: count(data.runs), reached: maps(data.reached), beaten: maps(data.beaten),
    checkpoints: checkpoints(data.checkpoints),
    bag: [...items(data.bag), ...spare], dust: count(data.dust), stock: Math.min(BOXES.stock + 1, count(data.stock)), pools: maps(data.pools),
    boxes: list(data.boxes).flatMap((b) => (isObject(b) && count(b.map) ? [{
      kind: b.kind === 'merchant' ? 'merchant' as const : 'boss' as const, map: count(b.map),
      ...(count(b.depth) ? { depth: clampDepth(count(b.depth)) } : {}),
    }] : [])),
    safety: { boss: safety(isObject(data.safety) && data.safety.boss), merchant: safety(isObject(data.safety) && data.safety.merchant) },
    boxSeed: count(data.boxSeed) || 1,
    prologue: data.prologue === true, firstDawn: data.firstDawn === true,
    seen: [...new Set(list(data.seen))].filter((id): id is string => typeof id === 'string' && id in SCENES),
    depth: depths(data.depth), style: count(data.style), ...parseWardrobe(data.cosmetics, data.wearing),
    bounties: parseBounties(data.bounties), bountySeed: count(data.bountySeed) || 1,
    achievements: parseAchievements(data.achievements), feats: parseFeats(data.feats),
  };
}

export const exportSave = (save: SaveData): string => JSON.stringify(save);

export const importSave = (text: string): SaveData => migrate(JSON.parse(text));
