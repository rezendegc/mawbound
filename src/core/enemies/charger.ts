import type { ChargerDef } from '../../data/enemies';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** It stops walking this close to the player. */
const CLOSE = 40;

/** Shows a line, rushes along it, hits a wall and is dazed. */
export class Charger extends Enemy {
  state: 'walk' | 'aim' | 'rush' | 'daze' = 'walk';
  private readonly def: ChargerDef;
  private time = 0;
  private angle = 0;

  constructor(def: ChargerDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  override take(damage: number, angle: number, knockback: number): void {
    super.take(damage, angle, this.state === 'rush' ? 0 : knockback);
  }

  override threat(x: number, y: number): number {
    return this.state === 'rush' && !this.dead ? Math.hypot(x - this.x, y - this.y) - this.radius : Infinity;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    const { player } = world;
    this.time += dt;
    if (this.state === 'walk') {
      const dx = player.x - this.x;
      const dy = player.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > CLOSE) this.move((dx / dist) * d.walkSpeed * dt, (dy / dist) * d.walkSpeed * dt, world);
      if (this.time >= d.rest) this.enter('aim');
    } else if (this.state === 'aim') {
      if (this.time < d.aim - d.lock || !this.warning) this.angle = Math.atan2(player.y - this.y, player.x - this.x);
      this.warning = { angle: this.angle, length: this.reach(world), progress: Math.min(1, this.time / d.aim) };
      if (this.time >= d.aim) this.enter('rush');
    } else if (this.state === 'rush') {
      const step = d.rushSpeed * dt;
      if (this.move(Math.cos(this.angle) * step, Math.sin(this.angle) * step, world)) this.enter('daze');
    } else if (this.time >= d.daze) {
      this.enter('walk');
    }
  }

  private enter(state: Charger['state']): void {
    this.state = state;
    this.time = 0;
    if (state !== 'aim') this.warning = null;
  }

  /** How far it can rush before something stops it. */
  private reach(world: World): number {
    const { x, y } = this;
    let length = 0;
    while (length < 600 && !this.move(Math.cos(this.angle) * 4, Math.sin(this.angle) * 4, world)) length += 4;
    this.x = x;
    this.y = y;
    return length;
  }
}
