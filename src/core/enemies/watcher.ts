import type { WatcherDef } from '../../data/enemies';
import { areaLive, makeArea, makeShape, type Area } from '../areas';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** Keeps its distance and opens an eye: near it, moving hurts. The other enemies stand still for it too. */
export class Watcher extends Enemy {
  private readonly def: WatcherDef;
  private left: number;
  private gaze: Area | null = null;
  private areas: Area[] | null = null;

  constructor(def: WatcherDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
    this.left = def.first;
  }

  /** The eye is open. */
  get gazing(): boolean {
    return !this.dead && !!this.gaze && areaLive(this.gaze);
  }

  /** The eye shuts for good. */
  override take(damage: number, angle: number, knockback: number): boolean {
    const hit = super.take(damage, angle, knockback);
    const at = this.dead && this.gaze ? this.areas!.indexOf(this.gaze) : -1;
    if (at >= 0) this.areas!.splice(at, 1);
    return hit;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.left -= dt;
    if (this.gaze && this.gaze.age < this.gaze.telegraph + this.gaze.active) return;
    const { x, y } = world.player;
    const dist = Math.hypot(this.x - x, this.y - y);
    if (dist < d.keep && dist > 0) {
      const step = (d.speed * dt) / dist;
      this.move((this.x - x) * step, (this.y - y) * step, world);
    } else if (dist > d.keep * 1.4) {
      this.walkToward(world.player, d.speed * dt, d.keep, world);
    }
    // Never while somebody is about to charge: standing still would be the wrong answer to that.
    if (this.left > 0 || world.allies.some((a) => a.warning)) return;
    this.left = d.every;
    const { telegraph, time, reach } = d.gaze;
    this.gaze = makeArea('freeze', makeShape('circle', this.x, this.y, { r: reach }), telegraph, time, { gaze: true });
    this.areas = world.areas;
    world.areas.push(this.gaze);
  }
}
