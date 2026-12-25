import type * as Phaser from 'phaser';
import type { Rally } from '../../core/setpieces/rally';
import { PALETTE } from '../../data/palette';
import { RALLY } from '../../data/setpieces';
import { text, type SetPieceView, type Stage } from './view';

/** Around the player: the parry reach, and the ring that closes on it. */
const RING = { near: 16, far: 60 };

/** The orb, and a ring that closes on the player: press as it meets the inner circle. */
export class RallyView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Rally;
  private readonly stage: Stage;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.BitmapText;

  constructor(piece: Rally, stage: Stage) {
    this.piece = piece;
    this.stage = stage;
    this.over = stage.scene.add.graphics().setDepth(48);
    this.count = text(stage.scene, 240, 42, '', PALETTE.y, 2);
  }

  update(): void {
    const { piece, over } = this;
    const { fx, sfx, playerSprite: { x, y }, playerSprite } = this.stage;
    const orb = piece.orb;
    for (const e of piece.takeEvents()) {
      if (e.type === 'return') {
        sfx.parry();
        fx.spark(orb.x, orb.y, 12);
      } else if (e.type === 'throw') {
        sfx.whoosh(false);
      } else if (e.type === 'whiff') {
        fx.float(x, y - 22, 'TOO EARLY', PALETTE.d, 0.6);
      } else if (e.type === 'hit') {
        fx.hurt(playerSprite);
      } else {
        fx.burst(orb.x, orb.y, 40);
        sfx.burst();
      }
    }
    over.clear();
    this.count.setText(piece.phase === 'play' ? `${piece.returns}/${RALLY.flights.length}` : '');
    if (piece.phase !== 'play') return;
    const { arrives } = piece;
    const color = piece.incoming ? PALETTE.o : PALETTE.c;
    over.fillStyle(color, 0.3).fillCircle(orb.x, orb.y, 14);
    over.fillStyle(color).fillCircle(orb.x, orb.y, 9);
    over.fillStyle(PALETTE.W).fillCircle(orb.x, orb.y, 5);
    if (arrives === null) return;
    over.lineStyle(piece.parrying ? 3 : 1, PALETTE.c).strokeCircle(x, y, RING.near);
    const part = Math.max(0, Math.min(1, arrives / piece.flight));
    over.lineStyle(2, arrives <= RALLY.window ? PALETTE.W : PALETTE.o).strokeCircle(x, y, RING.near + (RING.far - RING.near) * part);
  }

  destroy(): void {
    this.over.destroy();
    this.count.destroy();
  }
}
