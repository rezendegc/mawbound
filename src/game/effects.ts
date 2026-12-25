import * as Phaser from 'phaser';
import type { Rng } from '../core/rng';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { SETPIECE } from '../data/setpieces';
import { ASSISTS } from '../data/options';
import { settings } from './settings';
import { FONT } from './assets';
import { HEIGHT, WIDTH } from './config';

interface Timed {
  left: number;
  total: number;
  /** `t` runs from 0 to 1. */
  update(t: number): void;
  end(): void;
}

/** Hit stop, screen shake, flashes, damage numbers, dash ghosts. */
export class Effects {
  private readonly scene: Phaser.Scene;
  private readonly rng: Rng;
  private readonly timed: Timed[] = [];
  private readonly edge: Phaser.GameObjects.Graphics;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private stopLeft = 0;
  private shakeLeft = 0;
  private shakeSize = 0;
  private readonly camera = { x: 0, y: 0, toX: 0, toY: 0 };

  constructor(scene: Phaser.Scene, rng: Rng) {
    this.scene = scene;
    this.rng = rng;
    this.sparks = scene.add.particles(0, 0, 'spark', {
      emitting: false, lifespan: IMPACT.sparkTime * 1000, speed: IMPACT.sparkSpeed, alpha: { start: 1, end: 0 },
    }).setDepth(60);
    this.edge = scene.add.graphics().setDepth(100).setScrollFactor(0).setAlpha(0);
    for (let i = 0; i < 12; i++) {
      this.edge.lineStyle(1, PALETTE.r, 1 - i / 12).strokeRect(i + 0.5, i + 0.5, WIDTH - 1 - i * 2, HEIGHT - 1 - i * 2);
    }
  }

  /** Spends hit stop and returns how much of `dt` the game may simulate. */
  takeStop(dt: number): number {
    const used = Math.min(dt, this.stopLeft);
    this.stopLeft -= used;
    return dt - used;
  }

  /** Moves the camera smoothly to a scroll position; (0, 0) is its normal place. */
  look(x: number, y: number): void {
    this.camera.toX = x;
    this.camera.toY = y;
  }

  /** Runs on real time, so it keeps going during hit stop. */
  update(dt: number): void {
    this.shakeLeft = Math.max(0, this.shakeLeft - dt);
    const size = Math.round(Math.ceil(this.shakeSize * (this.shakeLeft / IMPACT.shakeTime)) * settings.current.shake / 100);
    const c = this.camera;
    const part = Math.min(1, dt * SETPIECE.cameraSpeed);
    c.x += (c.toX - c.x) * part;
    c.y += (c.toY - c.y) * part;
    this.scene.cameras.main.setScroll(
      Math.round(c.x) + (size && this.rng.int(-size, size)), Math.round(c.y) + (size && this.rng.int(-size, size)),
    );
    for (let i = this.timed.length - 1; i >= 0; i--) {
      const fx = this.timed[i]!;
      fx.left -= dt;
      if (fx.left > 0) {
        fx.update(1 - fx.left / fx.total);
      } else {
        fx.end();
        this.timed.splice(i, 1);
      }
    }
  }

  hit(target: Phaser.GameObjects.Sprite, x: number, y: number, damage: number): void {
    this.stop(IMPACT.hitStop);
    this.flash(target);
    this.number(x, y, damage, PALETTE.y);
  }

  /** A number that floats up. */
  number(x: number, y: number, amount: number, color: number): void {
    this.float(x + this.rng.int(-5, 5), y, String(Math.round(amount)), color);
  }

  /** Text that floats up and fades. */
  float(x: number, y: number, words: string, color: number, time = IMPACT.numberTime): void {
    const text = this.scene.add.bitmapText(x, y, FONT, words).setOrigin(0.5).setTint(color).setDepth(90);
    this.play(time, (t) => {
      text.y = Math.round(y - IMPACT.numberRise * (1 - (1 - t) ** 2));
      text.setAlpha(t < 0.6 ? 1 : (1 - t) / 0.4);
    }, () => text.destroy());
  }

  hurt(player: Phaser.GameObjects.Sprite): void {
    this.stop(IMPACT.hurtStop);
    this.shake(IMPACT.hurtShake);
    this.flash(player);
    const strength = this.flashStrength;
    this.play(IMPACT.hurtFlashTime, (t) => this.edge.setAlpha((1 - t) * strength), () => this.edge.setAlpha(0));
  }

  /** A bullet was grazed, or wiped away. */
  spark(x: number, y: number, count: number): void {
    this.sparks.emitParticleAt(x, y, count);
  }

  burst(x: number, y: number, radius: number): void {
    this.stop(IMPACT.burstStop);
    this.shake(IMPACT.bigShake);
    const ring = this.scene.add.graphics({ x, y }).setDepth(55);
    this.play(IMPACT.burstTime, (t) => {
      ring.clear().fillStyle(PALETTE.c, 0.35 * (1 - t) * this.flashStrength).fillCircle(0, 0, radius);
      ring.lineStyle(3, PALETTE.W, 1 - t).strokeCircle(0, 0, radius * (1 - (1 - t) ** 3));
    }, () => ring.destroy());
  }

  /** A Burst thrown one way. */
  cone(x: number, y: number, radius: number, angle: number, arc: number): void {
    this.stop(IMPACT.burstStop);
    this.shake(IMPACT.bigShake);
    const g = this.scene.add.graphics({ x, y }).setDepth(55);
    const half = (arc / 2) * (Math.PI / 180);
    this.play(IMPACT.burstTime, (t) => {
      g.clear().fillStyle(PALETTE.c, 0.5 * (1 - t) * this.flashStrength).slice(0, 0, radius, angle - half, angle + half).fillPath();
    }, () => g.destroy());
  }

  /** A name torn from one place to another. */
  fly(words: string, from: { x: number; y: number }, to: { x: number; y: number }): void {
    const start = { x: from.x, y: from.y };
    const text = this.scene.add.bitmapText(start.x, start.y, FONT, words).setOrigin(0.5).setTint(PALETTE.y).setDepth(96);
    this.play(IMPACT.flyTime, (t) => {
      const part = Math.max(0, (t - 0.3) / 0.7) ** 2;
      text.setPosition(Math.round(start.x + (to.x - start.x) * part), Math.round(start.y - 16 * Math.min(1, t / 0.3) + (to.y - start.y) * part));
      text.setAlpha(1 - part * 0.6);
    }, () => {
      this.spark(to.x, to.y, 5);
      text.destroy();
    });
  }

  /** A jagged line through these points. */
  bolt(points: readonly { x: number; y: number }[]): void {
    const line = this.scene.add.graphics().setDepth(55);
    points.slice(1).forEach((to, i) => {
      const from = points[i]!;
      const x = (from.x + to.x) / 2 + this.rng.int(-6, 6);
      const y = (from.y + to.y) / 2 + this.rng.int(-6, 6);
      line.lineStyle(2, PALETTE.c).lineBetween(from.x, from.y, x, y).lineBetween(x, y, to.x, to.y);
    });
    this.play(IMPACT.boltTime, (t) => line.setAlpha(1 - t), () => line.destroy());
  }

  ghost(sprite: Phaser.GameObjects.Sprite): void {
    const g = this.scene.add.image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name)
      .setOrigin(sprite.originX, sprite.originY).setFlipX(sprite.flipX).setDepth(sprite.depth - 1)
      .setTint(PALETTE.c).setTintMode(Phaser.TintModes.FILL).setAlpha(0.6);
    this.play(IMPACT.dashGhostTime, (t) => g.setAlpha(0.6 * (1 - t)), () => g.destroy());
  }

  private get flashStrength(): number {
    return settings.current.lessFlash ? ASSISTS.flash : 1;
  }

  private flash(sprite: Phaser.GameObjects.Sprite): void {
    // Reduced: no white silhouette.
    if (settings.current.lessFlash) return;
    sprite.setTint(PALETTE.W).setTintMode(Phaser.TintModes.FILL);
    this.play(IMPACT.flashTime, () => {}, () => sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
  }

  private stop(seconds: number): void {
    this.stopLeft = Math.max(this.stopLeft, seconds);
  }

  shake(size: number): void {
    this.shakeSize = this.shakeLeft > 0 ? Math.max(size, this.shakeSize) : size;
    this.shakeLeft = IMPACT.shakeTime;
  }

  private play(total: number, update: (t: number) => void, end: () => void): void {
    this.timed.push({ left: total, total, update, end });
  }
}
