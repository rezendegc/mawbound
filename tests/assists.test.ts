import { describe, expect, it } from 'vitest';
import { Player } from '../src/core/player';
import { Cage } from '../src/core/setpieces/cage';
import { Lanes } from '../src/core/setpieces/lanes';
import type { SetPieceWorld } from '../src/core/setpieces/setpiece';
import { CHARTS } from '../src/data/charts';
import { ASSISTS } from '../src/data/options';
import { PLAYER } from '../src/data/player';
import { DAGGER } from '../src/data/weapons';

const room = { x: 0, y: 0, width: 480, height: 270 };
const player = () => new Player(PLAYER, DAGGER, room, 240, 200);
const world = (p: Player) => ({
  player: p, bounds: room,
  boss: { x: 240, y: 60, vitals: { stun: () => {}, take: () => {} } },
  focus: { gain: () => {} },
}) as unknown as SetPieceWorld;

const run = (piece: { update(dt: number): void }, seconds: number) => {
  for (let t = 0; t < seconds; t += 1 / 60) piece.update(1 / 60);
};

describe('extra hearts', () => {
  it('adds to the maximum and never heals by being toggled', () => {
    const p = player();
    const base = PLAYER.hearts;
    p.setExtraHearts(3);
    expect([p.hearts, p.maxHearts]).toEqual([base + 3, base + 3]);
    p.hearts = 1;
    p.setExtraHearts(0);
    p.setExtraHearts(3);
    expect(p.hearts).toBe(1);
    p.setExtraHearts(5);
    expect(p.hearts).toBe(3);
  });
});

describe('holding in the cage', () => {
  it('frees the player, with time to spare', () => {
    const p = player();
    const cage = new Cage(world(p), 'grab');
    run(cage, 1.05);
    cage.holding = true;
    run(cage, 2.2);
    expect(cage.held).toBe(false);
    expect(cage.result).toBe('perfect');
    expect(p.hearts).toBe(PLAYER.hearts);
  });

  it('does nothing without it', () => {
    const p = player();
    const cage = new Cage(world(p), 'grab');
    run(cage, 5);
    expect(p.hearts).toBeLessThan(PLAYER.hearts);
  });
});

describe('wider rhythm timing', () => {
  /** Presses every dash a fixed time late and counts the good ones. */
  const goodDashes = (widen: number, late: number) => {
    const piece = new Lanes(world(player()), CHARTS.easy, null, 1, widen);
    let good = 0;
    let next = 0;
    const stripes = CHARTS.easy.rows.flatMap((row, i) => (row[0] === 'S' ? [i] : []));
    for (let i = 0; i < 60000 && next < stripes.length; i++) {
      piece.update(1 / 240);
      if (piece.clock.position < stripes[next]! * piece.clock.beatTime + late) continue;
      piece.press('dash');
      for (const e of piece.takeEvents()) if (e.type === 'dash' && e.good) good++;
      next++;
    }
    return { good, stripes: stripes.length };
  };

  it('accepts a later press', () => {
    const late = 0.15;
    expect(goodDashes(1, late).good).toBe(0);
    const wide = goodDashes(ASSISTS.wideLanes, late);
    expect(wide.stripes).toBeGreaterThan(0);
    expect(wide.good).toBe(wide.stripes);
  });
});
