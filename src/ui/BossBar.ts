import type * as Phaser from 'phaser';
import { clamp } from '../core/geometry';
import { PALETTE } from '../data/palette';
import { FONT } from '../game/assets';
import { TOUCH_BOSS_BAR } from '../data/touch';
import { touchMode } from '../game/touch/mode';

const BAR = touchMode ? TOUCH_BOSS_BAR : { x: 72, y: 262, width: 400, height: 5, nameY: 262 };

/** Boss name and health along the bottom, with a mark where each phase starts. */
export class BossBar {
  private readonly bar: Phaser.GameObjects.Graphics;
  private readonly marks: readonly number[];

  constructor(scene: Phaser.Scene, name: string, marks: readonly number[]) {
    scene.add.bitmapText(touchMode ? BAR.x + BAR.width / 2 : 8, BAR.nameY, FONT, name)
      .setOrigin(touchMode ? 0.5 : 0, 0).setTint(PALETTE.W).setDepth(95).setScrollFactor(0);
    this.bar = scene.add.graphics().setDepth(95).setScrollFactor(0);
    this.marks = marks;
  }

  /** `share` runs from 0 to 1. */
  update(share: number): void {
    const { x, y, width, height } = BAR;
    this.bar.clear().fillStyle(PALETTE.d).fillRect(x - 1, y - 1, width + 2, height + 2);
    this.bar.fillStyle(PALETTE.k).fillRect(x, y, width, height);
    this.bar.fillStyle(PALETTE.r).fillRect(x, y, Math.ceil(width * clamp(share, 0, 1)), height);
    this.bar.fillStyle(PALETTE.W);
    for (const m of this.marks) this.bar.fillRect(x + Math.round(width * m), y - 1, 1, height + 2);
  }
}
