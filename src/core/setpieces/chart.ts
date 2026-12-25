import { LANES } from '../../data/setpieces';
import type { ChartDef, LaneLayout } from '../../data/setpiece-types';

export type LaneKey = 'left' | 'right' | 'up' | 'down';
export const SQUARES = 5;
/** Direction from the center to each square of the cross. */
export const CROSS = [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]] as const;
const CENTER = 2;
const KEYS: Record<LaneKey, readonly [number, number]> = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

/** The square one step away, or -1. */
export function neighbor(layout: LaneLayout, square: number, key: LaneKey): number {
  const [dx, dy] = KEYS[key];
  if (layout === 'row') {
    const to = square + dx;
    return dx !== 0 && to >= 0 && to < SQUARES ? to : -1;
  }
  const [x, y] = CROSS[square]!;
  return CROSS.findIndex(([cx, cy]) => cx === x + dx && cy === y + dy);
}

export const isRed = (cell: string | undefined): boolean => cell === 'x' || cell === '=';
export const isStriped = (row: string): boolean => row[0] === 'S';

/**
 * The square to stand on at each beat, moving at most one step per beat and none on a dash beat.
 * With `gold`, the path must also collect all gold. Null if there is none.
 */
export function findPath(rows: readonly string[], layout: LaneLayout, start: number, gold: boolean): number[] | null {
  const from: Map<number, number>[] = [];
  let here = [start];
  for (const row of rows) {
    const step = new Map<number, number>();
    for (const s of here) {
      const options = isStriped(row) ? [s] : [s, ...reachable(layout, s)];
      for (const to of options) {
        if (step.has(to) || isRed(row[to]) || (gold && row.includes('G') && row[to] !== 'G')) continue;
        step.set(to, s);
      }
    }
    if (!step.size) return null;
    from.push(step);
    here = [...step.keys()];
  }
  const path: number[] = [];
  let at = here[0]!;
  for (let i = rows.length - 1; i >= 0; i--) {
    path.unshift(at);
    at = from[i]!.get(at)!;
  }
  return path;
}

export interface Section {
  /** First beat, and the one after the last. */
  from: number;
  to: number;
  layout: LaneLayout;
}

/** The parts of a chart, each on one layout. */
export function sections({ layout, turns = [], rows }: ChartDef): Section[] {
  const starts = [{ beat: 0, layout }, ...turns];
  return starts.map((s, i) => ({ from: s.beat, to: starts[i + 1]?.beat ?? rows.length, layout: s.layout }));
}

export const sectionAt = (chart: ChartDef, beat: number): Section =>
  sections(chart).findLast((s) => beat >= s.from) ?? sections(chart)[0]!;

/** `findPath` for a whole chart: every section starts in the middle. */
export function chartPath(chart: ChartDef, gold: boolean): number[] | null {
  const parts = sections(chart).map((s) => findPath(chart.rows.slice(s.from, s.to), s.layout, LANES.start, gold));
  return parts.every((p) => p !== null) ? parts.flat() : null;
}

/** Empty beats needed after a turn, so that no note is on its way while the squares move. */
export const TURN_REST = 4;

/** What is wrong with where a chart turns. */
export function turnProblems(chart: ChartDef): string[] {
  return sections(chart).slice(1).flatMap(({ from, to, layout }, i) => [
    ...(chart.rows.slice(from, from + TURN_REST).some((r) => r !== '.....') ? [`turn ${i + 1}: notes too early`] : []),
    ...(to - from <= TURN_REST ? [`turn ${i + 1}: nothing follows`] : []),
    ...(layout === sections(chart)[i]!.layout ? [`turn ${i + 1}: the same layout`] : []),
  ]);
}

function reachable(layout: LaneLayout, square: number): number[] {
  return (Object.keys(KEYS) as LaneKey[]).map((k) => neighbor(layout, square, k)).filter((s) => s >= 0);
}

/** What is wrong with how a chart is written. Paths are checked by `findPath`. */
export function chartProblems(rows: readonly string[], layout: LaneLayout): string[] {
  const problems: string[] = [];
  rows.forEach((row, beat) => {
    const say = (what: string) => problems.push(`beat ${beat + 1}: ${what}`);
    if (!/^([.x=G]{5}|SSSSS)$/.test(row)) say(`cannot read "${row}"`);
    if (row.split('G').length > 2) say('more than one gold');
    for (let s = 0; s < SQUARES; s++) {
      if (row[s] !== '=') continue;
      if (rows[beat - 1]?.[s] !== '=' && rows[beat + 1]?.[s] !== '=') say('a long red of one beat');
      // Notes for the center come in from the corners, which cannot show a length.
      if (layout === 'cross' && s === CENTER) say('a long red on the center');
    }
  });
  return problems;
}
