/** The economy simulator: players who learn, earn and buy. See "Targets" in progression.md. */
import { BOSS_TARGETS } from '../data/progression';
import { ARENAS } from '../data/run';
import { SIM } from '../data/sim';
import { UPGRADES } from '../data/upgrades';
import { DAGGER } from '../data/weapons';
import { applyRun, buy, upgradeCost } from './economy';
import { Rng } from './rng';
import { beatBoss, clearArena, die, gateRun, newRun, takeDoor, type RunState } from './run';
import { newSave, type SaveData } from './save';
import { expectedDps, finalStats, type Kit, type Stats } from './stats';

/** The kit a map's boss expects: the starting dagger and Dash, plus what a player should have by then. */
export function expectedKit(map: number): Kit {
  const e = SIM.expectedKit;
  const past = map - 1;
  const affixes = past ? [{ stat: 'damage' as const, value: Math.min(0.04, e.affixDamage * past) }] : [];
  return {
    upgrades: {
      dash: 1, might: Math.round(e.might * past), haste: Math.round(e.haste * past),
      vitality: e.vitalityFromMap.filter((m) => map >= m).length,
    },
    equipment: past ? [
      { slot: 'weapon', tier: map, affixes },
      ...(map >= e.armorFromMap ? [{ slot: 'armor' as const, tier: map, affixes: [], hearts: 1 }] : []),
    ] : [],
    talents: [],
  };
}

const dpsOf = (s: Stats): number => s.player.baseDps * (s.player.attackSpeed ?? 1) * DAGGER.dpsFactor;
const emptyStats = finalStats({ upgrades: { dash: 1 }, equipment: [], talents: [] });

/** Win chance a kit adds over the starting dagger and Dash. Not capped: the limits test checks the kits. */
export function kitBonus(kit: Kit): number {
  const s = finalStats(kit);
  const b = SIM.bonus;
  return b.heart * (s.player.hearts - emptyStats.player.hearts)
    + b.extraDash * Math.max(0, s.player.dash.charges - emptyStats.player.dash.charges)
    + b.dps * (dpsOf(s) / dpsOf(emptyStats) - 1);
}

const median = (list: number[]): number => {
  const s = [...list].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2;
};

/** Attempts until the first win, for one player's luck. */
function attempts(rng: Rng, rate: number, bonus: number): number {
  let n = 1;
  while (rng.next() >= Math.min(SIM.maxWin, SIM.firstWin + rate * (n - 1) + bonus) && n < 500) n++;
  return n;
}

/** Learning per attempt that makes the median player with `bonus` need `target` attempts. */
function learnRate(target: number, bonus: number): number {
  let low = 0;
  let high = 0.5;
  for (let i = 0; i < 25; i++) {
    const mid = (low + high) / 2;
    const rng = new Rng(SIM.seed);
    const got = median(Array.from({ length: 400 }, () => attempts(rng, mid, bonus)));
    if (got > target) low = mid;
    else high = mid;
  }
  return high;
}

/** One attempt as a run, paid the way the game pays. */
function play(rng: Rng, save: SaveData, map: number, full: boolean, won: boolean, seed: number): RunState {
  const stats = finalStats(save);
  const { hearts } = stats.player;
  const run = full
    ? newRun(seed, hearts, map, save.runs === 0, stats.goldGain)
    : gateRun(seed, hearts, map, stats.goldGain);
  if (full) {
    while (run.stage === 'arena') {
      if (!won && rng.next() > SIM.arenaClear) break;
      clearArena(run, hearts);
      const door = run.doors[0] === 'boss' ? 0 : rng.next() < SIM.goldDoors ? run.doors.indexOf('gold') : -1;
      takeDoor(run, door >= 0 ? door : Math.max(0, run.doors.findIndex((d) => d !== 'gold')));
    }
  }
  if (won) beatBoss(run, hearts);
  else die(run, run.stage === 'boss' ? rng.next() : 0);
  return run;
}

/** Buys until nothing is affordable. Returns how many levels. */
function shop(save: SaveData): number {
  let bought = 0;
  for (;;) {
    const open = UPGRADES.filter((u) => (save.upgrades[u.id] ?? 0) < u.max)
      .sort((a, b) => upgradeCost(a.id, save.upgrades[a.id] ?? 0) - upgradeCost(b.id, save.upgrades[b.id] ?? 0));
    const want = open.find((u) => (SIM.first as readonly string[]).includes(u.id)) ?? open[0];
    if (!want || !buy(save, want.id)) return bought;
    bought++;
  }
}

export interface PlayerResult {
  attempts: number[];
  emptyAttempts: number[];
  minutes: number;
  sessions: number;
  sessionsWithBuy: number;
  levels: number;
  spent: number;
  earned: number;
  xp: number;
}

function onePlayer(seed: number, rates: readonly number[]): PlayerResult {
  const rng = new Rng(seed);
  const luck = 1 + SIM.spread * (rng.next() * 2 - 1);
  const save = newSave();
  const out: PlayerResult = {
    attempts: [], emptyAttempts: [], minutes: 0, sessions: 0, sessionsWithBuy: 0, levels: 0, spent: 0, earned: 0, xp: 0,
  };
  let inSession = 0;
  let boughtInSession = 0;
  BOSS_TARGETS.forEach((boss, i) => {
    const map = i + 1;
    const rate = rates[i]! * luck;
    // The same luck for both, so the difference is the kit alone.
    const rolls = rng.int(1, 0x7fffffff);
    out.emptyAttempts.push(attempts(new Rng(rolls), rate, 0));
    const kitRng = new Rng(rolls);
    // Equipment is what the map expects (loot is not simulated); upgrades are what this player bought.
    save.equipment = [...expectedKit(map).equipment];
    for (let n = 1; n <= 500; n++) {
      const chance = Math.min(SIM.maxWin, SIM.firstWin + rate * (n - 1) + kitBonus(save));
      const won = kitRng.next() < chance;
      const full = n === 1 || rng.next() < SIM.fullRuns;
      const run = play(rng, save, map, full, won, rng.int(1, 0x7fffffff));
      const dps = dpsOf(finalStats(save));
      const fight = (boss.seconds * expectedDps(map)) / dps;
      out.minutes += (full ? (SIM.minutes.arenas * run.cleared) / ARENAS.length : 0)
        + SIM.minutes.between + (run.cleared === ARENAS.length || !full ? (won ? fight : fight * rng.next()) / 60 : 0);
      out.earned += run.gold;
      applyRun(save, run);
      const before = save.gold;
      boughtInSession += shop(save);
      out.spent += before - save.gold;
      if (++inSession === SIM.sessionAttempts) {
        out.sessions++;
        if (boughtInSession) out.sessionsWithBuy++;
        inSession = 0;
        boughtInSession = 0;
      }
      if (won) {
        out.attempts.push(n);
        break;
      }
    }
  });
  out.levels = Object.values(save.upgrades).reduce((a, b) => a + b, 0);
  out.xp = save.xp;
  return out;
}

/** A second opinion: hits arrive at a steady rate, so a shorter fight and more hearts mean more wins. */
export function exposureWin(hits: number, hearts: number): number {
  let term = Math.exp(-hits);
  let sum = 0;
  for (let k = 0; k < hearts; k++) {
    sum += term;
    term *= hits / (k + 1);
  }
  return sum;
}

export function simulate(players = SIM.players) {
  const rates = BOSS_TARGETS.map((b, i) => learnRate((b.attempts[0] + b.attempts[1]) / 2, kitBonus(expectedKit(i + 1))));
  const results = Array.from({ length: players }, (_, i) => onePlayer(SIM.seed + i * 7919, rates));
  return { rates, results };
}

/** At most 25 lines. */
export function summary(players = SIM.players): string[] {
  const { results } = simulate(players);
  const med = (pick: (r: PlayerResult) => number) => median(results.map(pick));
  const total = (pick: (r: PlayerResult) => number) => results.reduce((s, r) => s + pick(r), 0);
  const mark = (ok: boolean) => (ok ? 'OK  ' : 'MISS');
  const pct = (x: number) => `${Math.round(x * 100)}%`;
  const lines = [`SIM: ${players} players, seed ${SIM.seed}. Assumptions in src/data/sim.ts are not measured.`,
    'map  target  attempts  empty  kit+pts  expected/assumed DPS'];
  let kitOk = true;
  let attemptsOk = true;
  BOSS_TARGETS.forEach((b, i) => {
    const a = med((r) => r.attempts[i]!);
    const bonus = kitBonus(expectedKit(i + 1));
    if (bonus > 0.15) kitOk = false;
    if (a < b.attempts[0] || a > b.attempts[1]) attemptsOk = false;
    const dps = dpsOf(finalStats(expectedKit(i + 1))) / expectedDps(i + 1);
    lines.push(`${i + 1}    ${`${b.attempts[0]}-${b.attempts[1]}`.padEnd(8)}${String(a).padEnd(10)}`
      + `${String(med((r) => r.emptyAttempts[i]!)).padEnd(7)}${String(Math.round(bonus * 100)).padEnd(9)}${dps.toFixed(2)}`);
  });
  const hours = med((r) => r.minutes) / 60;
  const all = (r: PlayerResult) => r.attempts.reduce((s, n) => s + n, 0);
  const more = med((r) => r.emptyAttempts.reduce((s, n) => s + n, 0)) / med(all) - 1;
  const sessions = total((r) => r.sessionsWithBuy) / total((r) => r.sessions);
  const levels = UPGRADES.reduce((s, u) => s + u.max, 0);
  const cost = UPGRADES.reduce((s, u) => s
    + Array.from({ length: u.max }, (_, n) => upgradeCost(u.id, n)).reduce((x, y) => x + y, 0), 0);
  const bought = med((r) => r.levels) / levels;
  lines.push(
    `${mark(attemptsOk)} attempts per boss in range (${med(all)} total; learning fitted to the expected kit, players buy past it)`,
    `${mark(hours >= 8 && hours <= 12)} hours to the ending: ${hours.toFixed(1)} (target 8-12)`,
    `${mark(sessions >= 0.8)} sessions of ${SIM.sessionAttempts} attempts with a purchase: ${pct(sessions)} (target 80%+)`,
    `${mark(bought >= 0.4 && bought <= 0.6)} yard bought by the ending: ${pct(bought)} of levels, `
      + `${pct(med((r) => r.spent) / cost)} of ${cost} gold (target about half)`,
    `${mark(more <= 0.5)} empty kit needs ${pct(more)} more attempts (limit 50%)`,
    `${mark(kitOk)} expected kit adds at most 15 points in this model`,
    `     gold earned ${Math.round(med((r) => r.earned))}, XP ${Math.round(med((r) => r.xp))}`,
  );
  const last = BOSS_TARGETS.length;
  const kit = finalStats(expectedKit(last));
  // Hits a fight that the empty kit wins 30% of the time would deal.
  const hits = 4.8;
  const shorter = dpsOf(emptyStats) / dpsOf(kit);
  lines.push(`NOTE exposure cross-check, map ${last}: empty kit ${pct(exposureWin(hits, emptyStats.player.hearts))} wins, `
    + `expected kit ${pct(exposureWin(hits * shorter, kit.player.hearts))} (rule 2 allows +15 points)`);
  return lines;
}
