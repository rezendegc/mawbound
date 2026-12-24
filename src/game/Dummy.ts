import type * as Phaser from 'phaser';
import type { Point } from '../core/geometry';
import { Vitals } from '../core/vitals';
import { ARENA } from '../data/arena';
import { IMPACT } from '../data/impact';

/** Training dummy: never dies, slides when hit, then returns to its spot. */
export class Dummy {
  x: number;
  y: number;
  readonly radius = ARENA.dummy.radius;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly vitals = new Vitals(ARENA.dummy.health);
  hits = 0;
  damage = 0;
  private pushLeft = 0;
  private vx = 0;
  private vy = 0;

  private readonly home: Point;

  constructor(scene: Phaser.Scene, home: Point = ARENA.dummy) {
    this.home = home;
    this.x = home.x;
    this.y = home.y;
    this.sprite = scene.add.sprite(this.x, this.y, 'dummy').setOrigin(0.5, 0.6);
  }

  take(damage: number, angle: number, knockback: number): void {
    this.hits++;
    this.damage += damage;
    this.vitals.take(damage);
    this.pushLeft = IMPACT.knockbackTime;
    this.vx = (Math.cos(angle) * knockback) / IMPACT.knockbackTime;
    this.vy = (Math.sin(angle) * knockback) / IMPACT.knockbackTime;
  }

  update(dt: number): void {
    this.vitals.tick(dt);
    const push = Math.min(dt, this.pushLeft);
    this.pushLeft -= push;
    if (push > 0) {
      this.x += this.vx * push;
      this.y += this.vy * push;
    } else {
      const dx = this.home.x - this.x;
      const dy = this.home.y - this.y;
      const dist = Math.hypot(dx, dy);
      const part = dist > 0 ? Math.min(1, (ARENA.dummy.returnSpeed * dt) / dist) : 0;
      this.x += dx * part;
      this.y += dy * part;
    }
    this.sprite.setPosition(Math.round(this.x), Math.round(this.y)).setDepth(10 + this.y / 1000);
  }
}
