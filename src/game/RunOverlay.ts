import * as Phaser from 'phaser';
import { freePoints } from '../core/economy';
import { pointsLine } from '../ui/talent-menus';
import type { RunState } from '../core/run';
import { PALETTE } from '../data/palette';
import { RUN } from '../data/run';
import { worn } from '../core/wardrobe';
import { lookOf } from '../data/cosmetics';
import { FONT } from './assets';
import { session } from './session';
import { Sfx } from './sfx';
import { HEIGHT, WIDTH } from './config';

/** Seconds before a screen takes input, so a swing does not pick a door. */
const ARM = 0.6;
const BOX = { width: 110, height: 60, gap: 24, tightGap: 6, y: 124 };

/** The door choice and the results screen. */
export class RunOverlay {
  private readonly scene: Phaser.Scene;
  private readonly onPick: (index: number) => void;
  private parts: (Phaser.GameObjects.Graphics | Phaser.GameObjects.BitmapText | Phaser.GameObjects.Zone)[] = [];
  private frames: Phaser.GameObjects.Graphics | null = null;
  private count = 0;
  private selected = 0;
  private wait = 0;

  private readonly sfx: Sfx;

  constructor(scene: Phaser.Scene, onPick: (index: number) => void) {
    this.scene = scene;
    this.sfx = new Sfx(scene);
    this.onPick = onPick;
    const keyboard = scene.input.keyboard!;
    for (const key of ['A', 'LEFT']) keyboard.on(`keydown-${key}`, () => this.select(this.selected - 1));
    for (const key of ['D', 'RIGHT']) keyboard.on(`keydown-${key}`, () => this.select(this.selected + 1));
    for (const key of ['ENTER', 'E']) keyboard.on(`keydown-${key}`, () => this.pick(this.selected));
    keyboard.on('keydown-ONE', () => this.pick(0));
    keyboard.on('keydown-TWO', () => this.pick(1));
    keyboard.on('keydown-THREE', () => this.pick(2));
    keyboard.on('keydown-FOUR', () => this.pick(3));
    scene.input.gamepad?.on('down', (_: unknown, button: { index: number }) => {
      if (button.index === 14) this.select(this.selected - 1);
      if (button.index === 15) this.select(this.selected + 1);
      if (button.index === 0) this.pick(this.selected);
    });
  }

  get open(): boolean {
    return this.count > 0;
  }

  tick(dt: number): void {
    this.wait = Math.max(0, this.wait - dt);
  }

  doors(run: RunState, checkpoint: boolean): void {
    const labels = run.doors.map((d) => (d === 'boss' ? 'BOSS' : RUN.doors[d].label));
    const lines = checkpoint ? ['CHECKPOINT REACHED: YOU CAN START FROM HERE NOW', 'CHOOSE A DOOR'] : ['CHOOSE A DOOR'];
    this.show(`ARENA ${run.arena + 1} CLEARED`, lines, labels);
  }

  results(run: RunState, options: string[], extra: string[] = [], foot = ''): void {
    this.show(run.won ? 'VICTORY' : 'DEFEAT', [
      `ARENAS CLEARED: ${run.cleared}`,
      `GOLD: ${run.gold}`,
      `MATERIALS: ${run.materials}`,
      `XP: ${run.xp}`, ...extra,
    ], options, foot);
    const unspent = pointsLine(freePoints(session.save));
    if (unspent) this.text(WIDTH / 2, BOX.y + BOX.height + 26, unspent, PALETTE.y);
  }

  close(): void {
    for (const p of this.parts) p.destroy();
    this.parts = [];
    this.frames = null;
    this.count = 0;
  }

  /** Ignored until the screen has been up for a moment. */
  pick(index: number): void {
    if (this.wait > 0 || index < 0 || index >= this.count) return;
    this.onPick(index);
  }

  /** A title, some lines and a row of buttons. */
  show(title: string, lines: string[], options: string[], foot = ''): void {
    this.close();
    const bell = worn(session.save, 'bell');
    if (bell) this.sfx.chime(lookOf(bell).pitch / 4);
    this.count = options.length;
    this.selected = 0;
    this.wait = ARM;
    const shade = this.scene.add.graphics().setDepth(96).fillStyle(PALETTE.k, 0.8).fillRect(0, 0, WIDTH, HEIGHT);
    this.parts.push(shade);
    this.text(WIDTH / 2, 50, title, PALETTE.y);
    lines.forEach((line, i) => this.text(WIDTH / 2, 66 + i * 10, line, PALETTE.W));
    if (foot) this.text(WIDTH / 2, BOX.y + BOX.height + 12, foot, PALETTE.c);
    this.frames = this.scene.add.graphics().setDepth(97);
    this.parts.push(this.frames);
    options.forEach((label, i) => {
      const x = this.boxX(i);
      this.text(x + BOX.width / 2, BOX.y + BOX.height / 2 - 3, label, PALETTE.W);
      const zone = this.scene.add.zone(x, BOX.y, BOX.width, BOX.height).setOrigin(0).setInteractive();
      zone.on('pointerover', () => this.select(i)).on('pointerdown', () => this.pick(i));
      this.parts.push(zone);
    });
    this.select(0);
  }

  private text(x: number, y: number, text: string, color: number): void {
    this.parts.push(this.scene.add.bitmapText(x, y, FONT, text).setOrigin(0.5, 0).setTint(color).setDepth(98));
  }

  private boxX(i: number): number {
    const gap = this.count > 3 ? BOX.tightGap : BOX.gap;
    const all = this.count * BOX.width + (this.count - 1) * gap;
    return (WIDTH - all) / 2 + i * (BOX.width + gap);
  }

  private select(index: number): void {
    if (!this.frames) return;
    this.selected = Phaser.Math.Clamp(index, 0, this.count - 1);
    const g = this.frames.clear();
    for (let i = 0; i < this.count; i++) {
      g.lineStyle(i === this.selected ? 2 : 1, i === this.selected ? PALETTE.y : PALETTE.d)
        .strokeRect(this.boxX(i), BOX.y, BOX.width, BOX.height);
    }
  }
}
