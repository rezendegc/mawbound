import type { SnatcherDef } from '../../data/enemies';
import type { SetPieceStep } from '../../data/setpiece-types';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

const NET: SetPieceStep = { do: 'setpiece', id: 'cage', how: 'thrown' };

/** Stays away, and every so often asks for a thrown `cage`. */
export class Snatcher extends Enemy {
  /** The set piece it wants played; cleared by `resume`. */
  wants: SetPieceStep | null = null;
  private readonly def: SnatcherDef;
  private left: number;

  constructor(def: SnatcherDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
    this.left = def.first;
  }

  resume(): void {
    this.wants = null;
    this.left = this.def.every;
  }

  protected act(dt: number, world: World): void {
    if (this.wants) return;
    const { x, y } = world.player;
    const dist = Math.hypot(this.x - x, this.y - y);
    if (dist < this.def.keep && dist > 0) {
      const step = (this.def.speed * dt) / dist;
      this.move((this.x - x) * step, (this.y - y) * step, world);
    } else if (dist > this.def.keep * 1.5) {
      this.walkToward(world.player, this.def.speed * dt, this.def.keep, world);
    }
    this.left -= dt;
    if (this.left <= 0) this.wants = NET;
  }
}
