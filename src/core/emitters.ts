import type { Aim, Motion, ProjectileStep, Side } from '../data/pattern-types';
import type { BulletPool, BulletSpec } from './bullets';
import { DEG, type Bounds, type Point } from './geometry';
import type { Rng } from './rng';

/**
 * The one way bullets are fired: volleys of `count` bullets over an angle.
 * Every projectile pattern in the catalog is one or two of these with different numbers.
 */
export interface Emitter {
  count: number;
  /** Degrees; 360 is a full circle. */
  spread: number;
  aim: Aim;
  /** Aim again for each volley, instead of keeping the first angle. */
  track: boolean;
  /** Degrees added each volley. */
  turn: number;
  sway: { angle: number; period: number } | null;
  gap: { size: number; drift: number } | null;
  /** Fires from a wall instead of from the thrower. */
  edge: { from: Side; columns: number } | null;
  bullet: BulletSpec;
}

/** Bullets from a wall start this far behind it, so they never appear next to the player. */
const EDGE_MARGIN = 44;

/** Turns a named step into emitters. */
export function emittersOf(step: ProjectileStep): Emitter[] {
  const make = (rest: Partial<Emitter>, motion: Motion | null = null, life = Infinity): Emitter => ({
    count: 1, spread: 360, aim: 'random', track: false, turn: 0, sway: null, gap: null, edge: null,
    bullet: {
      speed: step.speed, radius: step.radius ?? 4, color: step.color === 'orange' ? 1 : 0, life, motion,
    },
    ...rest,
  });
  switch (step.do) {
    case 'fan':
      return [make(aimed(step))];
    case 'ring':
      return [make({ count: step.count, aim: 'player', gap: { size: step.gap, drift: step.drift ?? 30 } })];
    case 'spiral':
      return [make({ count: step.arms, turn: step.turn })];
    case 'counterspiral':
      return [make({ count: step.arms, turn: step.turn }), make({ count: step.arms, turn: -step.turn })];
    case 'star':
      return [make({ count: step.count, turn: 180 / step.count })];
    case 'flower':
      return [make({ count: step.count, turn: 180 / step.count }, { turn: 360 / step.period }, step.period)];
    case 'rain':
      return [make({ count: step.count, edge: { from: step.from, columns: step.columns } })];
    case 'snake':
      return [make({ count: step.count, sway: { angle: step.sway, period: step.period } })];
    case 'stopgo':
      return [make(aimed(step), { stop: { after: step.after, hold: step.hold, then: step.then } })];
    case 'split':
      return [make(aimed(step), {
        split: { after: step.after, count: step.into, speed: step.intoSpeed, radius: 3 },
      })];
    case 'homing':
      return [make(aimed(step), { homing: { turn: step.turn, time: step.time } })];
    case 'boomerang':
      // Slows from v to -v over twice the reach, so it dies where it was thrown.
      return [make(aimed(step), { accel: -(step.speed ** 2) / (2 * step.reach) }, (4 * step.reach) / step.speed)];
    case 'bounce':
      return [make(aimed(step), { bounces: step.bounces })];
  }
}

const aimed = (s: { count: number; spread: number; aim?: Aim }): Partial<Emitter> =>
  ({ count: s.count, spread: s.spread, aim: s.aim ?? 'player', track: true });

export function aimAngle(aim: Aim, from: Point, target: Point, rng: Rng): number {
  if (aim === 'player') return Math.atan2(target.y - from.y, target.x - from.x);
  return aim === 'random' ? rng.next() * Math.PI * 2 : aim * DEG;
}

/** One emitter at work: remembers its angle between volleys. */
export class Firing {
  private readonly def: Emitter;
  private angle = 0;
  private hole = 0;

  constructor(def: Emitter) {
    this.def = def;
  }

  volley(n: number, time: number, source: Point, target: Point, bounds: Bounds, rng: Rng, pool: BulletPool): void {
    const e = this.def;
    if (e.edge) {
      this.fromEdge(e.edge, bounds, rng, pool);
      return;
    }
    if (n === 0 || e.track) this.angle = aimAngle(e.aim, source, target, rng);
    if (e.gap) this.hole = n === 0 ? this.angle + (rng.next() - 0.5) * 60 * DEG : this.hole + (rng.next() * 2 - 1) * e.gap.drift * DEG;

    const full = e.spread >= 360;
    const swing = e.sway ? e.sway.angle * Math.sin((time / e.sway.period) * Math.PI * 2) : 0;
    let from = this.angle + (e.turn * n + swing) * DEG;
    let span = e.spread * DEG;
    let step = full ? span / e.count : e.count > 1 ? span / (e.count - 1) : 0;
    if (e.gap) {
      span -= e.gap.size * DEG;
      from = this.hole + (e.gap.size / 2) * DEG;
      step = e.count > 1 ? span / (e.count - 1) : 0;
    } else if (!full && e.count > 1) {
      from -= span / 2;
    }
    for (let i = 0; i < e.count; i++) pool.spawn(source.x, source.y, from + step * i, e.bullet);
  }

  /** Picks `count` different columns with equal chance, without building a list. */
  private fromEdge(edge: { from: Side; columns: number }, b: Bounds, rng: Rng, pool: BulletPool): void {
    const sideways = edge.from === 'left' || edge.from === 'right';
    const width = (sideways ? b.height : b.width) / edge.columns;
    let need = this.def.count;
    for (let c = 0; c < edge.columns && need > 0; c++) {
      if (rng.next() * (edge.columns - c) >= need) continue;
      need--;
      const at = (c + 0.5) * width;
      if (edge.from === 'top') pool.spawn(b.x + at, b.y - EDGE_MARGIN, Math.PI / 2, this.def.bullet);
      else if (edge.from === 'bottom') pool.spawn(b.x + at, b.y + b.height + EDGE_MARGIN, -Math.PI / 2, this.def.bullet);
      else if (edge.from === 'left') pool.spawn(b.x - EDGE_MARGIN, b.y + at, 0, this.def.bullet);
      else pool.spawn(b.x + b.width + EDGE_MARGIN, b.y + at, Math.PI, this.def.bullet);
    }
  }
}
