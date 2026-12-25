import type { AbilityId } from '../../data/abilities';
import { Rng } from '../rng';

/** What Vael can take during a fight. Never the dash: some attacks need it. */
const STEALABLE: readonly AbilityId[] = ['heavy', 'parry', 'spells', 'dawn'];

/** Locks one ability at a time, never the same one twice in a row. */
export class Theft {
  stolen: AbilityId | null = null;
  private left = 0;
  private readonly rng: Rng;

  constructor(seed: number) {
    this.rng = new Rng(seed);
  }

  update(dt: number, seconds: number): void {
    this.left -= dt;
    if (this.left > 0) return;
    this.left = seconds;
    this.stolen = this.rng.pick(STEALABLE.filter((id) => id !== this.stolen));
  }

  /** Gives it back. */
  drop(): void {
    this.stolen = null;
    this.left = 0;
  }
}
