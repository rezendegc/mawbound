import type { MeleeWeaponDef, PlayerDef } from '../data/types';
import { InputBuffer } from './buffer';
import { Dash } from './dash';
import { pushOut, type Bounds } from './geometry';
import { Swing, swingDamage, type Circle } from './melee';

export interface MoveInput {
  /** Movement direction; longer than 1 is shortened to 1. */
  moveX: number;
  moveY: number;
  /** Radians. */
  aim: number;
}

export type PlayerEvent<T extends Circle = Circle> =
  | { type: 'dash' }
  | { type: 'dashReady' }
  | { type: 'strike'; swing: Swing }
  | { type: 'hit'; target: T; damage: number; angle: number; knockback: number };

/** Time is cut into slices this long, so results do not depend on frame rate. */
const SLICE = 1 / 240;

/** The player's rules. Knows nothing about drawing or devices. */
export class Player<T extends Circle = Circle> {
  x: number;
  y: number;
  hearts: number;
  /** Debug only: hits do nothing. */
  god = false;
  weapon: MeleeWeaponDef;
  readonly dash: Dash;
  swing: Swing | null = null;
  private readonly def: PlayerDef;
  private readonly bounds: Bounds;
  private readonly blocks: readonly Bounds[];
  private readonly dashBuffer: InputBuffer;
  private readonly attackBuffer: InputBuffer;
  private hurtLeft = 0;
  /** The next swing is the first since a dash. */
  private lunging = false;
  private nextStep = 0;
  private sinceSwing = 0;

  constructor(def: PlayerDef, weapon: MeleeWeaponDef, bounds: Bounds, x: number, y: number, blocks: readonly Bounds[] = []) {
    this.blocks = blocks;
    this.def = def;
    this.weapon = weapon;
    this.bounds = bounds;
    this.x = x;
    this.y = y;
    this.hearts = def.hearts;
    this.dash = new Dash(def.dash);
    this.dashBuffer = new InputBuffer(def.inputBuffer);
    this.attackBuffer = new InputBuffer(def.inputBuffer);
  }

  get maxHearts(): number {
    return this.def.hearts;
  }

  get maxDashCharges(): number {
    return this.def.dash.charges;
  }

  get dead(): boolean {
    return this.hearts <= 0;
  }

  /** Still blinking from the last hit. */
  get recovering(): boolean {
    return this.hurtLeft > 1e-9;
  }

  get invulnerable(): boolean {
    return this.god || this.recovering || this.dash.invulnerable;
  }

  pressDash(): void {
    this.dashBuffer.press();
  }

  pressAttack(): void {
    this.attackBuffer.press();
  }

  equip(weapon: MeleeWeaponDef): void {
    this.weapon = weapon;
    this.swing = null;
    this.nextStep = 0;
  }

  /** Returns true if the hit cost hearts. */
  hurt(amount: number): boolean {
    if (this.dead || this.invulnerable) return false;
    this.hearts = Math.max(0, this.hearts - amount);
    this.hurtLeft = this.def.hurtInvuln;
    return true;
  }

  update(dt: number, input: MoveInput, targets: readonly T[]): PlayerEvent<T>[] {
    const events: PlayerEvent<T>[] = [];
    for (let left = dt; left > 1e-9 && !this.dead; left -= SLICE) {
      this.slice(Math.min(left, SLICE), input, targets, events);
    }
    return events;
  }

  /** Drops what the player was doing, before something else takes over. */
  halt(): void {
    this.swing = null;
    this.dashBuffer.clear();
    this.attackBuffer.clear();
  }

  /** Lets time pass while something else moves the player. */
  rest(dt: number): void {
    this.dash.tick(dt);
    this.hurtLeft = Math.max(0, this.hurtLeft - dt);
  }

  private slice(dt: number, input: MoveInput, targets: readonly T[], events: PlayerEvent<T>[]): void {
    const len = Math.hypot(input.moveX, input.moveY);
    const scale = len > 1 ? 1 / len : 1;

    if (this.dashBuffer.pending) {
      // Standing still, the dash goes where the player aims.
      const dx = len > 0 ? input.moveX / len : Math.cos(input.aim);
      const dy = len > 0 ? input.moveY / len : Math.sin(input.aim);
      if (this.dash.start(dx, dy)) {
        this.dashBuffer.clear();
        this.endSwing();
        this.lunging = true;
        events.push({ type: 'dash' });
      }
    }
    if (this.attackBuffer.pending && !this.swing && !this.dash.active) {
      this.attackBuffer.clear();
      this.swing = new Swing(this.weapon, this.nextStep, input.aim, this.lunging ? this.def.lungeReach ?? 1 : 1);
      this.lunging = false;
    }

    const dashing = this.dash.active;
    const charges = this.dash.charges;
    const slide = this.dash.tick(dt);
    if (this.dash.charges > charges) events.push({ type: 'dashReady' });
    const speed = dashing ? 0 : this.def.moveSpeed * scale * (this.swing ? this.swing.weapon.moveFactor : 1);
    this.moveBy(slide.x + input.moveX * speed * dt, slide.y + input.moveY * speed * dt);

    this.tickSwing(dt, input.aim, targets, events);
    this.dashBuffer.tick(dt);
    this.attackBuffer.tick(dt);
    this.hurtLeft = Math.max(0, this.hurtLeft - dt);
  }

  private tickSwing(dt: number, aim: number, targets: readonly T[], events: PlayerEvent<T>[]): void {
    const swing = this.swing;
    if (!swing) {
      this.sinceSwing += dt;
      if (this.sinceSwing > this.weapon.comboReset) this.nextStep = 0;
      return;
    }
    const before = swing.phase;
    swing.tick(dt * (this.def.attackSpeed ?? 1), aim);
    if (before === 'windup' && swing.phase !== 'windup') events.push({ type: 'strike', swing });
    for (const target of swing.strike(this.x, this.y, targets)) {
      events.push({
        type: 'hit',
        target,
        damage: swingDamage(swing.weapon, swing.step, this.def.baseDps),
        angle: Math.atan2(target.y - this.y, target.x - this.x),
        knockback: swing.weapon.knockback,
      });
    }
    if (swing.phase === 'done') this.endSwing();
  }

  /** Also used when a dash cancels a swing: the combo carries on from the next step. */
  private endSwing(): void {
    if (!this.swing) return;
    // A swing cancelled before it struck is repeated, not skipped.
    if (this.swing.phase !== 'windup') this.nextStep = (this.swing.step + 1) % this.swing.weapon.combo.length;
    this.swing = null;
    this.sinceSwing = 0;
  }

  private moveBy(dx: number, dy: number): void {
    const b = this.bounds;
    const r = this.def.hitboxRadius;
    this.x = Math.min(b.x + b.width - r, Math.max(b.x + r, this.x + dx));
    this.y = Math.min(b.y + b.height - r, Math.max(b.y + r, this.y + dy));
    pushOut(this, r, this.blocks);
  }
}
