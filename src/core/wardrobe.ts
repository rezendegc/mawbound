/** Style boxes and what is worn. Looks only: nothing here touches stats. */
import { COSMETICS, COSMETIC_KINDS, type CosmeticDef, type CosmeticKind } from '../data/cosmetics';
import { STYLE } from '../data/rewards';
import { award } from './rewards';
import { Rng } from './rng';
import type { SaveData } from './save';

export const unowned = (save: SaveData): CosmeticDef[] => COSMETICS.filter((c) => !save.cosmetics.includes(c.id));

/** Buys and opens a style box. Never a duplicate. Null if too few tokens or everything is owned. */
export function openStyleBox(save: SaveData): CosmeticDef | null {
  const left = unowned(save);
  if (save.style < STYLE.box || !left.length) return null;
  // Uses the box seed, so loading a save again cannot change what a box holds.
  const rng = new Rng(save.boxSeed);
  save.boxSeed = rng.int(1, 0x7fffffff);
  const got = rng.pick(left);
  save.style -= STYLE.box;
  save.cosmetics.push(got.id);
  award(save);
  return got;
}

/** Puts on an owned cosmetic, or takes it off if already worn. */
export function toggleWear(save: SaveData, id: string): boolean {
  const def = COSMETICS.find((c) => c.id === id);
  if (!def || !save.cosmetics.includes(id)) return false;
  if (save.wearing[def.kind] === id) delete save.wearing[def.kind];
  else save.wearing[def.kind] = id;
  return true;
}

export const worn = (save: SaveData, kind: CosmeticKind): CosmeticDef | undefined =>
  COSMETICS.find((c) => c.id === save.wearing[kind]);

export function parseWardrobe(owned: unknown, wearing: unknown): Pick<SaveData, 'cosmetics' | 'wearing'> {
  const cosmetics = COSMETICS.map((c) => c.id).filter((id) => Array.isArray(owned) && owned.includes(id));
  const at = typeof wearing === 'object' && wearing !== null ? wearing as Record<string, unknown> : {};
  const on = COSMETIC_KINDS.flatMap((kind) => {
    const def = COSMETICS.find((c) => c.kind === kind && c.id === at[kind] && cosmetics.includes(c.id));
    return def ? [[kind, def.id] as const] : [];
  });
  return { cosmetics, wearing: Object.fromEntries(on) };
}
