import type * as Phaser from 'phaser';
import { clamp, type Bounds } from '../core/geometry';
import { Rng } from '../core/rng';
import type { FloorPattern } from '../data/maps/types';
import { PALETTE } from '../data/palette';

const WALL = 4;
/** Covers what lies outside the room, even while the screen shakes. */
const OUTSIDE = 60;
const CRACKS = { seed: 7, count: 14, bends: 5, length: 14 };

/** Draws the floor, and walls that hide the parts of attacks that reach outside. */
export function drawRoom(scene: Phaser.Scene, room: Bounds, colors?: { floor: number; tile: number; cracks?: number; pattern?: FloorPattern }): void {
  const { x, y, width, height } = room;
  const floor = scene.add.graphics();
  floor.fillStyle(colors?.floor ?? PALETTE.f).fillRect(x, y, width, height);
  tiles(scene, `tile-${colors?.pattern ?? 'dirt'}`, x, y, width, height, colors?.tile ?? PALETTE.g);
  if (colors?.cracks !== undefined) drawCracks(scene.add.graphics(), room, colors.cracks);
  const walls = scene.add.graphics().setDepth(35);
  const frame = (color: number, near: number, far: number) => {
    walls.fillStyle(color);
    walls.fillRect(x - far, y - far, width + far * 2, far - near);
    walls.fillRect(x - far, y + height + near, width + far * 2, far - near);
    walls.fillRect(x - far, y - near, far - near, height + near * 2);
    walls.fillRect(x + width + near, y - near, far - near, height + near * 2);
  };
  frame(PALETTE.k, WALL, OUTSIDE);
  frame(PALETTE.w, 0, WALL);
  // Dim brickwork outside the wall.
  const bricks = (bx: number, by: number, w: number, h: number) => tiles(scene, 'tile-bricks', bx, by, w, h, PALETTE.f).setDepth(35);
  const reach = OUTSIDE - WALL;
  bricks(x - OUTSIDE, y - OUTSIDE, width + OUTSIDE * 2, reach);
  bricks(x - OUTSIDE, y + height + WALL, width + OUTSIDE * 2, reach);
  bricks(x - OUTSIDE, y - WALL, reach, height + WALL * 2);
  bricks(x + width + WALL, y - WALL, reach, height + WALL * 2);
}

function tiles(scene: Phaser.Scene, key: string, x: number, y: number, width: number, height: number, tint: number) {
  return scene.add.tileSprite(x, y, width, height, key).setOrigin(0, 0).setTint(tint);
}

/** Thin jagged lines across the floor. Flat, so nobody takes them for walls. */
function drawCracks(g: Phaser.GameObjects.Graphics, { x, y, width, height }: Bounds, color: number): void {
  const rng = new Rng(CRACKS.seed);
  g.lineStyle(1, color);
  for (let i = 0; i < CRACKS.count; i++) {
    let at = { x: x + rng.next() * width, y: y + rng.next() * height };
    let angle = rng.next() * Math.PI * 2;
    for (let k = 0; k < CRACKS.bends; k++) {
      angle += rng.next() * 1.6 - 0.8;
      const to = {
        x: clamp(at.x + Math.cos(angle) * CRACKS.length, x, x + width), y: clamp(at.y + Math.sin(angle) * CRACKS.length, y, y + height),
      };
      g.lineBetween(at.x, at.y, to.x, to.y);
      at = to;
    }
  }
}
