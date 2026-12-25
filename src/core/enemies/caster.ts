import type { CasterDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import { areasOf } from '../area-attacks';
import type { Area } from '../areas';
import type { Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** Stands and charges a large eruption. Enough hits break it off. */
export class Caster extends Enemy {
  state: 'rest' | 'cast' | 'daze' = 'rest';
  /** Hits taken during this cast. */
  struck = 0;
  private readonly def: CasterDef;
  private time = 0;
  private marks: Area[] = [];
  private areas: Area[] | null = null;

  constructor(def: CasterDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  override take(damage: number, angle: number, knockback: number): boolean {
    if (!this.targetable) return super.take(damage, angle, knockback);
    super.take(damage, angle, knockback);
    if (this.state === 'cast' && (++this.struck >= this.def.hits || this.dead)) {
      for (const mark of this.marks) {
        const at = this.areas!.indexOf(mark);
        if (at >= 0) this.areas!.splice(at, 1);
      }
      this.enter('daze');
    }
    return true;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    if (this.state === 'rest') {
      if (this.time < d.rest) return;
      this.marks = areasOf({ do: 'eruption', count: d.count, radius: d.spot, telegraph: d.cast }, 0,
        { source: this, target: world.player, bounds: world.bounds, rng: world.rng, walkSpeed: PLAYER.moveSpeed });
      this.areas = world.areas;
      world.areas.push(...this.marks);
      this.struck = 0;
      this.enter('cast');
    } else if (this.time >= (this.state === 'cast' ? d.cast : d.daze)) {
      this.enter('rest');
    }
  }

  private enter(state: Caster['state']): void {
    this.state = state;
    this.time = 0;
  }
}
