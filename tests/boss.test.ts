import { describe, expect, it } from 'vitest';
import { makeArea, makeShape } from '../src/core/areas';
import { CUSTOM_STEPS } from '../src/core/bosses/custom';
import { BossFight } from '../src/core/bosses/fight';
import { patternProblems } from '../src/core/pattern-rules';
import { BOSS, bossHealth } from '../src/data/bosses';
import { OLD_THRESHER } from '../src/data/bosses/old-thresher';
import { FAIR } from '../src/data/combat';
import type { Step } from '../src/data/pattern-types';
import { PLAYER } from '../src/data/player';
import { setup } from './helpers/play';

const FRAME = 1 / 60;

function begin(steps: Step[] | null = null, phase = 0) {
  const { player, focus, field } = setup([]);
  field.runner = null;
  const loop = steps ?? [{ do: 'open', time: 2 } as const];
  const def = { ...OLD_THRESHER, phases: OLD_THRESHER.phases.map((p) => ({ ...p, first: undefined, loop })) };
  const fight = new BossFight(def, field, { seed: 1, intro: 1, phase });
  player.god = true;
  const pass = (seconds: number) => {
    for (let t = 0; t < seconds - 1e-9; t += FRAME) {
      field.update(FRAME, player, focus);
      fight.update(FRAME, player);
    }
  };
  return { player, field, fight, pass };
}

describe('a boss fight', () => {
  it('cannot be hurt during the intro', () => {
    const { fight, pass } = begin();
    fight.take(50);
    expect(fight.vitals.health).toBe(bossHealth(OLD_THRESHER));
    pass(1.1);
    fight.take(50);
    expect(fight.vitals.health).toBe(bossHealth(OLD_THRESHER) - 50);
  });

  it('goes through every phase, clears the field, drops one heart and ends', () => {
    const { fight, field, player, pass } = begin([{ do: 'crack', width: 4, time: 9, telegraph: 1 }, { do: 'open', time: 2 }]);
    pass(1.5);
    expect(field.areas.length).toBe(1);
    fight.take(1e6);
    expect(fight.vitals.health).toBeCloseTo(0.65 * fight.vitals.max);
    pass(FRAME);
    expect(fight).toMatchObject({ state: 'change', phase: 1, heart: null, open: true });
    expect(field.areas.length).toBe(0);
    pass(BOSS.change + 0.1);
    expect(fight.state).toBe('fight');
    fight.take(1e6);
    pass(FRAME);
    expect(fight.phase).toBe(2);

    pass(FRAME);
    expect(fight.heart).not.toBeNull();
    player.x = fight.heart!.x;
    player.y = fight.heart!.y;
    pass(FRAME);
    expect(fight.heart, 'stays while hearts are full').not.toBeNull();
    player.hearts = 1;
    pass(FRAME);
    expect(fight.heart).toBeNull();
    expect(player.hearts).toBe(2);

    pass(BOSS.change + 0.1);
    fight.take(1e6);
    pass(FRAME);
    expect(fight.state).toBe('defeat');
    pass(BOSS.defeat + 0.1);
    expect(fight.state).toBe('done');
  });

  it('can start at a later phase', () => {
    const { fight, pass } = begin(null, 2);
    pass(1.1);
    expect(fight).toMatchObject({ phase: 2, state: 'fight' });
    expect(fight.vitals.health).toBeCloseTo(0.3 * fight.vitals.max);
  });

  it('walks at the player, and home again', () => {
    const { fight, player, pass } = begin([
      { do: 'move', to: 'player', speed: 40, time: 1 }, { do: 'move', to: 'home', speed: 80, time: 9 }, { do: 'open', time: 2 },
    ]);
    const { home } = OLD_THRESHER;
    player.x = home.x - 150;
    player.y = home.y;
    pass(2);
    expect(fight.x).toBeLessThan(home.x - 30);
    pass(0.7);
    expect(fight).toMatchObject({ ...home, open: true });
  });

  it('plays tracks together until the longest ends', () => {
    const { fight, field, pass } = begin([
      { do: 'together', tracks: [[{ do: 'wait', time: 1 }], [{ do: 'wait', time: 0.2 }, { do: 'move', to: 'player', speed: 1, time: 1.3 }]] },
      { do: 'open', time: 2 },
    ]);
    pass(1 + 1.4);
    expect(field.runner!.parts.length).toBe(2);
    expect(fight.open).toBe(false);
    pass(0.2);
    expect(fight.open).toBe(true);
  });

  it('runs a custom step until it says it is over', () => {
    CUSTOM_STEPS.test = ({ telegraph, source }) => {
      let time = 0;
      return (dt, _player, _bullets, areas) => {
        if (time === 0) areas.push(makeArea('test', makeShape('circle', source.x, source.y, { r: 9 }), telegraph, 0.1));
        time += dt;
        return time >= 1;
      };
    };
    const { fight, field, pass } = begin([{ do: 'custom', id: 'test', telegraph: 0.8 }, { do: 'open', time: 2 }]);
    pass(1.5);
    expect(field.areas).toHaveLength(1);
    pass(0.7);
    expect(fight.open).toBe(true);
    delete CUSTOM_STEPS.test;
  });
});

it('the rules look inside tracks and at what is combined', () => {
  const limits = { telegraph: FAIR.telegraph.easy, bulletSpeed: 90, opening: FAIR.opening, dash: PLAYER.dash };
  const foot: Step = { do: 'footfall', radius: 18, telegraph: 0.8 };
  const fan: Step = { do: 'fan', count: 3, spread: 30, speed: 70 };
  const problems = (...tracks: Step[][]) => patternProblems([{ do: 'together', tracks }, { do: 'open', time: 2 }], limits);
  expect(problems([{ do: 'telegraph', shape: 'cone', time: 0.7 }, fan], [foot])).toEqual([]);
  expect(problems([fan], [foot])).toHaveLength(1);
  expect(problems([foot], [foot])).toHaveLength(1);
  expect(problems([foot], [{ do: 'setpiece', id: 'cage', how: 'grab' }])).toHaveLength(1);
});
