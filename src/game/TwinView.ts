import type * as Phaser from 'phaser';
import type { BossFight } from '../core/bosses/fight';
import { PALETTE } from '../data/palette';
import type { Target } from './Combat';

/** Draws the second body of a boss, which can be hit too, and the green glow that says who not to hit. */
export class TwinView implements Target {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly fight: BossFight;
  private readonly glow: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, fight: BossFight, sheet: string) {
    this.fight = fight;
    this.sprite = scene.add.sprite(this.x, this.y, sheet, 0).setOrigin(0.5, 0.6);
    this.glow = scene.add.graphics().setDepth(9);
  }

  get resting(): boolean { return this.fight.open; }
  get x(): number { return this.fight.bodies[1]!.x; }
  get y(): number { return this.fight.bodies[1]!.y; }
  get radius(): number { return this.fight.radius; }

  take(damage: number): number | void {
    return this.fight.strike(1, damage) ?? undefined;
  }

  update(): void {}

  /** `first` is the other body, drawn already; `lift` is how far above the floor both are. */
  draw(first: Phaser.GameObjects.Sprite, frame: number, lift: number, shiver: number, time: number): void {
    const { fight, sprite, glow } = this;
    sprite.setPosition(Math.round(this.x) + shiver, Math.round(this.y - lift)).setDepth(10 + this.y / 1000)
      .setFrame(frame).setAlpha(first.alpha).setVisible(first.visible);
    glow.clear();
    [first, sprite].forEach((s, i) => {
      const { x, y } = fight.bodies[i]!;
      if (sprite.visible) glow.fillStyle(PALETTE.k, 0.45).fillEllipse(Math.round(x), Math.round(y) + 18, 34, 10);
      if (fight.green === i) s.setTint(PALETTE.e);
      else s.clearTint();
      if (fight.green === i) glow.lineStyle(2, PALETTE.e, 0.6 + 0.4 * Math.sin(time * 8)).strokeCircle(x, y, fight.radius + 9);
      // Blinks before it turns green, so nobody is halfway through a swing.
      else if (fight.greening === i && Math.floor(time * 10) % 2) glow.lineStyle(2, PALETTE.e).strokeCircle(x, y, fight.radius + 14);
    });
  }
}
