import type { StomperDef } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import { areasOf } from '../area-attacks';
import { clamp, pushOut, type Point } from '../geometry';
import { Enemy, type World } from './enemy';

/** It stops walking this close to the player. */
const CLOSE = 36;

/** Walks up, marks a spot, jumps over everything to it, and a ring spreads from the landing. */
export class Stomper extends Enemy {
  state: 'walk' | 'aim' | 'air' | 'recover' = 'walk';
  /** Where it will land, from the aim on. */
  readonly spot = { x: 0, y: 0 };
  private readonly def: StomperDef;
  private readonly from = { x: 0, y: 0 };
  private time = 0;

  constructor(def: StomperDef, at: Point, appear: number) {
    super(def, at, appear);
    this.def = def;
  }

  /** In the air nothing reaches it. */
  override get targetable(): boolean {
    return this.state !== 'air' && super.targetable;
  }

  /** 0 to 1 through the jump, or null on the ground. */
  get leap(): number | null {
    return this.state === 'air' ? Math.min(1, this.time / this.def.air) : null;
  }

  /** 0 to 1 while the landing spot is shown, else null. */
  get marking(): number | null {
    if (this.state === 'aim') return Math.min(1, this.time / this.def.aim);
    return this.state === 'air' ? 1 : null;
  }

  protected act(dt: number, world: World): void {
    const d = this.def;
    this.time += dt;
    if (this.state === 'walk') {
      this.walkToward(world.player, d.speed * dt, CLOSE, world);
      if (this.time >= d.rest) {
        this.aimAt(world);
        this.enter('aim');
      }
    } else if (this.state === 'aim') {
      if (this.time >= d.aim) {
        this.from.x = this.x;
        this.from.y = this.y;
        this.enter('air');
      }
    } else if (this.state === 'air') {
      const t = this.leap!;
      this.x = this.from.x + (this.spot.x - this.from.x) * t;
      this.y = this.from.y + (this.spot.y - this.from.y) * t;
      if (t < 1) return;
      world.areas.push(...areasOf({ do: 'shockwave', ...d.wave }, 0, {
        source: this, target: world.player, bounds: world.bounds, rng: world.rng, walkSpeed: PLAYER.moveSpeed,
      }));
      this.enter('recover');
    } else if (this.time >= d.recover) {
      this.enter('walk');
    }
  }

  private aimAt({ player, bounds: b, blocks }: World): void {
    const r = this.radius;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const part = Math.min(1, this.def.jump / (Math.hypot(dx, dy) || 1));
    this.spot.x = clamp(this.x + dx * part, b.x + r, b.x + b.width - r);
    this.spot.y = clamp(this.y + dy * part, b.y + r, b.y + b.height - r);
    pushOut(this.spot, r, blocks);
  }

  private enter(state: Stomper['state']): void {
    this.state = state;
    this.time = 0;
  }
}
