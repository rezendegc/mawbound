import { PatternRunner } from '../../core/runner';
import { ARENA } from '../../data/arena';
import { PALETTE } from '../../data/palette';
import type { Step } from '../../data/pattern-types';
import { PLAYER } from '../../data/player';
import { SETPIECE_PRACTICE, type SetPiecePractice } from '../../data/setpieces';
import { FONT } from '../assets';
import { Combat } from '../Combat';
import { Dummy } from '../Dummy';
import { StepScene } from './StepScene';

export interface SetPieceParams {
  id?: string;
  seed?: number;
}

const HINT = 'ESC MENU - {pause} PAUSE - {burst} BURST - {dash} DASH';
const BAR = { x: 180, y: 20, width: 120, height: 4 };

/** Practice: a dummy boss that starts one set piece, rests, and starts it again. */
export class SetPieceScene extends StepScene {
  private entry!: SetPiecePractice;
  private seed = 1;
  private dummy!: Dummy;
  private health!: Phaser.GameObjects.Graphics;
  private stunned!: Phaser.GameObjects.BitmapText;

  constructor() {
    super('setpiece');
  }

  create(params: SetPieceParams): void {
    this.entry = SETPIECE_PRACTICE.find((p) => p.id === params.id) ?? SETPIECE_PRACTICE[0]!;
    this.seed = params.seed ?? 1;
    this.manual = false;
    this.dummy = new Dummy(this);
    this.combat = new Combat(this, {
      room: ARENA, start: ARENA.playerStart, targets: [this.dummy], boss: this.dummy, seed: this.seed,
      hint: HINT, retryDelay: ARENA.retryDelay, onRetry: () => this.begin(),
    });
    this.add.bitmapText(472, 10, FONT, `${this.entry.row} - ${this.entry.label}`).setOrigin(1, 0).setDepth(95).setScrollFactor(0);
    this.health = this.add.graphics().setDepth(95).setScrollFactor(0);
    this.stunned = this.add.bitmapText(0, 0, FONT, 'STUNNED').setOrigin(0.5).setTint(PALETTE.y).setDepth(60);
    this.input.keyboard!.on('keydown-ESC', () => this.scene.start('practice'));
    this.begin();
    this.tick(0);
  }

  private begin(): void {
    // Below full, so leeches have something to heal.
    this.dummy.vitals.health = this.dummy.vitals.max * 0.7;
    const steps: Step[] = [{ do: 'wait', time: 0.5 }, this.entry.step, { do: 'open', time: 2.5 }];
    this.combat.field.runner = new PatternRunner(steps, this.dummy, {
      seed: this.seed, bounds: ARENA, walkSpeed: PLAYER.moveSpeed, loop: true,
    });
  }

  protected tick(realDt: number): void {
    this.combat.tick(realDt);
    const { vitals } = this.dummy;
    const { x, y, width, height } = BAR;
    this.health.clear().fillStyle(PALETTE.k).fillRect(x - 1, y - 1, width + 2, height + 2);
    this.health.fillStyle(PALETTE.r).fillRect(x, y, Math.round((width * vitals.health) / vitals.max), height);
    this.stunned.setPosition(Math.round(this.dummy.x), Math.round(this.dummy.y) - 22).setVisible(vitals.stunned);
  }

  override debugState() {
    const { vitals } = this.dummy;
    return { id: this.entry.id, boss: Math.round(vitals.health), stunned: vitals.stunned, ...this.combat.debugState() };
  }
}
