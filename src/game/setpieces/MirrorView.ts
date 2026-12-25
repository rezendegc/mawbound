import type * as Phaser from 'phaser';
import type { Mirror } from '../../core/setpieces/mirror';
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../../data/palette';
import { MIRROR } from '../../data/setpieces';
import { text, type SetPieceView, type Stage } from './view';

/** The glass, the reflection, and the tiles about to burst on both halves. The floor covers the arena's rocks. */
export class MirrorView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Mirror;
  private readonly stage: Stage;
  private readonly room: Bounds;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly twin: Phaser.GameObjects.Sprite;
  private readonly count: Phaser.GameObjects.BitmapText;

  constructor(piece: Mirror, stage: Stage, room: Bounds) {
    this.piece = piece;
    this.stage = stage;
    this.room = room;
    this.floor = stage.scene.add.graphics().setDepth(3);
    this.twin = stage.scene.add.sprite(0, 0, stage.playerSprite.texture.key).setTint(PALETTE.l).setAlpha(0.8);
    this.count = text(stage.scene, room.x + room.width / 2, room.y + 12, '', PALETTE.y, 2);
  }

  update(): void {
    const { piece, floor, room: b, twin } = this;
    const { fx, sfx, playerSprite: own } = this.stage;
    const at = piece.reflection;
    for (const e of piece.takeEvents()) {
      if (e.type === 'burst') sfx.stomp();
      else {
        fx.hurt(e.who === 'player' ? own : twin);
        // Says which of the two was hit.
        if (e.who === 'reflection') fx.float(at.x, at.y - 18, 'HIT', PALETTE.r, 0.8);
      }
    }
    floor.clear().fillStyle(PALETTE.k, 0.9).fillRect(b.x, b.y, b.width, b.height);
    floor.fillStyle(PALETTE.B, 0.25).fillRect(piece.glass, b.y, b.width / 2, b.height);
    for (const t of piece.tiles) {
      floor.fillStyle(PALETTE.r, 0.15).fillRect(t.x, t.y, t.width, t.height);
      const part = piece.live ? 1 : piece.filled;
      floor.fillStyle(PALETTE.r, piece.live ? 0.9 : 0.4)
        .fillRect(t.x + (t.width * (1 - part)) / 2, t.y + (t.height * (1 - part)) / 2, t.width * part, t.height * part);
      floor.lineStyle(1, PALETTE.r).strokeRect(t.x + 0.5, t.y + 0.5, t.width - 1, t.height - 1);
    }
    floor.fillStyle(PALETTE.l).fillRect(piece.glass - 2, b.y, 4, b.height);
    floor.fillStyle(PALETTE.c).fillCircle(at.x, at.y, 3);
    twin.setPosition(Math.round(at.x), Math.round(own.y)).setOrigin(own.originX, own.originY)
      .setFrame(own.frame.name).setFlipX(!own.flipX).setDepth(own.depth);
    // Faint, so a tile under the boss can still be read.
    this.stage.boss.sprite.setAlpha(0.35);
    this.count.setText(piece.phase === 'play' ? `${piece.volleys}/${MIRROR.volleys}` : '');
  }

  destroy(): void {
    this.stage.boss.sprite.setAlpha(1);
    this.floor.destroy();
    this.twin.destroy();
    this.count.destroy();
  }
}
