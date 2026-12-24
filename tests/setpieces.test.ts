import { describe, expect, it } from 'vitest';
import { patternProblems } from '../src/core/pattern-rules';
import { PatternRunner } from '../src/core/runner';
import { Cage } from '../src/core/setpieces/cage';
import { Leeches } from '../src/core/setpieces/leeches';
import { ARENA } from '../src/data/arena';
import { FAIR } from '../src/data/combat';
import type { Step } from '../src/data/pattern-types';
import { PLAYER } from '../src/data/player';
import { CAGE, LEECHES, SETPIECE } from '../src/data/setpieces';
import { DodgeBot, PLAN_STEP } from './helpers/bot';
import { setup } from './helpers/play';
import { FRAME, run, world } from './helpers/setpiece';

/** Alternates A and D at a steady rate. */
function mash(piece: Cage, perSecond: number) {
  let next = SETPIECE.intro;
  let left = true;
  return (time: number) => {
    if (time < next) return;
    next += 1 / perSecond;
    piece.press(left ? 'left' : 'right');
    left = !left;
  };
}

describe('cage', () => {
  it('opens after about 2.5 s at 5 presses per second', () => {
    const w = world();
    const piece = new Cage(w, 'grab');
    let freed = 0;
    const press = mash(piece, 5);
    run(piece, w.player, (t) => { press(t); if (!piece.held) freed ||= t - SETPIECE.intro; });
    expect(freed).toBeGreaterThan(2);
    expect(freed).toBeLessThan(2.7);
    expect(piece).toMatchObject({ result: 'passed', locked: false });
    expect(w.player.hearts).toBe(PLAYER.hearts);
  });

  it('is perfect when broken early', () => {
    const w = world();
    const piece = new Cage(w, 'grab');
    run(piece, w.player, mash(piece, 8));
    expect(piece.result).toBe('perfect');
  });

  it('needs both keys, and failing costs one heart and frees the player', () => {
    const w = world();
    const piece = new Cage(w, 'grab');
    run(piece, w.player, () => piece.press('left'));
    expect(piece).toMatchObject({ result: 'failed', phase: 'done', locked: false });
    expect(w.player.hearts).toBe(PLAYER.hearts - CAGE.damage);
  });

  it('can be dodged when thrown, and catches who stays', () => {
    const w = world();
    const dodged = new Cage(w, 'thrown');
    run(dodged, w.player, (t) => { if (t > SETPIECE.intro + 0.2) w.player.x += PLAYER.moveSpeed * FRAME; });
    expect(dodged.result).toBe('perfect');
    const w2 = world();
    const caught = new Cage(w2, 'thrown');
    run(caught, w2.player, () => {}, SETPIECE.intro + CAGE.flight + 0.1);
    expect(caught.locked).toBe(true);
    run(caught, w2.player);
    expect(caught).toMatchObject({ result: 'failed', locked: false });
  });
});

describe('leeches', () => {
  it('never heal more than the cap, however hard the boss is hit', () => {
    const w = world();
    w.boss.vitals.health = 300;
    const piece = new Leeches(w, 3, 1);
    run(piece, w.player, () => { if (piece.feeding) piece.feed(37); });
    expect(w.boss.vitals.health).toBeCloseTo(300 + 1000 * LEECHES.cap);
    expect(piece).toMatchObject({ result: 'failed', feeding: false });
    w.boss.vitals.health = 990;
    const full = new Leeches(w, 2, 1);
    full.feed(50);
    expect(w.boss.vitals.health).toBe(1000);
  });

  it('killing them all stuns the boss, and is perfect if the boss was never hit', () => {
    for (const hit of [false, true]) {
      const w = world();
      const { field } = setup([]);
      const piece = new Leeches(w, 4, 1);
      run(piece, w.player, (t) => {
        piece.step(FRAME, w.player, field.bullets, field.areas);
        if (hit && t === 0) piece.feed(1);
        if (t > 3) for (const e of piece.enemies) e.take(100, 0, 0);
      });
      expect(piece.result).toBe(hit ? 'passed' : 'perfect');
      expect(w.boss.vitals.stunned).toBe(true);
    }
  });

  it('end when the player dies', () => {
    const w = world();
    const piece = new Leeches(w, 2, 1);
    w.player.hearts = 0;
    run(piece, w.player);
    expect(piece).toMatchObject({ result: 'failed', phase: 'done' });
  });

  it('can be dodged by walking', () => {
    expect(patternProblems(LEECHES.def.steps, {
      telegraph: FAIR.telegraph.easy, bulletSpeed: FAIR.bulletSpeed.easy, opening: FAIR.opening, dash: PLAYER.dash,
    })).toEqual([]);
    for (let seed = 1; seed <= 4; seed++) {
      const { player, focus, field } = setup([]);
      const piece = new Leeches({ ...world(), player, focus }, 4, seed);
      field.actor = piece;
      const bot = new DodgeBot(ARENA);
      for (let time = 0; time < 18; time += PLAN_STEP) {
        const move = bot.decide(field, player);
        for (let i = 0; i < 4; i++) {
          player.update(FRAME, move, []);
          field.update(FRAME, player, focus);
          piece.update(FRAME);
        }
      }
      expect(player.hearts, `seed ${seed}`).toBe(PLAYER.hearts);
    }
  }, 30_000);
});

it('a boss waits for its set piece, then for the stun, then goes on', () => {
  const steps: Step[] = [{ do: 'wait', time: 0.1 }, { do: 'setpiece', id: 'cage', how: 'grab' }, { do: 'open', time: 1 }];
  const { player, focus, field } = setup([]);
  const runner = new PatternRunner(steps, { x: 0, y: 0 }, { seed: 1, bounds: ARENA, walkSpeed: 90 });
  field.runner = runner;
  const pass = (seconds: number) => { for (let t = 0; t < seconds; t += FRAME) field.update(FRAME, player, focus); };
  pass(5);
  expect(runner.waiting).toMatchObject({ id: 'cage' });
  runner.resume(2);
  expect(runner.waiting).toBeNull();
  pass(1.8);
  expect(runner.step?.do).toBe('setpiece');
  pass(0.4);
  expect(runner.step?.do).toBe('open');
  pass(1.1);
  expect(runner.done).toBe(true);
});
