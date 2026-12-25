/** Enemies of every map. A later map reskins a role by adding an entry here. Times in seconds, distances in px. */
import type {
  BlotDef, BlowerDef, BomberDef, CasterDef, ChargerDef, DiggerDef, EnemyDef, HealerDef, ShieldDef, ShooterDef, SnatcherDef, StomperDef, ThornbackDef, WatcherDef,
} from './enemy-types';

export type * from './enemy-types';

export const BOAR: ChargerDef = {
  id: 'boar', name: 'BOAR', role: 'charger', radius: 8, health: 140, cost: 2, limit: 2, push: 0.5,
  walkSpeed: 48, rest: 1, aim: 0.8, lock: 0.25, rushSpeed: 210, overshoot: 36, rushMax: 170, daze: 1.8, skid: 0.9,
};

export const SPROUT: ShooterDef = {
  id: 'sprout', name: 'SPROUT', role: 'shooter', radius: 7, health: 90, cost: 2, limit: 2, push: 0,
  delay: 1.2,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 0.7, spread: 50 },
    { do: 'fan', count: 3, spread: 50, speed: 75, repeat: 2, every: 0.6 },
    { do: 'wait', time: 0.6 },
    { do: 'open', time: 1.8 },
  ],
};

export const CROW: HealerDef = {
  id: 'crow', name: 'CROW HEALER', role: 'healer', radius: 7, health: 60, cost: 2, limit: 1, push: 1,
  speed: 42, heal: 12, keep: 80,
};

export const MOLE: DiggerDef = {
  id: 'mole', name: 'MOLE', role: 'digger', radius: 8, health: 110, cost: 3, limit: 1, push: 0.5,
  speed: 45, rest: 1.2, strikes: 3, every: 0.6, telegraph: 0.75, strikeRadius: 20, strikeTime: 0.35, surface: 2.2,
};

export const CRAB: StomperDef = {
  id: 'crab', name: 'CRAB', role: 'stomper', radius: 9, health: 130, cost: 3, limit: 1, push: 0.3,
  speed: 34, rest: 1.4, aim: 0.6, air: 0.45, jump: 110,
  wave: { telegraph: 0.6, speed: 70, width: 8, reach: 72 }, recover: 2,
};

export const LAMPFISH: ShooterDef = {
  id: 'lampfish', name: 'LAMPFISH', role: 'shooter', radius: 7, health: 90, cost: 2, limit: 2, push: 0.3,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'circle', time: 0.7 },
    { do: 'ring', count: 14, gap: 70, drift: 50, speed: 62, repeat: 2, every: 0.9 },
    { do: 'wait', time: 0.8 },
    { do: 'open', time: 2.2 },
  ],
};

export const NETTER: SnatcherDef = {
  id: 'netter', name: 'NETTER', role: 'snatcher', radius: 7, health: 80, cost: 3, limit: 1, push: 0.8,
  speed: 40, keep: 110, first: 2.5, every: 8,
};

export const SHELL: ShieldDef = {
  id: 'shell', name: 'SHELL GUARD', role: 'shield', radius: 9, health: 120, cost: 3, limit: 2, push: 0.2,
  speed: 30, turn: 80, cover: 75, reach: 30, telegraph: 0.7, strikeRadius: 18, recover: 1.6,
};

export const SLAG: BomberDef = {
  id: 'slag', name: 'SLAG', role: 'bomber', radius: 8, health: 70, cost: 2, limit: 2, push: 0.6,
  speed: 52, trigger: 32, fuse: 0.8, blast: 40, harm: 100,
};

export const TURRET: ShooterDef = {
  id: 'turret', name: 'TURRET', role: 'shooter', radius: 8, health: 120, cost: 3, limit: 1, push: 0,
  delay: 1.5,
  steps: [
    { do: 'sweep', turn: 180, time: 3.6, width: 8, telegraph: 1 },
    { do: 'open', time: 2.4 },
  ],
};

export const IMP: BlowerDef = {
  id: 'imp', name: 'BELLOWS IMP', role: 'blower', radius: 7, health: 80, cost: 3, limit: 1, push: 1,
  speed: 38, keep: 80, first: 1.5, every: 5, gust: { telegraph: 0.7, speed: 45, time: 1.6, reach: 130 },
};

export const SMELTER: CasterDef = {
  id: 'smelter', name: 'SMELTER', role: 'caster', radius: 9, health: 150, cost: 3, limit: 1, push: 0.2,
  rest: 2, cast: 2, hits: 3, count: 7, spot: 26, daze: 1.5,
};

export const PRISM: ShooterDef = {
  id: 'prism', name: 'PRISM', role: 'shooter', radius: 8, health: 100, cost: 2, limit: 2, push: 0,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 0.6, spread: 30 },
    { do: 'split', count: 1, spread: 0, after: 1, into: 10, intoSpeed: 80, speed: 80, radius: 10, repeat: 2, every: 1.3, color: 'orange' },
    { do: 'wait', time: 1.4 },
    { do: 'open', time: 1.8 },
  ],
};

export const THORNBACK: ThornbackDef = {
  id: 'thornback', name: 'THORNBACK', role: 'thornback', radius: 9, health: 150, cost: 3, limit: 1, push: 0.3,
  speed: 40, keep: 26, calm: 2.6, bristle: 0.6, guard: 2.2, spines: 4,
  answer: [
    { do: 'telegraph', shape: 'circle', time: 0.6 },
    { do: 'ring', count: 16, gap: 60, speed: 85 },
    { do: 'open', time: 1 },
  ],
};

export const GLASSBOAR: ChargerDef = {
  id: 'glassboar', name: 'GLASS BOAR', role: 'charger', radius: 8, health: 150, cost: 3, limit: 2, push: 0.4,
  walkSpeed: 50, rest: 1.2, aim: 0.95, lock: 0.35, rushSpeed: 220, overshoot: 0, rushMax: 520, daze: 1.8, skid: 1.2, bounces: 2,
};

export const WATCHER: WatcherDef = {
  id: 'watcher', name: 'WATCHER', role: 'watcher', radius: 8, health: 100, cost: 3, limit: 1, push: 0.6,
  speed: 36, keep: 80, first: 2, every: 6, gaze: { telegraph: 1, time: 1.1, reach: 140 },
};

/** A pendulum that swings an arm out and back, two beats at a time (120 bpm, as all the chapel enemies). */
export const PENDULUM: ShooterDef = {
  id: 'pendulum', name: 'PENDULUM', role: 'shooter', radius: 8, health: 130, cost: 3, limit: 1, push: 0,
  delay: 1.5,
  steps: [
    { do: 'sweep', turn: 110, time: 2, width: 8, telegraph: 1 },
    { do: 'sweep', turn: 110, time: 2, width: 8, telegraph: 1 },
    { do: 'open', time: 2 },
  ],
};

export const TICKER: ShooterDef = {
  id: 'ticker', name: 'TICKER', role: 'shooter', radius: 7, health: 100, cost: 2, limit: 2, push: 0.3,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 1, spread: 70 },
    { do: 'stopgo', count: 5, spread: 70, after: 0.5, hold: 0.5, then: 'aim', speed: 85, repeat: 2, every: 1, color: 'orange' },
    { do: 'wait', time: 1 },
    { do: 'open', time: 2 },
  ],
};

export const ACOLYTE: HealerDef = {
  id: 'acolyte', name: 'ACOLYTE', role: 'healer', radius: 7, health: 80, cost: 2, limit: 1, push: 1,
  speed: 44, heal: 14, keep: 80,
};

export const BELLRINGER: StomperDef = {
  id: 'bellringer', name: 'BELL RINGER', role: 'stomper', radius: 9, health: 150, cost: 3, limit: 1, push: 0.3,
  speed: 34, rest: 1, aim: 0.5, air: 0.5, jump: 110,
  wave: { telegraph: 0.5, speed: 80, width: 8, reach: 88 }, recover: 2,
};

export const BLOT: BlotDef = {
  id: 'blot', name: 'INK BLOT', role: 'blot', radius: 8, health: 120, cost: 3, limit: 1, push: 0.6,
  delay: 0.8, change: 1.5,
  steps: [
    { do: 'telegraph', shape: 'cone', time: 0.6, spread: 60 },
    { do: 'fan', count: 3, spread: 60, speed: 80, repeat: 2, every: 0.7 },
    { do: 'wait', time: 0.6 },
    { do: 'open', time: 1.8 },
  ],
};

export const PAGESTORM: ShooterDef = {
  id: 'pagestorm', name: 'PAGE STORM', role: 'shooter', radius: 7, health: 100, cost: 2, limit: 2, push: 0.4,
  delay: 1.5,
  steps: [
    { do: 'telegraph', shape: 'circle', time: 0.7 },
    { do: 'flower', count: 8, period: 4.2, speed: 80, repeat: 3, every: 0.9 },
    { do: 'wait', time: 1.6 },
    { do: 'open', time: 2 },
  ],
};

/** The whole room but one circle. Never two at once: their circles would not agree. */
export const CENSOR: ShooterDef = {
  id: 'censor', name: 'CENSOR', role: 'shooter', radius: 9, health: 140, cost: 3, limit: 1, push: 0.2,
  delay: 1.5,
  steps: [
    { do: 'safezone', radius: 36, telegraph: 1.8, repeat: 2, every: 2.4 },
    { do: 'open', time: 2.4 },
  ],
};

export const BINDER: SnatcherDef = {
  id: 'binder', name: 'BINDER', role: 'snatcher', radius: 8, health: 110, cost: 3, limit: 1, push: 0.6,
  speed: 44, keep: 110, first: 2.5, every: 7,
};

export const ENEMIES = { blot: BLOT, pagestorm: PAGESTORM, censor: CENSOR, binder: BINDER, pendulum: PENDULUM, ticker: TICKER, acolyte: ACOLYTE, bellringer: BELLRINGER, prism: PRISM, thornback: THORNBACK, glassboar: GLASSBOAR, watcher: WATCHER, slag: SLAG, turret: TURRET, imp: IMP, smelter: SMELTER, boar: BOAR, sprout: SPROUT, crow: CROW, mole: MOLE, crab: CRAB, lampfish: LAMPFISH, netter: NETTER, shell: SHELL } satisfies Record<string, EnemyDef>;
export type EnemyId = keyof typeof ENEMIES;
