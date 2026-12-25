import { describe, expect, it } from 'vitest';
import { BossFight } from '../../src/core/bosses/fight';
import { Field } from '../../src/core/field';
import { Focus } from '../../src/core/focus';
import type { Point } from '../../src/core/geometry';
import { patternProblems } from '../../src/core/pattern-rules';
import { Player } from '../../src/core/player';
import { Leeches } from '../../src/core/setpieces/leeches';
import type { BossDef } from '../../src/data/boss-types';
import { BOSS } from '../../src/data/bosses';
import { FAIR, FIELD, FOCUS } from '../../src/data/combat';
import { PLAYER } from '../../src/data/player';
import { DAGGER } from '../../src/data/weapons';
import { DodgeBot, PLAN_STEP } from './bot';

const FRAME = 1 / 60;

interface FightResult {
  /** `phase:seconds` of each hit taken. */
  hits: string[];
  /** Seconds from the end of the intro to defeat, without set pieces. */
  time: number;
  /** Share of that time in which the boss rested. */
  open: number;
  /** Share of that time in which the boss was within reach of the dagger. */
  near: number;
  dashes: number;
  peak: number;
  won: boolean;
}

/**
 * Plays a whole fight: the bot dodges with base movement, while the boss loses the damage of the starting
 * dagger at 50% uptime. Set pieces are cleared by killing leeches; others count as passed at once.
 */
function playBoss(def: BossDef, seed: number, options: { phase?: number; harmless?: boolean; limit?: number; hug?: number } = {}): FightResult {
  const { room, playerStart } = def;
  const player = new Player(PLAYER, DAGGER, room, playerStart.x, playerStart.y);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
  const fight = new BossFight(def, field, { seed, intro: 0, phase: options.phase });
  const bot = new DodgeBot(room, options.hug);
  const dps = PLAYER.baseDps * DAGGER.dpsFactor * BOSS.uptime;
  const result: FightResult = { hits: [], time: 0, open: 0, near: 0, dashes: 0, peak: 0, won: false };
  let piece: Leeches | null = null;
  while (result.time < (options.limit ?? def.seconds * 1.5) && fight.state !== 'defeat') {
    // Of two bodies, the one worth hitting: not the green one, and the closer if neither is.
    const foes = fight.bodies.filter((_, i) => i !== fight.green);
    const gap = (b: Point) => Math.hypot(player.x - b.x, player.y - b.y);
    if (foes.length > 1 || def.twin) bot.foe = foes.reduce((a, b) => (gap(b) < gap(a) ? b : a));
    const move = bot.decide(field, player);
    for (let left = PLAN_STEP; left > 1e-9; left -= FRAME) {
      const dash = player.dash.charges > 0 && !player.dash.active ? bot.dash(field, player) : null;
      if (dash) {
        player.pressDash();
        result.dashes++;
      }
      player.update(FRAME, dash ?? move, []);
      const waiting = field.runner?.waiting;
      if (waiting && !piece) {
        field.clear();
        if (waiting.id === 'leeches') {
          piece = new Leeches({ player, boss: fight, focus, bounds: room }, waiting.count, seed);
          field.actor = piece;
        } else {
          field.runner!.resume();
        }
      }
      for (const e of field.update(FRAME, player, focus)) {
        if (e.type === 'hurt') result.hits.push(`${fight.phase + 1}:${result.time.toFixed(1)}`);
      }
      player.hearts = PLAYER.hearts;
      result.peak = Math.max(result.peak, field.bullets.count);
      if (piece) {
        piece.enemies[0]?.take(dps * FRAME, 0, 0);
        piece.update(FRAME);
        if (piece.phase === 'done') {
          piece = null;
          field.actor = null;
          field.clear();
          field.runner!.resume(fight.vitals.stunLeft);
        }
      } else if (fight.state !== 'intro') {
        result.time += FRAME;
        if (fight.open) result.open += FRAME;
        if (Math.min(...foes.map(gap)) <= DAGGER.range + def.radius) result.near += FRAME;
        if (!options.harmless) fight.take(dps * FRAME);
      }
      fight.update(FRAME, player);
    }
  }
  result.open /= result.time;
  result.near /= result.time;
  result.won = fight.state === 'defeat';
  return result;
}

/** What is wrong with a boss's data, before anything is played. */
function bossProblems(def: BossDef, deep: boolean): string[] {
  // Depth may go to the hardest floors on any map, and takes the hearts away.
  const map = !deep && def.id <= 3 ? 'easy' : 'hard';
  const limits = {
    telegraph: FAIR.telegraph[map], bulletSpeed: FAIR.bulletSpeed[deep ? 'hard' : map], opening: FAIR.opening, dash: PLAYER.dash,
  };
  const problems = def.phases.flatMap(({ first, loop, lanterns }, i) => [
    ...(first ? patternProblems(first, limits) : []), ...patternProblems(loop, limits),
    ...(lanterns?.lamps.flatMap((l) => patternProblems(l.steps, limits)) ?? []),
  ].map((p) => `phase ${i + 1}: ${p}`));
  if (def.phases[0]?.from !== 1) problems.push('the first phase must start at 1');
  def.phases.forEach((p, i) => {
    if (i > 0 && p.from >= def.phases[i - 1]!.from) problems.push(`phase ${i + 1} starts too early`);
  });
  if (!deep && !def.phases.at(-1)?.heart) problems.push('the last phase must drop a heart');
  return problems;
}

const mayDash = (def: BossDef): boolean => /"do":"(surge|shockwave)"/.test(JSON.stringify(def.phases));

/** Every rule of a fair fight. */
function expectFair(result: FightResult, def: BossDef, label: string): void {
  expect(result.hits, `${label}: hit at phase:seconds`).toEqual([]);
  expect(result.peak).toBeLessThanOrEqual(FAIR.liveBullets);
  if (!mayDash(def)) expect(result.dashes).toBe(0);
}

/** The whole check for one boss: data, full fights, and each phase for longer than a fight lasts. */
export function testBoss(def: BossDef, over = 0.2, under = 0.13, deep = false): void {
  describe(def.name, () => {
    it('has fair data', () => expect(bossProblems(def, deep)).toEqual([]));

    it('takes the planned time at 50% uptime, without set pieces', () => {
      // A boss that feeds is only tested whole while it is being hit.
      for (const seed of def.phases.some((p) => p.feeds) ? [1, 2, 3, 4, 5, 6] : [1, 2]) {
        const result = playBoss(def, seed);
        expectFair(result, def, `seed ${seed}`);
        expect(result.won).toBe(true);
        // Boss 1: 65 to 90 s around a target of 75. Later bosses ask for 15% either way.
        const planned = def.seconds * (1 - (def.end ?? 0));
        expect(result.time).toBeGreaterThan(planned * (1 - under));
        expect(result.time).toBeLessThan(planned * (1 + over));
      }
    }, 60_000);

    it.each(def.phases.map((_, i) => i))('phase %i can be dodged by walking', (phase) => {
      for (let seed = 1; seed <= 6; seed++) {
        expectFair(playBoss(def, seed, { phase, harmless: true, limit: 40 }), def, `seed ${seed}`);
      }
    }, 60_000);

    it('can be reached with a dagger about half of the time', () => {
      expect(playBoss(def, 1, { hug: 30 }).near).toBeGreaterThan(0.4);
    }, 60_000);
  });
}
