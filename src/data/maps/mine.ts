/** Drowned Mine: flooded galleries with timber props. The fourth arena introduces `lanes`. */
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../palette';
import { MEADOW_ROOM } from './meadow';
import type { RunMapDef } from './types';

export const MINE_ROOM: Bounds = MEADOW_ROOM;

const prop = (x: number, y: number, width = 16, height = 32): Bounds => ({ x, y, width, height });

export const MINE: RunMapDef = {
  id: 2,
  room: MINE_ROOM,
  needsDash: true,
  colors: { floor: PALETTE.k, tile: PALETTE.f, rock: PALETTE.n, pattern: 'rubble' },
  spawns: [
    { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
    { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
  ],
  layouts: [
    { start: { x: 240, y: 180 }, rocks: [prop(152, 100), prop(312, 100)] },
    { start: { x: 240, y: 196 }, rocks: [prop(200, 126, 80, 16)] },
    { start: { x: 240, y: 142 }, rocks: [prop(120, 86, 48, 16), prop(312, 86, 48, 16), prop(120, 182, 48, 16), prop(312, 182, 48, 16)] },
    { start: { x: 240, y: 186 }, rocks: [prop(144, 118, 16, 48), prop(232, 90), prop(320, 118, 16, 48)] },
    { start: { x: 190, y: 150 }, rocks: [prop(112, 110, 32, 16), prop(264, 90, 16, 40), prop(264, 164, 16, 40), prop(360, 134, 32, 16)] },
    { start: { x: 240, y: 150 }, rocks: [prop(176, 90, 32, 16), prop(272, 190, 32, 16), prop(128, 166), prop(336, 90)] },
  ],
  arenas: [
    { intro: ['lampfish', 'shell'], budgets: [5] },
    { intro: ['crab'], budgets: [7, 8] },
    { intro: ['netter'], budgets: [8, 9] },
    { intro: [], budgets: [9, 10], setpiece: { step: { do: 'setpiece', id: 'lanes', chart: 'mineIntro' }, sprite: 'lanternmaw' } },
    { intro: [], budgets: [10, 11, 12] },
  ],
};
