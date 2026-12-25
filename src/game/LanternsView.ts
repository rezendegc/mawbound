import type * as Phaser from 'phaser';
import type { Lanterns } from '../core/bosses/lanterns';
import { PALETTE } from '../data/palette';
import type { Target } from './Combat';

const RADIUS = 8;

/** Draws a boss's lanterns and offers the lit ones as targets. */
export class LanternsView {
  readonly targets: Target[] = [];
  private readonly scene: Phaser.Scene;
  private readonly glow: Phaser.GameObjects.Graphics;
  /** One per lamp for as long as it exists: a swing remembers what it has already hit. */
  private readonly all: Target[] = [];
  private shown: Lanterns | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.glow = scene.add.graphics().setDepth(2.4);
  }

  update(lanterns: Lanterns | null): void {
    if (lanterns !== this.shown) this.build(lanterns);
    this.targets.length = 0;
    this.glow.clear();
    lanterns?.lamps.forEach((lamp, i) => {
      const { sprite } = this.all[i]!;
      const lit = lanterns.lit(lamp);
      sprite.setAlpha(lit ? 1 : 0.3);
      if (!lit) return;
      this.glow.fillStyle(PALETTE.y, 0.2).fillCircle(lamp.x, lamp.y, 15);
      this.glow.fillStyle(PALETTE.k).fillRect(lamp.x - 8, lamp.y - 13, 16, 3);
      this.glow.fillStyle(PALETTE.r).fillRect(lamp.x - 8, lamp.y - 13, 16 * (lamp.health / lanterns.def.health), 3);
      this.targets.push(this.all[i]!);
    });
  }

  private build(lanterns: Lanterns | null): void {
    this.shown = lanterns;
    for (const t of this.all) t.sprite.destroy();
    this.all.length = 0;
    for (const lamp of lanterns?.lamps ?? []) {
      const sprite = this.scene.add.sprite(lamp.x, lamp.y, 'lantern').setDepth(10);
      this.all.push({
        x: lamp.x, y: lamp.y, radius: RADIUS, sprite,
        take: (damage) => lanterns!.take(lamp, damage),
        update: () => {},
      });
    }
  }
}
