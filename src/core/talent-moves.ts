/** Talents that change how the player moves and swings. `Player` asks; the numbers are in `data/talents.ts`. */
import type { WeaponDef } from '../data/types';
import { TALENT } from '../data/talents';
import { angleDiff, type Point } from './geometry';
import { Swing, type Circle, type SwingExtra } from './melee';
import type { MoveInput } from './player-types';

export class Moves {
  /** Set by the fight: the Focus meter is full. */
  focusFull = false;
  private readonly owned: ReadonlySet<string>;
  private holdLeft = 0;
  private chaseLeft = 0;
  private riposteLeft = 0;
  private readyLeft = 0;

  constructor(owned: ReadonlySet<string> = new Set()) {
    this.owned = owned;
  }

  has(id: string): boolean {
    return this.owned.has(id);
  }

  /** The combo does not run out for now. */
  get holding(): boolean {
    return this.holdLeft > 0;
  }

  get speed(): number {
    return this.chaseLeft > 0 ? TALENT.chase.speed : 1;
  }

  moveFactor(base: number): number {
    return this.has('edge.footwork') ? 1 - (1 - base) * TALENT.footwork.slow : base;
  }

  grazed(): void {
    if (this.has('drift.chase')) this.chaseLeft = TALENT.chase.time;
    if (this.has('edge.riposte')) this.riposteLeft = TALENT.riposte.window;
  }

  dashed(from: Point, dirX: number, dirY: number, targets: readonly Circle[]): void {
    if (this.has('drift.cancel')) this.holdLeft = TALENT.cancel.hold;
    const way = Math.atan2(dirY, dirX);
    const towards = (t: Circle) => Math.abs(angleDiff(way, Math.atan2(t.y - from.y, t.x - from.x))) <= TALENT.slip.angle;
    if (this.has('drift.slip') && targets.some(towards)) this.readyLeft = TALENT.slip.time;
  }

  tick(dt: number): void {
    this.holdLeft = Math.max(0, this.holdLeft - dt);
    this.chaseLeft = Math.max(0, this.chaseLeft - dt);
    this.riposteLeft = Math.max(0, this.riposteLeft - dt);
    this.readyLeft = Math.max(0, this.readyLeft - dt);
  }

  /** The weapon as this swing uses it. */
  private weapon(base: WeaponDef): WeaponDef {
    if (!this.focusFull || base.id !== 'dagger' || !this.has('edge.flurry')) return base;
    const last = base.combo.at(-1)!;
    return { ...base, combo: [...base.combo, { ...last, arc: last.arc * TALENT.flurry.arc, weight: last.weight * TALENT.flurry.weight }] };
  }

  /** The dash goes where the player walks; standing still, or with Pivot, where they aim. */
  heading({ moveX, moveY, aim }: MoveInput): Point {
    const len = Math.hypot(moveX, moveY);
    return len > 0 && !this.has('drift.pivot') ? { x: moveX / len, y: moveY / len } : { x: Math.cos(aim), y: Math.sin(aim) };
  }

  /** A new swing with what the talents give it. Uses up what was waiting. */
  swing(base: WeaponDef, next: number, aim: number, given: SwingExtra): Swing {
    const weapon = this.weapon(base);
    const step = next % weapon.combo.length;
    const long = this.has('edge.reach');
    const last = step === weapon.combo.length - 1;
    const extra: SwingExtra = {
      ...given,
      reach: (given.reach ?? 1) * (long ? TALENT.reach.reach : 1),
      arc: (long ? TALENT.reach.arc : 1) * (last && this.has('edge.cleave') ? TALENT.cleave.arc : 1),
      speed: this.riposteLeft > 0 ? TALENT.riposte.speed : 1,
      windup: this.readyLeft > 0 ? TALENT.slip.windup : 1,
      knockback: last && this.has('edge.shove') ? TALENT.shove.knockback : 1,
    };
    this.riposteLeft = this.readyLeft = 0;
    return new Swing(weapon, step, aim, extra);
  }
}
