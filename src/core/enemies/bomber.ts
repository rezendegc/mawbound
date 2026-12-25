import type { BomberDef } from '../../data/enemies';
import { makeArea, makeShape } from '../areas';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

const FLASH = 0.18;

/** Runs at the player and blows up, taking any enemy nearby with it. */
export class Bomber extends Enemy {
  private readonly def: BomberDef;
  /** Seconds the fuse has burned; null while walking. */
  private fuse: number | null = null;

  constructor(def: BomberDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  /** 0 to 1 while the fuse burns, else null. */
  get lit(): number | null {
    return this.fuse === null ? null : Math.min(1, this.fuse / this.def.fuse);
  }

  /** Once lit, nothing stops it. */
  override get targetable(): boolean {
    return this.fuse === null && super.targetable;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    if (this.fuse === null) {
      this.walkToward(world.player, d.speed * dt, 0, world);
      if (Math.hypot(world.player.x - this.x, world.player.y - this.y) > d.trigger) return;
      this.fuse = 0;
      world.areas.push(makeArea('eruption', makeShape('circle', this.x, this.y, { r: d.blast }), d.fuse, FLASH));
      return;
    }
    this.fuse += dt;
    if (this.fuse < d.fuse) return;
    for (const other of world.allies) {
      if (other === this || Math.hypot(other.x - this.x, other.y - this.y) > d.blast + other.radius) continue;
      other.take(d.harm, Math.atan2(other.y - this.y, other.x - this.x), 0);
    }
    this.health = 0;
  }
}
