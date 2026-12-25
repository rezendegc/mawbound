import { describe, expect, it } from 'vitest';
import { BossFight } from '../src/core/bosses/fight';
import { applyRun } from '../src/core/economy';
import { Encounter } from '../src/core/enemies/encounter';
import { Shield } from '../src/core/enemies/shield';
import { Snatcher } from '../src/core/enemies/snatcher';
import { Stomper } from '../src/core/enemies/stomper';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { beatBoss, gateRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { nextTownScene } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { planArena } from '../src/core/waves';
import { LANTERNMAW } from '../src/data/bosses/lanternmaw';
import { FIELD, FOCUS } from '../src/data/combat';
import { CRAB, NETTER, SHELL, type EnemyId } from '../src/data/enemies';
import { RUN_MAPS, runMap } from '../src/data/maps';
import { MINE } from '../src/data/maps/mine';
import { PLAYER } from '../src/data/player';
import { SCENES } from '../src/data/story';
import { MAPS } from '../src/data/town';
import { DAGGER } from '../src/data/weapons';

function arena(waves: EnemyId[][], layout = 0, at = MINE.layouts[layout]!.start) {
  const { rocks } = MINE.layouts[layout]!;
  const player = new Player(PLAYER, DAGGER, MINE.room, at.x, at.y, rocks);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, MINE.room);
  const encounter = new Encounter(waves, { seed: 5, bounds: MINE.room, blocks: rocks, spawns: MINE.spawns });
  field.actor = encounter;
  const run = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) field.update(1 / 60, player, focus);
  };
  /** Runs until `done`, for at most `limit` seconds. */
  const until = (done: () => boolean, limit = 20) => {
    for (let i = 0; i < limit * 60 && !done(); i++) run(1 / 60);
    return done();
  };
  return { player, field, encounter, run, until };
}

describe('every map', () => {
  it('is open in town and has a layout for every arena', () => {
    for (const map of RUN_MAPS) {
      expect(MAPS.find((m) => m.id === map.id)?.bossOnly).toBeUndefined();
      expect(map.layouts.length).toBeGreaterThanOrEqual(map.arenas.length);
      expect(planArena(7, map.arenas.length - 1, map.id).waves.length).toBeGreaterThan(0);
    }
  });

  it('keeps rocks away from spawn points and starts', () => {
    for (const { layouts, spawns } of RUN_MAPS) {
      for (const { rocks, start } of layouts) {
        for (const p of [...spawns, start]) {
          const inside = rocks.some((r) => p.x > r.x - 10 && p.x < r.x + r.width + 10 && p.y > r.y - 10 && p.y < r.y + r.height + 10);
          expect(inside).toBe(false);
        }
      }
    }
  });
});

describe('drowned mine', () => {
  it('introduces the rhythm section in one arena, before its waves', () => {
    const intro = runMap(2).arenas.filter((a) => a.setpiece);
    expect(intro).toHaveLength(1);
    const encounter = new Encounter([['crab']], {
      seed: 1, bounds: MINE.room, blocks: [], spawns: MINE.spawns, opening: intro[0]!.setpiece!.step,
    });
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, MINE.room);
    encounter.step(1, { x: 240, y: 200 }, field.bullets, field.areas);
    expect(encounter.enemies).toHaveLength(0);
    expect(encounter.waiting?.id).toBe('lanes');
    encounter.resume();
    encounter.step(1, { x: 240, y: 200 }, field.bullets, field.areas);
    expect(encounter.enemies).toHaveLength(1);
  });

  it.each(['crab', 'shell'] as const)('the %s walks around the props and reaches the player', (id) => {
    MINE.layouts.forEach((_, layout) => {
      const f = arena([[id]], layout);
      f.player.god = true;
      const near = () => {
        const e = f.encounter.enemies[0];
        return !!e && Math.hypot(e.x - f.player.x, e.y - f.player.y) < 40;
      };
      expect(f.until(near), `layout ${layout}`).toBe(true);
    });
  });

  it('the crab jumps where it marked, and its ring can hurt', () => {
    const f = arena([['crab']]);
    const crab = () => f.encounter.enemies[0] as Stomper;
    expect(f.until(() => crab()?.state === 'air')).toBe(true);
    expect(crab().targetable).toBe(false);
    const { x, y } = crab().spot;
    expect(f.until(() => crab().state === 'recover')).toBe(true);
    expect([crab().x, crab().y]).toEqual([x, y]);
    expect(f.field.areas[0]).toMatchObject({ name: 'shockwave', striped: true, telegraph: CRAB.wave.telegraph });
    f.run(1.5);
    expect(f.player.hearts).toBeLessThan(PLAYER.hearts);
  });

  it('the shell guard blocks the front only, and its slam hurts', () => {
    const f = arena([['shell']]);
    const shell = () => f.encounter.enemies[0] as Shield;
    expect(f.until(() => shell()?.state === 'slam')).toBe(true);
    const front = shell().facing + Math.PI;
    expect(shell().take(10, front, 0)).toBe(false);
    expect(shell().health).toBe(SHELL.health);
    expect(shell().take(10, shell().facing, 0)).toBe(true);
    expect(shell().health).toBe(SHELL.health - 10);
    f.run(1);
    expect(f.player.hearts).toBeLessThan(PLAYER.hearts);
  });

  it('the netter asks for a thrown cage, and waits its turn again after', () => {
    const f = arena([['netter']]);
    expect(f.until(() => !!f.encounter.waiting, NETTER.first + 3)).toBe(true);
    expect(f.encounter.waiting).toMatchObject({ id: 'cage', how: 'thrown' });
    expect(f.encounter.asking).toBeInstanceOf(Snatcher);
    f.encounter.resume();
    expect(f.encounter.waiting).toBeNull();
    expect(f.until(() => !!f.encounter.waiting, NETTER.every + 1)).toBe(true);
  });
});

describe('lanternmaw', () => {
  const last = () => {
    const { room, playerStart } = LANTERNMAW;
    const player = new Player(PLAYER, DAGGER, room, playerStart.x, playerStart.y);
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
    const fight = new BossFight(LANTERNMAW, field, { seed: 1, intro: 0, phase: 2 });
    player.god = true;
    const focus = new Focus(FOCUS);
    const run = (seconds: number) => {
      for (let i = 0; i < Math.round(seconds * 60); i++) {
        field.update(1 / 60, player, focus);
        fight.update(1 / 60, player);
      }
    };
    run(0.1);
    return { field, fight, run };
  };

  it('is stunned when a lantern breaks, which lights again later', () => {
    const { field, fight, run } = last();
    const lanterns = fight.lanterns!;
    run(3);
    expect(field.bullets.count).toBeGreaterThan(0);
    lanterns.take(lanterns.lamps[0]!, 1000);
    expect(fight.vitals.stunned).toBe(true);
    expect(field.bullets.count).toBe(0);
    run(2);
    expect(field.bullets.count).toBe(0);
    expect(lanterns.runners).toHaveLength(1);
    const { relight, stun } = LANTERNMAW.phases[2]!.lanterns!;
    run(relight + stun);
    expect(lanterns.runners).toHaveLength(2);
  });

  it('takes its lanterns with it when it falls', () => {
    const { field, fight, run } = last();
    fight.skip();
    run(0.1);
    expect(fight.lanterns).toBeNull();
    expect(field.actor).toBeNull();
  });

  it('gives the chain and the second slot, and moves the town to stage 3', () => {
    const save = newSave();
    save.beaten = [1];
    save.seen = ['firstBoss'];
    const run = gateRun(1, 4, 2);
    beatBoss(run, 3);
    expect(applyRun(save, run)).toEqual(['CHAIN', 'SECOND WEAPON']);
    expect(mawStage(save)).toBe(3);
    expect(save.boxes.every((b) => b.map === 2)).toBe(true);
    expect(nextTownScene(save)).toBe('secondBoss');
    expect(nextTownScene(save)).toBeNull();
    expect(SCENES.secondBoss).toHaveLength(3);
    for (const line of SCENES.secondBoss) expect(line.text.length).toBeLessThanOrEqual(90);
  });
});
