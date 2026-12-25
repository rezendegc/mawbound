/** Talents that act on the fight around the player: Focus, Burst and extra cuts. */
import { SMALL_BULLET } from '../data/abilities';
import { TALENT } from '../data/talents';
import type { BurstDef } from '../data/types';
import type { Field, FieldEvent } from './field';
import type { Focus } from './focus';
import type { Point } from './geometry';
import { arcHits, type Circle } from './melee';
import type { Player } from './player';

/** A boss says when it rests. */
type Restable = Circle & { readonly resting?: boolean };

export class TalentFight {
  private readonly owned: ReadonlySet<string>;
  private readonly field: Field;
  private readonly focus: Focus;
  private clock = 0;
  private grazes = 0;
  private lastGraze = -Infinity;
  private cutWait = 0;
  private echo: { left: number; radius: number } | null = null;
  private sparked = false;
  private dashPaid = false;
  /** Bosses whose current rest has had its first hit. */
  private readonly opened = new Set<Circle>();

  constructor(owned: ReadonlySet<string>, field: Field, focus: Focus) {
    this.owned = owned;
    this.field = field;
    this.focus = focus;
    if (this.has('arcana.hold')) focus.reserve = TALENT.hold.focus;
  }

  private has(id: string): boolean {
    return this.owned.has(id);
  }

  reset(): void {
    this.grazes = this.cutWait = 0;
    this.echo = null;
    this.sparked = this.dashPaid = false;
    this.opened.clear();
  }

  /** Call after the player moved and before the field does. Returns where bullets were cut. */
  before<T extends Circle>(dt: number, p: Player<T>, targets: readonly T[]): Point[] {
    const cuts: Point[] = [];
    const cut = (x: number, y: number) => { cuts.push({ x, y }); };
    this.clock += dt;
    this.cutWait = Math.max(0, this.cutWait - dt);
    if (!p.dash.active) this.dashPaid = false;
    p.moves.focusFull = this.focus.full;
    for (const t of this.opened) if (!(t as Restable).resting) this.opened.delete(t);
    const { swing } = p;
    if (this.has('edge.cutter') && !this.cutWait && swing?.phase === 'active' && !swing.weapon.shot) {
      let left = TALENT.cutter.max;
      this.field.bullets.clearWhere((x, y, radius) => left > 0 && radius <= SMALL_BULLET
        && arcHits(p.x, p.y, swing.angle, Math.min(swing.range, TALENT.cutter.reach), swing.def.arc, { x, y, radius })
        && left-- > 0, cut);
      if (left < TALENT.cutter.max) this.cutWait = TALENT.cutter.every;
    }
    if (this.echo && (this.echo.left -= dt) <= 0) {
      this.field.bullets.clearAround(p.x, p.y, this.echo.radius, cut);
      this.echo = null;
    }
    if (!this.focus.full) this.sparked = false;
    else if (this.has('arcana.spark') && !this.sparked && swing?.phase === 'active') {
      this.sparked = this.shoot(p, targets, TALENT.spark);
    }
    return cuts;
  }

  /** Call with what the field reported. */
  after(events: readonly FieldEvent[], p: Player<never> | Player<Circle>): void {
    for (const e of events) {
      if (e.type === 'hurt') this.grazes = 0;
      if (e.type !== 'graze') continue;
      p.moves.grazed();
      this.grazes = this.clock - this.lastGraze <= TALENT.streak.gap ? this.grazes + 1 : 1;
      this.lastGraze = this.clock;
      if (!e.paid) continue;
      if (this.has('drift.streak') && this.grazes >= TALENT.streak.from) this.focus.gain(TALENT.streak.focus);
      if (!p.dash.active) continue;
      if (this.has('drift.wake')) this.focus.gain(TALENT.wake.focus);
      if (this.has('drift.return') && !this.dashPaid) {
        this.dashPaid = true;
        p.dash.hurry(TALENT.return.seconds);
      }
    }
  }

  /** The damage a hit really does. */
  damage(target: Restable, damage: number): number {
    if (!this.has('edge.opener') || !target.resting || this.opened.has(target)) return damage;
    this.opened.add(target);
    return damage * TALENT.opener.damage;
  }

  /** A swing, shot or page landed from this far. */
  landed(distance: number, closeRange: number): void {
    if (this.has('arcana.drain') && distance >= closeRange) this.focus.gain(TALENT.drain.focus);
  }

  /** The Burst as these talents shape it. */
  shape(def: BurstDef, aim: number): BurstDef {
    if (!this.has('arcana.aimed')) return def;
    return { ...def, radius: def.radius * TALENT.aimed.reach, cone: { angle: aim, arc: TALENT.aimed.arc } };
  }

  /** After a Burst that wiped `cleared` bullets. */
  burst<T extends Circle>(p: Player<T>, cleared: number, radius: number, targets: readonly T[]): void {
    if (this.has('arcana.gather')) this.focus.gain(Math.min(TALENT.gather.max, cleared * TALENT.gather.focus));
    if (this.has('arcana.echo')) this.echo = { left: TALENT.echo.delay, radius: radius * TALENT.echo.radius };
    if (this.has('arcana.bolt')) this.shoot(p, targets, TALENT.bolt);
  }

  /** A shot at the nearest target. False if there is none. */
  private shoot<T extends Circle>(p: Player<T>, targets: readonly T[], def: { damage: number; speed: number; range: number }): boolean {
    const gap = (t: T) => Math.hypot(t.x - p.x, t.y - p.y);
    const near = [...targets].sort((a, b) => gap(a) - gap(b))[0];
    if (!near || gap(near) > def.range) return false;
    p.shots.add({
      kind: 'bolt', x: p.x, y: p.y, angle: Math.atan2(near.y - p.y, near.x - p.x), speed: def.speed, radius: 3,
      left: def.range, returns: false, pierce: 1, damage: p.worth(def.damage), knockback: 2,
    });
    return true;
  }
}
