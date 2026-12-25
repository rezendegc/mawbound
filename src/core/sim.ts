/** The economy simulator: players who learn, earn and buy. See "Targets" in progression.md. */
import { AFFIX_MAX, SLOTS, type Item } from '../data/equipment';
import { BOSS_TARGETS } from '../data/progression';
import { FORGE } from '../data/forge';
import { RESOURCES, SITES, type Resources } from '../data/helpers';
import { ARENA_COUNT } from '../data/run';
import { SIM } from '../data/sim';
import { UPGRADES } from '../data/upgrades';
import { DAGGER } from '../data/weapons';
import { applyRun, buy, outfit, upgradeCost } from './economy';
import { assign, candidate, hire, hirePrice, passShift, placeOpen } from './helpers';
import { forge } from './forge';
import { Rng } from './rng';
import { beatBoss, clearArena, die, gateRun, newRun, takeDoor, type RunState } from './run';
import { newSave, type SaveData } from './save';
import { bossStats, expectedDps, finalStats, type Kit, type Stats } from './stats';

/** The kit a map's boss expects: the starting dagger and Dash, plus what a player should have by then. */
export function expectedKit(map: number): Kit {
  const e = SIM.expectedKit;
  const past = map - 1;
  return {
    upgrades: { dash: 1, might: Math.round(e.might * past), haste: Math.round(e.haste * past),
      vitality: map >= e.heartFromMap ? 1 : 0 },
    equipment: map >= e.affixFromMap
      ? [{ slot: 'weapon', tier: map, affixes: [{ stat: 'damage', value: AFFIX_MAX.damage }] }] : [],
    talents: [],
  };
}

const EMPTY: Kit = { upgrades: { dash: 1 }, equipment: [], talents: [] };
const dpsOf = (s: Stats): number => s.player.baseDps * (s.player.attackSpeed ?? 1) * (1 + s.talentDps) * DAGGER.dpsFactor;

/** Chance of taking fewer hits than there are hearts, when `hits` are expected and arrive at a steady rate. */
export function exposureWin(hits: number, hearts: number): number {
  let term = Math.exp(-hits);
  let sum = 0;
  for (let k = 0; k < hearts; k++) {
    sum += term;
    term *= hits / (k + 1);
  }
  return sum;
}

/** What a kit does to a boss fight: more damage makes it shorter, so fewer hits arrive. */
const winWith = (kit: Kit): ((hits: number) => number) => {
  const s = bossStats(kit);
  const speed = dpsOf(s) / dpsOf(bossStats(EMPTY));
  return (hits) => exposureWin(hits / speed, s.player.hearts);
};

/** The most win chance a kit adds over the starting dagger and Dash, for the player it helps most. */
export function kitGain(kit: Kit): number {
  const kitted = winWith(kit);
  const empty = winWith(EMPTY);
  let most = 0;
  for (let hits = 0.1; hits <= 12; hits += 0.05) most = Math.max(most, kitted(hits) - empty(hits));
  return most;
}

const median = (list: number[]): number => {
  const s = [...list].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1]! + s[s.length >> 1]!) / 2;
};

/** Hits expected on the first attempt at a map's boss, for a player with the kit that map expects. */
function firstHits(map: number): number {
  const target = targetOf(BOSS_TARGETS[map - 1]!);
  const win = winWith(expectedKit(map));
  const chance = Math.min(SIM.firstWinMax, SIM.firstWin / target);
  let hits = 0;
  while (win(hits) > chance) hits += 0.01;
  return hits;
}

/** Win chance by expected hits. Every attempt teaches: the hits shrink by `rate` each time. */
const winChance = (win: (hits: number) => number, first: number, rate: number, n: number): number =>
  Math.min(SIM.maxWin, win(first * Math.exp(-rate * (n - 1))));

/** Attempts until the first win, for one player's luck. */
function attempts(rng: Rng, first: number, rate: number, kit: Kit): number {
  const win = winWith(kit);
  let n = 1;
  while (rng.next() >= winChance(win, first, rate, n) && n < 500) n++;
  return n;
}

const targetOf = (boss: (typeof BOSS_TARGETS)[number]): number => (boss.attempts[0] + boss.attempts[1]) / 2;

/** Learning per attempt that makes the median player with the expected kit need `target` attempts. */
function learnRate(map: number): number {
  const target = targetOf(BOSS_TARGETS[map - 1]!);
  const kit = expectedKit(map);
  const first = firstHits(map);
  let low = 0;
  let high = 0.5;
  for (let i = 0; i < 25; i++) {
    const mid = (low + high) / 2;
    const rng = new Rng(SIM.seed);
    const got = median(Array.from({ length: 400 }, () => attempts(rng, first, mid, kit)));
    if (got > target) low = mid;
    else high = mid;
  }
  return high;
}

/** One attempt as a run, paid the way the game pays. */
function play(rng: Rng, save: SaveData, map: number, full: boolean, won: boolean, seed: number): RunState {
  const stats = finalStats(save);
  const { hearts } = stats.player;
  const run = outfit(save, full
    ? newRun(seed, hearts, map, save.runs === 0, stats.goldGain)
    : gateRun(seed, hearts, map, stats.goldGain));
  if (full) {
    while (run.stage === 'arena') {
      if (!won && rng.next() > SIM.arenaClear) break;
      clearArena(run, hearts);
      const door = run.doors[0] === 'boss' ? 0 : rng.next() < SIM.goldDoors ? run.doors.indexOf('gold') : -1;
      // A caged helper is always worth the door.
      const rescue = run.doors.indexOf('helper');
      takeDoor(run, rescue >= 0 ? rescue : door >= 0 ? door : Math.max(0, run.doors.findIndex((d) => d !== 'gold')));
    }
  }
  if (won) beatBoss(run, hearts);
  else die(run, run.stage === 'boss' ? rng.next() : 0);
  return run;
}

/** Each to their own trade where it can be worked, else wherever there is room. */
function sendOut(save: SaveData): void {
  for (const h of save.helpers) {
    if (h.caged) continue;
    const open = SITES.filter((s) => placeOpen(save, s.id)).sort((a, b) => Number(b.job === h.job) - Number(a.job === h.job));
    open.some((s) => assign(save, h.id, s.id));
  }
}

/** Materials the forge can take at this tier: levels bought across one item per slot, cheapest first. */
export function forgeLevels(resources: Resources, tier: number): number {
  const save = newSave();
  save.beaten = [1, 2, 3];
  save.resources = { ...resources };
  const items: Item[] = SLOTS.map((slot) => ({ slot, tier, affixes: [] }));
  let levels = 0;
  while ([...items].sort((a, b) => (a.level ?? 0) - (b.level ?? 0)).some((i) => forge(save, i))) levels++;
  return levels;
}

/** Buys until nothing is affordable. Returns how many levels. */
function shop(save: SaveData): number {
  let bought = 0;
  for (;;) {
    const open = UPGRADES.filter((u) => (save.upgrades[u.id] ?? 0) < u.max)
      .sort((a, b) => upgradeCost(a.id, save.upgrades[a.id] ?? 0) - upgradeCost(b.id, save.upgrades[b.id] ?? 0));
    const want = open.find((u) => (SIM.first as readonly string[]).includes(u.id)) ?? open[0];
    // A helper is hired when cheaper than the next upgrade.
    if (candidate(save) && (!want || hirePrice(save) < upgradeCost(want.id, save.upgrades[want.id] ?? 0)) && hire(save)) {
      sendOut(save);
      bought++;
      continue;
    }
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
  helpers: number;
  rescues: number;
  fromDoors: number;
  resources: Resources;
}

function onePlayer(seed: number, rates: readonly number[]): PlayerResult {
  const rng = new Rng(seed);
  const luck = 1 + SIM.spread * (rng.next() * 2 - 1);
  const save = newSave();
  save.helperSeed = seed;
  const out: PlayerResult = {
    attempts: [], emptyAttempts: [], minutes: 0, sessions: 0, sessionsWithBuy: 0, levels: 0, spent: 0, earned: 0, xp: 0,
    helpers: 0, rescues: 0, fromDoors: 0, resources: save.resources,
  };
  let inSession = 0;
  let boughtInSession = 0;
  BOSS_TARGETS.forEach((boss, i) => {
    const map = i + 1;
    const first = firstHits(map);
    const rate = rates[i]! * luck;
    // The same luck for both, so the difference is the kit alone.
    const rolls = rng.int(1, 0x7fffffff);
    out.emptyAttempts.push(attempts(new Rng(rolls), first, rate, EMPTY));
    const kitRng = new Rng(rolls);
    // Equipment is what the map expects (loot is not simulated); upgrades are what this player bought.
    save.equipment = [...expectedKit(map).equipment];
    for (let n = 1; n <= 500; n++) {
      const won = kitRng.next() < winChance(winWith(save), first, rate, n);
      const full = n === 1 || rng.next() < SIM.fullRuns;
      const run = play(rng, save, map, full, won, rng.int(1, 0x7fffffff));
      const dps = dpsOf(finalStats(save));
      const fight = (boss.seconds * expectedDps(map)) / dps;
      out.minutes += (full ? (SIM.minutes.arenas * run.cleared) / ARENA_COUNT : 0)
        + SIM.minutes.between + (run.cleared === ARENA_COUNT || !full ? (won ? fight : fight * rng.next()) / 60 : 0);
      out.earned += run.gold;
      out.rescues += run.freed;
      out.fromDoors += run.materials;
      applyRun(save, run);
      sendOut(save);
      const before = save.gold;
      boughtInSession += shop(save);
      out.spent += before - save.gold;
      if (++inSession === SIM.sessionAttempts) {
        out.sessions++;
        if (boughtInSession) out.sessionsWithBuy++;
        for (let k = 0; k < SIM.awayShifts; k++) passShift(save, true);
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
  out.helpers = save.helpers.length;
  return out;
}

export function simulate(players = SIM.players) {
  const rates = BOSS_TARGETS.map((_, i) => learnRate(i + 1));
  const results = Array.from({ length: players }, (_, i) => onePlayer(SIM.seed + i * 7919, rates));
  return { rates, results };
}

const materialsOf = (r: PlayerResult): number => RESOURCES.reduce((s, id) => s + r.resources[id], 0);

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
    const bonus = kitGain(expectedKit(i + 1));
    if (bonus > 0.33 || (i >= 3 && bonus < 0.2)) kitOk = false;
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
  const paid = med((r) => r.spent) / cost;
  lines.push(
    `${mark(attemptsOk)} attempts per boss in range (${med(all)} total)`,
    `${mark(hours >= 8 && hours <= 12)} hours to the ending: ${hours.toFixed(1)} (target 8-12)`,
    `${mark(sessions >= 0.8)} sessions of ${SIM.sessionAttempts} attempts with a purchase: ${pct(sessions)} (target 80%+)`,
    `${mark(paid >= 0.4 && paid <= 0.6)} yard bought by the ending: ${pct(bought)} of levels, `
      + `${pct(paid)} of its ${cost} gold (target about half the gold)`,
    `${mark(more <= 1)} empty kit needs ${pct(more)} more attempts (limit 100%)`,
    `${mark(kitOk)} expected kit adds 20-33 points of win chance from map 4 on`,
    `     gold earned ${Math.round(med((r) => r.earned))}, XP ${Math.round(med((r) => r.xp))}`,
    `     helpers hired ${med((r) => r.helpers)}, rescued ${med((r) => r.rescues)} times`,
    `     materials: ${RESOURCES.map((id) => `${id} ${Math.round(med((r) => r.resources[id]))}`).join(', ')}`,
    `     doors gave ${Math.round(med((r) => r.fromDoors))} of ${Math.round(med(materialsOf))}, the rest came from helpers`,
    `     forge levels that buys (of ${SLOTS.length * FORGE.max}): ${med((r) => forgeLevels(r.resources, 1))} on map 1 items, `
      + `${med((r) => forgeLevels(r.resources, 6))} on map 6 items`,
  );
  lines.push('NOTE not modelled: dash recovery, extra dash, move speed and Focus also help. Judge them by playing.');
  return lines;
}
