import { PatternRunner } from '../../core/runner';
import { ARENA } from '../../data/arena';
import type { PatternDef } from '../../data/pattern-types';
import { findPattern, PATTERNS } from '../../data/patterns';
import { PLAYER } from '../../data/player';
import { FONT } from '../assets';
import { Combat } from '../Combat';
import { Dummy } from '../Dummy';
import { StepScene } from './StepScene';

export interface PatternParams {
  id?: string;
  hard?: boolean;
  seed?: number;
}

const HINT = 'ESC MENU - H EASY/HARD - {burst} BURST - {dash} DASH';

/** Practice: one attack, over and over, thrown by a dummy that can be hit. */
export class PatternScene extends StepScene {
  private pattern!: PatternDef;
  private hard = false;
  private seed = 1;
  private dummy!: Dummy;

  constructor() {
    super('pattern');
  }

  create(params: PatternParams): void {
    this.pattern = findPattern(params.id ?? '') ?? PATTERNS[0]!;
    this.hard = !!params.hard && this.pattern.hard.length > 0;
    this.seed = params.seed ?? 1;
    this.manual = false;
    this.dummy = new Dummy(this);
    this.combat = new Combat(this, {
      room: ARENA, start: ARENA.playerStart, targets: [this.dummy], seed: this.seed,
      hint: HINT, retryDelay: ARENA.retryDelay, onRetry: () => this.begin(),
    });
    this.add.bitmapText(472, 10, FONT, `${this.pattern.id.toUpperCase()} - ${this.hard ? 'HARD' : 'EASY'}`)
      .setOrigin(1, 0).setDepth(95).setScrollFactor(0);
    const keyboard = this.input.keyboard!;
    keyboard.on('keydown-ESC', () => this.scene.start('practice'));
    keyboard.on('keydown-H', () => {
      this.scene.restart({ id: this.pattern.id, hard: !this.hard, seed: this.seed } satisfies PatternParams);
    });
    this.begin();
    this.tick(0);
  }

  private begin(): void {
    this.combat.field.runner = new PatternRunner(this.hard ? this.pattern.hard : this.pattern.easy, this.dummy, {
      seed: this.seed, bounds: ARENA, walkSpeed: PLAYER.moveSpeed, loop: true,
    });
  }

  protected tick(realDt: number): void {
    this.combat.tick(realDt);
  }

  override debugState() {
    return { pattern: this.pattern.id, hard: this.hard, ...this.combat.debugState(), dummyDamage: Math.round(this.dummy.damage) };
  }
}
