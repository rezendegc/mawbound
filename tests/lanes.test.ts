import { describe, expect, it } from 'vitest';
import { BeatClock } from '../src/core/setpieces/beat-clock';
import { chartProblems, findPath, isStriped, neighbor, type LaneKey } from '../src/core/setpieces/chart';
import { Lanes, type Music } from '../src/core/setpieces/lanes';
import { renderLoop } from '../src/core/synth';
import { CHARTS } from '../src/data/charts';
import { LOOPS } from '../src/data/loops';
import { PLAYER } from '../src/data/player';
import { LANES } from '../src/data/setpieces';
import type { ChartDef } from '../src/data/setpiece-types';
import { FRAME, run, world } from './helpers/setpiece';

const KEYS: LaneKey[] = ['left', 'right', 'up', 'down'];
const all = Object.entries(CHARTS) as [string, ChartDef][];
const chart = (...rows: string[]): ChartDef => ({ layout: 'row', bpm: 100, rows });

/** Follows the gold path, pressing `late` seconds after each beat. */
function follow(piece: Lanes, late = 0) {
  const { rows, layout } = piece.chart;
  const path = findPath(rows, layout, LANES.start, true)!;
  let next = 0;
  return () => {
    while (next < rows.length && piece.clock.position + FRAME / 2 >= next * piece.clock.beatTime + late) {
      const key = KEYS.find((k) => neighbor(layout, next ? path[next - 1]! : LANES.start, k) === path[next]);
      if (isStriped(rows[next]!)) piece.press('dash');
      else if (path[next] !== (next ? path[next - 1] : LANES.start)) piece.press(key!);
      next++;
    }
  };
}
/** Advances to a song position in beats. */
function until(piece: Lanes, beat: number) {
  while (piece.phase === 'intro' || piece.clock.beat < beat) piece.update(FRAME);
}

describe.each(all)('chart %s', (_, def) => {
  it('is written correctly', () => expect(chartProblems(def.rows, def.layout)).toEqual([]));

  it('has a path with at most one step per beat, also for all the gold', () => {
    expect(findPath(def.rows, def.layout, LANES.start, false)).not.toBeNull();
    expect(findPath(def.rows, def.layout, LANES.start, true)).not.toBeNull();
  });

  it('fits the loop: whole passes, and dashes only on the crash', () => {
    const crash = LOOPS[def.bpm].crash.join('');
    expect(def.rows.length % (crash.length / 4)).toBe(0);
    def.rows.forEach((row, beat) => {
      if (isStriped(row)) expect(crash[(beat * 4) % crash.length], `beat ${beat + 1}`).toBe('x');
    });
  });

  it.each([-0.08, 0, 0.08])('is perfect when played %s s off the beat', (late) => {
    const w = world();
    const piece = new Lanes(w, def);
    const time = run(piece, w.player, follow(piece, late));
    expect(piece).toMatchObject({ result: 'perfect', hits: 0, golds: piece.goldTotal });
    expect(w.boss.vitals.stunned).toBe(true);
    expect(w.boss).toMatchObject({ x: 240, y: 140 });
    expect(time).toBeLessThan(25);
  });

  it('costs most hearts when standing still', () => {
    const w = world();
    const piece = new Lanes(w, def);
    run(piece, w.player);
    expect(w.player.hearts).toBeLessThanOrEqual(1);
  });
});

describe('charts', () => {
  it('finds impossible ones', () => {
    expect(findPath(['.xxxx', 'xxxx.'], 'row', 1, false)).toBeNull();
    expect(findPath(['..xxx', 'SSSSS', '....G'], 'row', 2, true)).toBeNull();
    expect(chartProblems(['.=...', 'GG...', 'SS...'], 'row')).toHaveLength(3);
  });
});

describe('steps', () => {
  const FREE = chart(...Array<string>(8).fill('.....'));

  it('moves the instant a key is pressed, one square per press', () => {
    const piece = new Lanes(world(), FREE);
    until(piece, 0);
    piece.press('right');
    expect(piece.square).toBe(3);
    for (let i = 0; i < 30; i++) piece.update(FRAME);
    expect(piece.square).toBe(3);
  });

  it('buffers a press made during a step', () => {
    const piece = new Lanes(world(), FREE);
    until(piece, 0);
    piece.press('right');
    piece.update(FRAME);
    piece.press('right');
    expect(piece.square).toBe(3);
    for (let i = 0; i < 6; i++) piece.update(FRAME);
    expect(piece.square).toBe(4);
  });

  it('forgets a buffered press that turned into a step', () => {
    const piece = new Lanes(world(), FREE);
    until(piece, 0);
    piece.press('left');
    piece.press('left');
    for (let i = 0; i < 60; i++) piece.update(FRAME);
    expect(piece.square).toBe(0);
    piece.press('left');
    piece.press('right');
    expect(piece.square).toBe(1);
  });
});

describe('notes', () => {
  it('a hit costs one heart and gives one bar of safety', () => {
    const w = world();
    const piece = new Lanes(w, chart('..x..', '..x..', '..x..', '..x..', '..x..', '.....'));
    run(piece, w.player);
    expect(piece.hits).toBe(2);
    expect(w.player.hearts).toBe(PLAYER.hearts - 2);
  });

  it('a long red blocks its square between beats', () => {
    const piece = new Lanes(world(), chart('...=.', '...=.', '.....'));
    until(piece, 0.4);
    piece.press('right');
    piece.update(FRAME);
    expect(piece.hits).toBe(1);
  });

  it('gold pays Focus and damages the boss, on the beat', () => {
    const w = world();
    const piece = new Lanes(w, chart('.....', '..G..'));
    until(piece, 0.95);
    expect(piece.golds).toBe(0);
    until(piece, 1);
    expect(w.focus.value).toBe(LANES.goldFocus);
    expect(w.boss.vitals.health).toBe(1000 - LANES.goldDamage);
  });

  it('a striped line needs a dash on the beat', () => {
    const w = world();
    const early = new Lanes(w, chart('.....', 'SSSSS', '.....'));
    until(early, 0.5);
    early.press('dash');
    run(early, w.player);
    expect(early.hits).toBe(1);
  });
});

describe('time', () => {
  it('follows music that runs a little faster, without going back', () => {
    const clock = new BeatClock(100, 0);
    let heard = 0.03;
    for (let i = 0; i < 600; i++) {
      const before = clock.position;
      heard += FRAME * 1.01;
      clock.advance(FRAME, heard);
      expect(clock.position).toBeGreaterThan(before);
      expect(Math.abs(clock.position - heard)).toBeLessThan(0.035);
    }
    clock.advance(FRAME, heard + 1);
    expect(clock.position).toBe(heard + 1);
  });

  it.each([2, 10.5, 30])('a pause at beat %s gives a bar of count-in, then ends as usual', (beat) => {
    let playing = false;
    const music: Music = { sync: () => { playing = true; return null; }, stop: () => { playing = false; } };
    const w = world();
    const piece = new Lanes(w, CHARTS.medium, music);
    const play = follow(piece);
    while (piece.clock.beat < beat || piece.phase === 'intro') { play(); piece.update(FRAME); }
    const golds = piece.golds;
    piece.pause();
    expect(playing).toBe(false);
    piece.resume();
    expect(piece.waiting).toBeGreaterThanOrEqual(LANES.countIn);
    while (piece.waiting > 0) piece.update(FRAME);
    expect(piece).toMatchObject({ golds, hits: 0 });
    run(piece, w.player, play);
    expect(piece).toMatchObject({ phase: 'done', result: 'perfect' });
    expect(playing).toBe(false);
  });
});

describe('loops', () => {
  it.each([100, 120, 130] as const)('%s bpm lasts a whole number of bars and is audible', (bpm) => {
    const rate = 22050;
    const sound = renderLoop(LOOPS[bpm], rate);
    expect(sound.length).toBe(Math.round((16 * 60 * rate) / bpm));
    expect(sound.every((s) => Math.abs(s) <= 0.91)).toBe(true);
    for (const row of ['kick', 'snare', 'hat', 'crash', 'bass'] as const) {
      expect(LOOPS[bpm][row].map((bar) => bar.length)).toEqual([16, 16, 16, 16]);
    }
  });
});
