import * as Phaser from 'phaser';
import { BOSSES } from '../../data/bosses';
import { RUN_MAPS } from '../../data/maps';
import { PALETTE } from '../../data/palette';
import { PATTERNS, STRESS } from '../../data/patterns';
import { SETPIECE_PRACTICE } from '../../data/setpieces';
import { FONT } from '../assets';
import type { BossParams } from './BossScene';
import type { PatternParams } from './PatternScene';
import type { PrologueParams } from './PrologueScene';
import type { RunParams } from './RunScene';
import type { SetPieceParams } from './SetPieceScene';

interface Item {
  text: Phaser.GameObjects.BitmapText;
  open: () => void;
}

const COLUMNS = [
  { kind: 'projectile', title: 'PROJECTILES', x: 28 },
  { kind: 'ground', title: 'GROUND', x: 184 },
  { kind: 'big', title: 'BIG', x: 336 },
] as const;
const TOP = 56;
const ROW = 14;

/** Development menu: plays any attack directly. */
export class PracticeScene extends Phaser.Scene {
  private items: Item[] = [];
  /** Kept between visits, so leaving an attack returns to its entry. */
  private selected = 0;

  constructor() {
    super('practice');
  }

  create(): void {
    this.items = [];
    this.label(28, 14, 'MAWBOUND PRACTICE', PALETTE.y);
    this.label(28, 254, 'WASD OR MOUSE - ENTER TO PLAY - ESC COMES BACK, AGAIN FOR THE TITLE', PALETTE.d);
    for (const { kind, title, x } of COLUMNS) {
      this.label(x, TOP - 16, title, PALETTE.c);
      PATTERNS.filter((p) => p.kind === kind).forEach((p, row) => {
        const y = TOP + row * ROW;
        this.label(x, y, p.id.toUpperCase(), PALETTE.W);
        this.item(x + 64, y, 'EASY', 'pattern', { id: p.id });
        this.item(x + 92, y, 'HARD', 'pattern', { id: p.id, hard: true });
      });
    }
    this.label(336, 156, 'SET PIECES', PALETTE.c);
    const rows = [...new Set(SETPIECE_PRACTICE.map((p) => p.row))];
    rows.forEach((row, i) => {
      const y = 165 + i * 7;
      this.label(336, y, row, PALETTE.W);
      SETPIECE_PRACTICE.filter((p) => p.row === row)
        .forEach((p, k) => this.item(380 + k * 28, y, p.label, 'setpiece', { id: p.id }));
    });
    this.label(184, 156, 'BOSSES', PALETTE.c);
    BOSSES.forEach((boss, i) => {
      const y = 166 + i * 9;
      this.label(184, y, boss.name, PALETTE.W);
      boss.phases.forEach((_, phase) => this.item(248 + phase * 20, y, `P${phase + 1}`, 'boss', { id: boss.id, phase, practice: true }));
    });
    this.label(184, 231, 'PROLOGUE', PALETTE.W);
    [0, 1].forEach((phase) => this.item(248 + phase * 20, 231, `P${phase + 1}`, 'prologue', { phase, practice: true }));
    this.item(288, 231, 'STORY', 'prologue', { practice: true });
    RUN_MAPS.forEach(({ id }, i) => this.item(184 + i * 25, 242, `MAP ${id}`, 'run', { map: id }));
    this.item(336, 238, 'TEST ROOM', 'arena');
    this.item(336, 246, '1500 BULLETS', 'pattern', { id: STRESS.id });

    const keyboard = this.input.keyboard!;
    const move = (keys: string[], dx: number, dy: number) => {
      for (const k of keys) keyboard.on(`keydown-${k}`, () => this.move(dx, dy));
    };
    move(['A', 'LEFT'], -1, 0);
    move(['D', 'RIGHT'], 1, 0);
    move(['W', 'UP'], 0, -1);
    move(['S', 'DOWN'], 0, 1);
    keyboard.on('keydown-ENTER', () => this.items[this.selected]!.open());
    keyboard.on('keydown-ESC', () => this.scene.start('title', {}));
    this.select(this.selected);
  }

  private label(x: number, y: number, text: string, color: number): Phaser.GameObjects.BitmapText {
    return this.add.bitmapText(x, y, FONT, text).setTint(color);
  }

  private item(x: number, y: number, text: string, scene: string, params?: PatternParams | SetPieceParams | BossParams | PrologueParams | RunParams): void {
    const label = this.label(x, y, text, PALETTE.d);
    const index = this.items.length;
    const open = () => {
      this.selected = index;
      this.registry.set('practice', true);
      this.scene.start(scene, params);
    };
    label.setInteractive(new Phaser.Geom.Rectangle(-4, -4, label.width + 8, ROW), Phaser.Geom.Rectangle.Contains);
    label.on('pointerover', () => this.select(index)).on('pointerdown', open);
    this.items.push({ text: label, open });
  }

  private select(index: number): void {
    this.selected = index;
    this.items.forEach((item, i) => item.text.setTint(i === index ? PALETTE.y : PALETTE.d));
  }

  /** Goes to the closest entry in a direction. */
  private move(dx: number, dy: number): void {
    const from = this.items[this.selected]!.text;
    let best = -1;
    let least = Infinity;
    this.items.forEach(({ text }, i) => {
      const x = text.x - from.x;
      const y = text.y - from.y;
      const along = x * dx + y * dy;
      const score = along + 3 * Math.abs(x * dy + y * dx);
      if (along > 0 && score < least) {
        least = score;
        best = i;
      }
    });
    if (best >= 0) this.select(best);
  }

  debugState() {
    return { selected: this.selected, entries: this.items.length };
  }
}
