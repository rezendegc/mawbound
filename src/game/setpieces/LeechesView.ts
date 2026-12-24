import type * as Phaser from 'phaser';
import type { Leeches } from '../../core/setpieces/leeches';
import { PALETTE } from '../../data/palette';
import type { Target } from '../Combat';
import { EnemyView } from '../EnemyView';
import type { SetPieceView, Stage } from './view';

/** Green beams from each leech to a green boss. */
export class LeechesView implements SetPieceView {
  readonly targets: Target[] = [];
  private readonly piece: Leeches;
  private readonly stage: Stage;
  private readonly enemies: EnemyView;
  private readonly beams: Phaser.GameObjects.Graphics;
  private time = 0;

  constructor(piece: Leeches, stage: Stage) {
    this.piece = piece;
    this.stage = stage;
    this.enemies = new EnemyView(stage.scene);
    this.beams = stage.scene.add.graphics().setDepth(9);
  }

  update(dt: number): void {
    const { piece, beams } = this;
    const { boss, fx, sfx } = this.stage;
    this.time += dt;
    for (const e of piece.takeEvents()) {
      fx.number(boss.x, boss.y - 18, e.amount, PALETTE.e);
      sfx.pluck(196);
    }
    this.enemies.update(piece.enemies, this.targets);
    beams.clear();
    if (!piece.feeding) return;
    for (const e of piece.enemies) {
      if (e.appearing > 0) continue;
      beams.lineStyle(3, PALETTE.e, 0.45).lineBetween(e.x, e.y, boss.x, boss.y);
      beams.lineStyle(1, PALETTE.W, 0.7).lineBetween(e.x, e.y, boss.x, boss.y);
      // Drops run along the beam to show who is being fed.
      for (let i = 0; i < 3; i++) {
        const t = (this.time * 0.9 + i / 3) % 1;
        beams.fillStyle(PALETTE.e).fillCircle(e.x + (boss.x - e.x) * t, e.y + (boss.y - e.y) * t, 3);
      }
    }
    beams.lineStyle(2, PALETTE.e, 0.6 + 0.4 * Math.sin(this.time * 8)).strokeCircle(boss.x, boss.y, boss.radius + 9);
    boss.sprite.setTint(PALETTE.e);
  }

  destroy(): void {
    this.stage.boss.sprite.clearTint();
    this.targets.length = 0;
    this.enemies.update([], this.targets);
    this.enemies.destroy();
    this.beams.destroy();
  }
}
