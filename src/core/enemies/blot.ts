import type { BlotDef } from '../../data/enemies';
import type { Bounds, Point } from '../geometry';
import type { World } from './enemy';
import { Shooter } from './shooter';

/** A weak shooter until the encounter lets it take the shape of the last enemy killed. */
export class Blot extends Shooter {
  private left: number;

  constructor(def: BlotDef, at: Point, appear: number, seed: number, bounds: Bounds, wait: number) {
    super(def, at, appear, seed, bounds, wait);
    this.left = def.change;
  }

  /** It has been a blot long enough to change. */
  get ready(): boolean {
    return this.targetable && this.left <= 0;
  }

  protected override act(dt: number, world: World): void {
    this.left -= dt;
    super.act(dt, world);
  }
}
