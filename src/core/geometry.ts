export interface Point {
  x: number;
  y: number;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export const DEG = Math.PI / 180;

/** Signed smallest angle from a to b, in radians. */
export function angleDiff(a: number, b: number): number {
  const d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) return d - Math.PI * 2;
  if (d < -Math.PI) return d + Math.PI * 2;
  return d;
}

export const clamp = (v: number, min: number, max: number): number => Math.max(min, Math.min(max, v));

/** Gap between a point and a box; 0 inside. */
export function boxDistance(px: number, py: number, x: number, y: number, w: number, h: number): number {
  return Math.hypot(Math.max(x - px, 0, px - x - w), Math.max(y - py, 0, py - y - h));
}
