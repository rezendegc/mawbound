import type * as Phaser from 'phaser';
import type { Bounds } from '../core/geometry';
import { PALETTE } from '../data/palette';

const TILE = 16;
const WALL = 4;
/** Covers what lies outside the room, even while the screen shakes. */
const OUTSIDE = 60;

/** Draws the floor, and walls that hide the parts of attacks that reach outside. */
export function drawRoom(scene: Phaser.Scene, room: Bounds, colors?: { floor: number; tile: number }): void {
  const { x, y, width, height } = room;
  const floor = scene.add.graphics();
  floor.fillStyle(colors?.floor ?? PALETTE.f).fillRect(x, y, width, height);
  floor.fillStyle(colors?.tile ?? PALETTE.g);
  for (let ty = 0; ty * TILE < height; ty++) {
    for (let tx = ty % 2; tx * TILE < width; tx += 2) floor.fillRect(x + tx * TILE, y + ty * TILE, TILE, TILE);
  }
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
}
