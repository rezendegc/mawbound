import type { BossDef, BossPhase } from '../boss-types';
import { PALETTE } from '../palette';
import { BOSS_TARGETS } from '../progression';

/** The plaza before the Maw took it. The finale uses the same arena, in ruins. */
export const PLAZA_ROOM = { x: 32, y: 32, width: 416, height: 224 };

/** Hollow Hands: he drifts after you while the floor and the air do the work. */
const HOLLOW_HANDS: BossPhase = {
  from: 1,
  loop: [
    { do: 'together', tracks: [
      [
        { do: 'telegraph', shape: 'circle', time: 0.7 },
        { do: 'counterspiral', arms: 2, turn: 13, speed: 90, repeat: 34, every: 0.15, radius: 3 },
      ],
      [{ do: 'move', to: 'player', speed: 40, time: 5 }],
    ] },
    { do: 'open', time: 1.5 },
    { do: 'wave', width: 100, speed: 110, telegraph: 0.65, repeat: 5, every: 1 },
    { do: 'open', time: 1.4 },
    { do: 'together', tracks: [
      [
        { do: 'telegraph', shape: 'cone', time: 0.65, spread: 90 },
        { do: 'fan', count: 7, spread: 90, speed: 105, repeat: 6, every: 0.75 },
      ],
      [{ do: 'wait', time: 1 }, { do: 'footfall', radius: 20, telegraph: 0.65, repeat: 7, every: 0.6 }],
      [{ do: 'move', to: 'player', speed: 30, time: 4 }],
    ] },
    { do: 'open', time: 1.8 },
  ],
};

/** Theft: he takes abilities for a while, throws cages, and feeds on the townsfolk. */
const THEFT: BossPhase = {
  from: 0.7,
  steals: 10,
  first: [
    { do: 'setpiece', id: 'lanes', chart: 'medium' },
    { do: 'open', time: 1.5 },
  ],
  loop: [
    { do: 'together', tracks: [
      [
        { do: 'telegraph', shape: 'circle', time: 0.7 },
        { do: 'ring', count: 26, gap: 48, speed: 100, repeat: 5, every: 0.95, radius: 3 },
      ],
      [{ do: 'wait', time: 1.2 }, { do: 'boulder', radius: 18, speed: 130, telegraph: 0.7, damage: 2, repeat: 3, every: 1.4 }],
    ] },
    { do: 'open', time: 1.5 },
    { do: 'setpiece', id: 'cage', how: 'thrown' },
    { do: 'open', time: 1.2 },
    { do: 'together', tracks: [
      [
        { do: 'telegraph', shape: 'cone', time: 0.65, spread: 70 },
        { do: 'homing', count: 3, spread: 70, turn: 50, time: 2.2, speed: 95, radius: 6, repeat: 3, every: 1.3 },
      ],
      [{ do: 'wait', time: 0.8 }, { do: 'eruption', count: 9, radius: 26, telegraph: 0.85, repeat: 3, every: 1.2 }],
    ] },
    { do: 'open', time: 1.8 },
    { do: 'setpiece', id: 'leeches', count: 2, look: 'folk' },
    { do: 'open', time: 1.5 },
  ],
};

/** The Maw: walls close in, pieces of the other maps fall out of it, and the floor has to be remembered. */
const THE_MAW: BossPhase = {
  from: 0.4,
  assists: true,
  first: [
    { do: 'setpiece', id: 'sequence', tiles: [4, 6] },
    { do: 'open', time: 1.8 },
  ],
  loop: [
    { do: 'together', tracks: [
      [{ do: 'shrink', width: 250, height: 150, time: 2.5, hold: 5.5, telegraph: 0.8 }],
      [
        { do: 'wait', time: 1.4 },
        { do: 'telegraph', shape: 'circle', time: 0.6 },
        { do: 'star', count: 9, speed: 90, repeat: 9, every: 0.65, radius: 4 },
      ],
      [{ do: 'wait', time: 2.4 }, { do: 'footfall', radius: 20, telegraph: 0.65, repeat: 6, every: 0.85 }],
    ] },
    { do: 'open', time: 1.5 },
    { do: 'together', tracks: [
      [{ do: 'boulder', falls: true, radius: 16, speed: 125, telegraph: 0.7, repeat: 9, every: 0.75 }],
      [
        { do: 'wait', time: 0.8 },
        { do: 'telegraph', shape: 'cone', time: 0.6, spread: 80 },
        { do: 'fan', count: 6, spread: 80, speed: 100, repeat: 6, every: 0.95 },
      ],
    ] },
    { do: 'open', time: 1.5 },
    { do: 'together', tracks: [
      [
        { do: 'telegraph', shape: 'circle', time: 0.6 },
        { do: 'ring', count: 30, gap: 54, speed: 95, repeat: 7, every: 0.9, radius: 3 },
      ],
      [{ do: 'wait', time: 1.2 }, { do: 'crack', width: 10, time: 1.5, telegraph: 0.85, repeat: 3, every: 1.8 }],
    ] },
    { do: 'open', time: 1.5 },
    { do: 'setpiece', id: 'sequence', tiles: [7] },
    { do: 'open', time: 1.8 },
  ],
};

/** Hollow: nothing left but bullets. Three patterns, each denser than any before. */
const HOLLOW: BossPhase = {
  from: 0.15,
  heart: true,
  first: [
    { do: 'setpiece', id: 'lanes', chart: 'vael' },
    { do: 'open', time: 2 },
  ],
  loop: [
    { do: 'telegraph', shape: 'circle', time: 0.6 },
    { do: 'counterspiral', arms: 5, turn: 11, speed: 85, repeat: 48, every: 0.13, radius: 3 },
    { do: 'open', time: 1.4 },
    { do: 'telegraph', shape: 'circle', time: 0.6 },
    { do: 'ring', count: 36, gap: 32, drift: 40, speed: 90, repeat: 13, every: 0.42, radius: 3 },
    { do: 'open', time: 1.4 },
    { do: 'telegraph', shape: 'circle', time: 0.6 },
    { do: 'snake', count: 13, sway: 14, period: 3.2, speed: 90, repeat: 60, every: 0.1, radius: 3 },
    { do: 'open', time: 1.6 },
  ],
};

/** Shared by the prologue and the finale. */
const VAEL = {
  id: 7,
  sprite: 'vael',
  name: 'VAEL',
  title: 'THE HOLLOW MAGE',
  radius: 13,
  seconds: BOSS_TARGETS[6]!.seconds,
  room: PLAZA_ROOM,
  home: { x: 240, y: 118 },
  playerStart: { x: 240, y: 220 },
};

/** The first two phases of the finale; it is over when he is down to 40%. */
export const VAEL_PROLOGUE: BossDef = { ...VAEL, end: 0.4, phases: [HOLLOW_HANDS, { ...THEFT, heart: true }] };

/** The finale: all four phases, in what is left of the plaza. */
export const VAEL_FINALE: BossDef = {
  ...VAEL,
  phases: [HOLLOW_HANDS, THEFT, THE_MAW, HOLLOW],
  colors: { floor: PALETTE.k, tile: PALETTE.f, cracks: PALETTE.m },
  talk: { before: 'finaleIntro', after: 'finaleWin' },
};
