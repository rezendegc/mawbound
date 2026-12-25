import { describe, expect, it } from 'vitest';
import { Charger } from '../src/core/enemies/charger';
import { Digger } from '../src/core/enemies/digger';
import { Encounter } from '../src/core/enemies/encounter';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Player } from '../src/core/player';
import { FIELD, FOCUS } from '../src/data/combat';
import { BOAR, MOLE, type EnemyId } from '../src/data/enemies';
import { MEADOW, MEADOW_ROOM } from '../src/data/maps/meadow';
import { PLAYER } from '../src/data/player';
import { DAGGER } from '../src/data/weapons';

const { layouts: LAYOUTS, spawns: SPAWNS } = MEADOW;

function fight(waves: EnemyId[][], seed = 3, layout = 0) {
  const { start, rocks } = LAYOUTS[layout]!;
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

  it('stops the boar a little past the player instead of crossing the room', () => {
    const f = fight([['boar']]);
    f.player.god = true;
    const boar = () => f.encounter.enemies[0] as Charger;
    let rushes = 0;
    for (let i = 0; i < 1800; i++) {
      const before = boar()?.state;
      f.run(1 / 60);
      if (boar()?.state !== 'rush' || before === 'rush') continue;
      const from = { x: boar().x, y: boar().y };
      while (boar().state === 'rush') f.run(1 / 60);
      // One frame of the rush has already passed when it is first seen.
      expect(Math.hypot(boar().x - from.x, boar().y - from.y)).toBeLessThanOrEqual(BOAR.rushMax);
      rushes++;
    }
    expect(rushes).toBeGreaterThan(2);
  });

  it('walks around every rock, and hits a player who hugs one or a wall', () => {
    LAYOUTS.forEach(({ rocks }, layout) => {
      const room = MEADOW_ROOM;
      const r = PLAYER.hitboxRadius;
      const spots = [
        { x: room.x + r, y: 142 }, { x: 240, y: room.y + r }, { x: room.x + room.width - r, y: room.y + room.height - r },
        ...rocks.flatMap((k) => [
          { x: k.x + k.width / 2, y: k.y - r }, { x: k.x + k.width / 2, y: k.y + k.height + r },
          { x: k.x - r, y: k.y + k.height / 2 }, { x: k.x + k.width + r, y: k.y + k.height / 2 },
        ]),
      ];
      for (const spot of spots) {
        for (const seed of [1, 2, 3, 4]) {
          const f = fight([['boar']], seed, layout);
          f.player.x = spot.x;
          f.player.y = spot.y;
          let time = 0;
          while (f.player.hearts === PLAYER.hearts && time < 14) {
            f.run(0.1);
            time += 0.1;
          }
          expect(time, `layout ${layout}, seed ${seed}, at ${spot.x},${spot.y}`).toBeLessThan(14);
        }
      }
    });
  });

  it('makes each of the mole\'s strikes hurt on its own', () => {
    for (let strike = 1; strike <= MOLE.strikes; strike++) {
      const f = fight([['mole']]);
      const home = { x: f.player.x, y: f.player.y };
      let seen = 0;
      let last = f.field.areas.at(-1);
      let mark = last;
      for (let i = 0; i < 400 && f.player.hearts === PLAYER.hearts; i++) {
        f.run(1 / 60);
        const newest = f.field.areas.at(-1);
        if (newest && newest !== last && ++seen === strike) mark = newest;
        last = newest;
        // Away from every mark, except the one being tested.
        const spot = mark && mark.age > MOLE.telegraph - 0.05 ? mark.start : { x: home.x - 90 + seen * 60, y: home.y };
        f.player.x = spot.x;
        f.player.y = spot.y;
      }
      expect(seen, `strike ${strike}`).toBeGreaterThanOrEqual(strike);
      expect(f.player.hearts, `strike ${strike}`).toBe(PLAYER.hearts - 1);
    }
  });

  it('skips one wave at a time', () => {
    const f = fight([['sprout'], ['boar']]);
    f.player.god = true;
    f.run(2);
    f.encounter.killWave();
    f.run(2.5);
    expect(f.encounter.wave).toBe(2);
    expect(f.encounter.done).toBe(false);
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
