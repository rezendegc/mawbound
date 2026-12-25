/** Draws what is worn from the wardrobe. Looks only; placeholder shapes. */
import type * as Phaser from 'phaser';
import { COSMETICS, lookOf, type CosmeticKind } from '../data/cosmetics';

export class Outfit {
  private readonly scene: Phaser.Scene;
  private readonly tints: Partial<Record<CosmeticKind, { tint: number; index: number }>> = {};
  private readonly cape: Phaser.GameObjects.Graphics;
  private readonly hat: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, wearing: Partial<Record<CosmeticKind, string>>) {
    this.scene = scene;
    for (const def of COSMETICS) if (wearing[def.kind] === def.id) this.tints[def.kind] = lookOf(def);
    this.cape = scene.add.graphics();
    this.hat = scene.add.graphics();
  }

  /** Call once per frame, after the sprite has its place. */
  draw(sprite: Phaser.GameObjects.Sprite, facingUp: boolean): void {
    const { x, y, depth } = sprite;
    const { cape, hat } = this.tints;
    this.cape.clear().setDepth(depth + (facingUp ? 0.0001 : -0.0001)).setAlpha(sprite.alpha);
    this.hat.clear().setDepth(depth + 0.0002).setAlpha(sprite.alpha);
    if (cape) this.cape.fillStyle(cape.tint).fillPoints([
      { x: x - 4, y: y - 3 }, { x: x + 4, y: y - 3 }, { x: x + 8, y: y + 9 }, { x: x - 8, y: y + 9 },
    ] as Phaser.Math.Vector2[], true);
    // The top of the hat differs from one to the next.
    if (hat) {
      this.hat.fillStyle(hat.tint).fillRect(x - 5, y - 13, 10, 2)
        .fillRect(x - 3 + (hat.index % 3) - 1, y - 16 - (hat.index % 2) * 2, 6 - (hat.index % 2) * 2, 3 + (hat.index % 2) * 2);
    }
  }

  /** One mark left behind during a dash. */
  trail(x: number, y: number): void {
    const trail = this.tints.trail;
    if (trail) this.fade(x, y + 4, trail.tint, 3);
  }

  /** Flecks where a hit landed. */
  hit(x: number, y: number): void {
    const hit = this.tints.hit;
    if (!hit) return;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + hit.index * 0.4;
      this.fade(x + Math.cos(a) * 8, y - 8 + Math.sin(a) * 8, hit.tint, 2);
    }
  }

  private fade(x: number, y: number, tint: number, size: number): void {
    const dot = this.scene.add.rectangle(Math.round(x), Math.round(y), size, size, tint).setDepth(56);
    this.scene.tweens.add({ targets: dot, alpha: 0, duration: 350, onComplete: () => dot.destroy() });
  }
}
