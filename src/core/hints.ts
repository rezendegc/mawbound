import type { AbilityId } from '../data/abilities';
import { HINTS, HINT_TIME, type HintDef } from '../data/prologue';

/** What decides whether a control is useful right now. */
export interface HintWorld {
  /** Actions done at least once in this fight. */
  used: ReadonlySet<string>;
  /** Seconds since the fight began. */
  time: number;
  /** The boss is resting. */
  open: boolean;
  /** px to the closest danger. */
  near: number;
  focus: number;
  hearts: number;
  /** The ability Vael holds: not the time to teach it. */
  stolen: AbilityId | null;
}

const USEFUL: Record<string, (w: HintWorld) => boolean> = {
  move: () => true,
  dash: (w) => w.near < 26,
  burst: (w) => w.focus >= 100,
  attack: (w) => w.open || w.time > 6,
  dawn: (w) => w.hearts <= 2 || (w.open && w.time > 25),
  heavy: (w) => w.open && w.focus >= 25 && w.time > 10,
  parry: (w) => w.near < 40 && w.time > 12,
  spell: (w) => w.focus >= 40 && w.time > 16,
  swap: (w) => w.time > 20,
};

/** Shows each control hint once, the first time it would help. */
export class Hints {
  current: HintDef | null = null;
  private readonly over = new Set<string>();
  private left = 0;
  private rest = 0;

  update(dt: number, world: HintWorld): HintDef | null {
    for (const id of world.used) this.over.add(id);
    if (this.current) {
      this.left -= dt;
      if (this.left > 0 && !this.over.has(this.current.id)) return this.current;
      this.over.add(this.current.id);
      this.current = null;
      this.rest = HINT_TIME.rest;
    }
    this.rest -= dt;
    if (this.rest > 0) return null;
    this.current = HINTS.find((h) => !this.over.has(h.id) && !world.stolen?.startsWith(h.id) && USEFUL[h.id]!(world)) ?? null;
    this.left = HINT_TIME.show;
    return this.current;
  }
}
