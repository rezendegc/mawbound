import type { BodyDef, EnemyId } from '../../data/enemies';
import { IMPACT } from '../../data/impact';
import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import { clamp, pushOut, type Bounds, type Point } from '../geometry';
import { clearLine, nextStep } from '../path';
import type { Rng } from '../rng';

/** What an enemy can see and add to. */
export interface World {
  player: Point;
  bullets: BulletPool;
  areas: Area[];
  bounds: Bounds;
  blocks: readonly Bounds[];
  rng: Rng;
  allies: readonly Enemy[];
}

/** A line along which the enemy is about to move. */
export interface Warning {
  angle: number;
  length: number;
  /** 0 to 1. */
  progress: number;
  /** The whole path, if it bounces off walls. */
  legs?: readonly (Point & { angle: number; length: number })[];
}

/** One enemy. Each role is a subclass; the numbers come from its definition. */
export abstract class Enemy implements Point {
  x: number;
  y: number;
  health: number;
  readonly radius: number;
  readonly id: EnemyId;
  /** Seconds until it appears. Until then it does nothing and cannot be hit. */
  appearing: number;
  warning: Warning | null = null;
  /** A blot in this enemy's shape. */
  inked = false;
  protected readonly base: BodyDef;
  private pushLeft = 0;
  private pushX = 0;
  private pushY = 0;

  constructor(def: BodyDef, at: Point, appear: number) {
    this.base = def;
    this.id = def.id as EnemyId;
    this.x = at.x;
    this.y = at.y;
    this.health = def.health;
    this.radius = def.radius;
    this.appearing = appear;
  }

  get maxHealth(): number {
    return this.base.health;
  }

  get dead(): boolean {
    return this.health <= 0;
  }

  /** Above ground, present and alive. */
  get targetable(): boolean {
    return !this.dead && this.appearing <= 0;
  }

  /** Returns false if the hit was stopped. */
  take(damage: number, angle: number, knockback: number): boolean {
    if (!this.targetable) return true;
    this.health -= damage;
    const push = (knockback * this.base.push) / IMPACT.knockbackTime;
    this.pushLeft = IMPACT.knockbackTime;
    this.pushX = Math.cos(angle) * push;
    this.pushY = Math.sin(angle) * push;
    return true;
  }

  step(dt: number, world: World): void {
    if (this.dead) return;
    if (this.appearing > 0) {
      this.appearing -= dt;
      return;
    }
    const push = Math.min(dt, this.pushLeft);
    this.pushLeft -= push;
    if (push > 0) this.move(this.pushX * push, this.pushY * push, world);
    this.act(dt, world);
  }

  /** px from (x, y) to the part of its body that hurts now. */
  threat(_x: number, _y: number): number {
    return Infinity;
  }

  /** Walks up to `gap` px from the goal, around rocks. */
  protected walkToward(goal: Point, step: number, gap: number, world: World): void {
    const seen = clearLine(this, goal, this.radius, world.blocks);
    if (seen && Math.hypot(goal.x - this.x, goal.y - this.y) <= gap) return;
    const to = seen ? goal : nextStep(this, goal, this.radius, world.blocks, world.bounds);
    const dist = Math.hypot(to.x - this.x, to.y - this.y) || 1;
    const part = Math.min(dist, step) / dist;
    this.move((to.x - this.x) * part, (to.y - this.y) * part, world);
  }

  protected abstract act(dt: number, world: World): void;

  /** Returns true if a wall or rock stopped it. */
  protected move(dx: number, dy: number, world: World): boolean {
    const b = world.bounds;
    const r = this.radius;
    const toX = this.x + dx;
    const toY = this.y + dy;
    this.x = clamp(toX, b.x + r, b.x + b.width - r);
    this.y = clamp(toY, b.y + r, b.y + b.height - r);
    pushOut(this, r, world.blocks);
    return Math.abs(this.x - toX) > 1e-6 || Math.abs(this.y - toY) > 1e-6;
  }
}
