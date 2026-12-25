import { describe, expect, it } from 'vitest';
import { BossFight } from '../src/core/bosses/fight';
import { BulletPool } from '../src/core/bullets';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { Mirror } from '../src/core/setpieces/mirror';
import { Rally } from '../src/core/setpieces/rally';
import { ARENA } from '../src/data/arena';
import { BOSS } from '../src/data/bosses';
import { TWIN_BEAM } from '../src/data/bosses/twin-beam';
import { TWIN_GARDENERS } from '../src/data/bosses/twin-gardeners';
import { FIELD, FOCUS } from '../src/data/combat';
import { PLAYER } from '../src/data/player';
import { MIRROR, RALLY } from '../src/data/setpieces';
import { DAGGER } from '../src/data/weapons';
import { FRAME, run, world } from './helpers/setpiece';

function twins(phase = 0) {
  const { room, playerStart } = TWIN_GARDENERS;
  const player = new Player(PLAYER, DAGGER, room, playerStart.x, playerStart.y);
  player.god = true;
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
  const fight = new BossFight(TWIN_GARDENERS, field, { seed: 1, intro: 0, phase });
  const until = (done: () => boolean, limit = 30) => {
    for (let i = 0; i < limit * 60 && !done(); i++) {
      field.update(FRAME, player, focus);
      if (field.runner?.waiting) field.runner.resume();
      fight.update(FRAME, player);
    }
    return done();
  };
  return { fight, field, until };
}

describe('the twin gardeners', () => {
  it('share one health bar, and the green one heals, up to a cap', () => {
    const { fight, until } = twins();
    expect(until(() => fight.green === 0)).toBe(true);
    const { vitals } = fight;
    fight.strike(1, 200);
    expect(vitals.health).toBe(vitals.max - 200);
    expect(fight.strike(0, 10)).toBe(10);
    expect(vitals.health).toBe(vitals.max - 190);
    for (let i = 0; i < 10; i++) fight.strike(0, 50);
    expect(vitals.health).toBeCloseTo(vitals.max * (1 + BOSS.greenCap) - 200);
  });

  it('pass the green on: nobody has it during the swap, then the other one', () => {
    const { fight, until } = twins();
    expect(until(() => fight.green === 0)).toBe(true);
    expect(until(() => fight.green === null)).toBe(true);
    expect(fight.greening).toBe(1);
    expect(fight.strike(0, 10)).toBeNull();
    expect(until(() => fight.green !== null)).toBe(true);
    expect(fight.green).toBe(1);
  });

  it('never heal back into an earlier phase', () => {
    const { fight, until } = twins(1);
    expect(until(() => fight.green !== null)).toBe(true);
    expect(fight.strike(fight.green!, 100)).toBe(0);
    expect(fight.vitals.health).toBeCloseTo(fight.vitals.max * 0.65);
  });

  it('both attack in every phase', () => {
    for (const phase of [0, 1, 2]) {
      for (const body of [0, 1]) {
        const { fight, until } = twins(phase);
        expect(until(() => fight.acting(body)), `phase ${phase + 1}, body ${body}`).toBe(true);
      }
    }
  });

  it('stay at the two ends of the beam while it turns, with nobody green', () => {
    const { fight, field, until } = twins(2);
    const beams = () => field.areas.filter((a) => a.name === 'sweep');
    expect(until(() => beams().length === 2 && beams()[0]!.age > beams()[0]!.telegraph + 1)).toBe(true);
    expect(fight.green).toBeNull();
    const [a, b] = fight.bodies as [typeof fight, typeof fight];
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeCloseTo(TWIN_BEAM.radius * 2);
    const beam = beams()[0]!;
    const angle = beam.start.angle + beam.spin * (beam.age - beam.telegraph);
    expect(a.x).toBeCloseTo(beam.start.x + Math.cos(angle) * TWIN_BEAM.radius, 0);
    expect(a.y).toBeCloseTo(beam.start.y + Math.sin(angle) * TWIN_BEAM.radius, 0);
  });
});

it('bounce shots turn on a mirror, others fly through', () => {
  const pool = new BulletPool(4, ARENA, 0);
  pool.panes = [{ x: 200, y: 100, w: 6, h: 40 }];
  const shot = { speed: 100, radius: 4, color: 0, life: Infinity };
  pool.spawn(150, 120, 0, { ...shot, motion: { bounces: 1 } });
  pool.spawn(150, 120, 0, { ...shot, motion: null });
  for (let i = 0; i < 120; i++) pool.step(1 / 120, 0, 0);
  const at = [...pool.x.subarray(0, 2)].sort((a, b) => a - b);
  // Turned at 196, so after 100 px of flight it is 54 px back.
  expect(at[0]).toBeCloseTo(142, -0.5);
  expect(at[1]).toBeCloseTo(250, 0);
});

describe('mirror', () => {
  /** Walks for the clean tile, `delay` seconds after a volley is shown. */
  function play(seed: number, delay: number) {
    const w = world();
    w.player.hearts = 99;
    const piece = new Mirror(w, seed);
    run(piece, w.player, () => {
      if (piece.phase !== 'play' || piece.age < delay) return;
      const width = ARENA.width / 2 / MIRROR.cols;
      const height = ARENA.height / MIRROR.rows;
      const dx = piece.glass - (piece.safe.col + 0.5) * width - w.player.x;
      const dy = ARENA.y + (piece.safe.row + 0.5) * height - w.player.y;
      const near = (d: number) => (Math.abs(d) < 2 ? 0 : Math.sign(d));
      w.player.update(FRAME, { moveX: near(dx), moveY: near(dy), aim: 0 }, []);
    });
    return { piece, ...w };
  }

  it('can be done by walking, half a second after each volley shows, which stuns the boss', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const { piece, boss } = play(seed, 0.5);
      expect([piece.result, piece.hits], `seed ${seed}`).toEqual(['perfect', 0]);
      expect(boss.vitals.stunned).toBe(true);
    }
  });

  it('hurts who stands still, through the player or the reflection', () => {
    const { piece, player, boss } = play(3, Infinity);
    expect(piece.result).toBe('failed');
    expect(player.hearts).toBe(99 - piece.hits);
    expect(boss.vitals.stunned).toBe(false);
  });

  it('keeps the player on the near side of the glass', () => {
    const w = world();
    w.player.hearts = 99;
    const piece = new Mirror(w, 1);
    run(piece, w.player, () => {
      if (piece.phase !== 'play') return;
      w.player.update(FRAME, { moveX: 1, moveY: 0, aim: 0 }, []);
    });
    expect(w.player.x).toBeLessThan(piece.glass);
  });
});

describe('rally', () => {
  /** Presses when the orb is `early` seconds away. */
  function play(early: number) {
    const w = world();
    const bodies = [{ x: 156, y: 96 }, { x: 324, y: 96 }];
    const piece = new Rally({ ...w, boss: { ...w.boss, bodies } });
    const partners = new Set<number>();
    run(piece, w.player, () => {
      partners.add(piece.partner.x);
      if (piece.arrives !== null && piece.arrives <= early) piece.press('parry');
    });
    return { piece, partners, ...w };
  }

  it('is won by parrying on time, a little early or a little late, against both twins', () => {
    for (const early of [RALLY.window - 0.03, 0.05, -0.02]) {
      const { piece, player, boss, partners } = play(early);
      expect(piece.result, `${early} s early`).toBe('perfect');
      expect(piece.returns).toBe(RALLY.flights.length);
      expect(player.hearts).toBe(PLAYER.hearts);
      expect(boss.vitals.stunned).toBe(true);
      expect(partners.size).toBe(2);
    }
  });

  it('costs a heart when missed, and mashing does not work', () => {
    const missed = play(-1);
    expect(missed.piece.result).toBe('failed');
    expect(missed.player.hearts).toBe(PLAYER.hearts - RALLY.damage);
    expect(missed.boss.vitals.stunned).toBe(false);
    expect(play(Infinity).piece.result).toBe('failed');
  });
});
