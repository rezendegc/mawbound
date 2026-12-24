import type * as Phaser from 'phaser';
import { ARENA } from '../data/arena';
import { IMPACT } from '../data/impact';

/** Training dummy: never dies, slides when hit, then returns to its spot. */
export class Dummy {
  x: number = ARENA.dummy.x;
  y: number = ARENA.dummy.y;
  readonly radius = ARENA.dummy.radius;
  readonly sprite: Phaser.GameObjects.Sprite;
  hits = 0;
  damage = 0;
  private pushLeft = 0;
  private vx = 0;
  private vy = 0;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(this.x, this.y, 'dummy').setOrigin(0.5, 0.6);
  }

  take(damage: number, angle: number, knockback: number): void {
    this.hits++;
    this.damage += damage;
    this.pushLeft = IMPACT.knockbackTime;
    this.vx = (Math.cos(angle) * knockback) / IMPACT.knockbackTime;
    this.vy = (Math.sin(angle) * knockback) / IMPACT.knockbackTime;
  }

  update(dt: number): void {
    const push = Math.min(dt, this.pushLeft);
    this.pushLeft -= push;
    if (push > 0) {
      this.x += this.vx * push;
      this.y += this.vy * push;
    } else {
      const dx = ARENA.dummy.x - this.x;
      const dy = ARENA.dummy.y - this.y;
      const dist = Math.hypot(dx, dy);
      const part = dist > 0 ? Math.min(1, (ARENA.dummy.returnSpeed * dt) / dist) : 0;
      this.x += dx * part;
      this.y += dy * part;
    }
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y)).setDepth(10 + this.y / 1000);
  }
}
