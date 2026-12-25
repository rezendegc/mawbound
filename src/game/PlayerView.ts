import * as Phaser from 'phaser';
import type { TrailPart } from '../core/gear';
import type { MoveInput, Player } from '../core/player';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { RULES } from '../data/items';
import { PLAYER } from '../data/player';
import { POSES, walkKey, type PlayerLook } from './assets';
import type { Effects } from './effects';
import { Outfit } from './Outfit';

const DEG = Math.PI / 180;

/** Draws the player: body, swing, hitbox dot and dash pip. Holds no rules. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  look: PlayerLook;
  /** Show the dash charges. */
  pips = true;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly outfit: Outfit;
  private ghostIn = 0;
  private blink = 0;

  constructor(scene: Phaser.Scene, look: PlayerLook = 'player', outfit = new Outfit(scene, {})) {
    this.outfit = outfit;
    this.look = look;
    // The origin puts the hitbox on the chest.
    this.sprite = scene.add.sprite(0, 0, look, 0).setOrigin(0.5, 0.6);
    this.over = scene.add.graphics().setDepth(50);
  }

  update(dt: number, p: Player, input: MoveInput, showDot: boolean, fx: Effects): void {
    const x = Math.round(p.x);
    const y = Math.round(p.y);
    this.sprite.setPosition(x, y).setDepth(10 + y / 1000);
    this.pose(input);
    this.outfit.draw(this.sprite, Math.sin(input.aim) < -0.7);
    this.blink = p.recovering ? this.blink + dt : 0;
    this.sprite.setAlpha(p.dead || this.blink % 0.16 > 0.08 ? 0.35 : 1);

    if (p.dash.active) {
      this.ghostIn -= dt;
      if (this.ghostIn <= 0) {
        fx.ghost(this.sprite);
        this.outfit.trail(x, y);
        this.ghostIn = PLAYER.dash.time / IMPACT.dashGhosts;
      }
    } else {
      this.ghostIn = 0;
    }

    this.over.clear();
    this.drawSwing(p, x, y);
    if (this.pips) this.drawPips(p, x, y);
    if (showDot) {
      this.over.fillStyle(PALETTE.c).fillCircle(x, y, PLAYER.hitboxRadius);
      this.over.fillStyle(PALETTE.W).fillCircle(x, y, PLAYER.hitboxRadius - 1);
    }
  }

  hitAt(x: number, y: number): void {
    this.outfit.hit(x, y);
  }

  /** The bullet-cutting trail of Reaper's Stride. Call after `update`. */
  drawTrail(trail: readonly TrailPart[]): void {
    for (const t of trail) {
      this.over.fillStyle(PALETTE.c, 0.45 * (t.left / RULES.trail.time)).fillCircle(t.x, t.y, RULES.trail.radius);
    }
  }

  private pose(input: MoveInput): void {
    const ax = Math.cos(input.aim);
    const ay = Math.sin(input.aim);
    const side = Math.abs(ax) > Math.abs(ay);
    const dir = side ? 'side' : ay < 0 ? 'up' : 'down';
    this.sprite.setFlipX(side && ax < 0);
    if (input.moveX || input.moveY) {
      this.sprite.play(walkKey(this.look, dir), true);
    } else {
      this.sprite.stop().setTexture(this.look, POSES[dir]);
    }
  }

  /** The drawn shape is the real hit area. */
  private drawSwing(p: Player, x: number, y: number): void {
    const swing = p.swing;
    if (!swing || swing.weapon.shot || swing.phase === 'windup' || swing.phase === 'done') return;
    const half = (swing.def.arc / 2) * DEG;
    const steps = 12;
    const point = (i: number, r: number) => {
      const a = swing.angle - half + (2 * half * i) / steps;
      return new Phaser.Math.Vector2(x + Math.cos(a) * r, y + Math.sin(a) * r);
    };
    const live = swing.phase === 'active';
    const outer = Array.from({ length: steps + 1 }, (_, i) => point(i, swing.range));
    const inner = Array.from({ length: steps + 1 }, (_, i) => point(steps - i, swing.range * (live ? 0.45 : 0.8)));
    this.over.fillStyle(swing.heavy ? PALETTE.y : PALETTE.c, live ? 0.75 : 0.2).fillPoints([...outer, ...inner], true);
    if (live) this.over.lineStyle(1, PALETTE.W, 1).strokePoints(outer);
  }

  private drawPips(p: Player, x: number, y: number): void {
    const count = p.maxDashCharges;
    for (let i = 0; i < count; i++) {
      const left = x - count * 5 + i * 10;
      const fill = i < p.dash.charges ? 1 : i === p.dash.charges ? p.dash.rechargeProgress : 0;
      this.over.fillStyle(PALETTE.k).fillRect(left, y + 12, 10, 3);
      this.over.fillStyle(fill === 1 ? PALETTE.c : PALETTE.d).fillRect(left + 1, y + 13, Math.round(8 * fill), 1);
    }
  }
}
