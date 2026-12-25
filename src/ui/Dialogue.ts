import type * as Phaser from 'phaser';
import { linesOf, wrap } from '../core/story';
import { PALETTE } from '../data/palette';
import type { Line, SceneId } from '../data/story';
import { FONT } from '../game/assets';
import { session } from '../game/session';
import { button } from '../core/touch';
import { onTouch } from '../game/touch/input';
import { touchMode } from '../game/touch/mode';
import { showTouch } from '../game/touch/overlay';

const BOX = { x: 12, y: 196, width: 456, height: 58 };
/** Characters per second, and per line at double size. */
const SPEED = 60;
const WIDTH = 54;
/** Seconds before presses count. */
const ARM = 0.2;

/** One scene of talk, a box at a time. A press finishes the box, then goes on; `skip` ends it all. */
export class Dialogue {
  private readonly lines: readonly Line[];
  private readonly onClose: () => void;
  private readonly parts: { destroy(): void }[] = [];
  private readonly who: Phaser.GameObjects.BitmapText;
  private readonly text: Phaser.GameObjects.BitmapText;
  private at = 0;
  private shown = 0;
  private age = 0;
  private closed = false;
  private readonly unlisten: () => void;

  constructor(scene: Phaser.Scene, id: SceneId, onClose: () => void) {
    this.lines = linesOf(id, session.save);
    this.onClose = onClose;
    const g = scene.add.graphics().setDepth(110).setScrollFactor(0);
    g.fillStyle(PALETTE.k, 0.95).fillRect(BOX.x, BOX.y, BOX.width, BOX.height);
    g.lineStyle(1, PALETTE.y).strokeRect(BOX.x + 0.5, BOX.y + 0.5, BOX.width - 1, BOX.height - 1);
    const label = (x: number, y: number, color: number, scale = 1) =>
      scene.add.bitmapText(x, y, FONT, '').setTint(color).setScale(scale).setDepth(111).setScrollFactor(0);
    this.who = label(BOX.x + 12, BOX.y + 7, PALETTE.y);
    this.text = label(BOX.x + 12, BOX.y + 18, PALETTE.W, 2).setLineSpacing(2);
    const keys = label(BOX.x + BOX.width - 10, BOX.y + BOX.height - 10, PALETTE.d).setOrigin(1, 0).setText(touchMode ? 'TAP: GO ON' : 'E: GO ON   ESC: SKIP');
    this.parts.push(g, this.who, this.text, keys);
    this.unlisten = onTouch(scene, (id) => { if (id === 'skip') this.skip(); });
    this.update(0);
  }

  private get full(): string {
    return wrap(this.lines[this.at]!.text.toUpperCase(), WIDTH).join('\n');
  }

  update(dt: number): void {
    if (this.closed) return;
    this.age += dt;
    if (touchMode) showTouch({ stick: false, arrows: [], buttons: [button('skip', 'SKIP')] });
    this.shown += dt * SPEED;
    this.who.setText(this.lines[this.at]!.who);
    this.text.setText(this.full.slice(0, Math.floor(this.shown)));
  }

  press(): void {
    // The press that opened it does not count.
    if (this.closed || this.age < ARM) return;
    if (this.shown < this.full.length) {
      this.shown = this.full.length;
    } else if (this.at < this.lines.length - 1) {
      this.at++;
      this.shown = 0;
    } else {
      this.skip();
      return;
    }
    this.update(0);
  }

  skip(): void {
    if (this.closed) return;
    this.closed = true;
    this.unlisten();
    for (const p of this.parts) p.destroy();
    this.onClose();
  }
}
