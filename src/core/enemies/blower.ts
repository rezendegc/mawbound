import type { BlowerDef } from '../../data/enemies';
import { makeArea, makeShape, type Area } from '../areas';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** Stays away, and every so often blows a gust out around itself. */
export class Blower extends Enemy {
  private readonly def: BlowerDef;
  private left: number;
  private wind: Area | null = null;
  private areas: Area[] | null = null;

  constructor(def: BlowerDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
    this.left = def.first;
  }

  /** Its wind dies with it. */
  override take(damage: number, angle: number, knockback: number): boolean {
    const hit = super.take(damage, angle, knockback);
    const at = this.dead && this.wind ? this.areas!.indexOf(this.wind) : -1;
    if (at >= 0) this.areas!.splice(at, 1);
    return hit;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.left -= dt;
    // It stands still while it blows.
    if (this.wind && this.wind.age < this.wind.telegraph + this.wind.active) return;
    const { x, y } = world.player;
    const dist = Math.hypot(this.x - x, this.y - y);
    if (dist < d.keep && dist > 0) {
      const step = (d.speed * dt) / dist;
      this.move((this.x - x) * step, (this.y - y) * step, world);
    } else if (dist > d.keep * 1.5) {
      this.walkToward(world.player, d.speed * dt, d.keep, world);
    }
    if (this.left > 0) return;
    this.left = d.every;
    const { gust } = d;
    this.wind = makeArea('gust', makeShape('circle', this.x, this.y, { r: gust.reach }), gust.telegraph, gust.time,
      { push: gust.speed, damage: 0 });
    this.areas = world.areas;
    world.areas.push(this.wind);
  }
}
