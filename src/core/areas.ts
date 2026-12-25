import { angleDiff, boxDistance, clamp, type Bounds } from './geometry';

/**
 * The dangerous part of the floor. `x, y` is the center, or the top left corner for boxes.
 * - circle: `r`
 * - box: `w`, `h`
 * - line: starts at x, y; `w` long, `h` thick
 * - ring: `r`, `w` thick
 * - arc: part of a ring, `half` radians to each side of `angle`
 * - outCircle, outBox: everything outside the circle or box
 * - checker: a box where tiles of size `r` with parity `half` are dangerous
 */
export interface Shape {
  kind: 'circle' | 'box' | 'line' | 'ring' | 'arc' | 'outCircle' | 'outBox' | 'checker';
  x: number;
  y: number;
  r: number;
  w: number;
  h: number;
  angle: number;
  half: number;
}

/** One ground or big attack: a red telegraph, then a dangerous shape that may move. */
export interface Area {
  name: string;
  /** Where the shape is when the telegraph ends. */
  start: Shape;
  telegraph: number;
  active: number;
  damage: number;
  /** Must be dashed through; drawn with white stripes. */
  striped: boolean;
  age: number;
  vx: number;
  vy: number;
  /** Radians per second. */
  spin: number;
  /** px/s added to `r`. */
  grow: number;
  /** One bounce: seconds after the telegraph, and the velocity from then on. */
  bounce: { at: number; vx: number; vy: number } | null;
  /** An outBox closes from `start` to this over `time`. */
  close: { to: Bounds; time: number } | null;
  /** Wind from `start`, out to `r`: px/s, below zero towards the middle. Such an area never hurts. */
  push: number;
  /** A mirror: `bounce` shots turn on it. Such an area never hurts. */
  pane: boolean;
  /** Hurts only who moves. */
  gaze: boolean;
}

export const makeShape = (kind: Shape['kind'], x: number, y: number, rest: Partial<Shape> = {}): Shape =>
  ({ kind, x, y, r: 0, w: 0, h: 0, angle: 0, half: 0, ...rest });

export function makeArea(name: string, start: Shape, telegraph: number, active: number, rest: Partial<Area> = {}): Area {
  return {
    name, start, telegraph, active, damage: 1, striped: false, age: 0,
    vx: 0, vy: 0, spin: 0, grow: 0, bounce: null, close: null, push: 0, pane: false, gaze: false, ...rest,
  };
}

export const areaLive = (a: Area, age = a.age): boolean => age >= a.telegraph && age < a.telegraph + a.active;

/** Writes the shape at a given age to `out`. During the telegraph it is the starting shape. */
export function shapeAt(a: Area, age: number, out: Shape): Shape {
  const t = Math.max(0, age - a.telegraph);
  const s = a.start;
  const before = a.bounce ? Math.min(t, a.bounce.at) : t;
  out.kind = s.kind;
  out.x = s.x + a.vx * before;
  out.y = s.y + a.vy * before;
  if (a.bounce) {
    out.x += a.bounce.vx * (t - before);
    out.y += a.bounce.vy * (t - before);
  }
  out.r = s.r + a.grow * t;
  out.w = s.w;
  out.h = s.h;
  out.angle = s.angle + a.spin * t;
  out.half = s.half;
  if (a.close) {
    const k = Math.min(1, t / a.close.time);
    out.x += (a.close.to.x - s.x) * k;
    out.y += (a.close.to.y - s.y) * k;
    out.w += (a.close.to.width - s.w) * k;
    out.h += (a.close.to.height - s.h) * k;
  }
  return out;
}

/** Gap in px between a point and the danger; 0 inside it. */
export function shapeDistance(s: Shape, px: number, py: number): number {
  const dx = px - s.x;
  const dy = py - s.y;
  switch (s.kind) {
    case 'circle':
      return Math.max(0, Math.hypot(dx, dy) - s.r);
    case 'box':
      return boxDistance(px, py, s.x, s.y, s.w, s.h);
    case 'line': {
      const c = Math.cos(s.angle);
      const n = Math.sin(s.angle);
      const along = clamp(dx * c + dy * n, 0, s.w);
      return Math.max(0, Math.hypot(dx - c * along, dy - n * along) - s.h / 2);
    }
    case 'ring':
      return Math.max(0, Math.abs(Math.hypot(dx, dy) - s.r) - s.w / 2);
    case 'arc': {
      const off = angleDiff(s.angle, Math.atan2(dy, dx));
      if (Math.abs(off) <= s.half) return Math.max(0, Math.abs(Math.hypot(dx, dy) - s.r) - s.w / 2);
      const end = s.angle + Math.sign(off) * s.half;
      return Math.max(0, Math.hypot(dx - Math.cos(end) * s.r, dy - Math.sin(end) * s.r) - s.w / 2);
    }
    case 'outCircle':
      return Math.max(0, s.r - Math.hypot(dx, dy));
    case 'outBox':
      return Math.max(0, Math.min(dx, dy, s.w - dx, s.h - dy));
    case 'checker': {
      if (dx < 0 || dy < 0 || dx > s.w || dy > s.h) return Infinity;
      const tx = Math.floor(dx / s.r);
      const ty = Math.floor(dy / s.r);
      if ((tx + ty) % 2 === s.half) return 0;
      const ix = dx - tx * s.r;
      const iy = dy - ty * s.r;
      return Math.min(
        tx > 0 ? ix : Infinity, ty > 0 ? iy : Infinity,
        (tx + 1) * s.r < s.w ? s.r - ix : Infinity, (ty + 1) * s.r < s.h ? s.r - iy : Infinity,
      );
    }
  }
}
