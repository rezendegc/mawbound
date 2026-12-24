import { describe, expect, it } from 'vitest';
import { Rng } from '../src/core/rng';

const take = (r: Rng, n: number) => Array.from({ length: n }, () => r.next());

describe('Rng', () => {
  it('repeats the same sequence for the same seed', () => {
    expect(take(new Rng(42), 20)).toEqual(take(new Rng(42), 20));
    expect(take(new Rng(42), 20)).not.toEqual(take(new Rng(43), 20));
  });

  it('resumes from a saved state', () => {
    const a = new Rng(7);
    take(a, 5);
    const b = new Rng(a.state);
    expect(take(b, 5)).toEqual(take(a, 5));
  });

  it('stays in range and reaches both ends of int()', () => {
    const r = new Rng(1);
    expect(take(r, 1000).every((v) => v >= 0 && v < 1)).toBe(true);
    const seen = new Set(Array.from({ length: 500 }, () => r.int(2, 5)));
    expect([...seen].sort()).toEqual([2, 3, 4, 5]);
  });
});
