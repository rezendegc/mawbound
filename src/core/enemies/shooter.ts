import type { BlotDef, ShooterDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import type { Bounds, Point } from '../geometry';
import type { Area } from '../areas';
import { PatternRunner } from '../runner';
import { Enemy, type World } from './enemy';

/** Stands still and plays one projectile pattern over and over. */
export class Shooter extends Enemy {
  readonly runner: PatternRunner;
  private wait: number;
  /** Its own floor attacks, taken away when it dies. */
  private readonly thrown: Area[] = [];
  private areas: Area[] | null = null;

  constructor(def: ShooterDef | BlotDef, at: Point, appear: number, seed: number, bounds: Bounds, wait: number) {
    super(def, at, appear);
    this.runner = new PatternRunner(def.steps, this, { seed, bounds, walkSpeed: PLAYER.moveSpeed, loop: true });
    this.wait = wait;
  }

  override take(damage: number, angle: number, knockback: number): boolean {
    const hit = super.take(damage, angle, knockback);
    if (this.dead) {
      for (const area of this.thrown) {
        const at = this.areas!.indexOf(area);
        if (at >= 0) this.areas!.splice(at, 1);
      }
    }
    return hit;
  }

  protected act(dt: number, world: World): void {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    const before = world.areas.length;
    this.runner.tick(dt, world.player, world.bullets, world.areas);
    this.areas = world.areas;
    this.thrown.push(...world.areas.slice(before));
  }
}
