/** Turns a boss, a player and a payout into their Depth versions. Depth 0 changes nothing. */
import type { BossDef, BossPhase } from '../data/boss-types';
import { FAIR } from '../data/combat';
import { DEPTH, MODIFIERS, MODIFY, type ModifierId } from '../data/depth';
import type { Step } from '../data/pattern-types';
import type { SaveData } from './save';
import type { Stats } from './stats';

export const clampDepth = (depth: number): number => Math.min(DEPTH.max, Math.max(0, Math.floor(depth) || 0));

export const modifiersAt = (depth: number): ReadonlySet<ModifierId> =>
  new Set(MODIFIERS.slice(0, clampDepth(depth)).map((m) => m.id));

export const healthFactor = (depth: number): number => 1 + DEPTH.health * clampDepth(depth);
export const goldFactor = (depth: number): number => 1 + DEPTH.gold * clampDepth(depth);

/** Deepest tier that can be entered: one past the deepest cleared, and nothing before the boss is beaten. */
export const openDepth = (save: Pick<SaveData, 'beaten' | 'depth'>, map: number): number =>
  save.beaten.includes(map) ? Math.min(DEPTH.max, (save.depth[map] ?? 0) + 1) : 0;

/** A value made smaller, but not below the floor, and never larger than it was. */
const shrink = (value: number, factor: number, floor: number): number =>
  Math.min(value, Math.max(floor, value * factor));

function step(s: Step, on: ReadonlySet<ModifierId>, bpm: number | undefined): Step {
  if (s.do === 'together') {
    // Wind, boulders and chasing shots already move the player: what comes with them stays as it was.
    const pushed = s.tracks.some((t) => t.some((x) => x.do === 'gust' || x.do === 'boulder' || x.do === 'homing'));
    const kept = pushed ? new Set([...on].filter((m) => m !== 'warnings' && m !== 'floor' && m !== 'swift')) : on;
    return { ...s, tracks: s.tracks.map((t) => t.map((x) => step(x, kept, bpm))) };
  }
  if (s.do === 'open') {
    if (!on.has('openings')) return s;
    // A timed phase loses a whole beat, so what follows still lands on the beat.
    const time = bpm ? Math.max(FAIR.opening.min, s.time - 60 / bpm) : shrink(s.time, MODIFY.opening, FAIR.opening.min);
    return { ...s, time: Math.min(s.time, time) };
  }
  if (s.do === 'setpiece') return s.id === 'lanes' && on.has('songs') ? { ...s, tempo: MODIFY.tempo } : s;

  const out = { ...s } as Record<string, unknown> & Step;
  const set = (key: string, value: number) => { (out as Record<string, unknown>)[key] = value; };
  // Warnings of a timed phase are part of its rhythm and stay.
  // Attacks that have to be dashed through keep theirs: the dash must be ready.
  if (on.has('warnings') && !bpm && out.do !== 'shockwave' && out.do !== 'surge') {
    const floor = FAIR.telegraph.hard;
    if (out.do === 'telegraph') set('time', shrink(out.time, MODIFY.warning, floor));
    else if ('telegraph' in out) set('telegraph', shrink((out as { telegraph: number }).telegraph, MODIFY.warning, floor));
  }
  if (out.do === 'ring' && on.has('rings')) set('gap', out.gap * MODIFY.ringGap);
  if (out.do === 'spiral' && on.has('arms')) {
    set('arms', Math.max(out.arms, Math.min(MODIFY.maxArms, out.arms + 1)));
  }
  if (on.has('swift') && 'speed' in out && ('count' in out || 'arms' in out)) {
    const faster = (v: number) => Math.max(v, Math.min(FAIR.bulletSpeed.hard, v * MODIFY.speed));
    set('speed', faster((out as { speed: number }).speed));
    if (out.do === 'split') set('intoSpeed', faster(out.intoSpeed));
  }
  if (on.has('floor') && (out.do === 'footfall' || out.do === 'eruption')) {
    set('radius', Math.max(out.radius, Math.min(MODIFY.maxRadius, out.radius * MODIFY.floorRadius)));
  }
  return out;
}

export function deepen(def: BossDef, depth: number): BossDef {
  if (!clampDepth(depth)) return def;
  const on = modifiersAt(depth);
  const phase = (p: BossPhase): BossPhase => {
    // Turning lanterns are a clock of their own: what happens between them keeps its timing.
    const own = p.lanterns ? new Set([...on].filter((m) => m !== 'openings' && m !== 'warnings')) : on;
    const all = (steps: readonly Step[]) => steps.map((s) => step(s, own, p.bpm));
    return {
      ...p,
      loop: all(p.loop),
      ...(p.first ? { first: all(p.first) } : {}),
      ...(p.lanterns ? { lanterns: { ...p.lanterns, lamps: p.lanterns.lamps.map((l) => ({ ...l, steps: all(l.steps) })) } } : {}),
      ...(on.has('hearts') ? { heart: false } : {}),
    };
  };
  // Health follows the fight length, so this is where it grows.
  return { ...def, seconds: def.seconds * healthFactor(depth), phases: def.phases.map(phase) };
}

export function deepStats(stats: Stats, depth: number): Stats {
  const on = modifiersAt(depth);
  return {
    ...stats,
    focusGain: stats.focusGain * (on.has('focus') ? MODIFY.focus : 1),
    player: { ...stats.player, hurtInvuln: stats.player.hurtInvuln * (on.has('mercy') ? MODIFY.mercy : 1) },
  };
}
