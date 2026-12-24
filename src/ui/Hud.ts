import type * as Phaser from 'phaser';
import { PALETTE } from '../data/palette';
import { FONT } from '../game/assets';

/** Hearts, top left, plus the test arena's weapon name and control hints. */
export class Hud {
  private readonly hearts: Phaser.GameObjects.Image[];
  private readonly weapon: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene, maxHearts: number) {
    this.hearts = Array.from({ length: maxHearts }, (_, i) =>
      scene.add.image(8 + i * 11, 8, 'heart', 0).setOrigin(0).setDepth(95).setScrollFactor(0));
    this.weapon = scene.add.bitmapText(8, 20, FONT, '').setDepth(95).setScrollFactor(0);
    scene.add.bitmapText(8, 260, FONT, 'WASD MOVE - MOUSE AIM - CLICK ATTACK - SPACE DASH - E SWAP WEAPON')
      .setTint(PALETTE.d).setDepth(95).setScrollFactor(0);
  }

  update(hearts: number, weaponName: string): void {
    this.hearts.forEach((h, i) => h.setFrame(i < hearts ? 0 : 1));
    this.weapon.setText(weaponName);
  }
}
