import { expectedDps } from '../../core/stats';
import type { BossDef } from '../boss-types';
import { SCALING } from '../progression';
import { LANTERNMAW } from './lanternmaw';
import { METRONOME } from './metronome';
import { OLD_THRESHER } from './old-thresher';
import { THE_BELLOWS } from './the-bellows';
import { TWIN_GARDENERS } from './twin-gardeners';
import { VAEL_FINALE } from './vael';
import { YOUR_SHADOW } from './your-shadow';

export const BOSSES: readonly BossDef[] = [OLD_THRESHER, LANTERNMAW, THE_BELLOWS, TWIN_GARDENERS, METRONOME, YOUR_SHADOW, VAEL_FINALE];

export const findBoss = (id: number): BossDef | undefined => BOSSES.find((b) => b.id === id);

/** The same for every boss. Times in seconds, distances in px. */
export const BOSS = {
  /** Share of the time a typical player spends hitting the boss. */
  uptime: SCALING.uptime,
  /** The first meeting, and every retry. */
  intro: 2.2,
  retryIntro: 0.6,
  /** Between phases: nothing is thrown, and the boss can be hit. */
  change: 1.4,
  defeat: 2.4,
  /** From death to the defeat screen. */
  deathDelay: 0.6,
  heart: { drop: 40, reach: 12 },
  /** Share of the health a green twin can regain each time it turns green. */
  greenCap: 0.03,
};

export const bossHealth = (def: BossDef): number =>
  Math.round(expectedDps(def.id) * BOSS.uptime * def.seconds);
