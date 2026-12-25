import { describe, expect, it } from 'vitest';
import { applyRun } from '../src/core/economy';
import { Charger } from '../src/core/enemies/charger';
import { Encounter } from '../src/core/enemies/encounter';
import { Thornback } from '../src/core/enemies/thornback';
import { Watcher } from '../src/core/enemies/watcher';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { beatBoss, gateRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { nextTownScene } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { FIELD, FOCUS } from '../src/data/combat';
import { GLASSBOAR, THORNBACK, WATCHER, type EnemyId } from '../src/data/enemies';
import { ORCHARD } from '../src/data/maps/orchard';
import { PLAYER } from '../src/data/player';
import { SETPIECE_PRACTICE } from '../src/data/setpieces';
import { SCENES } from '../src/data/story';
import { DAGGER } from '../src/data/weapons';

const FRAME = 1 / 60;

function arena(waves: EnemyId[][], layout = 0, seed = 5) {
  const { rocks, start } = ORCHARD.layouts[layout]!;
  const player = new Player(PLAYER, DAGGER, ORCHARD.room, start.x, start.y, rocks);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, ORCHARD.room);
  const encounter = new Encounter(waves, { seed, bounds: ORCHARD.room, blocks: rocks, spawns: ORCHARD.spawns });
  field.actor = encounter;
  const run = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) field.update(FRAME, player, focus);
  };
  const until = (done: () => boolean, limit = 20) => {
    for (let i = 0; i < limit * 60 && !done(); i++) run(FRAME);
    return done();
  };
  return { player, field, encounter, run, until };
}

describe('glass orchard enemies', () => {
  it('the glass boar bounces, and runs exactly along its warning on every layout', () => {
    let bounced = 0;
    ORCHARD.layouts.forEach((_, layout) => {
      const f = arena([['glassboar']], layout);
      f.player.god = true;
      const boar = () => f.encounter.enemies[0] as Charger;
      let legs = boar()?.warning?.legs;
      expect(f.until(() => {
        legs = boar()?.warning?.legs ?? legs;
        return boar()?.state === 'rush';
      }), `layout ${layout}`).toBe(true);
      expect(legs!.length).toBeLessThanOrEqual(GLASSBOAR.bounces! + 1);
      bounced += legs!.length - 1;
      f.until(() => boar().state !== 'rush');
      const last = legs!.at(-1)!;
      expect(boar().x).toBeCloseTo(last.x + Math.cos(last.angle) * last.length, 0);
      expect(boar().y).toBeCloseTo(last.y + Math.sin(last.angle) * last.length, 0);
    });
    expect(bounced).toBeGreaterThan(ORCHARD.layouts.length);
  });

  it('the thornback reaches the player on every layout', () => {
    ORCHARD.layouts.forEach((_, layout) => {
      const f = arena([['thornback']], layout);
      expect(f.until(() => f.player.hearts < PLAYER.hearts, 25), `layout ${layout}`).toBe(true);
    });
  });

  it('the thornback answers a hit on its spines with one ring, and takes damage only without them', () => {
    const f = arena([['thornback']]);
    f.player.god = true;
    const thorn = () => f.encounter.enemies[0] as Thornback;
    expect(f.until(() => thorn()?.appearing <= 0)).toBe(true);
    expect(thorn().take(10, 0, 0)).toBe(true);
    expect(f.until(() => thorn().state === 'spines')).toBe(true);
    expect(f.field.bullets.count).toBe(0);
    for (let i = 0; i < 3; i++) expect(thorn().take(10, 0, 0)).toBe(false);
    expect(thorn().health).toBe(THORNBACK.health - 10);
    f.run(0.3);
    expect(f.encounter.runners).toHaveLength(1);
    expect(f.field.bullets.count).toBe(0);
    f.run(0.4);
    expect(f.field.bullets.count).toBe(16);
    expect(f.until(() => thorn().state === 'calm')).toBe(true);
    expect(thorn().take(10, 0, 0)).toBe(true);
  });

  /** Brings the player to 60 px from a watcher whose eye has just opened. */
  function watched(wave: EnemyId[] = ['watcher']) {
    const f = arena([wave]);
    f.player.god = true;
    const watcher = () => f.encounter.enemies.find((e) => e instanceof Watcher) as Watcher;
    expect(f.until(() => watcher()?.gazing, 40)).toBe(true);
    Object.assign(f.player, { x: watcher().x + (watcher().x > 240 ? -60 : 60), y: watcher().y });
    f.run(0.05);
    f.player.god = false;
    return { ...f, watcher };
  }

  it('the watcher hurts who moves under its eye, and nobody who stands still', () => {
    const still = watched();
    still.run(WATCHER.gaze.time);
    expect(still.player.hearts).toBe(PLAYER.hearts);
    const moving = watched();
    for (let i = 0; i < 20; i++) {
      moving.player.update(FRAME, { moveX: 0, moveY: moving.player.y > 142 ? -1 : 1, aim: 0 }, []);
      moving.run(FRAME);
    }
    expect(moving.player.hearts).toBe(PLAYER.hearts - 1);
  });

  it('the eye stops its own side too, and closes when the watcher dies', () => {
    const f = watched(['watcher', 'thornback']);
    const other = f.encounter.enemies.find((e) => e instanceof Thornback)!;
    const at = [other.x, other.y];
    expect(f.encounter.threat(other.x, other.y)).toBe(Infinity);
    f.run(0.5);
    expect([other.x, other.y]).toEqual(at);
    f.watcher().take(1000, 0, 0);
    expect(f.field.areas).toHaveLength(0);
  });
});

describe('map 4', () => {
  it('introduces the mirror in one arena, and both new set pieces can be practised', () => {
    const intro = ORCHARD.arenas.flatMap((a) => (a.setpiece ? [a.setpiece] : []));
    expect(intro).toEqual([{ step: { do: 'setpiece', id: 'mirror' }, sprite: 'briar' }]);
    expect(SETPIECE_PRACTICE.map((p) => p.step.id)).toEqual(expect.arrayContaining(['mirror', 'rally']));
  });

  it('gives the staff and spells, moves the town to stage 5 and has the king confess', () => {
    const save = newSave();
    save.beaten = [1, 2, 3];
    save.seen = ['firstBoss', 'secondBoss', 'thirdBoss'];
    const run = gateRun(1, 4, 4);
    beatBoss(run, 3);
    expect(applyRun(save, run)).toEqual(['STAFF', 'SPELLS']);
    expect(mawStage(save)).toBe(5);
    expect(nextTownScene(save)).toBe('fourthBoss');
    expect(SCENES.fourthBoss.map((l) => l.text).join(' ')).toMatch(/plugging.*I knew/);
  });
});
