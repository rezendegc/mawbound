import type { Bounds, Point } from './geometry';
import type { Circle } from './melee';

export interface Shot<T extends Circle = Circle> extends Point {
  kind: 'glaive' | 'bolt' | 'reflected';
  radius: number;
  angle: number;
  speed: number;
  /** px still to fly before it turns or vanishes. */
  left: number;
  returns: boolean;
  back: boolean;
  /** Most targets, per way. */
  pierce: number;
  damage: number;
  knockback: number;
  readonly hit: Set<T>;
}

export interface ShotHit<T> {
  target: T;
  shot: Shot;
}

/** A returning shot is caught this close to the player. */
const CATCH = 8;

/** What the player has thrown. */
export class Shots<T extends Circle = Circle> {
  readonly live: Shot<T>[] = [];
  private readonly bounds: Bounds;

  constructor(bounds: Bounds) {
    this.bounds = bounds;
  }

  /** Something thrown has yet to come back. */
  get out(): boolean {
    return this.live.some((s) => s.returns);
  }

  add(shot: Omit<Shot<T>, 'back' | 'hit'>): void {
    this.live.push({ ...shot, back: false, hit: new Set() });
  }

  clear(): void {
    this.live.length = 0;
  }

  update(dt: number, player: Point, targets: readonly T[]): ShotHit<T>[] {
    const hits: ShotHit<T>[] = [];
    for (let i = this.live.length - 1; i >= 0; i--) {
      const s = this.live[i]!;
      const gone = this.move(s, dt, player);
      for (const target of targets) {
        if (s.hit.size >= s.pierce) break;
        if (s.hit.has(target) || Math.hypot(target.x - s.x, target.y - s.y) > target.radius + s.radius) continue;
        s.hit.add(target);
        hits.push({ target, shot: s });
      }
      if (gone || (!s.returns && s.hit.size >= s.pierce)) this.live.splice(i, 1);
    }
    return hits;
  }

  /** Returns true if this was its last step. */
  private move(s: Shot<T>, dt: number, player: Point): boolean {
    const way = s.speed * dt;
    if (s.back) {
      const dist = Math.hypot(player.x - s.x, player.y - s.y);
      s.angle = Math.atan2(player.y - s.y, player.x - s.x);
      const step = Math.min(way, dist);
      s.x += Math.cos(s.angle) * step;
      s.y += Math.sin(s.angle) * step;
      return dist - step <= CATCH;
    }
    s.x += Math.cos(s.angle) * way;
    s.y += Math.sin(s.angle) * way;
    s.left -= way;
    const b = this.bounds;
    if (s.left > 0 && s.x >= b.x && s.x <= b.x + b.width && s.y >= b.y && s.y <= b.y + b.height) return false;
    if (!s.returns) return true;
    s.back = true;
    s.hit.clear();
    return false;
  }
}
