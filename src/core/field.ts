import { GAZE } from '../data/combat';
import type { BurstDef, FieldDef, FocusDef } from '../data/types';
import { arcHits } from './melee';
import { areaLive, makeShape, shapeAt, shapeDistance, type Area } from './areas';
import { BulletPool, type PaneBox } from './bullets';
import type { Focus } from './focus';
import type { Bounds, Point } from './geometry';
import type { PatternRunner } from './runner';

/** What the field needs to know about the player. */
export interface FieldPlayer extends Point {
  readonly dead: boolean;
  readonly recovering: boolean;
  hurt(amount: number): boolean;
  /** Moved by wind, within walls and rocks. */
  shove?(dx: number, dy: number): void;
}

export type FieldEvent =
  /** `paid` is false once this second's graze limit is used up. */
  | { type: 'graze'; x: number; y: number; paid: boolean }
  | { type: 'hurt' }
  /** A bullet was wiped away by a hit or a Burst. */
  | { type: 'clear'; x: number; y: number };

/** Enemies: they move with the field, so they are as repeatable as the attacks. */
export interface FieldActor {
  step(dt: number, player: Point, bullets: BulletPool, areas: Area[]): void;
  /** px from (x, y) to the closest body that hurts on touch. */
  threat(x: number, y: number): number;
  readonly runners: readonly PatternRunner[];
}

/** Attacks always move in steps this long, so they do not depend on frame rate. */
export const FIELD_STEP = 1 / 120;

/** Everything that can hurt the player, and the rules for touching it. */
export class Field {
  readonly bullets: BulletPool;
  readonly areas: Area[] = [];
  runner: PatternRunner | null = null;
  actor: FieldActor | null = null;
  /** px from the hitbox to the closest danger. */
  nearest = Infinity;
  /** Bullets in this circle lose `part` of their speed. */
  frost: (Point & { radius: number; part: number }) | null = null;
  /** Share of their speed that all bullets lose. */
  slow = 0;
  /** Time passed since the last step, for smooth drawing. */
  lag = 0;
  private readonly def: FieldDef;
  /** px between a bullet's edge and the hitbox. Items can change it during a fight. */
  grazeRange: number;
  private readonly hitbox: number;
  /** Where the player was after the last update, and px/s walked since. */
  private readonly seen = { x: 0, y: 0 };
  private moved = 0;
  private readonly events: FieldEvent[] = [];
  private readonly shape = makeShape('circle', 0, 0);
  private readonly onClear = (x: number, y: number) => { this.events.push({ type: 'clear', x, y }); };

  constructor(def: FieldDef, focus: FocusDef, hitbox: number, bounds: Bounds) {
    this.def = def;
    this.grazeRange = focus.grazeRange;
    this.hitbox = hitbox;
    this.bullets = new BulletPool(def.maxBullets, bounds, def.spawnGap);
  }

  /** Removes everything that was thrown; whoever threw it stays. */
  clear(): void {
    this.bullets.clear();
    this.areas.length = 0;
    this.nearest = Infinity;
  }

  reset(): void {
    this.clear();
    this.runner = null;
    this.actor = null;
    this.frost = null;
    this.slow = 0;
    this.lag = 0;
  }

  /** Move the player first. The returned list is reused by the next call. */
  update(dt: number, player: FieldPlayer, focus: Focus): readonly FieldEvent[] {
    this.events.length = 0;
    this.moved = dt > 0 ? Math.hypot(player.x - this.seen.x, player.y - this.seen.y) / dt : 0;
    this.lag += dt;
    while (this.lag >= FIELD_STEP - 1e-9) {
      this.lag = Math.max(0, this.lag - FIELD_STEP);
      focus.tick(FIELD_STEP);
      this.step(player, focus);
    }
    // Taken here, so being blown about does not count as moving.
    this.seen.x = player.x;
    this.seen.y = player.y;
    return this.events;
  }

  /** Spends the Focus and wipes bullets. Null if there is not enough Focus. The caller deals the damage. */
  burst(def: BurstDef, player: FieldPlayer, focus: Focus): readonly FieldEvent[] | null {
    if (player.dead || !focus.spend(def.cost)) return null;
    this.events.length = 0;
    const { cone } = def;
    if (cone) {
      this.bullets.clearWhere((x, y, radius) =>
        arcHits(player.x, player.y, cone.angle, def.radius, cone.arc, { x, y, radius }), this.onClear);
    } else this.bullets.clearAround(player.x, player.y, def.radius, this.onClear);
    return this.events;
  }

  private step(player: FieldPlayer, focus: Focus): void {
    for (let i = this.areas.length - 1; i >= 0; i--) {
      const a = this.areas[i]!;
      a.age += FIELD_STEP;
      if (a.age >= a.telegraph + a.active) this.areas.splice(i, 1);
    }
    this.runner?.tick(FIELD_STEP, player, this.bullets, this.areas);
    this.actor?.step(FIELD_STEP, player, this.bullets, this.areas);
    this.bullets.panes = this.panes();
    this.bullets.step(FIELD_STEP, player.x, player.y);
    if (this.frost) this.bullets.slow(FIELD_STEP, this.frost.x, this.frost.y, this.frost.radius, this.frost.part);
    if (this.slow) this.bullets.slow(FIELD_STEP, player.x, player.y, Infinity, this.slow);
    this.blow(player);
    this.nearest = Infinity;
    if (player.dead) return;
    this.touchActor(player);
    this.touchAreas(player);
    this.touchBullets(player, focus);
  }

  private panes(): PaneBox[] {
    return this.areas.flatMap((a) => (a.pane && areaLive(a) ? [a.start] : []));
  }

  private blow(player: FieldPlayer): void {
    for (const a of this.areas) {
      if (!a.push || !areaLive(a)) continue;
      const { x, y, r } = a.start;
      this.bullets.push(FIELD_STEP, x, y, r, a.push);
      const dx = player.x - x;
      const dy = player.y - y;
      const dist = Math.hypot(dx, dy);
      if (player.dead || dist > r || dist < 1) continue;
      const step = (a.push * FIELD_STEP) / dist;
      player.shove?.(dx * step, dy * step);
    }
  }

  private touchActor(player: FieldPlayer): void {
    if (!this.actor) return;
    const gap = this.actor.threat(player.x, player.y) - this.hitbox;
    this.nearest = Math.min(this.nearest, gap);
    if (gap < 0 && player.hurt(1)) this.hurt(player);
  }

  private touchAreas(player: FieldPlayer): void {
    for (const a of this.areas) {
      if (a.push || a.pane) continue;
      if (a.gaze && (this.moved < GAZE.speed || a.age < a.telegraph + GAZE.grace)) continue;
      const gap = shapeDistance(shapeAt(a, a.age, this.shape), player.x, player.y) - this.hitbox;
      this.nearest = Math.min(this.nearest, gap);
      if (gap < 0 && areaLive(a) && player.hurt(a.damage)) this.hurt(player);
    }
  }

  private touchBullets(player: FieldPlayer, focus: Focus): void {
    const b = this.bullets;
    // No Focus from bullets that cannot hurt because the player was just hit.
    const canGraze = !player.recovering;
    for (let i = b.count - 1; i >= 0; i--) {
      if (!b.armed[i]) continue;
      const dx = b.x[i]! - player.x;
      const dy = b.y[i]! - player.y;
      const reach = b.radius[i]! + this.hitbox;
      const far = reach + this.def.dotRange;
      const d2 = dx * dx + dy * dy;
      if (d2 > far * far) continue;
      const gap = Math.sqrt(d2) - reach;
      this.nearest = Math.min(this.nearest, gap);
      if (gap < 0 && player.hurt(1)) {
        this.hurt(player);
        return;
      }
      if (canGraze && gap < this.grazeRange && !b.grazed[i]) {
        b.grazed[i] = 1;
        this.events.push({ type: 'graze', x: b.x[i]!, y: b.y[i]!, paid: focus.graze() });
      }
    }
  }

  private hurt(player: FieldPlayer): void {
    this.events.push({ type: 'hurt' });
    this.bullets.clearAround(player.x, player.y, this.def.hurtClear, this.onClear);
  }
}
