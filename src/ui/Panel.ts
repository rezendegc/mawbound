import type * as Phaser from 'phaser';
import { PALETTE } from '../data/palette';
import { FONT } from '../game/assets';
import { HEIGHT, WIDTH } from '../game/config';
import { TOUCH_PANEL } from '../data/touch';
import { touchMode } from '../game/touch/mode';

export interface PanelRow {
  label: string;
  /** A middle column, such as the change an upgrade makes. */
  middle?: string;
  right?: string;
  /** Shown under the rows while this one is selected. */
  note?: string | readonly string[];
  /** Color of the label and middle column while the row is not selected. */
  tint?: number;
  dim?: boolean;
  act?: () => void;
  /** What left (-1) and right (1) do. */
  adjust?: (dir: number) => void;
}

export interface PanelView {
  title: string;
  lines?: readonly string[];
  rows: readonly PanelRow[];
  /** Room kept for the longest note, in lines. */
  noteLines?: number;
  /** What Esc does. Without it, nothing. */
  back?: () => void;
}

const BOX = { x: 8, width: WIDTH - 16 };
const ROW = 13;
const MIDDLE = 130;

/** The one menu box. A view is a function, so it can be read again after anything changes. */
export class Panel {
  private readonly scene: Phaser.Scene;
  private view: (() => PanelView) | null = null;
  private current: PanelView | null = null;
  private parts: Phaser.GameObjects.GameObject[] = [];
  private selected = 0;
  /** While this is true, taps on rows do nothing. */
  blocked: () => boolean = () => false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get isOpen(): boolean {
    return this.view !== null;
  }

  open(view: () => PanelView): void {
    this.view = view;
    this.selected = 0;
    this.draw();
  }

  /** Reads the view again, after something outside the panel changed. */
  refresh(): void {
    if (this.view && this.scene.sys.isActive()) this.draw();
  }

  close(): void {
    this.view = this.current = null;
    this.clear();
  }

  move(by: number): void {
    const count = this.current?.rows.length;
    if (!count) return;
    this.selected = (this.selected + by + count) % count;
    this.draw();
  }

  confirm(index = this.selected): void {
    const row = this.current?.rows[index];
    if (!row?.act) return;
    this.selected = index;
    const view = this.view;
    row.act();
    // Unless the row opened something else or closed the panel.
    if (this.view === view) this.draw();
  }

  adjust(dir: number): void {
    const row = this.current?.rows[this.selected];
    if (!row?.adjust) return;
    row.adjust(dir);
    this.draw();
  }

  back(): void {
    this.current?.back?.();
  }

  private clear(): void {
    for (const p of this.parts) p.destroy();
    this.parts = [];
  }

  private draw(): void {
    this.clear();
    const view = this.view!();
    this.current = view;
    const lines = view.lines ?? [];
    this.selected = Math.min(this.selected, view.rows.length - 1);
    const foot = touchMode ? TOUCH_PANEL.footer : 0;
    const rest = 24 + lines.length * 9 + (lines.length ? 4 : 0) + 22 + ((view.noteLines ?? 1) - 1) * 9;
    const row = touchMode
      ? Math.max(TOUCH_PANEL.rowMin, Math.min(TOUCH_PANEL.rowMax, Math.floor((HEIGHT - 4 - rest) / Math.max(1, view.rows.length))))
      : ROW;
    // On touch the line of key names gives its room to the buttons.
    const height = rest + view.rows.length * row + Math.max(0, foot - 12);
    const top = Math.max(2, Math.floor((HEIGHT - height) / 2));

    const g = this.scene.add.graphics().setDepth(80).setScrollFactor(0);
    this.parts.push(g);
    g.fillStyle(PALETTE.k, 0.6).fillRect(0, 0, WIDTH, HEIGHT);
    g.fillStyle(PALETTE.k).fillRect(BOX.x, top, BOX.width, height);
    g.lineStyle(1, PALETTE.d).strokeRect(BOX.x + 0.5, top + 0.5, BOX.width - 1, height - 1);

    this.text(WIDTH / 2, top + 7, view.title, PALETTE.y).setOrigin(0.5, 0);
    let y = top + 20;
    for (const line of lines) {
      this.text(WIDTH / 2, y, line, PALETTE.W).setOrigin(0.5, 0);
      y += 9;
    }
    if (lines.length) y += 4;

    view.rows.forEach((entry, i) => {
      const on = i === this.selected;
      const mid = y + Math.floor((row - ROW) / 2);
      if (on) g.fillStyle(PALETTE.g).fillRect(BOX.x + 6, y - 2, BOX.width - 12, row - 2);
      const color = entry.dim ? PALETTE.d : on ? PALETTE.y : PALETTE.W;
      const own = on ? color : entry.tint ?? color;
      this.text(BOX.x + 14, mid + 1, entry.label, entry.middle ? color : own);
      if (entry.middle) this.text(BOX.x + MIDDLE, mid + 1, entry.middle, own);
      if (entry.right) this.text(BOX.x + BOX.width - 14, mid + 1, entry.right, color).setOrigin(1, 0);
      const zone = this.zone(BOX.x + 6, y - 2, BOX.width - 12, row);
      if (touchMode) zone.on('pointerdown', () => this.tap(i));
      else zone.on('pointerover', () => { if (this.selected !== i) this.hover(i); }).on('pointerdown', () => this.confirm(i));
      y += row;
    });
    const note = view.rows[this.selected]?.note;
    for (const line of typeof note === 'string' ? [note] : note ?? []) {
      this.text(WIDTH / 2, y + 2, line, PALETTE.c).setOrigin(0.5, 0);
      y += 9;
    }
    if (touchMode) {
      this.touchButtons(g, view, top + height - foot);
      return;
    }
    y = top + height - 22;
    const back = view.back ? '  ESC BACK' : '';
    this.text(WIDTH / 2, y + 12, `W/S SELECT  E CONFIRM${view.rows.some((r) => r.adjust) ? '  A/D CHANGE' : ''}${back}`, PALETTE.d).setOrigin(0.5, 0);
  }

  private zone(x: number, y: number, width: number, height: number): Phaser.GameObjects.Zone {
    const zone = this.scene.add.zone(x, y, width, height).setOrigin(0).setDepth(82).setScrollFactor(0).setInteractive();
    this.parts.push(zone);
    return zone;
  }

  /** A tap selects the row, so its note shows, and does what it does. */
  private tap(index: number): void {
    if (this.blocked()) return;
    if (this.current?.rows[index]?.act) this.confirm(index);
    else this.hover(index);
  }

  /** Back, and less and more for a row that has a value. */
  private touchButtons(g: Phaser.GameObjects.Graphics, view: PanelView, y: number): void {
    const add = (x: number, label: string, act: () => void) => {
      g.lineStyle(1, PALETTE.d).strokeRect(x + 0.5, y + 0.5, 63, 19);
      this.text(x + 32, y + 7, label, PALETTE.W).setOrigin(0.5, 0);
      this.zone(x, y - 2, 64, 24).on('pointerdown', () => { if (!this.blocked()) act(); });
    };
    if (view.back) add(BOX.x + 8, 'BACK', () => this.back());
    if (view.rows[this.selected]?.adjust) {
      add(BOX.x + BOX.width - 144, '-', () => this.adjust(-1));
      add(BOX.x + BOX.width - 72, '+', () => this.adjust(1));
    }
  }

  private hover(index: number): void {
    this.selected = index;
    this.draw();
  }

  private text(x: number, y: number, text: string, color: number): Phaser.GameObjects.BitmapText {
    const t = this.scene.add.bitmapText(x, y, FONT, text.toUpperCase()).setTint(color).setDepth(81).setScrollFactor(0);
    this.parts.push(t);
    return t;
  }

  debugState() {
    return this.current
      ? { title: this.current.title, selected: this.selected, rows: this.current.rows.map((r) =>
        [r.label, r.middle, r.right].filter(Boolean).join(' | ')) }
      : null;
  }
}
