import type * as Phaser from 'phaser';
import type { Cage } from '../../core/setpieces/cage';
import { PALETTE } from '../../data/palette';
import { PLAYER } from '../../data/player';
import { CAGE } from '../../data/setpieces';
import { text, type SetPieceView, type Stage } from './view';

const BAR = { width: 64, height: 7, above: 34 };
const DROP = 190;

/** Bars around the player, the struggle bar, and the boulder on its way down. */
export class CageView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Cage;
  private readonly stage: Stage;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly keys: Record<'left' | 'right', Phaser.GameObjects.BitmapText>;
  private rattle = 0;

  constructor(piece: Cage, stage: Stage) {
    this.piece = piece;
    this.stage = stage;
    this.floor = stage.scene.add.graphics().setDepth(1);
    this.over = stage.scene.add.graphics().setDepth(48);
    this.keys = {
      left: text(stage.scene, 0, 0, 'A', PALETTE.W, 2),
      right: text(stage.scene, 0, 0, 'D', PALETTE.W, 2),
    };
  }

  update(dt: number): void {
    const { piece } = this;
    const { fx, sfx, playerSprite } = this.stage;
    const { x, y } = playerSprite;
    for (const e of piece.takeEvents()) {
      if (e.type === 'press') {
        this.rattle = 0.06;
        sfx.pluck(180 + 260 * piece.bar);
      } else if (e.type === 'free') {
        fx.burst(x, y, 30);
        fx.spark(x, y, 16);
        sfx.chime(440);
      } else {
        if (e.type === 'hit') fx.hurt(playerSprite);
        sfx.thud();
      }
    }
    this.rattle = Math.max(0, this.rattle - dt);
    this.floor.clear();
    this.over.clear();
    if (piece.phase === 'play' && piece.target && !piece.held) this.drawThrow();
    const locked = piece.held && piece.phase !== 'done';
    this.keys.left.setVisible(locked);
    this.keys.right.setVisible(locked);
    if (locked) this.drawCage(x + (this.rattle > 0 ? (piece.want === 'left' ? 2 : -2) : 0), y);
  }

  destroy(): void {
    for (const o of [this.floor, this.over, this.keys.left, this.keys.right]) o.destroy();
  }

  private drawThrow(): void {
    const { target, flight } = this.piece;
    const { x, y } = target!;
    this.floor.fillStyle(PALETTE.r, 0.35).fillCircle(x, y, CAGE.radius * flight);
    this.floor.lineStyle(1, PALETTE.r).strokeCircle(x, y, CAGE.radius);
    const { boss } = this.stage;
    const cx = boss.x + (x - boss.x) * flight;
    const cy = boss.y + (y - boss.y) * flight - 50 * Math.sin(Math.PI * flight);
    this.drawBars(cx, cy, 8);
  }

  private drawBars(x: number, y: number, r: number): void {
    this.over.lineStyle(3, PALETTE.k).strokeRect(x - r, y - r - 2, r * 2, r * 2 + 4);
    for (let i = -1; i <= 1; i += 0.5) {
      this.over.fillStyle(PALETTE.k).fillRect(Math.round(x + i * r) - 1, y - r - 2, 4, r * 2 + 4);
      this.over.fillStyle(PALETTE.t).fillRect(Math.round(x + i * r), y - r - 2, 2, r * 2 + 4);
    }
    this.over.fillStyle(PALETTE.T).fillRect(x - r - 1, y - r - 4, r * 2 + 3, 3).fillRect(x - r - 1, y + r + 1, r * 2 + 3, 3);
  }

  private drawCage(x: number, y: number): void {
    const { piece, over } = this;
    this.drawBars(x, y, 15);
    // The boulder: a red circle that fills, and the thing itself coming down.
    const t = Math.min(1, 1 - piece.left / CAGE.time);
    this.floor.fillStyle(PALETTE.r, 0.35).fillCircle(x, y, 26 * t);
    this.floor.lineStyle(1, PALETTE.r).strokeCircle(x, y, 26);
    const by = y - DROP * (1 - t * t) - 14;
    over.fillStyle(PALETTE.k).fillCircle(x, by, 19).fillStyle(PALETTE.o).fillCircle(x, by, 17);
    over.fillStyle(PALETTE.y).fillCircle(x - 4, by - 4, 8);

    const bx = x - BAR.width / 2;
    const top = y + BAR.above - 8;
    over.fillStyle(PALETTE.W).fillRect(bx - 1, top - 1, BAR.width + 2, BAR.height + 2);
    over.fillStyle(PALETTE.k).fillRect(bx, top, BAR.width, BAR.height);
    over.fillStyle(PALETTE.c).fillRect(bx, top, Math.round(BAR.width * piece.bar), BAR.height);
    const key = (label: Phaser.GameObjects.BitmapText, side: 'left' | 'right', kx: number) => {
      const wanted = piece.want === side || piece.want === null;
      label.setPosition(kx, top + 3 - (wanted ? 1 : 0)).setTint(wanted ? PALETTE.y : PALETTE.d);
    };
    key(this.keys.left, 'left', bx - 12);
    key(this.keys.right, 'right', bx + BAR.width + 12);
    over.fillStyle(PALETTE.c).fillCircle(x, y, PLAYER.hitboxRadius);
  }
}
