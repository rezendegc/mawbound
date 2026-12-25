import { CREDITS, ENDING, type CreditsPage } from '../data/ending';
import { LAST_MAP } from '../data/town';
import type { SaveData } from './save';
import { townReturning, type TownLook } from './town';

/** Vael has fallen, and the ending has not been seen to its end. */
export const endingDue = (save: SaveData): boolean => save.beaten.includes(LAST_MAP) && !save.seen.includes('ending');

/** Where a save goes on: closing the game during the ending does not lose it. */
export const homeScene = (save: SaveData): 'title' | 'ending' | 'town' =>
  (!save.prologue ? 'title' : endingDue(save) ? 'ending' : 'town');

export function finishEnding(save: SaveData): void {
  if (!save.seen.includes('ending')) save.seen.push('ending');
}

/** The credits of one save. Pages turn by themselves, or sooner with a press. */
export class Credits {
  readonly pages: readonly CreditsPage[];
  /** Index in `pages`. */
  at = 0;
  done = false;
  private age = 0;

  constructor(save: SaveData) {
    const own = [
      `RUNS: ${save.runs}`,
      save.helpers.length ? `HELPERS HIRED: ${save.helpers.length}. HELPERS LOST: 0` : 'HELPERS HIRED: NONE. NOTED',
      ...(save.firstDawn ? ['FIRST DAWN, AND THE SECOND ONE TOO'] : []),
    ];
    this.pages = CREDITS.map((p) => (p.title === 'YOU' ? { ...p, lines: own } : p));
  }

  get page(): CreditsPage {
    return this.pages[this.at]!;
  }

  /** The town as it stands on this page. */
  get town(): TownLook {
    const back = new Set<string>(this.pages.slice(0, this.at + 1).flatMap((p) => p.returns ?? []));
    const all = this.pages.reduce((n, p) => n + (p.returns?.length ?? 0), 0);
    return townReturning(back, back.size / all);
  }

  /** Returns true if the page turned. */
  update(dt: number): boolean {
    if (this.done) return false;
    this.age += dt;
    if (this.age < ENDING.page) return false;
    this.turn();
    return !this.done;
  }

  press(): void {
    if (this.age >= ENDING.arm) this.turn();
  }

  skip(): void {
    this.done = true;
  }

  private turn(): void {
    this.age = 0;
    if (this.at < this.pages.length - 1) this.at++;
    else this.done = true;
  }
}
