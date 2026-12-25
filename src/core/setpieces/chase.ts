import { CHASE } from '../../data/setpieces';
import { clamp, pushOut, type Bounds, type Point } from '../geometry';
import { PLAYER } from '../../data/player';
import { Rng } from '../rng';
import { ease, mix, SetPiece, type SetPieceWorld } from './setpiece';

export type ChaseEvent = { type: 'snag' } | { type: 'crushed' };

/** A belt runs towards a crusher. Stay ahead of it, and go through the gaps in the rows of crates. */
export class Chase extends SetPiece<ChaseEvent> {
  readonly crates: Bounds[] = [];
  crushed = 0;
  snags = 0;
  /** Where the middle of the latest opening is. */
  private gap: number;
  private next = 0;
  private touching = false;
  private from: Point | null = null;
  private readonly rng: Rng;

  constructor(world: SetPieceWorld, seed: number) {
    super(world);
    this.rng = new Rng(seed);
    this.gap = world.bounds.y + world.bounds.height / 2;
    if (world.player.noBlocks !== undefined) world.player.noBlocks = true;
  }

  get locked(): boolean {
    return this.phase === 'intro';
  }

  get lookAt(): Point | null {
    return null;
  }

  /** Running from the crusher, the boss is out of reach. */
  override get bossSafe(): boolean {
    return true;
  }

  /** Seconds still to run. */
  get left(): number {
    return this.phase === 'play' ? Math.max(0, CHASE.time - this.time) : CHASE.time;
  }

  /** The player is carried to the start of the run while the keys are shown. */
  protected override enter(t: number): void {
    const { player, bounds: b } = this.world;
    this.from ??= { x: player.x, y: player.y };
    Object.assign(player, mix(this.from, { x: b.x + CHASE.start, y: b.y + b.height / 2 }, ease(t)));
  }

  override end(): void {
    const { player } = this.world;
    if (player.noBlocks !== undefined) player.noBlocks = false;
    this.crates.length = 0;
  }

  protected play(dt: number): void {
    const { player, bounds: b } = this.world;
    const r = PLAYER.hitboxRadius;
    this.next -= dt;
    // The last rows would still be on the floor when it ends, so none are sent then.
    if (this.next <= 0 && this.time < CHASE.time - 2) this.send();
    for (let i = this.crates.length - 1; i >= 0; i--) {
      const c = this.crates[i]!;
      c.x -= CHASE.crate * dt;
      if (c.x + c.width < b.x) this.crates.splice(i, 1);
    }
    player.x = clamp(player.x - CHASE.belt * dt, b.x + r, b.x + b.width - r);
    const x = player.x;
    const y = player.y;
    pushOut(player, r, this.crates);
    player.y = clamp(player.y, b.y + r, b.y + b.height - r);
    const touching = player.x !== x || player.y !== y;
    if (touching && !this.touching) {
      this.snags++;
      this.emit({ type: 'snag' });
    }
    this.touching = touching;
    if (player.x - r <= b.x + CHASE.crusher) {
      this.crushed++;
      player.hurt(CHASE.damage);
      player.x = b.x + CHASE.start;
      this.emit({ type: 'crushed' });
    }
    if (this.time < CHASE.time) return;
    const perfect = !this.crushed && !this.snags;
    if (perfect) this.world.boss.vitals.stun(CHASE.stun);
    this.finish(this.crushed ? 'failed' : perfect ? 'perfect' : 'passed');
  }

  /** A row of crates from the right wall, open in one place the player can reach. */
  private send(): void {
    const { bounds: b } = this.world;
    const half = CHASE.gap / 2;
    this.gap = clamp(this.gap + (this.rng.next() * 2 - 1) * CHASE.shift, b.y + half, b.y + b.height - half);
    const x = b.x + b.width;
    const top = this.gap - half - b.y;
    const bottom = b.y + b.height - this.gap - half;
    if (top > 4) this.crates.push({ x, y: b.y, width: CHASE.width, height: top });
    if (bottom > 4) this.crates.push({ x, y: this.gap + half, width: CHASE.width, height: bottom });
    this.next += CHASE.every;
  }
}
