import type * as Phaser from 'phaser';
import type { Point } from '../core/geometry';
import { Vitals } from '../core/vitals';
import type { RunMapDef } from '../data/maps';
import type { BossTarget } from './Combat';

/** Stands in for the boss when an arena plays a set piece: a snatcher's net, or the arena's own opening. */
export class ArenaHost implements BossTarget {
  x = 0;
  y = 0;
  readonly radius = 0;
  /** Gold hits it, to no effect. */
  readonly vitals = new Vitals(1e6);
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly home: Point;
  private readonly big: boolean;
  /** Settled before the set piece starts, so a netter that dies mid-throw does not bring the big one on. */
  private shown = false;

  constructor(scene: Phaser.Scene, map: RunMapDef) {
    const sprite = map.arenas.find((a) => a.setpiece)?.setpiece!.sprite;
    this.big = !!sprite;
    this.home = { x: map.room.x + map.room.width / 2, y: map.room.y + 48 };
    this.sprite = scene.add.sprite(0, 0, sprite ?? 'spark', 0).setDepth(9).setVisible(false);
  }

  /** Call before the set piece may start. It comes from `asking`, and is only seen when nobody asks. */
  follow(asking: Point | null, running: boolean): void {
    if (!running) {
      this.x = asking?.x ?? this.home.x;
      this.y = asking?.y ?? this.home.y;
      this.sprite.setPosition(this.x, this.y);
      this.shown = this.big && !asking;
    }
    this.sprite.setVisible(running && this.shown);
  }

  take(): void {}
  update(): void {}
}
