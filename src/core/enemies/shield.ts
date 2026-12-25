import type { ShieldDef } from '../../data/enemies';
import { makeArea, makeShape } from '../areas';
import { angleDiff, DEG, type Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** How long the slam hurts. */
const SLAM = 0.2;

/** Walks up behind its shield and slams the ground in front. Hits from the front do nothing. */
export class Shield extends Enemy {
  state: 'walk' | 'slam' | 'recover' = 'walk';
  /** Radians. */
  facing = Math.PI / 2;
  /** Seconds since the shield last stopped a hit, for the drawing. */
  blocked = Infinity;
  private readonly def: ShieldDef;
  private time = 0;

  constructor(def: ShieldDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  /** Radians to each side that the shield covers. */
  get cover(): number {
    return this.def.cover * DEG;
  }

  /** `angle` is the way the hit travels. Returns false if the shield stopped it. */
  override take(damage: number, angle: number, knockback: number): boolean {
    if (!this.targetable) return true;
    if (Math.abs(angleDiff(this.facing, angle + Math.PI)) <= this.cover) {
      this.blocked = 0;
      return false;
    }
    return super.take(damage, angle, knockback);
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    this.blocked += dt;
    if (this.state === 'walk') {
      const dx = world.player.x - this.x;
      const dy = world.player.y - this.y;
      const off = angleDiff(this.facing, Math.atan2(dy, dx));
      const most = d.turn * DEG * dt;
      this.facing += Math.max(-most, Math.min(most, off));
      this.walkToward(world.player, d.speed * dt, d.reach - 8, world);
      if (Math.hypot(dx, dy) <= d.reach && Math.abs(off) <= this.cover) {
        const x = this.x + Math.cos(this.facing) * d.strikeRadius;
        const y = this.y + Math.sin(this.facing) * d.strikeRadius;
        world.areas.push(makeArea('slam', makeShape('circle', x, y, { r: d.strikeRadius }), d.telegraph, SLAM));
        this.enter('slam');
      }
    } else if (this.state === 'slam') {
      if (this.time >= d.telegraph) this.enter('recover');
    } else if (this.time >= d.recover) {
      this.enter('walk');
    }
  }

  private enter(state: Shield['state']): void {
    this.state = state;
    this.time = 0;
  }
}
