import type * as Phaser from 'phaser';
import type { Opened } from '../core/loot';
import { itemDef } from '../data/items';
import { PALETTE } from '../data/palette';
import { itemLines, RARITY_COLOR } from '../ui/gear-menus';
import { FONT } from './assets';
import { HEIGHT, WIDTH } from './config';
import { Sfx } from './sfx';
import { RARITIES } from '../data/items';
import { touchMode } from './touch/mode';

/** Seconds: the box shakes, then its color shows, then the item. */
const SHAKE = 0.8;
const COLOR = 0.8;
const AT = { x: WIDTH / 2, y: 120 };

/** Opens one box on screen. Any press skips to the item; the next one closes it. */
export class BoxOpening {
  private readonly g: Phaser.GameObjects.Graphics;
  private readonly texts: Phaser.GameObjects.BitmapText[] = [];
  private readonly scene: Phaser.Scene;
  private readonly opened: Opened;
  private readonly onClose: () => void;
  private time = 0;
  private readonly sfx: Sfx;
  private rang = false;

  constructor(scene: Phaser.Scene, opened: Opened, onClose: () => void) {
    this.scene = scene;
    this.opened = opened;
    this.onClose = onClose;
    this.g = scene.add.graphics().setDepth(90);
    this.sfx = new Sfx(scene);
    this.sfx.rattle();
    this.update(0);
  }

  /** It has been on screen long enough to be seen. */
  get started(): boolean {
    return this.time > 0.2;
  }

  get shown(): boolean {
    return this.time >= SHAKE + COLOR;
  }

  press(): void {
    if (this.shown) {
      this.g.destroy();
      for (const t of this.texts) t.destroy();
      this.onClose();
    } else {
      this.time = SHAKE + COLOR;
      this.update(0);
    }
  }

  update(dt: number): void {
    this.time += dt;
    const { g, time } = this;
    const color = RARITY_COLOR[this.opened.rarity];
    g.clear().fillStyle(PALETTE.k, 0.85).fillRect(0, 0, WIDTH, HEIGHT);
    if (time < SHAKE) {
      const lean = Math.round(Math.sin(time * 38) * 3 * (time / SHAKE));
      this.box(AT.x + lean, AT.y, 0);
      return;
    }
    if (!this.rang) {
      this.rang = true;
      this.sfx.reveal(Math.max(0, (RARITIES as readonly string[]).indexOf(this.opened.rarity)));
    }
    const t = Math.min(1, (time - SHAKE) / COLOR);
    // The color comes first: a growing glow and rays behind the lid.
    g.fillStyle(color, 0.2).fillCircle(AT.x, AT.y - 8, 20 + 70 * t);
    g.fillStyle(color, 0.35).fillCircle(AT.x, AT.y - 8, 12 + 36 * t);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + time * 0.6;
      g.lineStyle(2, color, 0.7 * t)
        .lineBetween(AT.x + Math.cos(a) * 30, AT.y - 8 + Math.sin(a) * 30, AT.x + Math.cos(a) * (40 + 50 * t), AT.y - 8 + Math.sin(a) * (40 + 50 * t));
    }
    this.box(AT.x, AT.y, Math.round(14 * t));
    if (this.shown && !this.texts.length) this.showItem(color);
  }

  private box(x: number, y: number, lid: number): void {
    const { g } = this;
    g.fillStyle(PALETTE.k).fillRect(x - 17, y - 5, 34, 24);
    g.fillStyle(PALETTE.n).fillRect(x - 16, y - 4, 32, 22);
    g.fillStyle(PALETTE.T).fillRect(x - 16, y + 4, 32, 3);
    g.fillStyle(PALETTE.k).fillRect(x - 19, y - 14 - lid, 38, 11);
    g.fillStyle(PALETTE.T).fillRect(x - 18, y - 13 - lid, 36, 9);
    g.fillStyle(PALETTE.y).fillRect(x - 3, y - 7 - lid, 6, 7);
  }

  private showItem(color: number): void {
    const { item, rarity, dust } = this.opened;
    const line = (y: number, text: string, tint: number, scale = 1) => {
      this.texts.push(this.scene.add.bitmapText(AT.x, y, FONT, text.toUpperCase()).setOrigin(0.5, 0).setTint(tint).setScale(scale).setDepth(91));
    };
    line(24, itemDef(item.def)!.name, color, 2);
    line(42, `${rarity} ${item.slot}`, color);
    itemLines(item).forEach((l, i) => line(168 + i * 11, l, PALETTE.W));
    if (dust) line(200, `YOUR BAG IS FULL: TURNED INTO ${dust} DUST`, PALETTE.y);
    line(236, touchMode ? 'TAP: GO ON' : 'E: GO ON', PALETTE.d);
  }
}
