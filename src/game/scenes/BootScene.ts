import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from '../config';

const SIZE = 12;

/** Placeholder scene: a square bouncing around the screen. */
export class BootScene extends Phaser.Scene {
  private square!: Phaser.GameObjects.Rectangle;
  private vx = 90;
  private vy = 60;

  constructor() {
    super('boot');
  }

  create(): void {
    this.square = this.add.rectangle(WIDTH / 2, HEIGHT / 2, SIZE, SIZE, 0xf2c14e);
  }

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs, 50) / 1000;
    const half = SIZE / 2;
    const s = this.square;
    s.x += this.vx * dt;
    s.y += this.vy * dt;
    if (s.x < half || s.x > WIDTH - half) {
      this.vx = -this.vx;
      s.x = Phaser.Math.Clamp(s.x, half, WIDTH - half);
    }
    if (s.y < half || s.y > HEIGHT - half) {
      this.vy = -this.vy;
      s.y = Phaser.Math.Clamp(s.y, half, HEIGHT - half);
    }
  }

  debugState() {
    return { square: { x: Math.round(this.square.x), y: Math.round(this.square.y) } };
  }
}
