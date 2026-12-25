import type { LanternsDef } from '../../data/boss-types';
import { PLAYER } from '../../data/player';
import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import type { FieldActor } from '../field';
import type { Bounds, Point } from '../geometry';
import { subSeed } from '../run';
import { PatternRunner } from '../runner';

export interface Lantern extends Point {
  health: number;
  /** Seconds until it lights again, once broken. */
  dark: number;
  runner: PatternRunner;
}

/** Lamps beside the boss that shoot on their own. Breaking one stuns it all for a moment. */
export class Lanterns implements FieldActor {
  readonly lamps: Lantern[];
  readonly def: LanternsDef;
  private readonly onBreak: (seconds: number) => void;
  private stunned = 0;

  constructor(def: LanternsDef, boss: Point, bounds: Bounds, seed: number, onBreak: (seconds: number) => void) {
    this.def = def;
    this.onBreak = onBreak;
    this.lamps = def.lamps.map(({ offset, steps }, i) => {
      const at = { x: boss.x + offset.x, y: boss.y + offset.y };
      const runner = new PatternRunner(steps, at, { seed: subSeed(seed, i), bounds, walkSpeed: PLAYER.moveSpeed, loop: true });
      return { ...at, health: def.health, dark: 0, runner };
    });
  }

  get runners(): readonly PatternRunner[] {
    return this.lamps.filter((l) => l.health > 0).map((l) => l.runner);
  }

  lit(lamp: Lantern): boolean {
    return lamp.health > 0;
  }

  take(lamp: Lantern, damage: number): void {
    if (lamp.health <= 0) return;
    lamp.health -= damage;
    if (lamp.health > 0) return;
    lamp.dark = this.def.relight;
    this.stunned = this.def.stun;
    this.onBreak(this.def.stun);
  }

  step(dt: number, player: Point, bullets: BulletPool, areas: Area[]): void {
    if (this.stunned > 0) {
      this.stunned -= dt;
      return;
    }
    for (const lamp of this.lamps) {
      if (lamp.health > 0) {
        lamp.runner.tick(dt, player, bullets, areas);
      } else if ((lamp.dark -= dt) <= 0) {
        lamp.health = this.def.health;
      }
    }
  }

  threat(): number {
    return Infinity;
  }
}
