import { RALLY } from '../../data/setpieces';
import { clamp, type Point } from '../geometry';
import { ease, mix, SetPiece, type SetPieceKey } from './setpiece';

export type RallyEvent = { type: 'throw' | 'return' | 'whiff' | 'win' | 'hit' };

/** Tennis: parry the orb back until the other side misses. Each return comes faster. Every body of the boss plays. */
export class Rally extends SetPiece<RallyEvent> {
  /** Times the player sent it back. */
  returns = 0;
  whiffs = 0;
  /** The orb flies at the player. */
  incoming = true;
  /** Seconds of the current flight, below zero before the first throw. */
  flown: number = -RALLY.windup;
  private openLeft = 0;
  private restLeft = 0;
  private from: Point | null = null;

  /** The player stands still: this is about timing only. */
  get locked(): boolean {
    return this.phase !== 'done';
  }

  get lookAt(): null {
    return null;
  }

  override get bossSafe(): boolean {
    return true;
  }

  /** How long the current flight lasts. */
  get flight(): number {
    return RALLY.flights[Math.min(this.returns, RALLY.flights.length - 1)]!;
  }

  /** The body that threw the orb, or is about to get it back. */
  get partner(): Point {
    const { boss } = this.world;
    const bodies = boss.bodies ?? [boss];
    return bodies[this.returns % bodies.length]!;
  }

  /** Seconds until the orb touches the player, or null while it flies away. */
  get arrives(): number | null {
    return this.phase === 'play' && this.incoming ? this.flight - this.flown : null;
  }

  get orb(): Point {
    const t = clamp(this.flown / this.flight, 0, 1);
    const { player } = this.world;
    return this.incoming ? mix(this.partner, player, t) : mix(player, this.partner, t);
  }

  /** The parry is up. */
  get parrying(): boolean {
    return this.openLeft > 1e-9;
  }

  override press(key: SetPieceKey): void {
    if (key !== 'parry' || this.phase !== 'play' || !this.incoming || this.restLeft > 1e-9) return;
    this.openLeft = RALLY.window;
    this.restLeft = RALLY.rest;
  }

  protected override enter(t: number): void {
    const { player, bounds: b } = this.world;
    this.from ??= { x: player.x, y: player.y };
    Object.assign(player, mix(this.from, { x: b.x + b.width / 2, y: b.y + b.height - RALLY.stand }, ease(t)));
  }

  protected play(dt: number): void {
    const before = this.flown;
    this.flown += dt;
    if (before < 0 && this.flown >= 0) this.emit({ type: 'throw' });
    this.restLeft = Math.max(0, this.restLeft - dt);
    if (this.incoming) {
      // Checked before the window runs down, so a press in the last frame counts.
      if (this.parrying && this.flown >= this.flight) {
        this.sendBack();
        return;
      }
      const was = this.parrying;
      this.openLeft = Math.max(0, this.openLeft - dt);
      if (was && !this.parrying) {
        this.whiffs++;
        this.emit({ type: 'whiff' });
      }
      if (this.flown < this.flight + RALLY.late) return;
      this.world.player.hurt(RALLY.damage);
      this.emit({ type: 'hit' });
      this.finish('failed');
    } else if (this.flown >= this.flight) {
      if (this.returns >= RALLY.flights.length) {
        this.world.boss.vitals.stun(RALLY.stun);
        this.emit({ type: 'win' });
        this.finish(this.whiffs ? 'passed' : 'perfect');
        return;
      }
      this.incoming = true;
      this.flown = 0;
      this.emit({ type: 'throw' });
    }
  }

  private sendBack(): void {
    this.returns++;
    this.incoming = false;
    this.flown = 0;
    this.openLeft = this.restLeft = 0;
    this.emit({ type: 'return' });
  }
}
