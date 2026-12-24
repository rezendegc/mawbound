import { describe, expect, it } from 'vitest';
import { BulletPool, type BulletSpec } from '../src/core/bullets';
import type { Motion } from '../src/data/pattern-types';

const ROOM = { x: 0, y: 0, width: 1000, height: 1000 };
const FAR = 5000;
const spec = (speed: number, motion: Motion | null = null, life = Infinity): BulletSpec =>
  ({ speed, radius: 4, color: 0, life, motion });
const make = (capacity = 50) => new BulletPool(capacity, ROOM, 40);
function run(p: BulletPool, seconds: number, tx = FAR, ty = FAR): void {
  for (let i = 0; i < Math.round(seconds * 120); i++) p.step(1 / 120, tx, ty);
}

describe('bullet pool', () => {
  it('moves bullets and drops them at the wall', () => {
    const p = make();
    p.spawn(900, 500, 0, spec(100));
    run(p, 0.5);
    expect(p.x[0]).toBeCloseTo(950, 1);
    run(p, 0.6);
    expect(p.count).toBe(0);
  });

  it('lets bullets fly in from outside', () => {
    const p = make();
    p.spawn(500, -44, Math.PI / 2, spec(100));
    run(p, 1);
    expect(p.y[0]).toBeCloseTo(56, 1);
  });

  it('refuses bullets when full', () => {
    const p = make(2);
    expect([0, 0, 0].map(() => p.spawn(500, 500, 0, spec(10)))).toEqual([0, 1, -1]);
  });

  it('keeps the others when one is removed', () => {
    const p = make();
    for (const x of [100, 200, 300]) p.spawn(x, 500, 0, spec(0));
    p.remove(0);
    expect([...p.x.subarray(0, p.count)].sort()).toEqual([200, 300]);
  });

  it('clears only bullets touching the circle', () => {
    const p = make();
    for (const x of [500, 551, 553]) p.spawn(x, 500, 0, spec(0));
    expect(p.clearAround(500, 500, 48)).toBe(2);
    expect(p.x[0]).toBe(553);
  });
});

describe('motions', () => {
  it('petals and boomerangs come back to where they began', () => {
    for (const s of [spec(80, { turn: 90 }, 4), spec(100, { accel: -50 }, 4)]) {
      const p = make();
      p.spawn(500, 500, 0, s);
      run(p, 2);
      expect(Math.hypot(p.x[0]! - 500, p.y[0]! - 500)).toBeGreaterThan(90);
      run(p, 1.98);
      expect(Math.hypot(p.x[0]! - 500, p.y[0]! - 500)).toBeLessThan(4);
      run(p, 0.1);
      expect(p.count).toBe(0);
    }
  });

  it('stopgo waits, then flies at the player', () => {
    const p = make();
    p.spawn(500, 500, 0, spec(100, { stop: { after: 1, hold: 1, then: 'aim' } }));
    run(p, 1.9, 600, 900);
    expect(p.x[0]).toBeCloseTo(600, -1);
    run(p, 1.1, 600, 900);
    expect(p.y[0]).toBeGreaterThan(590);
  });

  it('homing turns no faster than its limit and gives up', () => {
    const p = make();
    p.spawn(500, 500, 0, spec(50, { homing: { turn: 45, time: 1 } }));
    run(p, 3, 500, 900);
    expect(Math.atan2(p.vy[0]!, p.vx[0]!)).toBeCloseTo(Math.PI / 4, 1);
  });

  it('bounces the given number of times', () => {
    const p = make();
    p.spawn(900, 500, 0, spec(500, { bounces: 1 }));
    run(p, 1);
    expect(p.vx[0]).toBeLessThan(0);
    run(p, 2);
    expect(p.count).toBe(0);
  });

  it('a split beside the player is harmless until it is 40 px away', () => {
    const split = { after: 0.5, count: 8, speed: 100, radius: 3 } as const;
    const p = make();
    p.spawn(500, 500, 0, spec(20, { split }));
    run(p, 0.6, 520, 500);
    expect(p.count).toBe(8);
    expect([...p.armed.subarray(0, 8)]).toEqual(new Array(8).fill(0));
    run(p, 1, 520, 500);
    expect([...p.armed.subarray(0, 8)]).toEqual(new Array(8).fill(1));
  });
});
