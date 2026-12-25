import * as Phaser from 'phaser';
import { PALETTE } from '../../data/palette';
import { loadSprites, registerSprites } from '../assets';
import { HEIGHT, WIDTH } from '../config';

const BAR = { width: 160, height: 8 };

/** Loads everything, then opens the title screen. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    // From here the canvas shows the progress.
    document.getElementById('loading')?.remove();
    const x = (WIDTH - BAR.width) / 2;
    const y = (HEIGHT - BAR.height) / 2;
    const bar = this.add.graphics().lineStyle(1, PALETTE.d).strokeRect(x - 1.5, y - 1.5, BAR.width + 3, BAR.height + 3);
    this.load.on('progress', (done: number) => bar.fillStyle(PALETTE.y).fillRect(x, y, BAR.width * done, BAR.height));
    loadSprites(this);
  }

  create(): void {
    registerSprites(this);
    this.scene.start('title');
  }
}
