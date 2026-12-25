import type * as Phaser from 'phaser';
import type { BossFight } from '../core/bosses/fight';
import { ASSIST, ASSISTS } from '../data/helpers';
import { PALETTE } from '../data/palette';
import type { Combat } from './Combat';

const SHOW = 1.8;
/** Ends of the room's bottom wall, so a helper never stands in the way of reading an attack. */
const SIDE = 22;

/** A helper who steps in: they appear by the wall, and say what they do. */
export class AlliesView {
  private readonly scene: Phaser.Scene;
  private readonly fight: BossFight;
  private readonly shown: { sprite: Phaser.GameObjects.Image; left: number }[] = [];
  private count = 0;

  constructor(scene: Phaser.Scene, fight: BossFight) {
    this.scene = scene;
    this.fight = fight;
  }

  update(dt: number, { fx, sfx, player }: Combat): void {
    const { room } = this.fight.def;
    for (const { name, job } of this.fight.assists.takeNews()) {
      const x = this.count++ % 2 ? room.x + room.width - SIDE : room.x + SIDE;
      const y = room.y + room.height - SIDE;
      this.shown.push({ sprite: this.scene.add.image(x, y, 'folk').setDepth(9), left: SHOW });
      fx.fly(name, { x, y }, player);
      fx.float(player.x, player.y - 30, `${name} ${ASSISTS[job].cry}`, PALETTE.e, SHOW);
      if (job === 'woodcutter') fx.burst(player.x, player.y, ASSIST.block.radius);
      if (job === 'miner') sfx.thud();
      else sfx.parry();
    }
    for (let i = this.shown.length - 1; i >= 0; i--) {
      const s = this.shown[i]!;
      s.left -= dt;
      s.sprite.setAlpha(Math.min(1, Math.max(0, s.left) / 0.4));
      if (s.left > 0) continue;
      s.sprite.destroy();
      this.shown.splice(i, 1);
    }
  }
}
