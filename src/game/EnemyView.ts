import type * as Phaser from 'phaser';
import { Bomber } from '../core/enemies/bomber';
import { Caster } from '../core/enemies/caster';
import { Digger } from '../core/enemies/digger';
import type { Enemy } from '../core/enemies/enemy';
import { Healer } from '../core/enemies/healer';
import { Shield } from '../core/enemies/shield';
import { Stomper } from '../core/enemies/stomper';
import { Thornback } from '../core/enemies/thornback';
import { PALETTE } from '../data/palette';
import type { Target } from './Combat';

interface Shown {
  sprite: Phaser.GameObjects.Sprite;
  target: Target;
}

/** Over a blot in another enemy's shape. */
const INK = 0x6f7fc0;

/** Draws the enemies of an encounter, and offers the ones that can be hit as targets. */
export class EnemyView {
  private readonly scene: Phaser.Scene;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly shown = new Map<Enemy, Shown>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.floor = scene.add.graphics().setDepth(1);
    // Above the walls (35), or the bar of an enemy at the top edge is hidden.
    this.over = scene.add.graphics().setDepth(36);
  }

  /** Redraws everything and refills `targets` in place. */
  update(enemies: readonly Enemy[], targets: Target[]): void {
    this.floor.clear();
    this.over.clear();
    targets.length = 0;
    for (const [enemy, s] of this.shown) {
      if (enemies.includes(enemy)) continue;
      s.sprite.destroy();
      this.shown.delete(enemy);
    }
    for (const e of enemies) {
      const s = this.shown.get(e) ?? this.add(e);
      const under = e instanceof Digger && e.state !== 'up';
      const leap = e instanceof Stomper ? e.leap : null;
      const lift = leap === null ? 0 : Math.sin(Math.PI * leap) * 40;
      s.sprite.setPosition(Math.round(e.x), Math.round(e.y - lift)).setDepth(10 + e.y / 1000)
        .setVisible(e.appearing <= 0 && !under);
      if (e.appearing > 0) {
        this.floor.lineStyle(1, PALETTE.d).strokeCircle(e.x, e.y, e.radius + 2);
        continue;
      }
      if (under) this.floor.fillStyle(PALETTE.n).fillEllipse(e.x, e.y + 2, 16, 8);
      this.drawWarning(e);
      if (leap !== null) this.floor.fillStyle(PALETTE.k, 0.6).fillEllipse(e.x, e.y + 4, 16, 8);
      if (e instanceof Stomper && e.marking !== null) {
        this.floor.fillStyle(PALETTE.r, 0.35).fillCircle(e.spot.x, e.spot.y, e.radius * e.marking);
        this.floor.lineStyle(1, PALETTE.r).strokeCircle(e.spot.x, e.spot.y, e.radius);
      }
      if (e instanceof Shield) this.drawShield(e);
      if (e instanceof Thornback && e.state !== 'calm') this.drawSpines(e);
      // A lit slag blinks; a casting smelter shows how many hits are still needed.
      s.sprite.setAlpha(e instanceof Bomber && e.lit !== null && Math.floor(e.lit * 8) % 2 ? 0.4 : 1);
      if (e instanceof Caster && e.state === 'cast') {
        for (let i = 0; i < 3; i++) this.over.fillStyle(i < e.struck ? PALETTE.d : PALETTE.y).fillRect(e.x - 6 + i * 5, e.y - 18, 3, 3);
      }
      if (e instanceof Healer && e.healing) {
        this.over.lineStyle(2, PALETTE.e, 0.8).lineBetween(e.x, e.y, e.healing.x, e.healing.y);
      }
      if (!e.targetable) continue;
      targets.push(s.target);
      if (e.health < e.maxHealth) {
        this.over.fillStyle(PALETTE.k).fillRect(Math.round(e.x) - 8, Math.round(e.y) - 13, 16, 3);
        this.over.fillStyle(PALETTE.r).fillRect(Math.round(e.x) - 8, Math.round(e.y) - 13, 16 * (e.health / e.maxHealth), 3);
      }
    }
  }

  destroy(): void {
    this.floor.destroy();
    this.over.destroy();
  }

  /** An arc on the side that blocks; it flashes when it stops a hit. */
  private drawShield(e: Shield): void {
    this.over.lineStyle(3, e.blocked < 0.15 ? PALETTE.W : PALETTE.l);
    this.over.beginPath().arc(e.x, e.y, e.radius + 4, e.facing - e.cover, e.facing + e.cover).strokePath();
  }

  /** Short while it bristles, long and white-tipped once they stop hits. */
  private drawSpines(e: Thornback): void {
    const up = e.state === 'spines';
    const out = e.radius + (up ? 7 : 3);
    for (let i = 0; i < 12; i++) {
      const cos = Math.cos((i / 12) * Math.PI * 2);
      const sin = Math.sin((i / 12) * Math.PI * 2);
      this.over.lineStyle(2, up ? PALETTE.W : PALETTE.t)
        .lineBetween(e.x + cos * (e.radius - 1), e.y + sin * (e.radius - 1), e.x + cos * out, e.y + sin * out);
    }
  }

  /** The charge lane, or every leg of one that bounces: a red outline that fills. */
  private drawWarning(e: Enemy): void {
    const w = e.warning;
    if (!w) return;
    for (const leg of w.legs ?? [{ x: e.x, y: e.y, angle: w.angle, length: w.length }]) {
      const cos = Math.cos(leg.angle);
      const sin = Math.sin(leg.angle);
      const strip = (length: number) => {
        const nx = -sin * e.radius;
        const ny = cos * e.radius;
        const x = leg.x + cos * length;
        const y = leg.y + sin * length;
        return [
          { x: leg.x + nx, y: leg.y + ny }, { x: x + nx, y: y + ny },
          { x: x - nx, y: y - ny }, { x: leg.x - nx, y: leg.y - ny },
        ] as Phaser.Math.Vector2[];
      };
      this.floor.fillStyle(PALETTE.r, 0.35).fillPoints(strip(leg.length * w.progress), true);
      this.floor.lineStyle(1, PALETTE.r).strokePoints(strip(leg.length), true, true);
    }
  }

  private add(enemy: Enemy): Shown {
    const sprite = this.scene.add.sprite(enemy.x, enemy.y, enemy.id);
    if (enemy.inked) sprite.setTint(INK);
    const target: Target = {
      get x() { return enemy.x; },
      get y() { return enemy.y; },
      radius: enemy.radius,
      sprite,
      take: (damage, angle, knockback) => enemy.take(damage, angle, knockback),
      // Enemies move with the field, not here.
      update: () => {},
    };
    const shown = { sprite, target };
    this.shown.set(enemy, shown);
    return shown;
  }
}
