/** Ember Foundry: hot floor between furnaces and anvils. The fourth arena introduces `chase`. */
import type { Bounds } from '../../core/geometry';
import { PALETTE } from '../palette';
import { MEADOW_ROOM } from './meadow';
import type { RunMapDef } from './types';

export const FOUNDRY_ROOM: Bounds = MEADOW_ROOM;

const anvil = (x: number, y: number, width = 32, height = 16): Bounds => ({ x, y, width, height });

export const FOUNDRY: RunMapDef = {
  id: 3,
  room: FOUNDRY_ROOM,
  needsDash: true,
  colors: { floor: PALETTE.k, tile: PALETTE.n, rock: PALETTE.d, pattern: 'plates' },
  spawns: [
    { x: 64, y: 62 }, { x: 240, y: 56 }, { x: 416, y: 62 }, { x: 64, y: 142 },
    { x: 416, y: 142 }, { x: 64, y: 222 }, { x: 240, y: 228 }, { x: 416, y: 222 },
  ],
  layouts: [
    { start: { x: 240, y: 180 }, rocks: [anvil(144, 126, 48, 16), anvil(288, 126, 48, 16)] },
    { start: { x: 240, y: 190 }, rocks: [anvil(216, 118, 48, 32)] },
    { start: { x: 240, y: 142 }, rocks: [anvil(144, 80, 16, 40), anvil(320, 80, 16, 40), anvil(144, 172, 16, 40), anvil(320, 172, 16, 40)] },
    { start: { x: 240, y: 200 }, rocks: [anvil(128, 102), anvil(224, 134), anvil(320, 166)] },
    { start: { x: 240, y: 142 }, rocks: [anvil(176, 86, 128, 16), anvil(176, 186, 128, 16)] },
    { start: { x: 190, y: 150 }, rocks: [anvil(112, 102, 32, 32), anvil(336, 150, 32, 32), anvil(232, 90), anvil(232, 190)] },
  ],
  arenas: [
    { intro: ['slag', 'turret'], budgets: [5, 6] },
    { intro: ['imp'], budgets: [7, 8, 8] },
    { intro: ['smelter'], budgets: [8, 9, 10] },
    { intro: [], budgets: [9, 10, 11], setpiece: { step: { do: 'setpiece', id: 'chase' }, sprite: 'bellows' } },
    { intro: [], budgets: [10, 11, 12, 12] },
  ],
};
