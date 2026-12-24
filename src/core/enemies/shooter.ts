import type { ShooterDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import type { Bounds, Point } from '../geometry';
import { PatternRunner } from '../runner';
import { Enemy, type World } from './enemy';

/** Stands still and plays one projectile pattern over and over. */
export class Shooter extends Enemy {
  readonly runner: PatternRunner;
  private wait: number;

  constructor(def: ShooterDef, at: Point, appear: number, seed: number, bounds: Bounds, wait: number) {
    super(def, at, appear);
    this.runner = new PatternRunner(def.steps, this, { seed, bounds, walkSpeed: PLAYER.moveSpeed, loop: true });
    this.wait = wait;
  }

  protected act(dt: number, world: World): void {
    if (this.wait > 0) {
      this.wait -= dt;
      return;
    }
    this.runner.tick(dt, world.player, world.bullets, world.areas);
  }
}
