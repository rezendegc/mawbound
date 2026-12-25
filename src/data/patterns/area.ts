import type { PatternDef, Step } from '../pattern-types';

const open = (time: number): Step => ({ do: 'open', time });
const ground = (id: string, easy: Step[], hard: Step[]): PatternDef => ({ id, kind: 'ground', easy, hard });
const big = (id: string, easy: Step[], hard: Step[]): PatternDef => ({ id, kind: 'big', easy, hard });

export const GROUND_PATTERNS: readonly PatternDef[] = [
  ground('footfall',
    [{ do: 'footfall', radius: 18, telegraph: 0.8, repeat: 4, every: 0.7 }, open(1.8)],
    [{ do: 'footfall', radius: 24, telegraph: 0.55, repeat: 8, every: 0.35 }, open(1.4)]),
  ground('eruption',
    [{ do: 'eruption', count: 8, radius: 28, telegraph: 1, repeat: 2, every: 1.1 }, open(1.8)],
    [{ do: 'eruption', count: 14, radius: 30, telegraph: 0.75, repeat: 4, every: 0.8 }, open(1.4)]),
  ground('safezone',
    [{ do: 'safezone', radius: 34, telegraph: 1.6, repeat: 2, every: 1.9 }, open(1.8)],
    [{ do: 'safezone', radius: 24, telegraph: 1.1, repeat: 4, every: 1.25 }, open(1.4)]),
  ground('checker',
    [{ do: 'checker', tile: 32, telegraph: 1, repeat: 4, every: 1.1 }, open(1.8)],
    [{ do: 'checker', tile: 32, telegraph: 0.6, repeat: 8, every: 0.65 }, open(1.4)]),
  ground('crack',
    [{ do: 'crack', width: 8, time: 5, telegraph: 0.9, repeat: 3, every: 1.2 }, open(2)],
    [{ do: 'crack', width: 10, time: 5, telegraph: 0.6, repeat: 5, every: 1 }, open(1.5)]),
  ground('shockwave',
    [{ do: 'shockwave', speed: 90, width: 12, reach: 260, telegraph: 0.8 }, open(1.8)],
    [{ do: 'shockwave', speed: 140, width: 16, reach: 260, telegraph: 0.5, repeat: 2, every: 3 }, open(1.4)]),
];

export const BIG_PATTERNS: readonly PatternDef[] = [
  big('wave',
    [{ do: 'wave', width: 80, speed: 85, telegraph: 0.8, repeat: 2, every: 1.4 }, open(1.8)],
    [{ do: 'wave', width: 110, speed: 130, telegraph: 0.6, repeat: 4, every: 1.3 }, open(1.4)]),
  big('tide',
    [{ do: 'tide', gaps: 2, gapSize: 48, speed: 75, thickness: 14, telegraph: 0.9 }, open(1.8)],
    [{ do: 'tide', gaps: 1, gapSize: 36, speed: 120, thickness: 16, telegraph: 0.7, repeat: 2, every: 3.8 }, open(1.4)]),
  big('surge',
    [{ do: 'surge', speed: 80, thickness: 14, telegraph: 0.9 }, open(1.8)],
    [{ do: 'surge', speed: 130, thickness: 18, telegraph: 0.6, repeat: 2, every: 2.6 }, open(1.4)]),
  big('boulder',
    [{ do: 'boulder', radius: 18, speed: 110, telegraph: 0.8, damage: 2, repeat: 2, every: 1.5 }, open(1.8)],
    [{ do: 'boulder', radius: 24, speed: 170, telegraph: 0.55, damage: 2, repeat: 4, every: 0.9 }, open(1.4)]),
  big('sweep',
    [{ do: 'sweep', turn: 200, time: 6, width: 8, telegraph: 0.9 }, open(1.8)],
    [{ do: 'sweep', turn: 300, time: 7.5, width: 10, telegraph: 0.6 }, open(1.4)]),
  big('shrink',
    [{ do: 'shrink', width: 240, height: 140, time: 3, hold: 3, telegraph: 0.9 }, open(1.8)],
    [{ do: 'shrink', width: 120, height: 80, time: 2, hold: 5, telegraph: 0.6 }, open(1.4)]),
  big('freeze',
    [{ do: 'freeze', time: 1, telegraph: 1, repeat: 2, every: 2.6 }, open(1.8)],
    [{ do: 'freeze', time: 1.5, telegraph: 0.6, repeat: 3, every: 2.6 }, open(1.4)]),
];
