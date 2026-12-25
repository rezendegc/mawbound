import type { ChargerDef } from '../../data/enemies';
import { clamp, pushOut, type Point } from '../geometry';
import { clearLine, nextStep } from '../path';
import { Enemy, type World } from './enemy';

/** It stops walking this close to the player. */
const CLOSE = 40;

/** Shows a line, rushes along it, stops a little past the player. A wall dazes it for longer. */
export class Charger extends Enemy {
  state: 'walk' | 'aim' | 'rush' | 'daze' = 'walk';
  private readonly def: ChargerDef;
  private time = 0;
  private angle = 0;
  /** px left of this rush. */
  private left = 0;
  private rest = 0;

  constructor(def: ChargerDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  override take(damage: number, angle: number, knockback: number): boolean {
    return super.take(damage, angle, this.state === 'rush' ? 0 : knockback);
  }

  override threat(x: number, y: number): number {
    return this.state === 'rush' && !this.dead ? Math.hypot(x - this.x, y - this.y) - this.radius : Infinity;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    if (this.state === 'walk') {
      const goal = this.reachable(world);
      const seen = clearLine(this, goal, this.radius, world.blocks);
      if (!seen || Math.hypot(goal.x - this.x, goal.y - this.y) > CLOSE) {
        const to = seen ? goal : nextStep(this, goal, this.radius, world.blocks, world.bounds);
        const dist = Math.hypot(to.x - this.x, to.y - this.y) || 1;
        const step = Math.min(dist, d.walkSpeed * dt) / dist;
        this.move((to.x - this.x) * step, (to.y - this.y) * step, world);
      }
      // It never charges at a rock: it walks around until it has a clear run.
      if (this.time >= d.rest && seen) this.enter('aim');
    } else if (this.state === 'aim') {
      if (this.time < d.aim - d.lock || !this.warning) {
        const goal = this.reachable(world);
        this.angle = Math.atan2(goal.y - this.y, goal.x - this.x);
        this.left = Math.min(d.rushMax, Math.hypot(goal.x - this.x, goal.y - this.y) + d.overshoot);
      }
      this.warning = { angle: this.angle, length: this.reach(world), progress: Math.min(1, this.time / d.aim) };
      if (this.time >= d.aim) this.enter('rush');
    } else if (this.state === 'rush') {
      const step = Math.min(this.left, d.rushSpeed * dt);
      this.left -= step;
      const blocked = this.move(Math.cos(this.angle) * step, Math.sin(this.angle) * step, world);
      if (blocked || this.left <= 0) {
        this.rest = blocked ? d.daze : d.skid;
        this.enter('daze');
      }
    } else if (this.time >= this.rest) {
      this.enter('walk');
    }
  }

  private enter(state: Charger['state']): void {
    this.state = state;
    this.time = 0;
    if (state !== 'aim') this.warning = null;
  }

  /** The closest it can stand to the player, who fits nearer to walls and rocks than it does. */
  private reachable({ player, bounds: b, blocks }: World): Point {
    const r = this.radius;
    const at = { x: clamp(player.x, b.x + r, b.x + b.width - r), y: clamp(player.y, b.y + r, b.y + b.height - r) };
    pushOut(at, r, blocks);
    return at;
  }

  /** How far this rush will go. */
  private reach(world: World): number {
    const { x, y } = this;
    let length = 0;
    while (length < this.left && !this.move(Math.cos(this.angle) * 4, Math.sin(this.angle) * 4, world)) length += 4;
    this.x = x;
    this.y = y;
    return length;
  }
}
