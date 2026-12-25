/** Hiring, assigning and working helpers. A helper is only ever hired or caged: nothing removes one. */
import {
  HELPER_NAMES, HELPERS, JOBS, RESOURCES, SITES, SLOT_RESOURCE, STAFF, TRAITS,
  type JobId, type PlaceId, type Resource, type Resources, type SiteDef, type SiteId, type StaffId, type TraitDef, type TraitId,
} from '../data/helpers';
import { DISTRICTS } from '../data/town';
import { Rng } from './rng';
import { subSeed } from './run';
import type { SaveData } from './save';
import { mawStage } from './town';

export interface Helper {
  id: number;
  name: string;
  job: JobId;
  trait: TraitId;
  /** Learned in the Maw. */
  second?: TraitId;
  /** Shifts of practice. */
  worked: number;
  at: PlaceId | null;
  /** Where they were last sent, for "repeat last". */
  last: PlaceId | null;
  /** Pulled into the Maw. Waits behind a door on a run. */
  caged: boolean;
}

export const noResources = (): Resources => ({ wood: 0, ore: 0, herbs: 0, essence: 0 });

export const skillOf = (h: Helper): number =>
  Math.min(HELPERS.maxSkill, 1 + Math.floor(h.worked / HELPERS.shiftsPerLevel));

export const traitsOf = (h: Helper): TraitDef[] => [h.trait, ...(h.second ? [h.second] : [])].map((t) => TRAITS[t]);

const sum = (h: Helper, key: 'resist' | 'double' | 'practice' | 'teaches' | 'others' | 'frayed'): number =>
  traitsOf(h).reduce((s, t) => s + (t[key] ?? 0), 0);

export const placeOpen = (save: SaveData, id: PlaceId): boolean =>
  mawStage(save) > (SITES.find((s) => s.id === id) ?? STAFF.find((s) => s.id === id)!).after;

/** What forging and crafting a slot takes. Relics take herbs until the ruins can be worked. */
export const slotResource = (save: SaveData, slot: keyof typeof SLOT_RESOURCE): Resource =>
  slot === 'relic' && !placeOpen(save, 'ruins') ? 'herbs' : SLOT_RESOURCE[slot];

export function isFrayed(save: SaveData, site: SiteDef): boolean {
  const at = DISTRICTS.find((d) => d.id === site.district)?.frayedAt;
  return at !== undefined && mawStage(save) >= at;
}

export const workersAt = (save: SaveData, id: PlaceId): Helper[] => save.helpers.filter((h) => h.at === id && !h.caged);
export const staffed = (save: SaveData, id: StaffId): boolean => workersAt(save, id).length > 0;
/** Who stands with the player in the last fight. */
export const standing = (save: SaveData): Helper[] => workersAt(save, 'gate');
export const cagedCount = (save: SaveData): number => save.helpers.filter((h) => h.caged).length;
export const placeSize = (id: PlaceId): number => (id === 'gate' ? HELPERS.gateSize : STAFF.some((s) => s.id === id) ? HELPERS.staffSize : HELPERS.siteSize);

export const hirePrice = (save: SaveData): number => Math.round(HELPERS.price * HELPERS.priceGrowth ** save.helpers.length);

/** Who is waiting at the tavern. The same until hired, however often the save is loaded. */
export function candidate(save: SaveData): Helper | null {
  const id = save.helpers.length;
  if (id >= HELPERS.max) return null;
  const rng = new Rng(subSeed(save.helperSeed, id));
  const taken = new Set(save.helpers.map((h) => h.name));
  const ordinary = (Object.keys(TRAITS) as TraitId[]).filter((t) => !TRAITS[t].rescued);
  return {
    id, name: rng.pick(HELPER_NAMES.filter((n) => !taken.has(n))), job: rng.pick(JOBS), trait: rng.pick(ordinary),
    worked: 0, at: null, last: null, caged: false,
  };
}

export function hire(save: SaveData): boolean {
  const next = candidate(save);
  const price = hirePrice(save);
  if (!next || !placeOpen(save, 'woods') || save.gold < price) return false;
  save.gold -= price;
  save.helpers.push(next);
  return true;
}

/** Sends a helper somewhere, or to rest with null. False if they are caged or there is no room. */
export function assign(save: SaveData, id: number, place: PlaceId | null): boolean {
  const h = save.helpers.find((x) => x.id === id);
  if (!h || h.caged) return false;
  if (place === 'gate' && workersAt(save, place).some((o) => o !== h && o.job === h.job)) return false;
  if (place && h.at !== place && (!placeOpen(save, place) || workersAt(save, place).length >= placeSize(place))) return false;
  h.at = place;
  if (place) h.last = place;
  return true;
}

/** Sends everyone who is resting back to where they last were. Returns how many went. */
export const repeatLast = (save: SaveData): number =>
  save.helpers.filter((h) => !h.at && h.last && assign(save, h.id, h.last)).length;

/** What a helper brings from a site in one shift, before luck. */
export function yieldOf(save: SaveData, h: Helper, site: SiteDef, away = false): number {
  const frayed = !away && isFrayed(save, site);
  const skill = h.job === site.job ? skillOf(h) : 1;
  const own = traitsOf(h).reduce((s, t) => s + (!t.site || t.site === site.id ? t.yield ?? 0 : 0), 0);
  const others = workersAt(save, site.id).filter((o) => o !== h).reduce((s, o) => s + sum(o, 'others'), 0);
  const base = HELPERS.baseYield + skill + own + others + (frayed ? sum(h, 'frayed') : 0);
  return Math.round(base * (frayed ? HELPERS.frayedYield : 1));
}

/** Each use moves the save's own seed on. */
function roll(save: SaveData): Rng {
  save.helperSeed = new Rng(save.helperSeed).int(1, 0x7fffffff);
  return new Rng(save.helperSeed);
}

/**
 * One shift. Away from the game, frayed sites work like any other: no extra yield and nobody is
 * pulled in, so being away is never punished.
 */
export function passShift(save: SaveData, away = false): Resources {
  const got = noResources();
  // Waiting at the gate is not work.
  if (!save.helpers.some((h) => h.at && h.at !== 'gate' && !h.caged)) return got;
  const rng = roll(save);
  for (const site of SITES) {
    const workers = workersAt(save, site.id);
    for (const h of workers) {
      const amount = yieldOf(save, h, site, away) * (rng.next() < sum(h, 'double') ? 2 : 1);
      got[site.resource] += amount;
    }
  }
  for (const h of save.helpers) {
    if (!h.at || h.at === 'gate' || h.caged) continue;
    const taught = workersAt(save, h.at).filter((o) => o !== h).reduce((s, o) => s + sum(o, 'teaches'), 0);
    h.worked += 1 + sum(h, 'practice') + taught;
  }
  if (!away) for (const site of SITES) pull(save, rng, site);
  for (const r of RESOURCES) save.resources[r] += got[r];
  return got;
}

function pull(save: SaveData, rng: Rng, site: SiteDef): void {
  const workers = workersAt(save, site.id);
  if (!workers.length || !isFrayed(save, site) || rng.next() >= HELPERS.frayedRisk) return;
  const h = rng.pick(workers);
  if (rng.next() < sum(h, 'resist')) return;
  h.caged = true;
  h.at = null;
}

const AWAY = HELPERS.awayMinutes * 60_000;

/** Passes the shifts earned while the game was closed, and moves the save's clock to `now`. */
export function settleAway(save: SaveData, now: number): Resources {
  const got = noResources();
  const shifts = save.clock ? Math.min(HELPERS.awayCap, Math.floor((now - save.clock) / AWAY)) : 0;
  for (let i = 0; i < shifts; i++) {
    const one = passShift(save, true);
    for (const r of RESOURCES) got[r] += one[r];
  }
  save.clock = now;
  return got;
}

/** Brings back the helper who has waited longest, with a second and stronger trait. */
export function freeHelper(save: SaveData): Helper | null {
  const h = save.helpers.find((x) => x.caged);
  if (!h) return null;
  h.caged = false;
  const strong = (Object.keys(TRAITS) as TraitId[]).filter((t) => TRAITS[t].rescued);
  h.second ??= roll(save).pick(strong);
  return h;
}

const isTrait = (v: unknown): v is TraitId => typeof v === 'string' && Object.hasOwn(TRAITS, v);
const isPlace = (v: unknown): v is PlaceId => SITES.some((s) => s.id === v) || STAFF.some((s) => s.id === v);

/** Reads helpers from a save, dropping what the game does not know. */
export function parseHelpers(v: unknown): Helper[] {
  return (Array.isArray(v) ? v : []).slice(0, HELPERS.max).map((raw, id) => {
    const h = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
    const caged = h.caged === true;
    return {
      id,
      name: HELPER_NAMES.find((n) => n === h.name) ?? HELPER_NAMES[id]!,
      job: JOBS.find((j) => j === h.job) ?? JOBS[0]!,
      trait: isTrait(h.trait) ? h.trait : 'careful',
      ...(isTrait(h.second) ? { second: h.second } : {}),
      worked: typeof h.worked === 'number' && h.worked > 0 ? Math.floor(h.worked) : 0,
      at: !caged && isPlace(h.at) ? h.at : null,
      last: isPlace(h.last) ? h.last : null,
      caged,
    };
  });
}

export const siteOf = (id: PlaceId): SiteDef | undefined => SITES.find((s) => s.id === (id as SiteId));
