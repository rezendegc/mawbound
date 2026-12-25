import type * as Phaser from 'phaser';
import type { Abilities } from '../core/abilities';
import type { Player } from '../core/player';
import { PARRY, SPELLS } from '../data/abilities';
import { PALETTE } from '../data/palette';

const PAGES = 4;

/** Draws abilities, thrown weapons and the grimoire's pages. Holds no rules. */
export class AbilityView {
  private readonly under: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private time = 0;

  constructor(scene: Phaser.Scene) {
    this.under = scene.add.graphics().setDepth(3);
    this.over = scene.add.graphics().setDepth(51);
  }

  update(dt: number, p: Player, abilities: Abilities, frost: { x: number; y: number } | null): void {
    this.time += dt;
    const { under, over, time } = this;
    under.clear();
    over.clear();
    if (frost) {
      const { radius } = SPELLS.frost;
      under.fillStyle(PALETTE.l, 0.22).fillCircle(frost.x, frost.y, radius);
      under.lineStyle(1, PALETTE.W, abilities.frostLeft < 1 && time % 0.2 < 0.1 ? 0.2 : 0.7).strokeCircle(frost.x, frost.y, radius);
    }
    if (abilities.dawning) {
      under.fillStyle(PALETTE.y, 0.3 + 0.1 * Math.sin(time * 12)).fillCircle(p.x, p.y, 18);
      for (let i = 0; i < 8; i++) {
        const a = time * 2 + (i * Math.PI) / 4;
        over.lineStyle(1, PALETTE.y, 0.9).lineBetween(p.x + Math.cos(a) * 16, p.y + Math.sin(a) * 16, p.x + Math.cos(a) * 22, p.y + Math.sin(a) * 22);
      }
    }
    if (p.weapon.auto && !p.dead) this.pages(p);
    // The ring closes as the Heavy Strike charges.
    const charge = abilities.charged;
    if (charge > 0.25) {
      over.lineStyle(2, charge >= 1 ? PALETTE.y : PALETTE.c, charge >= 1 ? 1 : 0.7).beginPath();
      over.arc(p.x, p.y, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * charge).strokePath();
    }
    if (abilities.parrying) over.lineStyle(3, PALETTE.W, 0.9).strokeCircle(p.x, p.y, PARRY.reach);
    this.shots(p);
  }

  private pages(p: Player): void {
    for (let i = 0; i < PAGES; i++) {
      const a = this.time * 3 + (i / PAGES) * Math.PI * 2;
      const x = Math.round(p.x + Math.cos(a) * 20);
      const y = Math.round(p.y + Math.sin(a) * 14);
      this.over.fillStyle(PALETTE.k).fillRect(x - 3, y - 4, 6, 8);
      this.over.fillStyle(PALETTE.W).fillRect(x - 2, y - 3, 4, 6);
      this.over.fillStyle(PALETTE.c).fillRect(x - 1, y - 1, 2, 1);
    }
  }

  private shots(p: Player): void {
    const { over, time } = this;
    for (const s of p.shots.live) {
      if (s.kind === 'glaive') {
        for (let i = 0; i < 3; i++) {
          const a = time * 24 + (i * Math.PI * 2) / 3;
          over.lineStyle(3, PALETTE.c).lineBetween(s.x, s.y, s.x + Math.cos(a) * s.radius, s.y + Math.sin(a) * s.radius);
        }
        over.fillStyle(PALETTE.W).fillCircle(s.x, s.y, 2);
      } else {
        over.lineStyle(2, PALETTE.c, 0.5).lineBetween(s.x - Math.cos(s.angle) * 9, s.y - Math.sin(s.angle) * 9, s.x, s.y);
        over.fillStyle(PALETTE.c).fillCircle(s.x, s.y, s.radius);
        over.fillStyle(PALETTE.W).fillCircle(s.x, s.y, s.radius - 1);
      }
    }
  }
}
