import type { BossDef } from '../boss-types';
import { FOUNDRY_ROOM } from '../maps/foundry';
import type { Step } from '../pattern-types';
import { BOSS_TARGETS } from '../progression';

const SWEEP: Step = { do: 'sweep', turn: 200, time: 3.6, width: 10, telegraph: 0.9 };

const ERUPT: Step = { do: 'eruption', count: 6, radius: 22, telegraph: 0.9, repeat: 3, every: 1 };

/** Sparks falling from the far wall; the warning is at the edge they come from. */
const EMBERS: readonly Step[] = [
  { do: 'telegraph', shape: 'edge', from: 'top', time: 0.8 },
  { do: 'rain', from: 'top', count: 6, columns: 14, speed: 62, repeat: 8, every: 0.5, color: 'orange' },
];

const gust = (way: 'in' | 'out'): Step => ({ do: 'gust', way, speed: 32, time: 4.5, telegraph: 0.8 });

/** Boss 3, a living furnace built into the wall. It never moves: the floor is the enemy. */
export const THE_BELLOWS: BossDef = {
  id: 3,
  sprite: 'bellows',
  name: 'THE BELLOWS',
  title: 'THE HEART OF THE EMBER FOUNDRY',
  radius: 18,
  seconds: BOSS_TARGETS[2]!.seconds,
  room: FOUNDRY_ROOM,
  home: { x: 240, y: 66 },
  playerStart: { x: 240, y: 226 },
  phases: [
    {
      // A beam that sweeps the floor, then vents bursting under it; each alone first, then together.
      from: 1,
      loop: [
        SWEEP,
        { do: 'open', time: 1.8 },
        ERUPT,
        { do: 'open', time: 1.8 },
        { do: 'together', tracks: [
          [{ do: 'sweep', turn: 160, time: 3.6, width: 10, telegraph: 0.9 }],
          [{ do: 'wait', time: 1.2 }, { do: 'eruption', count: 4, radius: 20, telegraph: 0.9, repeat: 2, every: 1.4 }],
        ] },
        { do: 'open', time: 2.2 },
      ],
    },
    {
      // It breathes out and in, and both you and the embers go with it.
      from: 0.65,
      loop: [
        { do: 'together', tracks: [[gust('out')], EMBERS] },
        { do: 'open', time: 2 },
        { do: 'together', tracks: [
          [gust('in')],
          [{ do: 'wait', time: 0.8 }, ERUPT],
        ] },
        { do: 'open', time: 2 },
        { do: 'together', tracks: [[gust('in')], EMBERS] },
        { do: 'open', time: 2.2 },
      ],
    },
    {
      // The belt runs; then the floor closes in, checkered, with volleys from the furnace.
      from: 0.3,
      heart: true,
      first: [
        { do: 'setpiece', id: 'chase' },
        { do: 'open', time: 1.6 },
      ],
      loop: [
        { do: 'telegraph', shape: 'circle', time: 0.8 },
        { do: 'star', count: 6, speed: 60, repeat: 5, every: 0.9, color: 'orange' },
        { do: 'open', time: 1.8 },
        { do: 'together', tracks: [
          [{ do: 'shrink', width: 320, height: 176, time: 1.5, hold: 7, telegraph: 1 }],
          [{ do: 'wait', time: 2 }, { do: 'checker', tile: 48, telegraph: 1.1, repeat: 4, every: 1.5 }],
          [
            { do: 'wait', time: 1.5 },
            { do: 'telegraph', shape: 'circle', time: 0.8 },
            { do: 'star', count: 5, speed: 55, repeat: 5, every: 1.1, color: 'orange' },
          ],
        ] },
        { do: 'open', time: 2.4 },
      ],
    },
  ],
};
