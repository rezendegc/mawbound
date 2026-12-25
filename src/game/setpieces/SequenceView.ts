import type * as Phaser from 'phaser';
import type { Sequence } from '../../core/setpieces/sequence';
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../../data/palette';
import { LANES, SEQUENCE } from '../../data/setpieces';
import { text, type SetPieceView, type Stage } from './view';

/** The tiles: lit in order, each with its number and a note, then bursting around the one to stand on. */
export class SequenceView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Sequence;
  private readonly stage: Stage;
  private readonly room: Bounds;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly number: Phaser.GameObjects.BitmapText;
  private readonly count: Phaser.GameObjects.BitmapText;

  constructor(piece: Sequence, stage: Stage, room: Bounds) {
    this.piece = piece;
    this.stage = stage;
    this.room = room;
    this.floor = stage.scene.add.graphics().setDepth(3);
    this.number = text(stage.scene, 0, 0, '', PALETTE.k, 4).setDepth(3.1);
    this.count = text(stage.scene, room.x + room.width / 2, room.y + 12, '', PALETTE.y, 2);
  }

  update(): void {
    const { piece, floor, room: b, number } = this;
    const { fx, sfx, boss, playerSprite } = this.stage;
    for (const e of piece.takeEvents()) {
      if (e.type === 'lit') sfx.chime(LANES.notes.row[e.at % 5]! / 2);
      else if (e.type === 'burst') sfx.stomp();
      else fx.hurt(playerSprite);
    }
    const playing = piece.phase === 'play';
    floor.clear().fillStyle(PALETTE.k, 0.75).fillRect(b.x, b.y, b.width, b.height);
    const safe = piece.path[piece.step];
    for (let row = 0; row < SEQUENCE.rows; row++) {
      for (let col = 0; col < SEQUENCE.cols; col++) {
        const t = piece.cell({ col, row });
        const spared = safe?.col === col && safe.row === row;
        // The same on every tile until it bursts, so the floor never gives the answer away.
        if (piece.live && !spared) floor.fillStyle(PALETTE.r, 0.9).fillRect(t.x, t.y, t.width, t.height);
        else if (playing && piece.filled > 0) {
          const w = t.width * piece.filled;
          const h = t.height * piece.filled;
          if (!piece.live) floor.fillStyle(PALETTE.r, 0.25).fillRect(t.x + (t.width - w) / 2, t.y + (t.height - h) / 2, w, h);
        }
        floor.lineStyle(1, PALETTE.w).strokeRect(t.x + 0.5, t.y + 0.5, t.width - 1, t.height - 1);
      }
    }
    const lit = piece.path[piece.lit];
    number.setVisible(!!lit);
    if (lit) {
      const t = piece.cell(lit);
      floor.fillStyle(PALETTE.c, 0.85).fillRect(t.x + 2, t.y + 2, t.width - 4, t.height - 4);
      number.setPosition(t.x + t.width / 2, t.y + t.height / 2).setText(String(piece.lit + 1));
    }
    // Faint, so a tile under the boss can still be read.
    boss.sprite.setAlpha(0.35);
    this.count.setText(!playing ? '' : piece.part === 'show' ? (piece.lit >= 0 ? 'REMEMBER' : 'GO') : `${piece.path.length - piece.left + 1}/${piece.path.length}`);
  }

  destroy(): void {
    this.stage.boss.sprite.setAlpha(1);
    this.floor.destroy();
    this.number.destroy();
    this.count.destroy();
  }
}
