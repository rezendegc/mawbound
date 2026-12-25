import { areaLive, makeShape, shapeAt, shapeDistance, type Area } from '../../src/core/areas';
import { BulletPool } from '../../src/core/bullets';
import type { Field } from '../../src/core/field';
import type { Bounds, Point } from '../../src/core/geometry';
import type { MoveInput, Player } from '../../src/core/player';
import { FIELD } from '../../src/data/combat';
import { PLAYER } from '../../src/data/player';

/** One planned move: a cell of 6 px in 1/15 s is exactly the base move speed. */
export const PLAN_STEP = 1 / 15;
const CELL = PLAYER.moveSpeed * PLAN_STEP;
/** Moves planned ahead: 1.6 s. */
const DEPTH = 24;
const SIZE = DEPTH * 2 + 1;
const DEADLY = 1000;
const TIGHT = 3;
/** px of extra room the bot wants, for the movement between two planned moments. */
const MARGIN = 1.5;
const COMFORT = 6;
/** px the bot backs off from an attacker, as the telegraph tells a player to. */
const RESPECT = 110;
const MOVES = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/**
 * Plays with base movement only. It sees what is on screen now, predicts it 1.6 s ahead, and picks the safest walk.
 * It does not know what will be fired next. It dashes only through striped attacks.
 */
export class DodgeBot {
  private readonly ahead: BulletPool;
  private readonly bounds: Bounds;
  private readonly danger = new Float32Array(SIZE * SIZE * (DEPTH + 1));
  private readonly cost = new Float32Array(SIZE * SIZE * (DEPTH + 1));
  private readonly shape = makeShape('circle', 0, 0);

  private readonly hug: number;
  private readonly stay: number;
  /** Who it hugs, or keeps away from: the pattern's thrower if absent. */
  foe: Point | null = null;

  /**
   * With `hug`, it tries to stay within that many px of the attacker, as a player with a dagger must.
   * Without it, the bot backs off, but no further than `stay` px.
   */
  constructor(bounds: Bounds, hug = 0, stay = Infinity) {
    this.stay = stay;
    this.bounds = bounds;
    this.hug = hug;
    this.ahead = new BulletPool(FIELD.maxBullets, bounds, FIELD.spawnGap);
  }

  decide(field: Field, p: Player): MoveInput {
    this.danger.fill(0);
    this.seeBullets(field.bullets, p);
    this.seeAreas(field, p);
    // Under an open eye, standing still is the only answer.
    if (field.areas.some((a) => a.gaze && (areaLive(a) || areaLive(a, a.age + PLAN_STEP)))) return { moveX: 0, moveY: 0, aim: 0 };
    const [dx, dy] = this.plan(p, field);
    return { moveX: dx, moveY: dy, aim: 0 };
  }

  /** The direction to dash in right now, or null. */
  dash(field: Field, p: Player): MoveInput | null {
    for (const a of field.areas) {
      if (!a.striped || !areaLive(a, a.age + 0.05)) continue;
      if (shapeDistance(shapeAt(a, a.age + 0.05, this.shape), p.x, p.y) > PLAYER.hitboxRadius + 1) continue;
      const angle = a.grow
        ? Math.atan2(a.start.y - p.y, a.start.x - p.x)
        : Math.atan2(-a.vy, -a.vx);
      return { moveX: Math.cos(angle), moveY: Math.sin(angle), aim: angle };
    }
    return null;
  }

  private seeBullets(now: BulletPool, p: Player): void {
    const b = this.ahead;
    b.copyFrom(now);
    const left = p.x - DEPTH * CELL;
    const top = p.y - DEPTH * CELL;
    for (let k = 0; k <= DEPTH; k++) {
      for (let half = 0; half < 2; half++) {
        if (k > 0) b.step(PLAN_STEP / 2, p.x, p.y);
        for (let i = 0; i < b.count; i++) {
          const x = b.x[i]! - left;
          const y = b.y[i]! - top;
          const hit = b.radius[i]! + PLAYER.hitboxRadius + MARGIN;
          const near = hit + COMFORT;
          const x1 = Math.min(SIZE - 1, Math.floor((x + near) / CELL));
          const y1 = Math.min(SIZE - 1, Math.floor((y + near) / CELL));
          for (let cy = Math.max(0, Math.ceil((y - near) / CELL)); cy <= y1; cy++) {
            for (let cx = Math.max(0, Math.ceil((x - near) / CELL)); cx <= x1; cx++) {
              const d = Math.hypot(cx * CELL - x, cy * CELL - y);
              if (d < near) this.mark(k, cx, cy, d < hit ? DEADLY : TIGHT);
            }
          }
        }
      }
    }
  }

  private seeAreas(field: Field, p: Player): void {
    for (const a of field.areas) {
      if (a.striped || a.push || a.pane || a.gaze) continue;
      if (!a.vx && !a.vy && !a.spin && !a.grow && !a.close) {
        this.seeStillArea(a, p);
        continue;
      }
      for (let k = 0; k <= DEPTH; k++) {
        for (let half = 0; half < 2; half++) {
          const age = a.age + (k + half / 2) * PLAN_STEP;
          if (!areaLive(a, age) && !areaLive(a, age + 0.03)) continue;
          shapeAt(a, age, this.shape);
          // Too far to matter for any cell within k moves.
          if (shapeDistance(this.shape, p.x, p.y) - k * CELL > PLAYER.hitboxRadius + MARGIN + COMFORT) continue;
          this.eachCellNear(k, p, (cx, cy, cost) => this.mark(k, cx, cy, cost));
        }
      }
    }
  }

  /** An area that does not move is measured once for all moments. */
  private seeStillArea(a: Area, p: Player): void {
    shapeAt(a, a.age, this.shape);
    this.eachCellNear(DEPTH, p, (cx, cy, cost) => {
      for (let k = 0; k <= DEPTH; k++) {
        const age = a.age + k * PLAN_STEP;
        if (areaLive(a, age) || areaLive(a, age + PLAN_STEP)) this.mark(k, cx, cy, cost);
      }
    });
  }

  /** Visits reachable cells in or close to `this.shape`. Skips ahead by the distance still to go. */
  private eachCellNear(k: number, p: Player, visit: (cx: number, cy: number, cost: number) => void): void {
    const b = this.bounds;
    const hit = PLAYER.hitboxRadius + MARGIN;
    const near = hit + COMFORT;
    for (let dy = -k; dy <= k; dy++) {
      const y = p.y + dy * CELL;
      if (y < b.y || y > b.y + b.height) continue;
      const wide = k - Math.abs(dy);
      const last = Math.min(wide, Math.floor((b.x + b.width - p.x) / CELL));
      for (let dx = Math.max(-wide, Math.ceil((b.x - p.x) / CELL)); dx <= last; dx++) {
        const d = shapeDistance(this.shape, p.x + dx * CELL, y);
        if (d < near) visit(DEPTH + dx, DEPTH + dy, d < hit ? DEADLY : TIGHT);
        else dx += Math.floor((d - near) / CELL);
      }
    }
  }

  private mark(k: number, cx: number, cy: number, cost: number): void {
    const i = (k * SIZE + cy) * SIZE + cx;
    if (this.danger[i]! < cost) this.danger[i] = cost;
  }

  /** A wall that arrives after the planned moves still pulls the bot towards its gap. */
  private wallCost(field: Field, x: number, y: number): number {
    let cost = 0;
    for (const a of field.areas) {
      if (a.start.kind !== 'box' || a.striped) continue;
      const s = shapeAt(a, a.age + DEPTH * PLAN_STEP, this.shape);
      if ((a.vx ? (x - s.x) * a.vx : (y - s.y) * a.vy) < 0) continue;
      const at = a.vx ? y : x;
      const low = a.vx ? s.y : s.x;
      const high = low + (a.vx ? s.h : s.w);
      const edge = a.vx ? this.bounds.y : this.bounds.x;
      const end = edge + (a.vx ? this.bounds.height : this.bounds.width);
      const out = Math.min(low <= edge ? Infinity : at - low + 5, high >= end ? Infinity : high + 5 - at);
      if (at > low - 5 && at < high + 5) cost += out * 0.1;
    }
    return cost;
  }

  /** Works backwards from the last moment to find the cheapest first move. Written flat because it runs millions of times. */
  private plan(p: Player, field: Field): readonly [number, number] {
    const { bounds: b, cost, danger } = this;
    const r = PLAYER.hitboxRadius - 0.1;
    // The room's walls, as moves from the player.
    const west = Math.ceil((b.x + r - p.x) / CELL);
    const east = Math.floor((b.x + b.width - r - p.x) / CELL);
    const north = Math.ceil((b.y + r - p.y) / CELL);
    const south = Math.floor((b.y + b.height - r - p.y) / CELL);
    const layer = SIZE * SIZE;
    cost.fill(Infinity);
    for (let k = DEPTH; k >= 0; k--) {
      for (let dy = Math.max(-k, north); dy <= Math.min(k, south); dy++) {
        const wide = k - Math.abs(dy);
        const row = (k * SIZE + DEPTH + dy) * SIZE + DEPTH;
        for (let dx = Math.max(-wide, west); dx <= Math.min(wide, east); dx++) {
          const at = row + dx;
          if (k === DEPTH) {
            cost[at] = danger[at]! + this.endCost(field, p.x + dx * CELL, p.y + dy * CELL);
            continue;
          }
          const to = at + layer;
          const walk = Math.min(cost[to + 1]!, cost[to - 1]!, cost[to + SIZE]!, cost[to - SIZE]!) + 0.01;
          cost[at] = danger[at]! + Math.min(cost[to]!, walk) + (this.hug ? this.awayCost(field, p.x + dx * CELL, p.y + dy * CELL) : 0);
        }
      }
    }
    const start = layer + DEPTH * SIZE + DEPTH;
    let best: readonly [number, number] = MOVES[0];
    let least = cost[start]!;
    for (const m of MOVES) {
      const c = cost[start + m[1] * SIZE + m[0]]! + 0.01;
      if (c < least) {
        least = c;
        best = m;
      }
    }
    return best;
  }

  /** Hugging: every moment away from the attacker counts, so the bot does not put off walking there. */
  private awayCost(field: Field, x: number, y: number): number {
    const source = this.foe ?? field.runner?.source;
    return source ? Math.max(0, Math.hypot(x - source.x, y - source.y) - this.hug) * 0.002 : 0;
  }

  /** Where the bot likes to end up: away from walls and from the attacker. */
  private endCost(field: Field, x: number, y: number): number {
    const b = this.bounds;
    const attacker = this.foe ?? field.runner?.source ?? { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    // A turning laser is outrun near its middle, so there the bot comes closer.
    const laser = field.areas.some((a) => a.spin);
    const far = Math.hypot(x - attacker.x, y - attacker.y);
    const wall = Math.min(x - b.x, b.x + b.width - x, y - b.y, b.y + b.height - y);
    if (this.hug) return Math.max(0, far - this.hug) * 0.05 + this.wallCost(field, x, y);
    return (Math.max(0, (laser ? 45 : RESPECT) - far) + Math.max(0, far - (laser ? 70 : this.stay))
      + Math.max(0, 40 - wall)) * 0.05 + this.wallCost(field, x, y);
  }
}
