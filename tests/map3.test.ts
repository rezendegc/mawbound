import { describe, expect, it } from 'vitest';
import { applyRun } from '../src/core/economy';
import { Bomber } from '../src/core/enemies/bomber';
import { Caster } from '../src/core/enemies/caster';
import { Encounter } from '../src/core/enemies/encounter';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { beatBoss, gateRun } from '../src/core/run';
import { newSave } from '../src/core/save';
import { Chase } from '../src/core/setpieces/chase';
import { nextTownScene } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { Vitals } from '../src/core/vitals';
import { FIELD, FOCUS } from '../src/data/combat';
import { IMP, SLAG, SMELTER, type EnemyId } from '../src/data/enemies';
import { runMap } from '../src/data/maps';
import { FOUNDRY } from '../src/data/maps/foundry';
import { PLAYER } from '../src/data/player';
import { CHASE } from '../src/data/setpieces';
import { SCENES } from '../src/data/story';
import { DAGGER } from '../src/data/weapons';

const FRAME = 1 / 60;

function arena(waves: EnemyId[][], layout = 0) {
  const { rocks, start } = FOUNDRY.layouts[layout]!;
  const player = new Player(PLAYER, DAGGER, FOUNDRY.room, start.x, start.y, rocks);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, FOUNDRY.room);
  const encounter = new Encounter(waves, { seed: 5, bounds: FOUNDRY.room, blocks: rocks, spawns: FOUNDRY.spawns });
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

describe('ember foundry enemies', () => {
  it('the slag walks around the anvils and reaches the player on every layout', () => {
    FOUNDRY.layouts.forEach((_, layout) => {
      const f = arena([['slag']], layout);
      f.player.god = true;
      const lit = () => (f.encounter.enemies[0] as Bomber | undefined)?.lit != null;
      expect(f.until(lit), `layout ${layout}`).toBe(true);
    });
  });

  it('the slag runs up, blows, hurts the player and its own side', () => {
    const f = arena([['slag', 'smelter']]);
    f.run(FRAME);
    const [slag, other] = f.encounter.enemies as [Bomber, Caster];
    expect(f.until(() => slag.lit !== null)).toBe(true);
    expect(slag.targetable).toBe(false);
    Object.assign(other, { x: slag.x + 10, y: slag.y });
    f.run(SLAG.fuse + 0.1);
    expect(slag.dead).toBe(true);
    expect(other.health).toBe(SMELTER.health - SLAG.harm);
    expect(f.player.hearts).toBe(PLAYER.hearts - 1);
  });

  it('the imp blows the player away, its wind never hurts, and dies with it', () => {
    const f = arena([['imp']]);
    const wind = () => f.field.areas.find((a) => a.push);
    expect(f.until(() => !!wind())).toBe(true);
    const imp = f.encounter.enemies[0]!;
    const gap = () => Math.hypot(f.player.x - imp.x, f.player.y - imp.y);
    Object.assign(f.player, { x: imp.x, y: imp.y + 40 });
    f.run(IMP.gust.telegraph + 0.6);
    expect(gap()).toBeGreaterThan(55);
    expect(f.player.hearts).toBe(PLAYER.hearts);
    imp.take(1000, 0, 0);
    expect(wind()).toBeUndefined();
  });

  it('three hits break off a smelter cast', () => {
    const f = arena([['smelter']]);
    const smelter = () => f.encounter.enemies[0] as Caster;
    expect(f.until(() => smelter()?.state === 'cast')).toBe(true);
    expect(f.field.areas).toHaveLength(SMELTER.count);
    for (let i = 0; i < SMELTER.hits; i++) smelter().take(10, 0, 0);
    expect(f.field.areas).toHaveLength(0);
    expect(smelter().state).toBe('daze');
  });

  it('a dead turret takes its beam with it', () => {
    const f = arena([['turret']]);
    expect(f.until(() => f.field.areas.some((a) => a.name === 'sweep'))).toBe(true);
    f.encounter.enemies[0]!.take(1000, 0, 0);
    expect(f.field.areas).toHaveLength(0);
  });
});

describe('chase', () => {
  /** `steer` walks for the opening of the closest row ahead. */
  function play(seed: number, steer: boolean) {
    const room = FOUNDRY.room;
    const player = new Player(PLAYER, DAGGER, room, 240, 180, FOUNDRY.layouts[0]!.rocks);
    player.hearts = 99;
    const boss = { x: 240, y: 66, vitals: new Vitals(100) };
    const piece = new Chase({ player, boss, focus: new Focus(FOCUS), bounds: room }, seed);
    for (let i = 0; i < 30 * 60 && piece.phase !== 'done'; i++) {
      if (!piece.locked && steer) {
        const ahead = piece.crates.filter((c) => c.x + c.width > player.x - 6).sort((a, b) => a.x - b.x)[0];
        const row = piece.crates.filter((c) => c.x === ahead?.x);
        const top = row.find((c) => c.y === room.y);
        const bottom = row.find((c) => c !== top);
        const goal = ahead ? ((top ? top.y + top.height : room.y) + (bottom?.y ?? room.y + room.height)) / 2 : player.y;
        const moveY = Math.abs(goal - player.y) < 2 ? 0 : Math.sign(goal - player.y);
        const moveX = player.x < room.x + CHASE.start ? 1 : 0;
        player.update(FRAME, { moveX, moveY, aim: 0 }, []);
      }
      player.update(0, { moveX: 0, moveY: 0, aim: 0 }, []);
      piece.update(FRAME);
    }
    return { piece, boss, player };
  }

  it('can be run without a touch by walking, which stuns the boss', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const { piece, boss } = play(seed, true);
      expect([piece.crushed, piece.snags], `seed ${seed}`).toEqual([0, 0]);
      expect(piece.result).toBe('perfect');
      expect(boss.vitals.stunned).toBe(true);
    }
  });

  it('crushes a player who stands still, and gives the rocks back after', () => {
    const { piece, player } = play(1, false);
    expect(piece.result).toBe('failed');
    expect(player.hearts).toBeLessThan(99);
    piece.end();
    expect(player.noBlocks).toBe(false);
  });
});

describe('map 3', () => {
  it('introduces the chase in one arena, standing in for the bellows', () => {
    const intro = runMap(3).arenas.filter((a) => a.setpiece);
    expect(intro.map((a) => a.setpiece)).toEqual([{ step: { do: 'setpiece', id: 'chase' }, sprite: 'bellows' }]);
  });

  it('gives the glaive and parry, moves the town to stage 4 and has the king say so', () => {
    const save = newSave();
    save.beaten = [1, 2];
    save.seen = ['firstBoss', 'secondBoss'];
    const run = gateRun(1, 4, 3);
    beatBoss(run, 3);
    expect(applyRun(save, run)).toEqual(['GLAIVE', 'PARRY']);
    expect(mawStage(save)).toBe(4);
    expect(nextTownScene(save)).toBe('thirdBoss');
    expect(SCENES.thirdBoss).toHaveLength(3);
    for (const line of SCENES.thirdBoss) expect(line.text.length).toBeLessThanOrEqual(90);
  });
});
