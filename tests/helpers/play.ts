import { Field } from '../../src/core/field';
import { Focus } from '../../src/core/focus';
import type { Point } from '../../src/core/geometry';
import { Player, type MoveInput } from '../../src/core/player';
import { PatternRunner } from '../../src/core/runner';
import { ARENA } from '../../src/data/arena';
import { FIELD, FOCUS } from '../../src/data/combat';
import type { Step } from '../../src/data/pattern-types';
import { PLAYER } from '../../src/data/player';
import { DAGGER } from '../../src/data/weapons';
import { DodgeBot, PLAN_STEP } from './bot';

export const THROWER: Point = { x: ARENA.dummy.x, y: ARENA.dummy.y };
const STILL: MoveInput = { moveX: 0, moveY: 0, aim: 0 };

export function setup(steps: readonly Step[], seed = 1, start: Point = ARENA.playerStart, loop = false) {
  const player = new Player(PLAYER, DAGGER, ARENA, start.x, start.y);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, ARENA);
  field.runner = new PatternRunner(steps, { ...THROWER }, { seed, bounds: ARENA, walkSpeed: PLAYER.moveSpeed, loop });
  return { player, focus, field };
}

/** Lets the bot play an attack to the end. */
export function botPlays(steps: readonly Step[], seed: number, start: Point, loops = 1) {
  const { player, focus, field } = setup(steps, seed, start, true);
  const bot = new DodgeBot(ARENA);
  const hits: number[] = [];
  let peak = 0;
  let dashes = 0;
  let time = 0;
  while (field.runner!.loops < loops && time < 60) {
    const move = bot.decide(field, player);
    for (let left = PLAN_STEP; left > 1e-9; left -= 1 / 60) {
      const dash = player.dash.charges > 0 && !player.dash.active ? bot.dash(field, player) : null;
      if (dash) {
        player.pressDash();
        dashes++;
      }
      player.update(1 / 60, dash ?? move, []);
      time += 1 / 60;
      for (const e of field.update(1 / 60, player, focus)) if (e.type === 'hurt') hits.push(Math.round(time * 100) / 100);
      player.hearts = PLAYER.hearts;
      peak = Math.max(peak, field.bullets.count);
    }
  }
  return { hits, peak, dashes, time, focus: focus.value };
}

/** Runs without moving the player and returns every bullet position at the end. */
export function trace(steps: readonly Step[], seed: number, seconds: number, frame: number): number[] {
  const { player, focus, field } = setup(steps, seed);
  player.god = true;
  for (let i = 0; i < Math.round(seconds / frame); i++) {
    player.update(frame, STILL, []);
    field.update(frame, player, focus);
  }
  const b = field.bullets;
  return [...b.x.subarray(0, b.count), ...b.y.subarray(0, b.count)];
}
