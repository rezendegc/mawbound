/** What bosses give, and which weapons go into a fight. */
import { ABILITIES, type AbilityId, type SpellId } from '../data/abilities';
import type { WeaponDef } from '../data/types';
import { DAGGER, WEAPONS } from '../data/weapons';
import type { SaveData } from './save';

/** What the player fights with. */
export interface Loadout {
  /** One, or two once the second slot is back. The first is in hand at the start. */
  weapons: readonly WeaponDef[];
  abilities: ReadonlySet<string>;
  spell: SpellId;
}

export const giftsOf = (map: number): { weapons: WeaponDef[]; abilities: AbilityId[] } => ({
  weapons: WEAPONS.filter((w) => w.boss === map),
  abilities: ABILITIES.filter((a) => a.boss === map).map((a) => a.id),
});

export const weaponSlots = (save: Pick<SaveData, 'abilities'>): number => (save.abilities.includes('swap') ? 2 : 1);

/** Weapons that can be held: known, owned, each once, the dagger if nothing is left. */
export function fitLoadout(ids: readonly unknown[], owned: readonly string[], slots: number): string[] {
  const held = [...new Set(ids)].filter((id): id is string => typeof id === 'string' && owned.includes(id)).slice(0, slots);
  return held.length ? held : [DAGGER.id];
}

/** Hands over what a boss gives. Returns the names of what is new, so a second win returns none. */
export function grant(save: SaveData, map: number): string[] {
  const gifts = giftsOf(map);
  const weapons = gifts.weapons.filter((w) => !save.weapons.includes(w.id));
  const abilities = gifts.abilities.filter((a) => !save.abilities.includes(a));
  save.weapons.push(...weapons.map((w) => w.id));
  save.abilities.push(...abilities);
  // A new second slot starts filled.
  if (abilities.includes('swap') && weapons[0]) save.loadout = fitLoadout([...save.loadout, weapons[0].id], save.weapons, 2);
  return [...weapons.map((w) => w.name), ...abilities.map((id) => ABILITIES.find((a) => a.id === id)!.name)];
}

/** Puts an owned weapon in a slot. If the other slot held it, the two trade places. */
export function holdWeapon(save: SaveData, id: string, slot = 0): boolean {
  if (!save.weapons.includes(id) || slot >= weaponSlots(save)) return false;
  const held = [...save.loadout];
  const other = held.indexOf(id);
  if (other >= 0 && held[slot] !== undefined) held[other] = held[slot];
  held[slot] = id;
  save.loadout = fitLoadout(held, save.weapons, weaponSlots(save));
  return true;
}

export const loadoutOf = (save: SaveData): Loadout => ({
  weapons: save.loadout.map((id) => WEAPONS.find((w) => w.id === id)!),
  abilities: new Set(save.abilities),
  spell: save.spell,
});

/** Everything, for the test room and the prologue. */
export const FULL_LOADOUT: Loadout = {
  weapons: WEAPONS, abilities: new Set(ABILITIES.map((a) => a.id)), spell: 'nova',
};
