import { describe, expect, it } from 'vitest';
import { Abilities } from '../src/core/abilities';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import type { Circle } from '../src/core/melee';
import { Player } from '../src/core/player';
import { ABILITIES, DAWN, HEAVY, PARRY, SPELL_COOLDOWN, SPELLS, type SpellId } from '../src/data/abilities';
import { BURST, FIELD, FOCUS } from '../src/data/combat';
import { PLAYER } from '../src/data/player';
import { CHAIN, DAGGER, STAFF } from '../src/data/weapons';

const ROOM = { x: 0, y: 0, width: 800, height: 600 };
const STILL = { moveX: 0, moveY: 0, aim: 0 };
const ALL = ABILITIES.map((a) => a.id as string);
const bullet = (radius = 3, speed = 0) => ({ speed, radius, color: 0, life: 9, motion: null });

function setup(owned: string[] = ALL, spell: SpellId = 'nova', weapon = DAGGER) {
  const player = new Player<Circle>(PLAYER, weapon, ROOM, 300, 300);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, ROOM);
  const abilities = new Abilities<Circle>(new Set(owned), spell, field, focus);
  focus.value = 100;
  return { player, focus, field, abilities };
}
const at = (dx: number, dy = 0): Circle => ({ x: 300 + dx, y: 300 + dy, radius: 7 });

describe('abilities', () => {
  it('do nothing before their boss is beaten', () => {
    const { player, abilities, focus } = setup([]);
    abilities.hold(1, true, player);
    abilities.hold(0.01, false, player);
    player.update(0.02, STILL, []);
    expect([abilities.parry(), abilities.dawn(), abilities.cast(player, []), player.swing]).toEqual([false, false, null, null]);
    expect(focus.value).toBe(100);
    expect(abilities.slots(player)).toEqual([]);
  });

  it.each([[DAGGER, HEAVY.cost], [STAFF, 20]])('Heavy Strike: a full hold and its price ($0.name)', (weapon, cost) => {
    const { player, focus, abilities } = setup(ALL, 'nova', weapon);
    const press = (time: number) => {
      abilities.hold(time, true, player);
      abilities.hold(0.01, false, player);
      player.update(0.02, STILL, []);
      return player.swing?.heavy ?? false;
    };
    expect(press(HEAVY.hold - 0.05)).toBe(false);
    expect(focus.value).toBe(100);
    expect(press(HEAVY.hold)).toBe(true);
    expect(focus.value).toBe(100 - cost);
    player.update(1, STILL, []);
    focus.value = cost - 1;
    expect(press(1)).toBe(false);
    expect(focus.value).toBe(cost - 1);
  });

  it('Parry: sends small bullets back for a moment, then rests', () => {
    const { player, field, abilities } = setup();
    const wave = () => {
      field.bullets.clear();
      field.bullets.spawn(310, 300, 0, bullet());
      field.bullets.spawn(300, 310, 0, bullet(6));
      field.bullets.spawn(360, 300, 0, bullet());
      return abilities.update(0.01, player, 0).length;
    };
    expect(abilities.parry()).toBe(true);
    expect(wave()).toBe(1);
    expect(field.bullets.count).toBe(2);
    const hits = player.update(0.5, STILL, [at(100)]);
    expect(hits).toMatchObject([{ type: 'hit', damage: player.worth(PARRY.damage) }]);
    abilities.update(PARRY.window, player, 0);
    expect(wave()).toBe(0);
    expect(abilities.parry()).toBe(false);
    abilities.update(PARRY.cooldown - PARRY.window - 0.03, player, 0);
    expect(abilities.parry()).toBe(false);
    abilities.update(0.03, player, 0);
    expect(abilities.parry()).toBe(true);
  });

  it.each(['nova', 'frost', 'spark'] as const)('%s: costs Focus and rests', (spell) => {
    const { player, focus, abilities } = setup(ALL, spell);
    const { cost } = SPELLS[spell];
    expect(abilities.cast(player, [])).toEqual([]);
    expect(focus.value).toBe(100 - cost);
    expect(abilities.cast(player, [])).toBeNull();
    abilities.update(SPELL_COOLDOWN, player, 0);
    focus.value = cost - 1;
    expect(abilities.cast(player, [])).toBeNull();
    focus.value = cost;
    expect(abilities.cast(player, [])).not.toBeNull();
    expect(focus.value).toBe(0);
  });

  it('Nova hits all around, Chain Spark jumps from one to the next', () => {
    const targets = [at(200), at(60), at(130), at(-60)];
    const struck = (spell: SpellId) => {
      const { player, abilities } = setup(ALL, spell);
      return abilities.cast(player, targets)!.map((e) => (e.type === 'hit' ? targets.indexOf(e.target) : -1));
    };
    expect(struck('nova')).toEqual([1, 3]);
    expect(struck('spark')).toEqual([1, 2, 0]);
  });

  it('Frost Field slows bullets inside it, for a while', () => {
    const { player, field, focus, abilities } = setup(ALL, 'frost');
    player.god = true;
    abilities.cast(player, []);
    field.bullets.spawn(300, 340, 0, bullet(3, 20));
    field.bullets.spawn(300, 500, 0, bullet(3, 20));
    const move = () => {
      const from = [field.bullets.x[0]!, field.bullets.x[1]!];
      field.update(1, player, focus);
      return [field.bullets.x[0]! - from[0]!, field.bullets.x[1]! - from[1]!];
    };
    const [slow, free] = move();
    expect(slow).toBeCloseTo(10, 1);
    expect(free).toBeCloseTo(20, 1);
    abilities.update(SPELLS.frost.time, player, 0);
    expect(move()[0]).toBeCloseTo(20, 1);
  });

  it('Dawn: once per fight, double damage and free abilities', () => {
    const { player, focus, field, abilities } = setup();
    focus.value = 0;
    const worth = player.worth(1);
    expect(abilities.dawn()).toBe(true);
    abilities.update(0.01, player, 0);
    expect(player.worth(1)).toBe(worth * DAWN.power);
    expect(abilities.cast(player, [])).not.toBeNull();
    const burst = () => {
      const def = abilities.burst(BURST);
      return def && field.burst(def, player, focus);
    };
    expect(burst()).not.toBeNull();
    expect(burst()).toBeNull();
    abilities.update(DAWN.burstEvery, player, 0);
    expect(burst()).not.toBeNull();
    abilities.update(DAWN.time, player, 0);
    expect(player.worth(1)).toBe(worth);
    expect(burst()).toBeNull();
    expect(abilities.dawn()).toBe(false);
    abilities.reset();
    expect(abilities.dawn()).toBe(true);
  });

  it('the chain erases small bullets in its sweep', () => {
    const { player, field, abilities } = setup([], 'nova', CHAIN);
    field.bullets.spawn(360, 300, 0, bullet());
    field.bullets.spawn(360, 310, 0, bullet(6));
    field.bullets.spawn(240, 300, 0, bullet());
    player.pressAttack();
    player.update(CHAIN.combo[0]!.windup + 0.02, STILL, []);
    expect(abilities.update(0.01, player, 0)).toMatchObject([{ type: 'cut' }]);
    expect(field.bullets.count).toBe(2);
  });
});
