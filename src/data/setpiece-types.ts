import type { ChartId } from './charts';

/** One boss step that starts a set piece. The boss carries on when it ends. */
export type SetPieceStep =
  /** The chart carries its layout and speed, because it is written to one loop. */
  | { do: 'setpiece'; id: 'lanes'; chart: ChartId; tempo?: number }
  /** `grab` always catches. `thrown` can be dodged: leave the circle before it lands. */
  | { do: 'setpiece'; id: 'cage'; how: 'grab' | 'thrown' }
  /** The floor runs like a belt towards a crusher, with crates on it. */
  | { do: 'setpiece'; id: 'chase' }
  /** A reflection copies the player on the other half of the room; neither may be hit. */
  | { do: 'setpiece'; id: 'mirror' }
  /** One orb, parried back and forth. */
  | { do: 'setpiece'; id: 'rally' }
  /** Tiles light up in order; then everything but the next one of them bursts, in that order. One round per number. */
  | { do: 'setpiece'; id: 'sequence'; tiles: readonly number[] }
  | { do: 'setpiece'; id: 'leeches'; count: 2 | 3 | 4; /** Crows if absent. */ look?: 'folk' };
export type SetPieceId = SetPieceStep['id'];

export type LaneLayout = 'row' | 'cross';

export interface ChartDef {
  /** At the start. */
  layout: LaneLayout;
  /** From these beats on, the squares form another layout. The bar that starts there must be empty. */
  turns?: readonly { beat: number; layout: LaneLayout }[];
  bpm: LoopId;
  rows: readonly string[];
}

/** Loops are named after their speed. */
export type LoopId = 100 | 120 | 130 | 150;

/** Drums and bass, one character per 16th note, one string per bar. */
export interface LoopDef {
  bpm: number;
  /** x = hit, o = quiet hit. */
  kick: readonly string[];
  snare: readonly string[];
  hat: readonly string[];
  crash: readonly string[];
  /** Semitones above the low A, in base 36; a note rings until the next one. */
  bass: readonly string[];
}
