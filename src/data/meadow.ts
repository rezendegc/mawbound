/** Hollow Meadow arenas. All share one room; rocks block walking and charges, not bullets. */
import type { Bounds, Point } from '../core/geometry';

export interface ArenaLayout {
  start: Point;
  rocks: readonly Bounds[];
}

export const MEADOW_ROOM: Bounds = { x: 32, y: 30, width: 416, height: 224 };

/** Where enemies may appear. No rock covers any of these. */
export const SPAWNS: readonly Point[] = [
  { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
  { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
];

const rock = (x: number, y: number, width = 32, height = 16): Bounds => ({ x, y, width, height });

export const LAYOUTS: readonly ArenaLayout[] = [
  { start: { x: 240, y: 180 }, rocks: [] },
  { start: { x: 240, y: 190 }, rocks: [rock(224, 134)] },
  { start: { x: 240, y: 150 }, rocks: [rock(128, 90), rock(320, 90), rock(128, 178), rock(320, 178)] },
  { start: { x: 240, y: 200 }, rocks: [rock(112, 134, 64), rock(304, 134, 64)] },
  { start: { x: 150, y: 150 }, rocks: [rock(232, 86, 16, 40), rock(232, 162, 16, 40)] },
  { start: { x: 240, y: 142 }, rocks: [rock(160, 80, 48), rock(272, 196, 48), rock(352, 110, 16, 32)] },
];
