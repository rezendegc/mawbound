/** Abilities in a fight: what they cost, how long they rest and what they do. Numbers in `data/abilities.ts`. */
import {
  DAWN, HEAVY, PARRY, SMALL_BULLET, SPELL_COOLDOWN, SPELLS, type AbilityId, type SpellId,
} from '../data/abilities';
import type { BurstDef } from '../data/types';
import type { Field } from './field';
import type { Focus } from './focus';
import type { Point } from './geometry';
import { arcHits, type Circle } from './melee';
import type { Player } from './player';

export type AbilityEvent<T extends Circle = Circle> =
  | { type: 'hit'; target: T; damage: number; angle: number; knockback: number }
  /** A bullet was erased by the chain, or sent back. */
  | { type: 'cut' | 'reflect'; x: number; y: number };

/** For the HUD. `fill` runs to 1 as it becomes ready. */
export interface AbilitySlot {
  id: AbilityId;
  key: string;
  name: string;
  fill: number;
  ready: boolean;
  active: boolean;
}

export class Abilities<T extends Circle = Circle> {
  /** Seconds the attack button has been held. */
  charge = 0;
  dawnLeft = 0;
  spell: SpellId;
  /** The frost field's remaining time. */
  frostLeft = 0;
  /** Taken for now: it does nothing. */
  locked: AbilityId | null = null;
  private readonly owned: Set<string>;
  private readonly field: Field;
  private readonly focus: Focus;
  private holding = false;
  private parryLeft = 0;
  private parryCool = 0;
  private spellCool = 0;
  private burstCool = 0;
  private dawnUsed = false;

  constructor(owned: ReadonlySet<string>, spell: SpellId, field: Field, focus: Focus) {
    this.owned = new Set(owned);
    this.spell = spell;
    this.field = field;
    this.focus = focus;
  }

  has(id: AbilityId): boolean {
    return this.owned.has(id) && this.locked !== id;
  }

  /** Gone for the rest of the fight. */
  lose(id: AbilityId): void {
    this.owned.delete(id);
  }

  get parrying(): boolean {
    return this.parryLeft > 1e-9;
  }

  get dawning(): boolean {
    return this.dawnLeft > 1e-9;
  }

  /** 0 to 1; stays 0 without the ability. */
  get charged(): number {
    return Math.min(1, this.charge / HEAVY.hold);
  }

  reset(): void {
    this.charge = this.dawnLeft = this.frostLeft = this.parryLeft = this.parryCool = this.spellCool = this.burstCool = 0;
    this.holding = this.dawnUsed = false;
    this.field.frost = null;
    this.locked = null;
  }

  private pay(cost: number): boolean {
    return this.dawning || this.focus.spend(cost);
  }

  private affords(cost: number): boolean {
    return this.dawning || this.focus.value >= cost;
  }

  /** Call every frame with whether the attack button is down. Letting go after a full charge strikes. */
  hold(dt: number, down: boolean, p: Player<T>): void {
    if (!this.has('heavy')) return;
    if (down) {
      this.holding = true;
      this.charge += dt;
      return;
    }
    if (this.holding && this.charge >= HEAVY.hold - 1e-9) {
      const cost = p.weapon.heavyCost ?? HEAVY.cost;
      p.pressHeavy(() => this.pay(cost));
    }
    this.holding = false;
    this.charge = 0;
  }

  /** Forgets a charge, such as when the weapon changes. */
  drop(): void {
    this.holding = false;
    this.charge = 0;
  }

  parry(): boolean {
    if (!this.has('parry') || this.parryCool > 1e-9) return false;
    this.parryLeft = PARRY.window;
    this.parryCool = PARRY.cooldown;
    return true;
  }

  dawn(): boolean {
    if (!this.has('dawn') || this.dawnUsed) return false;
    this.dawnUsed = true;
    this.dawnLeft = DAWN.time;
    return true;
  }

  /** The Burst to use right now, or null while Dawn's free ones recharge. */
  burst(def: BurstDef): BurstDef | null {
    if (!this.dawning) return def;
    if (this.burstCool > 1e-9) return null;
    this.burstCool = DAWN.burstEvery;
    return { ...def, cost: 0 };
  }

  /** Null if it cannot be cast. Otherwise what it hit, in order. */
  cast(p: Player<T>, targets: readonly T[]): AbilityEvent<T>[] | null {
    const { cost } = SPELLS[this.spell];
    if (!this.has('spells') || p.dead || this.spellCool > 1e-9 || !this.pay(cost)) return null;
    this.spellCool = SPELL_COOLDOWN;
    if (this.spell === 'frost') {
      const { radius, slow, time } = SPELLS.frost;
      this.field.frost = { x: p.x, y: p.y, radius, part: slow };
      this.frostLeft = time;
      return [];
    }
    const { damage } = SPELLS[this.spell];
    const struck = this.spell === 'nova'
      ? targets.filter((t) => gap(p, t) <= SPELLS.nova.radius)
      : chain(p, targets);
    return struck.map((target) => ({
      type: 'hit', target, damage: p.worth(damage), angle: Math.atan2(target.y - p.y, target.x - p.x), knockback: 6,
    }));
  }

  /** Call after the player moved and before the field does. */
  update(dt: number, p: Player<T>, aim: number): AbilityEvent<T>[] {
    const events: AbilityEvent<T>[] = [];
    const { bullets } = this.field;
    if (this.parrying) {
      bullets.clearWhere((x, y, r) => r <= SMALL_BULLET && Math.hypot(x - p.x, y - p.y) <= PARRY.reach + r, (x, y) => {
        events.push({ type: 'reflect', x, y });
        p.shots.add({
          kind: 'reflected', x, y, angle: aim, speed: PARRY.speed, radius: SMALL_BULLET, left: PARRY.range,
          returns: false, pierce: 1, damage: p.worth(PARRY.damage), knockback: 2,
        });
      });
    }
    const { swing } = p;
    if (swing?.weapon.sweeps && swing.phase === 'active') {
      bullets.clearWhere((x, y, radius) => radius <= SMALL_BULLET
        && arcHits(p.x, p.y, swing.angle, swing.range, swing.def.arc, { x, y, radius }), (x, y) => events.push({ type: 'cut', x, y }));
    }
    const down = (v: number) => Math.max(0, v - dt);
    this.parryLeft = down(this.parryLeft);
    this.parryCool = down(this.parryCool);
    this.spellCool = down(this.spellCool);
    this.burstCool = down(this.burstCool);
    this.dawnLeft = down(this.dawnLeft);
    this.frostLeft = down(this.frostLeft);
    if (!this.frostLeft) this.field.frost = null;
    p.power = this.dawning ? DAWN.power : 1;
    return events;
  }

  /** The abilities to show, in the order of the bosses that give them. */
  slots(p: Player<T>): AbilitySlot[] {
    const cost = p.weapon.heavyCost ?? HEAVY.cost;
    const spell = SPELLS[this.spell];
    const all: AbilitySlot[] = [
      { id: 'heavy', key: 'HOLD', name: 'HEAVY', fill: this.charged, ready: this.affords(cost), active: this.charged >= 1 },
      { id: 'parry', key: 'RMB', name: 'PARRY', fill: 1 - this.parryCool / PARRY.cooldown, ready: !this.parryCool, active: this.parrying },
      { id: 'spells', key: 'F', name: spell.name, fill: 1 - this.spellCool / SPELL_COOLDOWN,
        ready: !this.spellCool && this.affords(spell.cost), active: this.frostLeft > 0 },
      { id: 'dawn', key: 'R', name: 'DAWN', fill: this.dawnUsed ? this.dawnLeft / DAWN.time : 1, ready: !this.dawnUsed, active: this.dawning },
    ];
    return all.filter((s) => this.owned.has(s.id))
      .map((s) => (s.id === this.locked ? { ...s, name: 'STOLEN', fill: 0, ready: false, active: false } : s));
  }
}

const gap = (from: Point, t: Circle): number => Math.hypot(t.x - from.x, t.y - from.y) - t.radius;

/** The nearest target in range, then the nearest to that one, and so on. */
function chain<T extends Circle>(p: Point, targets: readonly T[]): T[] {
  const left = [...targets];
  const struck: T[] = [];
  let from: Point = p;
  let reach: number = SPELLS.spark.range;
  while (struck.length <= SPELLS.spark.jumps) {
    const next = left.filter((t) => gap(from, t) <= reach).sort((a, b) => gap(from, a) - gap(from, b))[0];
    if (!next) break;
    left.splice(left.indexOf(next), 1);
    struck.push(next);
    from = next;
    reach = SPELLS.spark.jump;
  }
  return struck;
}
