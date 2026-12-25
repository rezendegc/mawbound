import type { FeedDef } from '../../data/boss-types';
import { makeArea, makeShape, type Area } from '../areas';
import type { Field } from '../field';
import type { Point } from '../geometry';

/** A boss that feeds on hits taken while it attacks. Once full, it answers with the player's own Burst. */
export class Hunger {
  /** 0 to 1. */
  charge = 0;
  private blast: Area | null = null;

  /** The Burst is on its way. */
  get bursting(): boolean {
    return !!this.blast && this.blast.age < this.blast.telegraph + this.blast.active;
  }

  /** `share` is the damage as a share of the boss's health. */
  feed(share: number, def: FeedDef): void {
    if (!this.bursting) this.charge = Math.min(1, this.charge + share / def.share);
  }

  /** Bursts as soon as nothing else marks the floor, holding the boss's pattern meanwhile. */
  update(at: Point, field: Field, def: FeedDef): void {
    if (this.charge < 1 || this.bursting || field.areas.length) return;
    this.charge = 0;
    this.blast = makeArea('burst', makeShape('circle', at.x, at.y, { r: def.radius }), def.telegraph, def.active);
    field.areas.push(this.blast);
    field.runner?.stun(def.telegraph + def.active);
  }

  drop(): void {
    this.charge = 0;
    this.blast = null;
  }
}
