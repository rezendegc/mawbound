import { ASSISTS } from '../../data/options';
import { CAGE } from '../../data/setpieces';
import type { Point } from '../geometry';
import { SetPiece, type SetPieceKey, type SetPieceWorld } from './setpiece';

export type CageEvent = { type: 'caught' } | { type: 'press' } | { type: 'free' } | { type: 'hit' };

/** Locked in place: alternate left and right to fill the bar before a heavy attack lands. */
export class Cage extends SetPiece<CageEvent> {
  /** 0 to 1. */
  bar = 0;
  held: boolean;
  /** Where a thrown cage lands. */
  target: Point | null = null;
  /** Seconds until the heavy attack lands. */
  left = CAGE.time;
  /** The key that counts next; null means either. */
  want: 'left' | 'right' | null = null;
  private readonly thrown: boolean;
  /** Accessibility: a direction is held. Set only with the option on. */
  holding = false;

  constructor(world: SetPieceWorld, how: 'grab' | 'thrown') {
    super(world);
    this.thrown = how === 'thrown';
    this.held = !this.thrown;
  }

  get locked(): boolean {
    return this.held && this.phase !== 'done';
  }

  get lookAt(): Point | null {
    return this.held ? this.world.player : null;
  }

  /** 0 to 1 while a thrown cage is in the air. */
  get flight(): number {
    return this.target ? Math.min(1, this.time / CAGE.flight) : 0;
  }

  override press(key: SetPieceKey): void {
    if (this.phase !== 'play' || !this.held || (key !== 'left' && key !== 'right')) return;
    if (this.want && key !== this.want) return;
    this.want = key === 'left' ? 'right' : 'left';
    this.emit({ type: 'press' });
    this.fill(CAGE.gain);
  }

  private fill(by: number): void {
    this.bar = Math.min(1, this.bar + by);
    if (this.bar < 1 - 1e-9) return;
    this.held = false;
    this.emit({ type: 'free' });
    this.finish(this.left >= CAGE.spare ? 'perfect' : 'passed');
  }

  protected play(dt: number): void {
    if (!this.held) {
      this.fly();
      return;
    }
    this.bar = Math.max(0, this.bar - CAGE.drain * dt);
    this.left -= dt;
    if (this.holding) this.fill(ASSISTS.cageHold * dt);
    if (!this.held || this.left > 0) return;
    this.world.player.hurt(CAGE.damage);
    this.held = false;
    this.emit({ type: 'hit' });
    this.finish('failed');
  }

  private fly(): void {
    const { player } = this.world;
    this.target ??= { x: player.x, y: player.y };
    if (this.time < CAGE.flight) return;
    if (Math.hypot(player.x - this.target.x, player.y - this.target.y) > CAGE.radius) {
      this.finish('perfect');
      return;
    }
    this.held = true;
    Object.assign(player, this.target);
    this.emit({ type: 'caught' });
  }
}
