import { describe, expect, it } from 'vitest';
import { Focus } from '../src/core/focus';
import { patternProblems } from '../src/core/pattern-rules';
import { BURST, FIELD, FOCUS } from '../src/data/combat';
import type { Step } from '../src/data/pattern-types';
import { PATTERNS } from '../src/data/patterns';
import { PLAYER } from '../src/data/player';
import { botPlays, setup, trace } from './helpers/play';

const START = { x: 160, y: 150 };
const BULLET = { speed: 100, radius: 4, color: 0, life: Infinity, motion: null };

describe('graze and hits', () => {
  /** One bullet flying past the player, its edge `gap` px from the hitbox at the closest point. */
  function pass(gap: number) {
    const { player, focus, field } = setup([]);
    field.bullets.spawn(player.x - 60, player.y - (gap + 4 + PLAYER.hitboxRadius), 0, BULLET);
    const events = [];
    for (let i = 0; i < 90; i++) events.push(...field.update(1 / 60, player, focus));
    return { events: events.map((e) => e.type), focus: focus.value, hearts: player.hearts, bullets: field.bullets.count };
  }

  it('counts one graze per bullet', () => {
    expect(pass(10)).toMatchObject({ events: ['graze'], focus: FOCUS.graze, hearts: PLAYER.hearts });
  });

  it('gives nothing beyond the graze range', () => {
    expect(pass(FOCUS.grazeRange + 1)).toMatchObject({ events: [], focus: 0 });
  });

  it('costs one heart when it touches, and clears bullets nearby', () => {
    const r = pass(-2);
    expect(r).toMatchObject({ hearts: PLAYER.hearts - 1, bullets: 0 });
    expect(r.events).toContain('hurt');
  });

  it('pays for at most 40 Focus of grazes per second', () => {
    const focus = new Focus(FOCUS);
    let paid = 0;
    for (let i = 0; i < 120; i++) {
      focus.tick(1 / 60);
      if (focus.graze()) paid++;
    }
    expect(paid * FOCUS.graze).toBe(2 * FOCUS.grazePerSecond);
  });

  it('burst needs full Focus and clears 48 px', () => {
    const { player, focus, field } = setup([]);
    field.bullets.spawn(player.x + 40, player.y, 0, BULLET);
    field.bullets.spawn(player.x + 80, player.y, 0, BULLET);
    focus.gain(99);
    expect(field.burst(BURST, player, focus)).toBeNull();
    focus.gain(1);
    expect(field.burst(BURST, player, focus)).toHaveLength(1);
    expect([field.bullets.count, focus.value]).toEqual([1, 0]);
  });
});

describe('patterns', () => {
  it.each(PATTERNS.map((p) => [p.id, p] as const))('%s is the same for a seed at any frame rate', (_, p) => {
    const at60 = trace(p.hard, 5, 3, 1 / 60);
    expect(trace(p.hard, 5, 3, 1 / 60)).toEqual(at60);
    expect(trace(p.hard, 5, 3, 1 / 30)).toEqual(at60);
  });

  it('the seed changes the ring', () => {
    const ring = PATTERNS.find((p) => p.id === 'ring')!;
    expect(trace(ring.easy, 1, 1.5, 1 / 60)).not.toEqual(trace(ring.easy, 2, 1.5, 1 / 60));
  });
});

describe('the fairness test itself', () => {
  const closed: Step[] = [
    { do: 'telegraph', shape: 'circle', time: 0.7 },
    { do: 'ring', count: 200, gap: 0, speed: 80 },
    { do: 'wait', time: 3 }, { do: 'open', time: 1.5 },
  ];

  it('catches a ring with no way out', () => {
    expect(botPlays(closed, 1, START).hits.length).toBeGreaterThan(0);
  });

  it('catches a tide with no way out', () => {
    const tide: Step[] = [
      { do: 'tide', gaps: 1, gapSize: 4, speed: 80, thickness: 14, telegraph: 0.9 }, { do: 'open', time: 1.5 },
    ];
    expect(botPlays(tide, 1, START).hits.length).toBeGreaterThan(0);
  });

  it('catches missing telegraphs, openings and dash rest', () => {
    const limits = { telegraph: 0.6, bulletSpeed: 90, opening: { min: 1, max: 2.5 }, dash: PLAYER.dash };
    expect(patternProblems(closed, limits)).toEqual([]);
    expect(patternProblems(closed.slice(1, 3), limits)).toHaveLength(2);
    expect(patternProblems([
      { do: 'surge', speed: 80, thickness: 14, telegraph: 0.9, repeat: 2, every: 2 }, { do: 'open', time: 1.5 },
    ], limits)).toHaveLength(1);
  });

  it('never holds more bullets than the pool', () => {
    expect(FIELD.maxBullets).toBeGreaterThanOrEqual(1500);
  });
});
