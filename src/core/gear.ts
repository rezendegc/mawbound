/** Item effects that need code while fighting. The numbers are in `data/items/`. */
import { RULES, type RuleId } from '../data/items';
import type { Field, FieldEvent } from './field';
import type { Focus } from './focus';
import type { Point } from './geometry';

interface Wearer extends Point {
  readonly hearts: number;
  readonly dash: { readonly active: boolean; hurry(seconds: number): void };
}

export interface TrailPart extends Point {
  left: number;
}

export class Gear {
  /** Where the dash trail still cuts. */
  readonly trail: TrailPart[] = [];
  private readonly rules: ReadonlySet<RuleId>;
  private readonly scale: Partial<Record<RuleId, number>>;
  private readonly field: Field;
  private readonly focus: Focus;
  private readonly baseGraze: number;
  private recoiled = false;
  private readonly cuts: Point[] = [];
  private readonly onCut = (x: number, y: number) => { this.cuts.push({ x, y }); };

  constructor(rules: ReadonlySet<RuleId>, field: Field, focus: Focus, scale: Partial<Record<RuleId, number>> = {}) {
    this.rules = rules;
    this.scale = scale;
    this.field = field;
    this.focus = focus;
    this.baseGraze = field.grazeRange;
  }

  private strength(rule: RuleId): number {
    return this.scale[rule] ?? 1;
  }

  reset(): void {
    this.trail.length = 0;
    this.recoiled = false;
  }

  /** Call after the player moved and before the field does. Returns where bullets were cut. */
  before(dt: number, p: Wearer): readonly Point[] {
    this.cuts.length = 0;
    this.field.grazeRange = this.baseGraze * (this.rules.has('lastStraw') && p.hearts === 1 ? 1 + (RULES.lastStraw - 1) * this.strength('lastStraw') : 1);
    if (!p.dash.active) this.recoiled = false;
    if (!this.rules.has('trail')) return this.cuts;
    const { gap, time, radius } = RULES.trail;
    const last = this.trail.at(-1);
    if (p.dash.active && (!last || Math.hypot(p.x - last.x, p.y - last.y) >= gap)) {
      this.trail.push({ x: p.x, y: p.y, left: time * this.strength('trail') });
    }
    for (const part of this.trail) {
      part.left -= dt;
      this.field.bullets.clearAround(part.x, part.y, radius, this.onCut);
    }
    while (this.trail[0] && this.trail[0].left <= 0) this.trail.shift();
    return this.cuts;
  }

  /** Call with what the field reported. */
  after(events: readonly FieldEvent[], p: Wearer): void {
    for (const e of events) {
      if (e.type === 'hurt' && this.rules.has('grudge')) this.focus.gain(RULES.grudge * this.strength('grudge'));
      if (e.type === 'graze' && p.dash.active && !this.recoiled && this.rules.has('recoil')) {
        this.recoiled = true;
        p.dash.hurry(RULES.recoil * this.strength('recoil'));
      }
    }
  }

  /** `cleared` bullets were wiped by a Burst. */
  burst(cleared: number): void {
    if (this.rules.has('refund') && cleared >= RULES.refund.bullets) this.focus.gain(RULES.refund.focus * this.strength('refund'));
  }
}
