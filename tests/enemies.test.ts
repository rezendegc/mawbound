import { describe, expect, it } from 'vitest';
import { Charger } from '../src/core/enemies/charger';
import { Digger } from '../src/core/enemies/digger';
import { Encounter } from '../src/core/enemies/encounter';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { FIELD, FOCUS } from '../src/data/combat';
import type { EnemyId } from '../src/data/enemies';
import { LAYOUTS, MEADOW_ROOM, SPAWNS } from '../src/data/meadow';
import { PLAYER } from '../src/data/player';
import { DAGGER } from '../src/data/weapons';

function fight(waves: EnemyId[][], seed = 3) {
  const { start, rocks } = LAYOUTS[0]!;
  const player = new Player(PLAYER, DAGGER, MEADOW_ROOM, start.x, start.y, rocks);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, MEADOW_ROOM);
  const encounter = new Encounter(waves, { seed, bounds: MEADOW_ROOM, blocks: rocks, spawns: SPAWNS });
  field.actor = encounter;
  const run = (seconds: number, frame = 1 / 60) => {
    for (let i = 0; i < Math.round(seconds / frame); i++) field.update(frame, player, focus);
  };
  return { player, field, encounter, run };
}

const snapshot = (f: ReturnType<typeof fight>) => ({
  enemies: f.encounter.enemies.map((e) => [e.id, e.x, e.y, e.health]),
  bullets: [...f.field.bullets.x.subarray(0, f.field.bullets.count)],
  hearts: f.player.hearts,
});

describe('encounter', () => {
  it('gives the same fight for the same seed at any frame rate', () => {
    const play = (frame: number) => {
      const f = fight([['boar', 'sprout', 'mole', 'crow']]);
      f.run(5, frame);
      return snapshot(f);
    };
    expect(play(1 / 60)).toEqual(play(1 / 120));
  });

  it('ends after the last wave dies', () => {
    const f = fight([['sprout'], ['boar']]);
    f.player.god = true;
    for (const wave of [1, 2]) {
      f.run(2.5);
      expect(f.encounter.wave).toBe(wave);
      for (const e of f.encounter.enemies) e.take(1000, 0, 0);
    }
    f.run(0.1);
    expect(f.encounter.done).toBe(true);
    expect(f.encounter.runners).toEqual([]);
  });

  it('charges along its warning, hurts, and is dazed by the wall', () => {
    const f = fight([['boar']]);
    let warned = false;
    for (let i = 0; i < 600 && f.player.hearts === PLAYER.hearts; i++) {
      f.run(1 / 60);
      warned ||= !!f.encounter.enemies[0]?.warning;
    }
    expect(warned).toBe(true);
    expect(f.player.hearts).toBe(PLAYER.hearts - 1);
    const boar = f.encounter.enemies[0] as Charger;
    f.run(2);
    expect(boar.state).not.toBe('rush');
  });

  it('keeps the mole untouchable until it surfaces', () => {
    const f = fight([['mole']]);
    f.player.god = true;
    f.run(1.5);
    const mole = f.encounter.enemies[0] as Digger;
    mole.take(50, 0, 0);
    expect(mole.health).toBe(mole.maxHealth);
    f.run(3.5);
    expect(mole.targetable).toBe(true);
  });

  it('lets the healer mend a hurt ally', () => {
    const f = fight([['sprout', 'crow']]);
    f.player.god = true;
    f.run(1);
    const sprout = f.encounter.enemies.find((e) => e.id === 'sprout')!;
    sprout.take(40, 0, 0);
    const hurt = sprout.health;
    f.run(1);
    expect(sprout.health).toBeGreaterThan(hurt);
  });
});
