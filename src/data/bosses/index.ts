import type { BossDef } from '../boss-types';
import { PLAYER } from '../player';
import { DAGGER } from '../weapons';
import { OLD_THRESHER } from './old-thresher';

export const BOSSES: readonly BossDef[] = [OLD_THRESHER];

export const findBoss = (id: number): BossDef | undefined => BOSSES.find((b) => b.id === id);

/** The same for every boss. Times in seconds, distances in px. */
export const BOSS = {
  /** Share of the time a typical player spends hitting the boss. */
  uptime: 0.5,
  /** Growth of the expected damage per map. */
  growth: 1.18,
  /** The first meeting, and every retry. */
  intro: 2.2,
  retryIntro: 0.6,
  /** Between phases: nothing is thrown, and the boss can be hit. */
  change: 1.4,
  defeat: 2.4,
  /** From death to the defeat screen. */
  deathDelay: 0.6,
  heart: { drop: 40, reach: 12 },
};

/** The expected damage of map 1 is the starting dagger's. */
export const bossHealth = (def: BossDef): number =>
  Math.round(PLAYER.baseDps * DAGGER.dpsFactor * BOSS.growth ** (def.id - 1) * BOSS.uptime * def.seconds);
