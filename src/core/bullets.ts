import type { Motion } from '../data/pattern-types';
import { angleDiff, clamp, DEG, type Bounds } from './geometry';

export interface BulletSpec {
  speed: number;
  radius: number;
  /** 0 magenta, 1 orange. */
  color: number;
  /** Seconds until it vanishes. */
  life: number;
  motion: Motion | null;
}

/** Corner and size. */
export interface PaneBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Every live bullet, as one array per property. Bullets 0 to count - 1 are live and in no fixed order.
 * Moving and removing them allocates nothing.
 */
export class BulletPool {
  count = 0;
  /** Mirrors on the floor: bullets that bounce turn on them too. */
  panes: readonly PaneBox[] = [];
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly radius: Float32Array;
  readonly color: Uint8Array;
  readonly grazed: Uint8Array;
  /** 0 while harmless: it appeared too close to the player and has not left yet. */
  readonly armed: Uint8Array;
  private readonly angle: Float32Array;
  private readonly speed: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  /** 1 once a stopped bullet has moved on. */
  private readonly stage: Uint8Array;
  private readonly bounced: Uint8Array;
  private readonly motion: (Motion | null)[];
  private readonly columns: (Float32Array | Uint8Array)[];
  private readonly bounds: Bounds;
  /** Bullets that appear away from their thrower are harmless until this far from the player. */
  private readonly spawnGap: number;
  private readonly child: BulletSpec = { speed: 0, radius: 0, color: 0, life: Infinity, motion: null };

  constructor(capacity: number, bounds: Bounds, spawnGap: number) {
    const floats = () => new Float32Array(capacity);
    const bytes = () => new Uint8Array(capacity);
    this.bounds = bounds;
    this.spawnGap = spawnGap;
    this.columns = [
      this.x = floats(), this.y = floats(), this.vx = floats(), this.vy = floats(), this.radius = floats(),
      this.angle = floats(), this.speed = floats(), this.age = floats(), this.life = floats(),
      this.color = bytes(), this.grazed = bytes(), this.armed = bytes(), this.stage = bytes(), this.bounced = bytes(),
    ];
    this.motion = new Array<Motion | null>(capacity).fill(null);
  }

  get capacity(): number {
    return this.x.length;
  }

  /** Returns the bullet's index, or -1 if the pool is full. */
  spawn(x: number, y: number, angle: number, spec: BulletSpec): number {
    if (this.count >= this.capacity) return -1;
    const i = this.count++;
    this.x[i] = x;
    this.y[i] = y;
    this.angle[i] = angle;
    this.speed[i] = spec.speed;
    this.vx[i] = Math.cos(angle) * spec.speed;
    this.vy[i] = Math.sin(angle) * spec.speed;
    this.radius[i] = spec.radius;
    this.color[i] = spec.color;
    this.life[i] = spec.life;
    this.motion[i] = spec.motion;
    this.age[i] = 0;
    this.grazed[i] = 0;
    this.stage[i] = 0;
    this.bounced[i] = 0;
    this.armed[i] = 1;
    return i;
  }

  remove(i: number): void {
    const last = --this.count;
    if (i !== last) {
      for (const c of this.columns) c[i] = c[last]!;
      this.motion[i] = this.motion[last]!;
    }
    this.motion[last] = null;
  }

  clear(): void {
    while (this.count > 0) this.remove(this.count - 1);
  }

  /** Removes bullets touching a circle and returns how many. */
  clearAround(x: number, y: number, radius: number, onClear?: (x: number, y: number) => void): number {
    const before = this.count;
    for (let i = this.count - 1; i >= 0; i--) {
      if (Math.hypot(this.x[i]! - x, this.y[i]! - y) > radius + this.radius[i]!) continue;
      onClear?.(this.x[i]!, this.y[i]!);
      this.remove(i);
    }
    return before - this.count;
  }

  /** Removes the bullets `test` picks. `onClear` gets where each was. */
  clearWhere(test: (x: number, y: number, radius: number) => boolean, onClear: (x: number, y: number) => void): void {
    for (let i = this.count - 1; i >= 0; i--) {
      const x = this.x[i]!;
      const y = this.y[i]!;
      if (!test(x, y, this.radius[i]!)) continue;
      onClear(x, y);
      this.remove(i);
    }
  }

  /** Takes back part of the last step for bullets in a circle. */
  slow(dt: number, x: number, y: number, radius: number, part: number): void {
    for (let i = 0; i < this.count; i++) {
      if (Math.hypot(this.x[i]! - x, this.y[i]! - y) > radius) continue;
      this.x[i]! -= this.vx[i]! * dt * part;
      this.y[i]! -= this.vy[i]! * dt * part;
    }
  }

  /** Wind: carries bullets within `radius` of (x, y) away from it at `speed` px/s, or towards it below zero. */
  push(dt: number, x: number, y: number, radius: number, speed: number): void {
    for (let i = 0; i < this.count; i++) {
      const dx = this.x[i]! - x;
      const dy = this.y[i]! - y;
      const dist = Math.hypot(dx, dy);
      if (dist > radius || dist < 1) continue;
      this.x[i]! += (dx / dist) * speed * dt;
      this.y[i]! += (dy / dist) * speed * dt;
    }
  }

  copyFrom(other: BulletPool): void {
    this.count = other.count;
    this.panes = other.panes;
    for (let c = 0; c < this.columns.length; c++) this.columns[c]!.set(other.columns[c]!.subarray(0, other.count));
    for (let i = 0; i < other.count; i++) this.motion[i] = other.motion[i]!;
  }

  /** Moves every bullet. (tx, ty) is the player, whom some bullets aim at. */
  step(dt: number, tx: number, ty: number): void {
    const { x, y, vx, vy, age, life, armed } = this;
    const left = this.bounds.x;
    const top = this.bounds.y;
    const right = left + this.bounds.width;
    const bottom = top + this.bounds.height;
    for (let i = this.count - 1; i >= 0; i--) {
      age[i]! += dt;
      const m = this.motion[i];
      if (m && this.steer(i, m, dt, tx, ty)) continue;
      x[i]! += vx[i]! * dt;
      y[i]! += vy[i]! * dt;
      if (m?.bounces) this.bounce(i, m.bounces, left, top, right, bottom);
      // Bullets may fly in from outside; they vanish when they cross a wall going out.
      const out = (x[i]! < left && vx[i]! <= 0) || (x[i]! > right && vx[i]! >= 0)
        || (y[i]! < top && vy[i]! <= 0) || (y[i]! > bottom && vy[i]! >= 0);
      if (out || age[i]! >= life[i]!) this.remove(i);
      else if (!armed[i] && this.isClear(x[i]!, y[i]!, tx, ty)) armed[i] = 1;
    }
  }

  private isClear(x: number, y: number, tx: number, ty: number): boolean {
    return Math.hypot(x - tx, y - ty) >= this.spawnGap;
  }

  /** Applies one bullet's motion. Returns true if the bullet is gone. */
  private steer(i: number, m: Motion, dt: number, tx: number, ty: number): boolean {
    const age = this.age[i]!;
    if (m.split && age >= m.split.after) {
      this.burst(i, m.split, tx, ty);
      return true;
    }
    let angle = this.angle[i]!;
    let speed = this.speed[i]!;
    if (m.turn) angle += m.turn * DEG * dt;
    if (m.accel) speed += m.accel * dt;
    if (m.homing && age < m.homing.time) {
      const want = angleDiff(angle, Math.atan2(ty - this.y[i]!, tx - this.x[i]!));
      const most = m.homing.turn * DEG * dt;
      angle += clamp(want, -most, most);
    }
    this.angle[i] = angle;
    this.speed[i] = speed;
    if (m.stop) {
      if (age >= m.stop.after && age < m.stop.after + m.stop.hold) {
        speed = 0;
      } else if (age >= m.stop.after && this.stage[i] === 0) {
        this.stage[i] = 1;
        if (m.stop.then === 'aim') this.angle[i] = angle = Math.atan2(ty - this.y[i]!, tx - this.x[i]!);
      }
    }
    if (!m.bounces) {
      this.vx[i] = Math.cos(angle) * speed;
      this.vy[i] = Math.sin(angle) * speed;
    }
    return false;
  }

  private burst(i: number, s: NonNullable<Motion['split']>, tx: number, ty: number): void {
    const x = this.x[i]!;
    const y = this.y[i]!;
    const from = this.angle[i]!;
    this.child.speed = s.speed;
    this.child.radius = s.radius;
    this.child.color = this.color[i]!;
    this.remove(i);
    const clear = this.isClear(x, y, tx, ty);
    for (let k = 0; k < s.count; k++) {
      const c = this.spawn(x, y, from + ((k + 0.5) / s.count) * Math.PI * 2, this.child);
      if (c >= 0 && !clear) this.armed[c] = 0;
    }
  }

  private bounce(i: number, most: number, left: number, top: number, right: number, bottom: number): void {
    if (this.bounced[i]! >= most) return;
    const r = this.radius[i]!;
    const { x, y, vx, vy } = this;
    let hit = false;
    if ((x[i]! < left + r && vx[i]! < 0) || (x[i]! > right - r && vx[i]! > 0)) {
      vx[i] = -vx[i]!;
      hit = true;
    }
    if ((y[i]! < top + r && vy[i]! < 0) || (y[i]! > bottom - r && vy[i]! > 0)) {
      vy[i] = -vy[i]!;
      hit = true;
    }
    for (const p of this.panes) {
      if (hit) break;
      // How deep it is in the glass, counted from the side it flew in by.
      const inX = vx[i]! > 0 ? x[i]! + r - p.x : p.x + p.w + r - x[i]!;
      const inY = vy[i]! > 0 ? y[i]! + r - p.y : p.y + p.h + r - y[i]!;
      if (x[i]! + r <= p.x || x[i]! - r >= p.x + p.w || y[i]! + r <= p.y || y[i]! - r >= p.y + p.h) continue;
      // The side reached last is the one it hit.
      if (inX / (Math.abs(vx[i]!) || 1e-6) < inY / (Math.abs(vy[i]!) || 1e-6)) vx[i] = -vx[i]!;
      else vy[i] = -vy[i]!;
      hit = true;
    }
    if (hit) this.bounced[i]!++;
  }
}
