import { describe, expect, it } from 'vitest';
import type { Ally } from '../src/core/bosses/assists';
import { BossFight } from '../src/core/bosses/fight';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { assign, passShift, placeOpen, standing, type Helper } from '../src/core/helpers';
import { Player } from '../src/core/player';
import { exportSave, importSave, migrate, newSave, SAVE_VERSION, type SaveData } from '../src/core/save';
import { Sequence } from '../src/core/setpieces/sequence';
import { BOSSES, findBoss } from '../src/data/bosses';
import { VAEL_FINALE } from '../src/data/bosses/vael';
import { FIELD, FOCUS } from '../src/data/combat';
import { ASSIST, JOBS, type JobId } from '../src/data/helpers';
import type { Step } from '../src/data/pattern-types';
import { PLAYER } from '../src/data/player';
import { SEQUENCE } from '../src/data/setpieces';
import { LAST_MAP } from '../src/data/town';
import { DAGGER } from '../src/data/weapons';
import { FRAME, run, world } from './helpers/setpiece';

const helper = (id: number, job: JobId): Helper =>
  ({ id, name: `H${id}`, job, trait: 'careful', worked: 0, at: null, last: null, caged: false });

const atLastGate = (): SaveData => ({
  ...newSave(), prologue: true, beaten: [1, 2, 3, 4, 5, 6], runs: 80, upgrades: { dash: 1 },
  seen: ['firstBoss', 'secondBoss', 'thirdBoss', 'fourthBoss', 'fifthBoss', 'sixthBoss'],
});

describe('vael, all four phases', () => {
  const flat = (steps: readonly Step[]): Step[] => steps.flatMap((s) => (s.do === 'together' ? s.tracks.flatMap(flat) : [s]));
  const names = (steps: readonly Step[] = []) => flat(steps).map((s) => (s.do === 'setpiece' ? s.id : s.do));

  it('follows the design: 100%, 70%, 40% and 15%', () => {
    const [, , maw, hollow] = VAEL_FINALE.phases;
    expect(VAEL_FINALE.phases.map((p) => p.from)).toEqual([1, 0.7, 0.4, 0.15]);
    expect(names(maw!.first)).toContain('sequence');
    expect(names(maw!.loop)).toEqual(expect.arrayContaining(['shrink', 'boulder', 'sequence']));
    expect(hollow!.first![0]).toEqual({ do: 'setpiece', id: 'lanes', chart: 'vael' });
    // Nothing but three patterns.
    expect(new Set(names(hollow!.loop))).toEqual(new Set(['telegraph', 'open', 'counterspiral', 'ring', 'snake']));
    expect(VAEL_FINALE.phases.map((p) => !!p.steals)).toEqual([false, true, false, false]);
    expect(findBoss(LAST_MAP)).toBe(VAEL_FINALE);
    expect(BOSSES).toHaveLength(LAST_MAP);
  });
});

describe('sequence', () => {
  const follow = (piece: Sequence, player: Player) => () => {
    const next = piece.path[piece.part === 'show' ? 0 : piece.step];
    if (!next || piece.locked) return;
    const c = piece.cell(next);
    const dx = c.x + c.width / 2 - player.x;
    const dy = c.y + c.height / 2 - player.y;
    const far = Math.hypot(dx, dy);
    const step = Math.min(far, PLAYER.moveSpeed * FRAME);
    if (far > 0) player.shove((dx / far) * step, (dy / far) * step);
  };

  it('is perfect at base walking speed, from any corner, and stuns', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const w = world();
      w.player.x = seed % 2 ? 40 : 440;
      w.player.y = seed % 4 < 2 ? 40 : 245;
      const piece = new Sequence(w, seed, [4, 6, 7]);
      run(piece, w.player, follow(piece, w.player));
      expect(piece, `seed ${seed}`).toMatchObject({ result: 'perfect', hits: 0 });
      expect(w.boss.vitals.stunned).toBe(true);
    }
  });

  it('lights neighbors, none of them twice, and takes 10 to 20 s', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const w = world();
      const piece = new Sequence(w, seed, [4, 6]);
      const seen: string[] = [];
      const time = run(piece, w.player, () => {
        w.player.hearts = PLAYER.hearts;
        const key = JSON.stringify(piece.path);
        if (piece.path.length && seen.at(-1) !== key) seen.push(key);
      });
      expect(seen).toHaveLength(2);
      for (const text of seen) {
        const path = JSON.parse(text) as { col: number; row: number }[];
        expect(new Set(path.map((c) => `${c.col},${c.row}`)).size).toBe(path.length);
        path.slice(1).forEach((c, i) => expect(Math.abs(c.col - path[i]!.col) + Math.abs(c.row - path[i]!.row)).toBe(1));
      }
      expect(time).toBeGreaterThan(10);
      expect(time).toBeLessThan(20);
    }
  });

  it('hurts who stands still, once per burst at most, and says when but never where', () => {
    const w = world();
    const piece = new Sequence(w, 3, [4]);
    let live = 0;
    let warned = 0;
    run(piece, w.player, () => {
      w.player.hearts = PLAYER.hearts;
      if (piece.live) live++;
      else if (piece.part === 'burst' && piece.filled > 0) warned++;
    });
    expect(piece.result).toBe('failed');
    expect(piece.hits).toBeGreaterThanOrEqual(SEQUENCE.fail);
    expect(piece.hits).toBeLessThanOrEqual(4);
    expect(live * FRAME).toBeCloseTo(4 * SEQUENCE.flash, 0);
    expect(warned * FRAME).toBeGreaterThan(2);
  });
});

describe('helpers who stand with you', () => {
  function maw(jobs: JobId[], phase = 2) {
    const allies: Ally[] = jobs.map((job) => ({ name: job.toUpperCase(), job }));
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, VAEL_FINALE.room);
    const player = new Player(PLAYER, DAGGER, VAEL_FINALE.room, 240, 220);
    player.god = true;
    const focus = new Focus(FOCUS);
    const fight = new BossFight(VAEL_FINALE, field, { seed: 2, intro: 0, phase, allies });
    const news: { job: string; at: number }[] = [];
    const pass = (seconds: number, each = () => {}) => {
      for (let t = 0; t < seconds; t += FRAME) {
        if (field.runner?.waiting) field.runner.resume();
        field.update(FRAME, player, focus);
        fight.update(FRAME, player);
        news.push(...fight.assists.takeNews().map((a) => ({ job: a.job, at: t })));
        each();
      }
    };
    return { field, player, fight, news, pass };
  }

  it('each step in exactly once in the third phase, never two at a time', () => {
    const f = maw([...JOBS]);
    f.player.hearts = 2;
    f.pass(60);
    expect(f.news.map((n) => n.job).sort()).toEqual([...JOBS].sort());
    f.news.slice(1).forEach((n, i) => expect(n.at - f.news[i]!.at).toBeGreaterThanOrEqual(ASSIST.gap - 0.05));
  });

  it('stay out of the other phases', () => {
    for (const phase of [0, 1, 3]) {
      const f = maw([...JOBS], phase);
      f.player.hearts = 1;
      f.pass(25);
      expect(f.news).toEqual([]);
    }
  });

  it('do what they say', () => {
    const wood = maw(['woodcutter']);
    const near = () => {
      const { bullets } = wood.field;
      return Array.from({ length: bullets.count }, (_, i) => Math.hypot(bullets.x[i]! - wood.player.x, bullets.y[i]! - wood.player.y))
        .filter((d) => d < ASSIST.block.near).length;
    };
    wood.pass(60, () => { if (wood.news.length === 1 && wood.news[0]!.job) { expect(near()).toBe(0); wood.news.push({ job: '', at: 0 }); } });
    expect(wood.news).toHaveLength(2);

    const miner = maw(['miner']);
    let walls = 0;
    miner.pass(60, () => {
      const there = miner.field.areas.some((a) => a.close);
      if (!miner.news.length && there) walls++;
      if (miner.news.length === 1) { expect(there).toBe(false); miner.news.push({ job: '', at: 0 }); }
    });
    expect(walls).toBeGreaterThan(0);
    expect(miner.news).toHaveLength(2);

    const herbs = maw(['herbalist']);
    herbs.pass(20);
    expect(herbs.news).toEqual([]);
    herbs.player.hearts = 2;
    herbs.pass(0.1);
    expect(herbs.fight.heart).not.toBeNull();

    const scholar = maw(['scholar']);
    let slow = 0;
    scholar.pass(60, () => { if (scholar.field.slow) slow += FRAME; });
    expect(slow).toBeCloseTo(ASSIST.slow.time, 1);
    expect(scholar.field.slow).toBe(0);
  });

  it('are sent from the tavern after boss 6: one of each job, and it is not work', () => {
    const save = atLastGate();
    save.helpers = [helper(0, 'miner'), helper(1, 'miner'), helper(2, 'scholar')];
    expect(placeOpen({ ...save, beaten: [1, 2, 3, 4, 5] }, 'gate')).toBe(false);
    expect(assign(save, 0, 'gate')).toBe(true);
    expect(assign(save, 1, 'gate')).toBe(false);
    expect(assign(save, 2, 'gate')).toBe(true);
    passShift(save);
    expect(save.helpers.map((h) => h.worked)).toEqual([0, 0, 0]);
    expect(standing(importSave(exportSave(save))).map((h) => h.id)).toEqual([0, 2]);
  });

  it('save version 8: a version 7 save keeps everything', () => {
    const old = { ...atLastGate(), version: 7, helpers: [{ ...helper(0, 'miner'), name: 'ADA', at: 'quarry' as const }] };
    expect(migrate(old)).toEqual({ ...old, version: SAVE_VERSION });
    expect(SAVE_VERSION).toBe(8);
  });
});
