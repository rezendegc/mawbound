import type { DiggerDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import { areasOf } from '../area-attacks';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** Follows from underground with `footfall`, then surfaces where it struck last. */
export class Digger extends Enemy {
  state: 'under' | 'strike' | 'up' = 'under';
  private readonly def: DiggerDef;
  private time = 0;
  private strikes = 0;
  private readonly last = { x: 0, y: 0 };

  constructor(def: DiggerDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  override get targetable(): boolean {
    return this.state === 'up' && super.targetable;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    if (this.state === 'under') {
      const dx = world.player.x - this.x;
      const dy = world.player.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 1) {
        const step = Math.min(dist, d.speed * dt) / dist;
        this.move(dx * step, dy * step, world);
      }
      if (this.time >= d.rest) {
        this.state = 'strike';
        this.strikes = 0;
        this.time = d.every;
      }
    } else if (this.state === 'strike') {
      if (this.strikes < d.strikes && this.time >= d.every) {
        this.time -= d.every;
        this.strikes++;
        this.last.x = world.player.x;
        this.last.y = world.player.y;
        const marks = areasOf(
          { do: 'footfall', radius: d.strikeRadius, telegraph: d.telegraph }, 0,
          { source: this, target: world.player, bounds: world.bounds, rng: world.rng, walkSpeed: PLAYER.moveSpeed },
        );
        for (const mark of marks) mark.active = d.strikeTime;
        world.areas.push(...marks);
      } else if (this.strikes >= d.strikes && this.time >= d.telegraph) {
        this.x = this.last.x;
        this.y = this.last.y;
        this.move(0, 0, world);
        this.state = 'up';
        this.time = 0;
      }
    } else if (this.time >= d.surface) {
      this.state = 'under';
      this.time = 0;
    }
  }
}
