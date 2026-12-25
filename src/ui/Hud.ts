import type * as Phaser from 'phaser';
import type { AbilitySlot } from '../core/abilities';
import { PALETTE } from '../data/palette';
import { FONT } from '../game/assets';

/** Abilities, in a row right of the Focus bar. */
const SLOTS = { x: 122, y: 18, gap: 12 };
const BAR = { x: 8, y: 18, width: 60, height: 5 };

/** Hearts and Focus, top left, plus the weapon name and control hints. */
export class Hud {
  private readonly hearts: Phaser.GameObjects.Image[];
  private readonly weapon: Phaser.GameObjects.BitmapText;
  private readonly focus: Phaser.GameObjects.Graphics;
  /** Hearts past this one are hidden. */
  limit = Infinity;
  private readonly scene: Phaser.Scene;
  private readonly slots = new Map<string, Phaser.GameObjects.BitmapText>();
  private readonly ready: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene, maxHearts: number, hint: string) {
    this.scene = scene;
    this.hearts = Array.from({ length: maxHearts }, (_, i) =>
      scene.add.image(8 + i * 11, 8, 'heart', 0).setOrigin(0).setDepth(95).setScrollFactor(0));
    this.weapon = scene.add.bitmapText(Math.max(60, 13 + maxHearts * 11), 9, FONT, '').setDepth(95).setScrollFactor(0);
    this.focus = scene.add.graphics().setDepth(95).setScrollFactor(0);
    this.ready = scene.add.bitmapText(BAR.x + BAR.width + 5, BAR.y, FONT, 'Q BURST')
      .setTint(PALETTE.c).setDepth(95).setScrollFactor(0).setVisible(false);
    scene.add.bitmapText(8, 262, FONT, hint).setTint(PALETTE.d).setDepth(95).setScrollFactor(0);
  }

  /** `focus` runs from 0 to 1. */
  update(hearts: number, weaponName: string, focus: number, burst: boolean, abilities: readonly AbilitySlot[]): void {
    this.hearts.forEach((h, i) => h.setFrame(i < hearts ? 0 : 1).setVisible(i < this.limit));
    this.weapon.setText(weaponName);
    const full = focus >= 1;
    this.focus.clear().fillStyle(PALETTE.d).fillRect(BAR.x, BAR.y, BAR.width, BAR.height);
    this.focus.fillStyle(PALETTE.k).fillRect(BAR.x + 1, BAR.y + 1, BAR.width - 2, BAR.height - 2);
    this.focus.fillStyle(full ? PALETTE.W : PALETTE.c)
      .fillRect(BAR.x + 1, BAR.y + 1, Math.round((BAR.width - 2) * focus), BAR.height - 2);
    this.ready.setVisible(burst);
    this.showSlots(abilities);
  }
  /** Each ability: its key and name, with a line that fills up under it. Bright when it can be used. */
  private showSlots(abilities: readonly AbilitySlot[]): void {
    for (const [id, label] of this.slots) label.setVisible(abilities.some((a) => a.id === id));
    let { x } = SLOTS;
    for (const a of abilities) {
      let label = this.slots.get(a.id);
      if (!label) {
        label = this.scene.add.bitmapText(0, SLOTS.y, FONT, '').setDepth(95).setScrollFactor(0);
        this.slots.set(a.id, label);
      }
      const color = a.active ? PALETTE.y : a.ready ? PALETTE.W : PALETTE.d;
      label.setText(`${a.key} ${a.name}`).setX(x).setTint(color);
      this.focus.fillStyle(color, a.active || a.ready ? 1 : 0.7)
        .fillRect(x, SLOTS.y + 7, Math.round(label.width * Math.max(0, Math.min(1, a.fill))), 1);
      x += label.width + SLOTS.gap;
    }
  }
}
