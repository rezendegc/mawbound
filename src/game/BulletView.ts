import type * as Phaser from 'phaser';
import type { BulletPool } from '../core/bullets';
import { bulletTexture } from './bullet-texture';
import { settings } from './settings';

/** Sprite sheet order, see scripts/sprites/bullets.mjs. */
const RADII = [3, 4, 6, 10];
const HALF = 12;
const HARMLESS_ALPHA = 0.35;

/** Draws every live bullet in one batch, reusing one bob per pool slot. */
export class BulletView {
  private readonly bobs: Phaser.GameObjects.Bob[];
  private readonly frames: Phaser.Textures.Frame[];
  private shown = 0;
  private readonly scene: Phaser.Scene;
  private readonly blitter: Phaser.GameObjects.Blitter;
  private revision = -1;

  constructor(scene: Phaser.Scene, capacity: number) {
    this.scene = scene;
    this.blitter = scene.add.blitter(0, 0, 'bullets').setDepth(40);
    this.bobs = Array.from({ length: capacity }, () => this.blitter.create(0, 0, 0, false));
    this.frames = [];
    this.repaint();
  }

  /** The colors and outline from the options. */
  private repaint(): void {
    this.revision = settings.revision;
    const key = bulletTexture(this.scene, settings.current.colors, settings.current.outline);
    this.blitter.setTexture(key);
    this.frames.length = 0;
    for (let i = 0; i < RADII.length * 2; i++) this.frames.push(this.scene.textures.getFrame(key, i)!);
  }

  /** `lag` is the time since the bullets last moved. */
  update(pool: BulletPool, lag: number): void {
    if (this.revision !== settings.revision) this.repaint();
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
