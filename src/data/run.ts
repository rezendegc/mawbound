/** The shape of a run: arenas, waves, door rewards and payouts. */
import type { EnemyId } from './enemies';

export type DoorType = 'gold' | 'heart' | 'material' | 'event' | 'helper';

export const RUN = {
  /** Gold for a full clear of map 1, and its growth per map. */
  clearGold: 100,
  goldGrowth: 1.4,
  arenaShare: 0.15,
  bossShare: 0.25,
  /** Starting at the boss gate: for a win, and for a loss with the boss almost dead. */
  gateWin: 0.4,
  gateLoss: 0.2,
  /** The very first run pays at least this: the price of Dash. */
  firstRunGold: 30,
  /** Share of materials kept on death. */
  deathMaterials: 0.5,
  doors: {
    gold: { enabled: true, label: 'GOLD', share: 0.1 },
    heart: { enabled: true, label: 'HEART', amount: 1 },
    material: { enabled: true, label: 'MATERIAL', amount: 2 },
    event: { enabled: false, label: 'EVENT' },
    /** Never drawn at random: offered while a helper is caged. */
    helper: { enabled: false, label: 'CAGED HELPER' },
  } satisfies Record<DoorType, { enabled: boolean; label: string; share?: number; amount?: number }>,
};

/** A checkpoint follows every this many arenas, except the last one: the boss gate does that job. */
export const CHECKPOINT_EVERY = 3;

export const WAVES = {
  /** Most enemies at once. */
  cap: 5,
  /** Seconds between waves. */
  gap: 1,
  /** Seconds an enemy shows where it will appear. */
  appear: 0.8,
  /** Enemies appear at least this far from the player. */
  spawnDistance: 90,
};

/** Each arena: enemies that appear alone first, then one mixed wave per budget. */
export const ARENAS: readonly { intro: readonly EnemyId[]; budgets: readonly number[] }[] = [
  { intro: ['sprout', 'boar'], budgets: [4] },
  { intro: ['mole'], budgets: [6, 7] },
  { intro: ['crow'], budgets: [7, 8] },
  { intro: [], budgets: [8, 9, 10] },
  { intro: [], budgets: [10, 11, 12] },
];
