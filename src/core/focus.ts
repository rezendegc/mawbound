import type { FocusDef } from '../data/types';

/** The Focus meter: filled by grazing and close hits, spent on Burst. */
export class Focus {
  value = 0;
  private readonly def: FocusDef;
  private clock = 0;
  /** Times of the latest paid grazes, as a ring; together they are worth one second's limit. */
  private readonly paid: number[];
  private next = 0;

  private readonly rate: number;
  /** How far above full it keeps. */
  reserve = 0;

  /** `rate` multiplies all Focus gained. */
  constructor(def: FocusDef, rate = 1) {
    this.def = def;
    this.rate = rate;
    this.paid = new Array<number>(Math.floor(def.grazePerSecond / def.graze)).fill(-Infinity);
  }

  get full(): boolean {
    return this.value >= this.def.max;
  }

  tick(dt: number): void {
    this.clock += dt;
  }

  gain(amount: number): void {
    this.value = Math.min(this.def.max + this.reserve, this.value + amount * this.rate);
  }

  /** Returns false if this second's graze limit is used up. */
  graze(): boolean {
    if (this.clock - this.paid[this.next]! < 1 - 1e-9) return false;
    this.paid[this.next] = this.clock;
    this.next = (this.next + 1) % this.paid.length;
    this.gain(this.def.graze);
    return true;
  }

  /** Call for each enemy hit, with its distance from the player. */
  hit(distance: number): void {
    if (distance < this.def.closeRange) this.gain(this.def.closeHit);
  }

  /** Returns false, spending nothing, if there is not enough. */
  spend(amount: number): boolean {
    if (this.value < amount) return false;
    this.value -= amount;
    return true;
  }
}
