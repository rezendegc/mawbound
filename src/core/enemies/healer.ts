import type { HealerDef } from '../../data/enemies';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** Sends a green beam to the most hurt ally and backs away from the player. */
export class Healer extends Enemy {
  healing: Enemy | null = null;
  private readonly def: HealerDef;

  constructor(def: HealerDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  protected act(dt: number, world: World): void {
    const dx = this.x - world.player.x;
    const dy = this.y - world.player.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < this.def.keep) {
      const step = (this.def.speed * dt) / dist;
      // Cornered, it slides sideways instead.
      if (this.move(dx * step, dy * step, world)) this.move(-dy * step, dx * step, world);
    }
    let best: Enemy | null = null;
    for (const a of world.allies) {
      if (a === this || !a.targetable || a.health >= a.maxHealth) continue;
      if (!best || a.maxHealth - a.health > best.maxHealth - best.health) best = a;
    }
    this.healing = best;
    if (best) best.health = Math.min(best.maxHealth, best.health + this.def.heal * dt);
  }
}
