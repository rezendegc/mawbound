import type * as Phaser from 'phaser';
import type { SetPiece } from '../../core/setpieces/setpiece';
import { PALETTE } from '../../data/palette';
import { FONT } from '../assets';
import type { BossTarget, Target } from '../Combat';
import type { Effects } from '../effects';
import type { Sfx } from '../sfx';

/** What a set piece may draw with and make noise on. */
export interface Stage {
  scene: Phaser.Scene;
  fx: Effects;
  sfx: Sfx;
  boss: BossTarget;
  playerSprite: Phaser.GameObjects.Sprite;
}

/** Draws one set piece and turns its events into sound and effects. */
export interface SetPieceView {
  /** Things the player can hit while it runs. */
  readonly targets: readonly Target[];
  /** `dt` is real time. */
  update(dt: number): void;
  destroy(): void;
}

export interface ActiveSetPiece {
  piece: SetPiece;
  view: SetPieceView;
  /** Shown in the intro. */
  keys: readonly string[];
  hint: string;
  /** Directions are pressed one at a time: touch mode shows arrows instead of the stick. */
  steps?: boolean;
  /** Debug: follow simulation time instead of the music. */
  mute?: () => void;
}

export function text(scene: Phaser.Scene, x: number, y: number, value: string, color: number, scale = 1) {
  return scene.add.bitmapText(x, y, FONT, value).setOrigin(0.5).setTint(color).setScale(scale).setDepth(94);
}

/** A row of key caps with a line of text below. */
export function keyCaps(scene: Phaser.Scene, x: number, y: number, keys: readonly string[], hint: string): Phaser.GameObjects.Container {
  const box = scene.add.container(x, y).setDepth(94);
  const caps = scene.add.graphics();
  box.add(caps);
  const widths = keys.map((k) => Math.max(20, k.length * 8 + 10));
  let left = -(widths.reduce((a, b) => a + b, 0) + (keys.length - 1) * 6) / 2;
  keys.forEach((key, i) => {
    const w = widths[i]!;
    caps.fillStyle(PALETTE.d).fillRect(left, -10, w, 22);
    caps.fillStyle(PALETTE.k).fillRect(left + 1, -9, w - 2, 18);
    box.add(text(scene, left + w / 2, 0, key, PALETTE.W, 2));
    left += w + 6;
  });
  box.add(text(scene, 0, 22, hint, PALETTE.y));
  return box;
}
