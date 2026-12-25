import type { ThornbackDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import type { Point } from '../geometry';
import { PatternRunner } from '../runner';
import { Enemy, type World } from './enemy';

/** Walks at the player. With its spines up, hits do nothing but call for a ring in answer. */
export class Thornback extends Enemy {
  state: 'calm' | 'bristle' | 'spines' = 'calm';
  /** The ring on its way, after a hit on the spines. */
  answer: PatternRunner | null = null;
  private readonly def: ThornbackDef;
  private time = 0;
  private stung = false;

  constructor(def: ThornbackDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  override take(damage: number, angle: number, knockback: number): boolean {
    if (this.state !== 'spines' || !this.targetable) return super.take(damage, angle, knockback);
    this.stung = true;
    return false;
  }

  /** The spines hurt on touch, so waiting means stepping back. */
  override threat(x: number, y: number): number {
    return this.state === 'spines' && !this.dead ? Math.hypot(x - this.x, y - this.y) - this.radius - this.def.spines : Infinity;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    // One answer at a time, however often it is hit.
    if (this.stung && !this.answer) {
      this.answer = new PatternRunner(d.answer, this, {
        seed: world.rng.int(0, 0x7fffffff), bounds: world.bounds, walkSpeed: PLAYER.moveSpeed,
      });
    }
    this.stung = false;
    if (this.answer) {
      this.answer.tick(dt, world.player, world.bullets, world.areas);
      if (this.answer.done) this.answer = null;
      return;
    }
    if (this.state === 'bristle') {
      if (this.time >= d.bristle) this.enter('spines');
      return;
    }
    this.walkToward(world.player, d.speed * dt, this.state === 'spines' ? 0 : d.keep, world);
    if (this.time >= (this.state === 'calm' ? d.calm : d.guard)) this.enter(this.state === 'calm' ? 'bristle' : 'calm');
  }

  private enter(state: Thornback['state']): void {
    this.state = state;
    this.time = 0;
  }
}
