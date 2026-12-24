import type * as Phaser from 'phaser';
import type { BulletPool } from '../core/bullets';

/** Sprite sheet order, see scripts/sprites/bullets.mjs. */
const RADII = [3, 4, 6, 10];
const HALF = 12;
const HARMLESS_ALPHA = 0.35;

/** Draws every live bullet in one batch, reusing one bob per pool slot. */
export class BulletView {
  private readonly bobs: Phaser.GameObjects.Bob[];
  private readonly frames: Phaser.Textures.Frame[];
  private shown = 0;

  constructor(scene: Phaser.Scene, capacity: number) {
    const blitter = scene.add.blitter(0, 0, 'bullets').setDepth(40);
    this.bobs = Array.from({ length: capacity }, () => blitter.create(0, 0, 0, false));
    this.frames = RADII.flatMap((_, i) => [i * 2, i * 2 + 1]).map((f) => scene.textures.getFrame('bullets', f)!);
  }

  /** `lag` is the time since the bullets last moved. */
  update(pool: BulletPool, lag: number): void {
    for (let i = 0; i < pool.count; i++) {
      const bob = this.bobs[i]!;
      const frame = this.frames[RADII.indexOf(pool.radius[i]!) * 2 + pool.color[i]!]!;
      bob.reset(
        Math.round(pool.x[i]! + pool.vx[i]! * lag) - HALF, Math.round(pool.y[i]! + pool.vy[i]! * lag) - HALF, frame,
      );
      bob.alpha = pool.armed[i] ? 1 : HARMLESS_ALPHA;
    }
    for (let i = pool.count; i < this.shown; i++) this.bobs[i]!.visible = false;
    this.shown = pool.count;
  }
}
