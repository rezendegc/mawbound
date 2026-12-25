import { CHAPEL } from './chapel';
import { FOUNDRY } from './foundry';
import { LIBRARY } from './library';
import { MEADOW } from './meadow';
import { MINE } from './mine';
import { ORCHARD } from './orchard';
import type { RunMapDef } from './types';

export type { ArenaDef, ArenaLayout, RunMapDef } from './types';

/** The maps a run can be played on. */
export const RUN_MAPS: readonly RunMapDef[] = [MEADOW, MINE, FOUNDRY, ORCHARD, CHAPEL, LIBRARY];

export const runMap = (id: number): RunMapDef => RUN_MAPS.find((m) => m.id === id) ?? MEADOW;
