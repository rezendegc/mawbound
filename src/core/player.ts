import { HEAVY, SWAP } from '../data/abilities';
import type { PlayerDef, WeaponDef } from '../data/types';
import { InputBuffer } from './buffer';
import { Dash } from './dash';
import { pushOut, type Bounds } from './geometry';
import type { MoveInput, PlayerEvent } from './player-types';
import { damageFor, Swing, swingDamage, swingTime, type Circle } from './melee';
import { Shots } from './shots';

export type { MoveInput, PlayerEvent } from './player-types';

/** Time is cut into slices this long, so results do not depend on frame rate. */
const SLICE = 1 / 240;

/** The player's rules. Knows nothing about drawing or devices. */
export class Player<T extends Circle = Circle> {
  x: number;
  y: number;
  hearts: number;
  /** Debug only: hits do nothing. */
  god = false;
  /** Rocks are out of the way, while a set piece covers the floor. */
  noBlocks = false;
  weapon: WeaponDef;
  readonly dash: Dash;
  readonly shots: Shots<T>;
  /** Multiplies all damage. */
  power = 1;
  swing: Swing | null = null;
  private readonly def: PlayerDef;
  private readonly bounds: Bounds;
  private readonly blocks: readonly Bounds[];
  private readonly dashBuffer: InputBuffer;
  private readonly attackBuffer: InputBuffer;
  private hurtLeft = 0;
  /** Pays for the queued Heavy Strike when it starts. */
  private heavy: (() => boolean) | null = null;
  private sinceHit = Infinity;
  private swapLeft = 0;
  /** The next swing was swapped into right after a hit. */
  private linked = false;
  /** Time until an automatic weapon strikes again. */
  private autoLeft = 0;
  /** The next swing is the first since a dash. */
  private lunging = false;
  private nextStep = 0;
  private sinceSwing = 0;

  constructor(def: PlayerDef, weapon: WeaponDef, bounds: Bounds, x: number, y: number, blocks: readonly Bounds[] = []) {
    this.blocks = blocks;
    this.def = def;
    this.weapon = weapon;
    this.bounds = bounds;
    this.x = x;
    this.y = y;
    this.hearts = def.hearts;
    this.dash = new Dash(def.dash);
    this.shots = new Shots(bounds);
    this.dashBuffer = new InputBuffer(def.inputBuffer);
    this.attackBuffer = new InputBuffer(def.inputBuffer);
  }

  /** Hearts from the accessibility option, above the kit's. */
  private extra = 0;
  private granted = 0;

  /**
   * Changes the extra hearts, also mid-fight. A heart is only ever given once per life,
   * so turning the option down and up again does not heal.
   */
  setExtraHearts(extra: number): void {
    if (this.dead) return;
    if (extra > this.granted) {
      this.hearts += extra - this.granted;
      this.granted = extra;
    }
    this.extra = extra;
    this.hearts = Math.min(this.hearts, this.maxHearts);
  }

  get maxHearts(): number {
    return this.def.hearts + this.extra;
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
    if (!this.weapon.auto) this.attackBuffer.press();
  }

  /** Carried by something else, such as wind: walls still hold, and rocks unless `noBlocks`. */
  shove(dx: number, dy: number): void {
    this.moveBy(dx, dy, false);
  }

  /** Strikes as soon as the current swing or dash is over, if `pay` then returns true. */
  pressHeavy(pay: () => boolean): void {
    this.heavy = pay;
  }

  /** Damage of this many seconds of normal attacks with the held weapon. */
  worth(seconds: number): number {
    return damageFor(this.weapon, this.def.baseDps, seconds) * this.power;
  }

  /** Changes weapon in a fight. Returns false if it is too soon after the last change. */
  swap(weapon: WeaponDef): boolean {
    if (this.swapLeft > 1e-9 || weapon === this.weapon) return false;
    this.equip(weapon);
    this.swapLeft = SWAP.cooldown;
    this.linked = this.sinceHit <= SWAP.window;
    return true;
  }

  equip(weapon: WeaponDef): void {
    this.weapon = weapon;
    this.swing = null;
    this.nextStep = 0;
    this.heavy = null;
    this.linked = false;
    this.autoLeft = swingTime(weapon.combo[0]!);
  }

  /** Returns true if the hit cost hearts. */
  hurt(amount: number): boolean {
    if (this.dead || this.invulnerable) return false;
    this.hearts = Math.max(0, this.hearts - (this.def.hitCost ?? amount));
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
    this.heavy = null;
    this.shots.clear();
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
    this.startSwing(input.aim, events);

    const dashing = this.dash.active;
    const charges = this.dash.charges;
    const slide = this.dash.tick(dt);
    if (this.dash.charges > charges) events.push({ type: 'dashReady' });
    const speed = dashing ? 0 : this.def.moveSpeed * scale * (this.swing ? this.swing.weapon.moveFactor : 1);
    this.moveBy(slide.x + input.moveX * speed * dt, slide.y + input.moveY * speed * dt, dashing && !!this.def.dash.blink);

    this.sinceHit += dt;
    this.swapLeft = Math.max(0, this.swapLeft - dt);
    this.tickSwing(dt, input.aim, targets, events);
    this.tickAuto(dt, targets, events);
    for (const { target, shot } of this.shots.update(dt, this, targets)) {
      this.land(target, shot.damage, shot.angle, shot.knockback, events);
    }
    this.dashBuffer.tick(dt);
    this.attackBuffer.tick(dt);
    this.hurtLeft = Math.max(0, this.hurtLeft - dt);
  }

  private startSwing(aim: number, events: PlayerEvent<T>[]): void {
    const wanted = this.heavy ?? (this.attackBuffer.pending ? () => true : null);
    if (!wanted || this.swing || this.dash.active || (this.weapon.shot?.returns && this.shots.out)) return;
    const heavy = this.heavy !== null;
    this.heavy = null;
    this.attackBuffer.clear();
    if (!wanted()) return;
    this.swing = new Swing(this.weapon, this.nextStep, aim, {
      heavy, reach: this.lunging ? this.def.lungeReach : 1, bonus: this.link(),
    });
    this.lunging = false;
    if (heavy) events.push({ type: 'heavy' });
  }

  /** Uses up the bonus for a well-timed swap. */
  private link(): number {
    const bonus = this.linked ? SWAP.bonus : 1;
    this.linked = false;
    return bonus;
  }

  private land(target: T, damage: number, angle: number, knockback: number, events: PlayerEvent<T>[]): void {
    this.sinceHit = 0;
    events.push({ type: 'hit', target, damage, angle, knockback });
  }

  private throwShot(swing: Swing): void {
    const { shot, pierce, knockback } = swing.weapon;
    // A glaive hits twice, so each way deals half.
    const damage = swing.damage(this.def.baseDps, Infinity) * this.power * (shot!.returns ? 0.5 : 1);
    this.shots.add({
      ...shot!, x: this.x, y: this.y, angle: swing.angle, left: swing.range, returns: !!shot!.returns, damage, knockback,
      radius: shot!.radius * (swing.heavy ? 1.6 : 1), pierce: swing.heavy ? Infinity : pierce,
    });
  }

  private tickAuto(dt: number, targets: readonly T[], events: PlayerEvent<T>[]): void {
    const { weapon } = this;
    if (!weapon.auto) return;
    this.autoLeft -= dt * (this.def.attackSpeed ?? 1);
    if (this.autoLeft > 1e-9) return;
    const gap = (t: T) => Math.hypot(t.x - this.x, t.y - this.y) - t.radius;
    const near = targets.filter((t) => gap(t) <= weapon.range).sort((a, b) => gap(a) - gap(b))[0];
    // Ready and waiting while nothing is near.
    this.autoLeft = near ? this.autoLeft + swingTime(weapon.combo[0]!) : 0;
    if (!near) return;
    const damage = swingDamage(weapon, 0, this.def.baseDps) * this.link() * this.power;
    this.land(near, damage, Math.atan2(near.y - this.y, near.x - this.x), weapon.knockback, events);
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
    const { shot, knockback } = swing.weapon;
    if (before === 'windup' && swing.phase !== 'windup') {
      events.push({ type: 'strike', swing });
      if (shot) this.throwShot(swing);
    }
    for (const target of shot ? [] : swing.strike(this.x, this.y, targets)) {
      const dx = target.x - this.x;
      const dy = target.y - this.y;
      this.land(target, swing.damage(this.def.baseDps, Math.hypot(dx, dy)) * this.power, Math.atan2(dy, dx),
        knockback * (swing.heavy ? HEAVY.knockback : 1), events);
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

  private moveBy(dx: number, dy: number, through: boolean): void {
    const b = this.bounds;
    const r = this.def.hitboxRadius;
    this.x = Math.min(b.x + b.width - r, Math.max(b.x + r, this.x + dx));
    this.y = Math.min(b.y + b.height - r, Math.max(b.y + r, this.y + dy));
    if (!through && !this.noBlocks) pushOut(this, r, this.blocks);
  }
}
