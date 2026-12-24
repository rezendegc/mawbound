import type { PatternDef, Step } from '../pattern-types';

/** Easy is meant for map 1, hard for maps 4 and later. */
const pattern = (id: string, easy: Step[], hard: Step[]): PatternDef => ({ id, kind: 'projectile', easy, hard });
const open = (time: number): Step => ({ do: 'open', time });
const wait = (time: number): Step => ({ do: 'wait', time });
const circle = (time: number): Step => ({ do: 'telegraph', shape: 'circle', time });
const cone = (time: number, spread: number): Step => ({ do: 'telegraph', shape: 'cone', time, spread });

export const PROJECTILE_PATTERNS: readonly PatternDef[] = [
  pattern('fan', [
    cone(0.7, 60),
    { do: 'fan', count: 5, spread: 60, speed: 80, repeat: 3, every: 0.8 },
    wait(0.8), open(1.5),
  ], [
    cone(0.5, 80),
    { do: 'fan', count: 9, spread: 80, speed: 125, repeat: 5, every: 0.55 },
    wait(0.4), open(1.2),
  ]),
  pattern('ring', [
    circle(0.7),
    { do: 'ring', count: 24, gap: 40, speed: 75, repeat: 3, every: 0.9 },
    wait(0.8), open(1.8),
  ], [
    circle(0.5),
    { do: 'ring', count: 34, gap: 34, speed: 115, repeat: 6, every: 0.6, radius: 3 },
    wait(0.4), open(1.4),
  ]),
  pattern('spiral', [
    circle(0.7),
    { do: 'spiral', arms: 2, turn: 13, speed: 70, repeat: 40, every: 0.12 },
    wait(0.8), open(1.8),
  ], [
    circle(0.5),
    { do: 'spiral', arms: 4, turn: 9, speed: 105, repeat: 60, every: 0.1, color: 'orange' },
    wait(0.4), open(1.4),
  ]),
  pattern('counterspiral', [
    circle(0.7),
    { do: 'counterspiral', arms: 2, turn: 14, speed: 70, repeat: 26, every: 0.2 },
    wait(0.8), open(1.8),
  ], [
    circle(0.5),
    { do: 'counterspiral', arms: 3, turn: 11, speed: 100, repeat: 36, every: 0.15, radius: 3 },
    wait(0.4), open(1.4),
  ]),
  pattern('star', [
    circle(0.7),
    { do: 'star', count: 6, speed: 80, repeat: 8, every: 0.5, radius: 6 },
    wait(0.8), open(1.5),
  ], [
    circle(0.5),
    { do: 'star', count: 8, speed: 130, repeat: 16, every: 0.28, radius: 6, color: 'orange' },
    wait(0.4), open(1.2),
  ]),
  pattern('flower', [
    circle(0.8),
    { do: 'flower', count: 10, period: 5, speed: 80, repeat: 3, every: 1 },
    wait(3), open(2),
  ], [
    circle(0.5),
    { do: 'flower', count: 16, period: 4.5, speed: 120, repeat: 5, every: 0.6 },
    wait(2.5), open(1.5),
  ]),
  pattern('rain', [
    { do: 'telegraph', shape: 'edge', from: 'top', time: 0.7 },
    { do: 'rain', from: 'top', count: 5, columns: 26, speed: 75, repeat: 18, every: 0.3 },
    wait(1.5), open(2),
  ], [
    { do: 'telegraph', shape: 'edge', from: 'top', time: 0.5 },
    { do: 'rain', from: 'top', count: 7, columns: 32, speed: 120, repeat: 40, every: 0.16, radius: 3 },
    wait(0.8), open(1.5),
  ]),
  pattern('snake', [
    circle(0.7),
    { do: 'snake', count: 6, sway: 14, period: 4, speed: 75, repeat: 45, every: 0.13 },
    wait(0.8), open(1.8),
  ], [
    circle(0.5),
    { do: 'snake', count: 9, sway: 14, period: 3.2, speed: 115, repeat: 75, every: 0.09, radius: 3, color: 'orange' },
    wait(0.4), open(1.4),
  ]),
  pattern('stopgo', [
    circle(0.7),
    { do: 'stopgo', count: 14, spread: 360, after: 1, hold: 0.8, then: 'aim', speed: 80, repeat: 2, every: 1.6 },
    wait(2.4), open(1.5),
  ], [
    circle(0.5),
    { do: 'stopgo', count: 20, spread: 360, after: 0.8, hold: 0.6, then: 'aim', speed: 125, repeat: 4, every: 1 },
    wait(1.8), open(1.2),
  ]),
  pattern('split', [
    cone(0.7, 40),
    { do: 'split', count: 1, spread: 0, after: 1.1, into: 12, intoSpeed: 70, speed: 75, radius: 10, repeat: 3, every: 1.1, color: 'orange' },
    wait(1.8), open(1.5),
  ], [
    cone(0.5, 70),
    { do: 'split', count: 3, spread: 70, after: 0.9, into: 16, intoSpeed: 100, speed: 110, radius: 10, repeat: 4, every: 1, color: 'orange' },
    wait(1.4), open(1.2),
  ]),
  pattern('homing', [
    cone(0.7, 90),
    { do: 'homing', count: 2, spread: 60, turn: 75, time: 3.5, speed: 75, radius: 6, repeat: 3, every: 0.9 },
    wait(2.2), open(1.5),
  ], [
    cone(0.5, 120),
    { do: 'homing', count: 4, spread: 120, turn: 50, time: 3, speed: 110, radius: 6, repeat: 4, every: 0.8 },
    wait(1.8), open(1.2),
  ]),
  pattern('boomerang', [
    cone(0.7, 60),
    { do: 'boomerang', count: 3, spread: 60, reach: 130, speed: 90, radius: 6, repeat: 2, every: 1.4, color: 'orange' },
    wait(4), open(1.5),
  ], [
    cone(0.5, 120),
    { do: 'boomerang', count: 7, spread: 120, reach: 170, speed: 150, radius: 6, repeat: 3, every: 1, color: 'orange' },
    wait(2.8), open(1.2),
  ]),
  pattern('bounce', [
    cone(0.7, 90),
    { do: 'bounce', count: 5, spread: 100, bounces: 1, speed: 80, repeat: 3, every: 1 },
    wait(2.5), open(1.5),
  ], [
    cone(0.5, 140),
    { do: 'bounce', count: 9, spread: 150, bounces: 2, speed: 120, repeat: 4, every: 0.8 },
    wait(2.5), open(1.2),
  ]),
];

/** Fills the room with 1,500 bullets that never leave, to measure drawing speed. Not a real attack. */
export const STRESS: PatternDef = pattern('stress', [
  { do: 'bounce', count: 100, spread: 360, aim: 'random', bounces: 1e9, speed: 60, repeat: 15, every: 0.1 },
  open(1e9),
], []);
