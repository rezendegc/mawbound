/** Starless Library: shelves in the dark. The fourth arena introduces `rally` against a single thrower, the Shadow. */
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../palette';
import { MEADOW_ROOM } from './meadow';
import type { RunMapDef } from './types';

export const LIBRARY_ROOM: Bounds = MEADOW_ROOM;

/** Thin, so that a `safezone` beside one is never cut off. */
const shelf = (x: number, y: number, width = 56): Bounds => ({ x, y, width, height: 12 });
const stack = (x: number, y: number, height = 48): Bounds => ({ x, y, width: 12, height });

export const LIBRARY: RunMapDef = {
  id: 6,
  room: LIBRARY_ROOM,
  needsDash: true,
  colors: { floor: PALETTE.k, tile: PALETTE.f, rock: PALETTE.n, pattern: 'planks' },
  spawns: [
    { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
    { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
  ],
  layouts: [
    { start: { x: 240, y: 180 }, rocks: [shelf(128, 120), shelf(296, 120)] },
    { start: { x: 240, y: 142 }, rocks: [stack(150, 76), stack(318, 76), stack(150, 164), stack(318, 164)] },
    { start: { x: 240, y: 190 }, rocks: [shelf(212, 100), stack(130, 130), stack(338, 130)] },
    { start: { x: 200, y: 142 }, rocks: [shelf(110, 90), stack(250, 118), shelf(310, 182)] },
    { start: { x: 240, y: 142 }, rocks: [shelf(130, 90), shelf(294, 90), shelf(130, 182), shelf(294, 182)] },
    { start: { x: 240, y: 200 }, rocks: [stack(170, 118), stack(234, 90), stack(298, 118)] },
  ],
  arenas: [
    // The storm falls first, so the blot after it already has something to copy.
    { intro: ['pagestorm', 'blot'], budgets: [6] },
    { intro: ['censor'], budgets: [8, 9] },
    { intro: ['binder'], budgets: [9, 10] },
    { intro: [], budgets: [10, 11], setpiece: { step: { do: 'setpiece', id: 'rally' }, sprite: 'shadow' } },
    { intro: [], budgets: [11, 12, 13] },
  ],
};
