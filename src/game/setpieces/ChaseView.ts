import type * as Phaser from 'phaser';
import type { Chase } from '../../core/setpieces/chase';
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../../data/palette';
import { CHASE } from '../../data/setpieces';
import { text, type SetPieceView, type Stage } from './view';

const PLANK = 24;

/** The moving belt, the crates on it and the crusher. The belt covers the arena's rocks. */
export class ChaseView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Chase;
  private readonly stage: Stage;
  private readonly room: Bounds;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly clock: Phaser.GameObjects.BitmapText;
  private travel = 0;

  constructor(piece: Chase, stage: Stage, room: Bounds) {
    this.piece = piece;
    this.stage = stage;
    this.room = room;
    this.floor = stage.scene.add.graphics().setDepth(3);
    this.clock = text(stage.scene, room.x + room.width / 2, room.y + 12, '', PALETTE.y, 2);
  }

  update(dt: number): void {
    const { piece, floor, room: b } = this;
    const { fx, sfx, playerSprite } = this.stage;
    for (const e of piece.takeEvents()) {
      if (e.type === 'crushed') fx.hurt(playerSprite);
      sfx.thud();
    }
    this.travel = (this.travel + CHASE.belt * dt) % PLANK;
    floor.clear().fillStyle(PALETTE.k, 0.9).fillRect(b.x, b.y, b.width, b.height);
    floor.fillStyle(PALETTE.g);
    for (let x = b.x + PLANK - this.travel; x < b.x + b.width; x += PLANK) floor.fillRect(x, b.y, 2, b.height);
    for (const c of piece.crates) {
      const width = Math.min(c.width, b.x + b.width - c.x);
      if (width <= 0) continue;
      floor.fillStyle(PALETTE.n).fillRect(c.x, c.y, width, c.height);
      floor.lineStyle(1, PALETTE.t).strokeRect(c.x + 0.5, c.y + 0.5, width - 1, c.height - 1);
    }
    // The crusher: iron teeth that chew up and down.
    floor.fillStyle(PALETTE.r, 0.5).fillRect(b.x, b.y, CHASE.crusher, b.height);
    const chew = Math.floor(piece.time * 8) % 2 ? 4 : 0;
    floor.fillStyle(PALETTE.W);
    for (let y = b.y + chew; y < b.y + b.height - 12; y += 16) {
      floor.fillTriangle(b.x + CHASE.crusher - 10, y, b.x + CHASE.crusher, y + 6, b.x + CHASE.crusher - 10, y + 12);
    }
    this.clock.setText(piece.phase === 'play' ? `RUN ${Math.ceil(piece.left)}` : '');
  }

  destroy(): void {
    this.floor.destroy();
    this.clock.destroy();
  }
}
