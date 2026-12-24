import { describe, expect, it } from 'vitest';
import { arcHits, Swing } from '../src/core/melee';
import { DAGGER, SWORD } from '../src/data/weapons';

const DEG = Math.PI / 180;
/** Target of radius r at `deg` and `dist` from the origin. */
const at = (deg: number, dist: number, radius = 0.01) => ({
  x: Math.cos(deg * DEG) * dist, y: Math.sin(deg * DEG) * dist, radius,
});

describe('arcHits', () => {
  it('reaches exactly as far as its range plus the target radius', () => {
    expect(arcHits(0, 0, 0, 34, 120, at(0, 40.9, 7))).toBe(true);
    expect(arcHits(0, 0, 0, 34, 120, at(0, 41.1, 7))).toBe(false);
  });

  it('is as wide as its arc on both sides', () => {
    for (const side of [1, -1]) {
      expect(arcHits(0, 0, 0, 34, 120, at(59 * side, 20))).toBe(true);
      expect(arcHits(0, 0, 0, 34, 120, at(61 * side, 20))).toBe(false);
    }
  });

  it('counts a target whose edge pokes into the arc', () => {
    expect(arcHits(0, 0, 0, 34, 120, at(75, 20, 7))).toBe(true);
    expect(arcHits(0, 0, 0, 34, 120, at(90, 20, 7))).toBe(false);
  });

  it('works across the angle seam and for arcs past 180', () => {
    expect(arcHits(0, 0, 175 * DEG, 34, 60, at(-170, 20))).toBe(true);
    expect(arcHits(0, 0, -3 * Math.PI, 34, 60, at(180, 20))).toBe(true);
    expect(arcHits(0, 0, 0, 34, 200, at(99, 20))).toBe(true);
    expect(arcHits(0, 0, 0, 34, 200, at(180, 20))).toBe(false);
  });

  it('always hits a target the player stands on', () => {
    expect(arcHits(0, 0, 0, 22, 60, at(180, 3, 7))).toBe(true);
  });
});

describe('Swing', () => {
  const live = (weapon: typeof SWORD, step = 0) => {
    const s = new Swing(weapon, step, 0);
    s.tick(weapon.combo[step]!.windup, 0);
    return s;
  };

  it('hits only while active, and each target once', () => {
    const t = [at(0, 20, 7)];
    const s = new Swing(SWORD, 0, 0);
    expect(s.strike(0, 0, t)).toEqual([]);
    s.tick(SWORD.combo[0]!.windup, 0);
    expect(s.strike(0, 0, t)).toEqual(t);
    expect(s.strike(0, 0, t)).toEqual([]);
    s.tick(SWORD.combo[0]!.active, 0);
    expect(s.strike(0, 0, [at(0, 20, 7)])).toEqual([]);
  });

  it('pierce limits targets, nearest first', () => {
    const far = at(0, 20, 7);
    const close = at(10, 12, 7);
    expect(live(DAGGER).strike(0, 0, [far, close])).toEqual([close]);
    expect(live(SWORD).strike(0, 0, [far, close])).toEqual([close, far]);
  });

  it("the sword's third swing is wider and longer", () => {
    const side = [at(85, 30)];
    expect(live(SWORD, 0).strike(0, 0, side)).toEqual([]);
    expect(live(SWORD, 2).strike(0, 0, side)).toEqual(side);
  });

  it('follows the aim until it strikes, then locks', () => {
    const s = new Swing(SWORD, 0, 0);
    s.tick(0.01, 1);
    expect(s.angle).toBe(1);
    s.tick(SWORD.combo[0]!.windup, 1);
    s.tick(0.01, 2);
    expect(s.angle).toBe(1);
  });
});
