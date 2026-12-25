/** Glass Orchard: rows of glass trees that throw everything back. The fourth arena introduces `mirror`. */
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../palette';
import { MEADOW_ROOM } from './meadow';
import type { RunMapDef } from './types';

export const ORCHARD_ROOM: Bounds = MEADOW_ROOM;

const tree = (x: number, y: number, width = 24, height = 24): Bounds => ({ x, y, width, height });

export const ORCHARD: RunMapDef = {
  id: 4,
  room: ORCHARD_ROOM,
  needsDash: true,
  colors: { floor: PALETTE.f, tile: PALETTE.w, rock: PALETTE.l, pattern: 'flowers' },
  spawns: [
    { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
    { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
  ],
  layouts: [
    { start: { x: 240, y: 180 }, rocks: [tree(140, 130), tree(316, 130)] },
    { start: { x: 240, y: 142 }, rocks: [tree(128, 84), tree(328, 84), tree(128, 176), tree(328, 176)] },
    { start: { x: 240, y: 196 }, rocks: [tree(184, 124, 112, 12)] },
    { start: { x: 200, y: 142 }, rocks: [tree(120, 88), tree(228, 130), tree(336, 172)] },
    { start: { x: 240, y: 142 }, rocks: [tree(160, 92, 12, 100), tree(308, 92, 12, 100)] },
    { start: { x: 240, y: 190 }, rocks: [tree(228, 96), tree(148, 150), tree(308, 150)] },
  ],
  arenas: [
    { intro: ['prism', 'thornback'], budgets: [6] },
    { intro: ['glassboar'], budgets: [8, 9] },
    { intro: ['watcher'], budgets: [9, 10] },
    { intro: [], budgets: [10, 11], setpiece: { step: { do: 'setpiece', id: 'mirror' }, sprite: 'briar' } },
    { intro: [], budgets: [11, 12, 13] },
  ],
};
