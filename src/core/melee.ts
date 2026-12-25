import { HEAVY } from '../data/abilities';
import type { SwingDef, WeaponDef } from '../data/types';
import { angleDiff, DEG } from './geometry';

export interface Circle {
  x: number;
  y: number;
  radius: number;
}

/** The closest target whose edge is within `range`. */
export function nearest<T extends Circle>(from: { x: number; y: number }, targets: readonly T[], range: number): T | undefined {
  const gap = (t: T) => Math.hypot(t.x - from.x, t.y - from.y) - t.radius;
  return targets.filter((t) => gap(t) <= range).sort((a, b) => gap(a) - gap(b))[0];
}

/** True if a circle touches a pie slice at (x, y) facing `angle` (radians), `arc` degrees wide. */
export function arcHits(
  x: number, y: number, angle: number, range: number, arc: number, target: Circle,
): boolean {
  const dx = target.x - x;
  const dy = target.y - y;
  const dist = Math.hypot(dx, dy);
  if (dist > range + target.radius) return false;
  if (dist <= target.radius) return true;
  const half = (arc / 2) * DEG;
  const off = Math.abs(angleDiff(angle, Math.atan2(dy, dx)));
  if (off <= half) return true;
  // Outside the slice: it still touches if the nearer straight edge crosses the circle.
  const past = off - half;
  const along = Math.min(range, Math.max(0, dist * Math.cos(past)));
  return Math.hypot(dist * Math.cos(past) - along, dist * Math.sin(past)) <= target.radius;
}

export const swingTime = (s: SwingDef): number => s.windup + s.active + s.recover;

/** Splits the weapon's DPS over its combo by weight, so retiming a weapon keeps its DPS. */
export function swingDamage(weapon: WeaponDef, step: number, baseDps: number): number {
  let time = 0;
  let weight = 0;
  for (const s of weapon.combo) {
    time += swingTime(s);
    weight += s.weight;
  }
  return (baseDps * weapon.dpsFactor * time * weapon.combo[step]!.weight) / weight;
}

/** Damage of this many seconds of a weapon's normal attacks. */
export const damageFor = (weapon: WeaponDef, baseDps: number, seconds: number): number =>
  baseDps * weapon.dpsFactor * seconds;

/** The weapon's swing, longer and wider. */
const heavySwing = (combo: SwingDef): SwingDef => ({
  windup: HEAVY.windup, active: HEAVY.active, recover: HEAVY.recover,
  arc: Math.min(360, combo.arc * HEAVY.arc), reach: HEAVY.reach, weight: 1,
});

export interface SwingExtra {
  /** Multiplies the reach. */
  reach?: number;
  /** Multiplies the damage. */
  bonus?: number;
  heavy?: boolean;
  /** Multiply the arc, the swing speed, the windup speed and the knockback. */
  arc?: number;
  speed?: number;
  windup?: number;
  knockback?: number;
}

/** One swing in progress. Tracks who it has already hit. */
export class Swing {
  readonly weapon: WeaponDef;
  readonly step: number;
  readonly def: SwingDef;
  /** Follows the aim during windup, then locks. */
  angle: number;
  readonly heavy: boolean;
  readonly bonus: number;
  private readonly reach: number;
  readonly knockback: number;
  private readonly speed: number;
  private readonly windup: number;
  private time = 0;
  private readonly hit = new Set<Circle>();

  constructor(weapon: WeaponDef, step: number, angle: number, extra: SwingExtra = {}) {
    const { reach = 1, bonus = 1, heavy = false, arc = 1, speed = 1, windup = 1, knockback = 1 } = extra;
    this.speed = speed;
    this.windup = windup;
    this.knockback = knockback;
    this.reach = reach;
    this.bonus = bonus;
    this.heavy = heavy;
    this.weapon = weapon;
    this.step = step;
    const def = heavy ? heavySwing(weapon.combo[step]!) : weapon.combo[step]!;
    this.def = arc === 1 ? def : { ...def, arc: Math.min(360, def.arc * arc) };
    this.angle = angle;
  }

  get range(): number {
    return this.weapon.range * this.def.reach * this.reach;
  }

  get phase(): 'windup' | 'active' | 'recover' | 'done' {
    const t = this.time + 1e-9;
    if (t < this.def.windup) return 'windup';
    if (t < this.def.windup + this.def.active) return 'active';
    return t < swingTime(this.def) ? 'recover' : 'done';
  }

  /** Damage to a target whose center is this far away. */
  damage(baseDps: number, distance: number): number {
    const { tip } = this.weapon;
    const near = tip && distance < this.range - tip.length ? tip.near : 1;
    const base = this.heavy ? damageFor(this.weapon, baseDps, HEAVY.damage) : swingDamage(this.weapon, this.step, baseDps);
    return base * near * this.bonus;
  }

  tick(dt: number, aim: number): void {
    if (this.phase === 'windup') this.angle = aim;
    this.time += dt * this.speed * (this.phase === 'windup' ? this.windup : 1);
  }

  /** Targets newly hit from (x, y), nearest first, up to the weapon's pierce. */
  strike<T extends Circle>(x: number, y: number, targets: readonly T[]): T[] {
    if (this.phase !== 'active') return [];
    const dist = (c: Circle) => Math.hypot(c.x - x, c.y - y);
    const fresh = targets
      .filter((t) => !this.hit.has(t) && arcHits(x, y, this.angle, this.range, this.def.arc, t))
      .sort((a, b) => dist(a) - dist(b))
      .slice(0, Math.max(0, (this.heavy ? Infinity : this.weapon.pierce) - this.hit.size));
    for (const t of fresh) this.hit.add(t);
    return fresh;
  }
}
