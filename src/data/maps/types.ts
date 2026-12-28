/** What a run through one map needs. A later map is one more of these, in `index.ts`. */
import type { Bounds, Point } from '../../core/geometry';
import type { EnemyId } from '../enemies';
import type { SetPieceStep } from '../setpiece-types';

export interface ArenaLayout {
  start: Point;
  rocks: readonly Bounds[];
}

export interface ArenaDef {
  /** Enemies that appear alone first. */
  intro: readonly EnemyId[];
  /** New here, but never alone: enemies that are harmless by themselves. */
  joins?: readonly EnemyId[];
  /** Then one mixed wave per budget. */
  budgets: readonly number[];
  /** Played before the waves, to introduce what the boss will use. `sprite` stands in for the boss. */
  setpiece?: { step: SetPieceStep; sprite: string };
}

/** Floor textures, from scripts/art-map.mjs. Drawn in the `tile` color over the `floor` color. */
export type FloorPattern = 'dirt' | 'grass' | 'flowers' | 'rubble' | 'plates' | 'flags' | 'planks';

export interface RunMapDef {
  id: number;
  room: Bounds;
  /** Where enemies may appear. No rock covers any of these. */
  spawns: readonly Point[];
  layouts: readonly ArenaLayout[];
  arenas: readonly ArenaDef[];
  /** Palette colors. Red, white, magenta and orange are kept for danger. */
  colors: { floor: number; tile: number; rock: number; pattern?: FloorPattern };
  /** The gate asks for Dash, because this map has attacks that need it. */
  needsDash?: boolean;
}
