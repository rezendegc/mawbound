/** Sounds that follow what happens in a fight: hearts lost, and attacks about to come. */
import type { Area } from '../core/areas';
import type { Field } from '../core/field';
import type { Sfx } from './sfx';

export class CombatCues {
  private readonly sfx: Sfx;
  private readonly seen = new WeakSet<Area>();
  private readonly telegraphing = new WeakSet<object>();
  private hearts = 0;

  constructor(sfx: Sfx) {
    this.sfx = sfx;
  }

  update(field: Field, hearts: number): void {
    if (hearts < this.hearts) this.sfx.hurt();
    this.hearts = hearts;
    for (const a of field.areas) {
      if (this.seen.has(a)) continue;
      this.seen.add(a);
      if (!a.push && !a.pane) this.sfx.telegraph();
    }
    for (const runner of [...(field.runner ? [field.runner] : []), ...(field.actor?.runners ?? [])]) {
      for (const part of runner.parts) {
        if (part.step?.do !== 'telegraph') this.telegraphing.delete(part);
        else if (!this.telegraphing.has(part)) {
          this.telegraphing.add(part);
          this.sfx.telegraph();
        }
      }
    }
  }
}
