import type * as Phaser from 'phaser';
import type { Building, TownLook } from '../core/town';
import { PALETTE } from '../data/palette';
import { MAW, TOWN } from '../data/town';
import { FONT } from './assets';
import { HEIGHT, WIDTH } from './config';

/** Draws the town. Placeholder shapes. */
export class TownView {
  private readonly scene: Phaser.Scene;
  private readonly maw: Phaser.GameObjects.Graphics;
  private readonly ground: Phaser.GameObjects.Graphics;
  private labels: Phaser.GameObjects.BitmapText[] = [];
  private radius = 0;
  private time = 0;

  private readonly banner: number | undefined;

  constructor(scene: Phaser.Scene, town: TownLook, banner?: number) {
    this.banner = banner;
    this.scene = scene;
    this.ground = scene.add.graphics();
    this.maw = scene.add.graphics().setDepth(1);
    this.show(town);
  }

  /** Draws it again, after something came back. */
  show({ buildings, districts, radius }: TownLook): void {
    this.radius = radius;
    for (const l of this.labels) l.destroy();
    this.labels = [];
    const g = this.ground.clear();
    g.fillStyle(PALETTE.f).fillRect(0, 0, WIDTH, HEIGHT);
    g.lineStyle(1, PALETTE.w).strokeRect(TOWN.bounds.x - 0.5, TOWN.bounds.y - 0.5, TOWN.bounds.width + 1, TOWN.bounds.height + 1);
    for (const d of districts) {
      if (d.state === 'swallowed') {
        // A broken hole where it was.
        g.fillStyle(PALETTE.k).fillEllipse(d.x + d.width / 2, d.y + d.height / 2, d.width, d.height * 0.7);
        g.lineStyle(1, PALETTE.g).strokeEllipse(d.x + d.width / 2, d.y + d.height / 2, d.width, d.height * 0.7);
        continue;
      }
      const frayed = d.state === 'frayed';
      g.fillStyle(PALETTE.g).fillRect(d.x, d.y, d.width, d.height);
      g.lineStyle(1, frayed ? PALETTE.m : PALETTE.w).strokeRect(d.x + 0.5, d.y + 0.5, d.width - 1, d.height - 1);
      this.label(d.x + d.width / 2, d.y + d.height / 2 - 3, d.width < 60 ? d.name.split(' ')[0]! : d.name,
        frayed ? PALETTE.m : PALETTE.d);
      if (frayed) this.label(d.x + d.width / 2, d.y + d.height / 2 + 5, 'FRAYED', PALETTE.m);
    }
    for (const b of buildings) this.building(g, b);
    const keep = buildings.find((b) => b.id === 'keep');
    if (keep && this.banner !== undefined) {
      const x = keep.x + keep.width + 4;
      g.lineStyle(1, PALETTE.w).lineBetween(x, keep.y - 6, x, keep.y + keep.height);
      g.fillStyle(this.banner).fillTriangle(x, keep.y - 6, x + 14, keep.y - 1, x, keep.y + 6);
    }
    this.update(0);
  }

  private building(g: Phaser.GameObjects.Graphics, b: Building): void {
    const roof = b.tent ? PALETTE.t : b.id === 'keep' ? PALETTE.b : b.open ? PALETTE.n : PALETTE.w;
    if (b.tent) {
      g.fillStyle(roof).fillTriangle(b.x, b.y + b.height, b.x + b.width / 2, b.y, b.x + b.width, b.y + b.height);
      g.fillStyle(PALETTE.k).fillRect(b.x + b.width / 2 - 3, b.y + b.height - 7, 6, 7);
      return;
    }
    g.fillStyle(PALETTE.g).fillRect(b.x, b.y, b.width, b.height);
    g.fillStyle(roof).fillRect(b.x, b.y, b.width, b.height * 0.4);
    g.fillStyle(PALETTE.k).fillRect(b.x + b.width / 2 - 4, b.y + b.height - 11, 8, 11);
    g.lineStyle(1, PALETTE.k).strokeRect(b.x + 0.5, b.y + 0.5, b.width - 1, b.height - 1);
    // The keep is against the top edge, where the purse line is: its name sits on its roof.
    this.label(b.x + b.width / 2, b.id === 'keep' ? b.y + 3 : b.y - 8, b.name, b.open ? PALETTE.W : PALETTE.d);
  }

  private label(x: number, y: number, text: string, color: number): void {
    this.labels.push(this.scene.add.bitmapText(x, y, FONT, text).setOrigin(0.5, 0).setTint(color));
  }

  /** The Maw breathes. Its edge is exactly where walking stops. */
  update(dt: number): void {
    this.time += dt;
    const r = this.radius;
    const g = this.maw.clear();
    g.fillStyle(PALETTE.k).fillCircle(MAW.x, MAW.y, r);
    g.lineStyle(2, PALETTE.m, 0.9).strokeCircle(MAW.x, MAW.y, r - 1);
    for (let i = 1; i <= 3; i++) {
      const part = (i / 3.5) * (1 + 0.08 * Math.sin(this.time * 1.5 + i));
      g.lineStyle(1, PALETTE.w, 0.8).strokeCircle(MAW.x, MAW.y, r * part);
    }
  }
}
