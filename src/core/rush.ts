/** Postgame fights: every boss back to back, and the prologue again. Neither pays gold or touches the story. */
import { BOSSES } from '../data/bosses';
import { STYLE } from '../data/rewards';
import { award, creditFlawless } from './rewards';
import type { SaveData } from './save';

/** Hearts given back between two bosses of a rush. */
const BETWEEN = 1;

export interface Rush {
  /** Index in `BOSSES`. */
  index: number;
  hearts: number;
  /** Seconds of fighting so far. */
  time: number;
}

/** Both open once Vael has fallen. */
export const postgameOpen = (save: Pick<SaveData, 'beaten'>): boolean => save.beaten.includes(BOSSES.at(-1)!.id);

export const newRush = (hearts: number): Rush => ({ index: 0, hearts, time: 0 });

/** After a win: the next fight, or null when the rush is done, which pays and keeps the best time. */
export function advanceRush(save: SaveData, rush: Rush, hearts: number, maxHearts: number, time: number): Rush | null {
  const next = { index: rush.index + 1, hearts: Math.min(maxHearts, hearts + BETWEEN), time: rush.time + time };
  if (next.index < BOSSES.length) return next;
  save.feats.rush++;
  const seconds = Math.ceil(next.time);
  if (!save.feats.rushBest || seconds < save.feats.rushBest) save.feats.rushBest = seconds;
  save.style += STYLE.rush;
  award(save);
  return null;
}

/** One rush or rematch fight ended, won or lost. */
export function creditPostgame(save: SaveData, flawless: number, rematchWon: boolean): void {
  creditFlawless(save, flawless);
  if (rematchWon) save.feats.rematch++;
  award(save);
}
