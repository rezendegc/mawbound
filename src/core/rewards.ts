/** Feats, bounties and achievements. They pay style tokens and nothing else. */
import { ACHIEVEMENTS, BOUNTIES, BOUNTY_SLOTS, STYLE, type AchievementStat, type BountyKind } from '../data/rewards';
import { openDepth } from './depth';
import { Rng } from './rng';
import type { RunState } from './run';
import type { SaveData } from './save';

export interface Bounty {
  kind: BountyKind;
  done: number;
}

export interface Feats {
  /** Boss phases passed without a hit, ever. */
  flawless: number;
  /** Bosses beaten without a hit. */
  perfect: number;
  /** Boss rushes finished, the best time of one in seconds (0 is none), and rematches won. */
  rush: number;
  rushBest: number;
  rematch: number;
}

export const noFeats = (): Feats => ({ flawless: 0, perfect: 0, rush: 0, rushBest: 0, rematch: 0 });

const KINDS = Object.keys(BOUNTIES) as BountyKind[];

/** Fills the board with kinds not already on it that can be done. */
export function fillBounties(save: SaveData): void {
  while (save.bounties.length < BOUNTY_SLOTS) {
    const open = KINDS.filter((k) => !save.bounties.some((b) => b.kind === k) && (k !== 'depth' || save.beaten.length > 0));
    if (!open.length) return;
    const rng = new Rng(save.bountySeed);
    save.bountySeed = rng.int(1, 0x7fffffff);
    save.bounties.push({ kind: rng.pick(open), done: 0 });
  }
}

/** Adds to matching bounties; a finished one pays and makes room. */
function progress(save: SaveData, kind: BountyKind, by: number): void {
  const at = save.bounties.findIndex((b) => b.kind === kind);
  const bounty = save.bounties[at];
  if (!bounty || by <= 0) return;
  bounty.done += by;
  if (bounty.done < BOUNTIES[kind].need) return;
  save.style += BOUNTIES[kind].tokens;
  save.bounties.splice(at, 1);
  fillBounties(save);
}

/** No-hit phases, from a run, a rush or a rematch. */
export function creditFlawless(save: SaveData, phases: number): void {
  save.feats.flawless += phases;
  save.style += phases * STYLE.flawlessPhase;
  progress(save, 'flawless', phases);
}

/** Counts a finished run. Called by `applyRun`. */
export function creditRun(save: SaveData, run: RunState): void {
  fillBounties(save);
  creditFlawless(save, run.flawless);
  progress(save, 'arenas', run.cleared);
  if (!run.won) return;
  progress(save, 'bosses', 1);
  if (run.depth) {
    progress(save, 'depth', 1);
    save.depth[run.map] = Math.max(save.depth[run.map] ?? 0, Math.min(run.depth, openDepth({ ...save, beaten: [run.map] }, run.map)));
  }
}

const STATS: Readonly<Record<AchievementStat, (s: SaveData) => number>> = {
  beaten: (s) => s.beaten.length,
  flawless: (s) => s.feats.flawless,
  perfect: (s) => s.feats.perfect,
  depth: (s) => Math.max(0, ...Object.values(s.depth)),
  deepMaps: (s) => Object.values(s.depth).filter((d) => d > 0).length,
  rush: (s) => s.feats.rush,
  rematch: (s) => s.feats.rematch,
  cosmetics: (s) => s.cosmetics.length,
  dawn: (s) => (s.firstDawn ? 1 : 0),
};

export const achievementCount = (save: SaveData, stat: AchievementStat): number => STATS[stat](save);

/** Pays every achievement newly reached and returns their names. Safe to call at any time. */
export function award(save: SaveData): string[] {
  const got = ACHIEVEMENTS.filter((a) => !save.achievements.includes(a.id) && STATS[a.stat](save) >= a.at);
  for (const a of got) {
    save.achievements.push(a.id);
    save.style += a.tokens;
  }
  return got.map((a) => a.name);
}

const object = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null ? v as Record<string, unknown> : {});
const whole = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);

export function parseBounties(v: unknown): Bounty[] {
  const all = (Array.isArray(v) ? v : []).flatMap((raw) => {
    const kind = KINDS.find((k) => k === object(raw).kind);
    return kind ? [{ kind, done: Math.min(BOUNTIES[kind].need - 1, whole(object(raw).done)) }] : [];
  });
  return [...new Map(all.map((b) => [b.kind, b])).values()].slice(0, BOUNTY_SLOTS);
}

export const parseAchievements = (v: unknown): string[] =>
  ACHIEVEMENTS.map((a) => a.id).filter((id) => Array.isArray(v) && v.includes(id));

export function parseFeats(v: unknown): Feats {
  const at = object(v);
  const feats = noFeats();
  for (const key of Object.keys(feats) as (keyof Feats)[]) feats[key] = whole(at[key]);
  return feats;
}
