import { describe, expect, it } from 'vitest';
import { Player, type MoveInput } from '../src/core/player';
import { PLAYER } from '../src/data/player';
import { DAGGER, SWORD } from '../src/data/weapons';

const ROOM = { x: 0, y: 0, width: 1000, height: 1000 };
const STILL: MoveInput = { moveX: 0, moveY: 0, aim: 0 };
const RIGHT: MoveInput = { moveX: 1, moveY: 0, aim: 0 };
const { dash } = PLAYER;
const make = (weapon = DAGGER) => new Player(PLAYER, weapon, ROOM, 500, 500);

/** Runs in frames of `frame` seconds and collects events. */
function run(p: Player, seconds: number, input = STILL, targets: { x: number; y: number; radius: number }[] = [], frame = 1 / 60) {
  const events = [];
  for (let left = seconds; left > 1e-9; left -= frame) events.push(...p.update(Math.min(left, frame), input, targets));
  return events;
}
const count = (events: { type: string }[], type: string) => events.filter((e) => e.type === type).length;

describe('movement', () => {
  it('moves at the same speed straight and diagonally, and stops at once', () => {
    const p = make();
    run(p, 1, { moveX: 1, moveY: 1, aim: 0 });
    expect(Math.hypot(p.x - 500, p.y - 500)).toBeCloseTo(PLAYER.moveSpeed, 3);
    const x = p.x;
    run(p, 0.1);
    expect(p.x).toBe(x);
  });

  it('stays inside the room', () => {
    const p = make();
    run(p, 20, RIGHT);
    expect(p.x).toBe(1000 - PLAYER.hitboxRadius);
  });
});

describe('dash', () => {
  it.each([1 / 30, 1 / 60, 1 / 144])('covers its distance in its time at frame length %f', (frame) => {
    const p = make();
    p.pressDash();
    run(p, dash.time, STILL, [], frame);
    expect(p.x - 500).toBeCloseTo(dash.distance, 3);
    expect(p.dash.active).toBe(false);
    run(p, 0.1, STILL, [], frame);
    expect(p.x - 500).toBeCloseTo(dash.distance, 3);
  });

  it('follows movement before aim', () => {
    const p = make();
    p.pressDash();
    run(p, dash.time, { moveX: 0, moveY: -1, aim: 0 });
    expect(p.x).toBeCloseTo(500, 3);
    expect(p.y).toBeCloseTo(500 - dash.distance, 3);
  });

  it('is invulnerable past the end of the movement, then not', () => {
    const p = make();
    p.pressDash();
    run(p, dash.invuln - 0.01);
    expect(p.dash.active).toBe(false);
    expect(p.hurt(1)).toBe(false);
    run(p, 0.02);
    expect(p.hurt(1)).toBe(true);
  });

  it('is ready again one cooldown after it started', () => {
    const p = make();
    p.pressDash();
    run(p, dash.cooldown - 0.2);
    p.pressDash();
    expect(count(run(p, 0.15), 'dash')).toBe(0); // too early: the press expires
    run(p, 0.06);
    p.pressDash();
    expect(count(run(p, 0.05), 'dash')).toBe(1);
  });

  it('remembers a press made just before it is ready', () => {
    const p = make();
    p.pressDash();
    run(p, dash.cooldown - 0.1);
    p.pressDash();
    expect(count(run(p, 0.12), 'dash')).toBe(1);
  });

  it('refills two charges one after the other', () => {
    const p = new Player({ ...PLAYER, dash: { ...dash, charges: 2 } }, DAGGER, ROOM, 500, 500);
    p.pressDash();
    run(p, 0.2);
    p.pressDash();
    run(p, 0.2);
    expect(p.dash.charges).toBe(0);
    run(p, dash.cooldown - 0.35);
    expect(p.dash.charges).toBe(1);
    run(p, dash.cooldown);
    expect(p.dash.charges).toBe(2);
  });
});

describe('hearts', () => {
  it('ignores hits for the invulnerable time after one lands', () => {
    const p = make();
    expect(p.hurt(1)).toBe(true);
    expect(p.hurt(1)).toBe(false);
    run(p, PLAYER.hurtInvuln - 0.02);
    expect(p.hurt(1)).toBe(false);
    run(p, 0.04);
    expect(p.hurt(2)).toBe(true);
    expect(p.hearts).toBe(PLAYER.hearts - 3);
  });

  it('is not shortened by a dash', () => {
    const p = make();
    p.hurt(1);
    p.pressDash();
    run(p, dash.invuln + 0.05);
    expect(p.hurt(1)).toBe(false);
  });

  it('dies at zero, never below', () => {
    const p = make();
    p.hurt(99);
    expect([p.hearts, p.dead]).toEqual([0, true]);
    expect(p.hurt(1)).toBe(false);
  });
});

describe('attacking', () => {
  const near = () => ({ x: 515, y: 500, radius: 7 });
  const total = (w: typeof DAGGER) => w.combo.reduce((t, s) => t + s.windup + s.active + s.recover, 0);

  it('hits a target once per swing', () => {
    const p = make();
    p.pressAttack();
    expect(count(run(p, 0.5, STILL, [near()]), 'hit')).toBe(1);
  });

  it.each([DAGGER, SWORD])('deals its listed DPS when never idle: $id', (weapon) => {
    const p = make(weapon);
    let damage = 0;
    const target = near();
    const seconds = total(weapon) * 10;
    for (let t = 0; t < seconds - 1e-6; t += 1 / 60) {
      p.pressAttack();
      for (const e of p.update(1 / 60, STILL, [target])) if (e.type === 'hit') damage += e.damage;
    }
    const want = PLAYER.baseDps * weapon.dpsFactor;
    expect(Math.abs(damage / seconds / want - 1)).toBeLessThan(0.06);
  });

  it('slows the sword but not the dagger', () => {
    const moved = [DAGGER, SWORD].map((w) => {
      const p = make(w);
      p.pressAttack();
      run(p, 0.15, RIGHT);
      return (p.x - 500) / (PLAYER.moveSpeed * 0.15);
    });
    expect(moved[0]).toBeCloseTo(1, 3);
    expect(moved[1]).toBeCloseTo(SWORD.moveFactor, 3);
  });

  it('a dash cancels a swing, and an attack pressed late in the dash follows it', () => {
    const p = make(SWORD);
    p.pressAttack();
    run(p, 0.03);
    p.pressDash();
    run(p, PLAYER.dash.time - 0.06);
    expect(p.swing).toBeNull();
    p.pressAttack();
    run(p, 0.05);
    expect(p.swing).toBeNull();
    run(p, 0.03);
    expect(p.swing).not.toBeNull();
  });

  it('steps through the combo and starts over after a pause', () => {
    const p = make(SWORD);
    const step = () => {
      p.pressAttack();
      run(p, 0.02);
      const s = p.swing!.step;
      run(p, 0.5);
      return s;
    };
    expect([step(), step(), step(), step()]).toEqual([0, 1, 2, 0]);
    run(p, SWORD.comboReset);
    expect(step()).toBe(0);
  });
});
