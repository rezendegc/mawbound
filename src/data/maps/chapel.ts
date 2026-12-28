/** Clockwork Chapel: pews, pillars and a floor that ticks. The fourth arena introduces `lanes` at the boss's speed. */
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../palette';
import { MEADOW_ROOM } from './meadow';
import type { RunMapDef } from './types';

export const CHAPEL_ROOM: Bounds = MEADOW_ROOM;

const pew = (x: number, y: number, width = 48, height = 12): Bounds => ({ x, y, width, height });
const pillar = (x: number, y: number): Bounds => ({ x, y, width: 20, height: 28 });

export const CHAPEL: RunMapDef = {
  id: 5,
  room: CHAPEL_ROOM,
  needsDash: true,
  colors: { floor: PALETTE.g, tile: PALETTE.w, rock: PALETTE.T, pattern: 'flags' },
  spawns: [
    { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
    { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
  ],
  layouts: [
    { start: { x: 240, y: 180 }, rocks: [pillar(150, 100), pillar(310, 100)] },
    { start: { x: 240, y: 142 }, rocks: [pew(120, 90), pew(312, 90), pew(120, 184), pew(312, 184)] },
    { start: { x: 240, y: 196 }, rocks: [pew(160, 120, 56), pew(264, 120, 56)] },
    { start: { x: 190, y: 150 }, rocks: [pillar(130, 90), pillar(230, 128), pillar(330, 166)] },
    { start: { x: 240, y: 142 }, rocks: [pew(144, 100, 12, 84), pew(324, 100, 12, 84)] },
    { start: { x: 240, y: 190 }, rocks: [pillar(230, 92), pillar(140, 148), pillar(320, 148)] },
  ],
  arenas: [
    { intro: ['pendulum', 'ticker'], budgets: [6] },
    { intro: ['bellringer'], budgets: [8, 9] },
    // The healer only shows up in mixed waves: alone it has nothing to heal.
    { intro: ['ticker'], joins: ['acolyte'], budgets: [9, 10] },
    { intro: [], budgets: [10, 11], setpiece: { step: { do: 'setpiece', id: 'lanes', chart: 'chapelIntro' }, sprite: 'metronome' } },
    { intro: [], budgets: [11, 12, 13] },
  ],
};
