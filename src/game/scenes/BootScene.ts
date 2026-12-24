import * as Phaser from 'phaser';
import { loadSprites, registerSprites } from '../assets';

/** Loads everything, then opens the practice menu, or a run in a real build. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    loadSprites(this);
  }

  create(): void {
    registerSprites(this);
    this.scene.start(import.meta.env.DEV ? 'practice' : 'run');
  }
}
