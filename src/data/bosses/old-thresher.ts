import type { BossDef } from '../boss-types';
import { MEADOW_ROOM } from '../maps/meadow';
import { BOSS_TARGETS } from '../progression';

/** Boss 1, a scarecrow with a scythe. Teaches the basics honestly. The example to copy for later bosses. */
export const OLD_THRESHER: BossDef = {
  id: 1,
  sprite: 'thresher',
  name: 'OLD THRESHER',
  title: 'REAPER OF THE HOLLOW MEADOW',
  radius: 14,
  seconds: BOSS_TARGETS[0]!.seconds,
  room: MEADOW_ROOM,
  home: { x: 240, y: 130 },
  playerStart: { x: 240, y: 226 },
  phases: [
    {
      // Seeds in his hands, roots at your feet. Then his scythe sticks in the ground.
      from: 1,
      loop: [
        { do: 'telegraph', shape: 'cone', time: 0.8, spread: 60 },
        { do: 'fan', count: 5, spread: 60, speed: 80, repeat: 3, every: 0.75 },
        { do: 'wait', time: 0.5 },
        { do: 'footfall', radius: 18, telegraph: 0.75, repeat: 6, every: 0.5 },
        { do: 'open', time: 2.2 },
        { do: 'together', tracks: [
          [
            { do: 'telegraph', shape: 'cone', time: 0.8, spread: 84 },
            { do: 'fan', count: 7, spread: 84, speed: 75, repeat: 4, every: 1 },
          ],
          [{ do: 'wait', time: 1.2 }, { do: 'footfall', radius: 18, telegraph: 0.8, repeat: 5, every: 0.65 }],
        ] },
        { do: 'open', time: 2.4 },
      ],
    },
    {
      // Crows feed him; then every swing sends a wave, over rows of wheat with gaps.
      from: 0.65,
      first: [
        { do: 'setpiece', id: 'leeches', count: 3 },
        { do: 'open', time: 1.2 },
      ],
      loop: [
        { do: 'wave', width: 80, speed: 85, telegraph: 0.8, repeat: 4, every: 0.95 },
        { do: 'open', time: 1.1 },
        { do: 'tide', gaps: 2, gapSize: 46, speed: 75, thickness: 14, telegraph: 0.9 },
        { do: 'open', time: 1.1 },
        { do: 'together', tracks: [
          [{ do: 'tide', gaps: 2, gapSize: 50, speed: 70, thickness: 14, telegraph: 1, repeat: 2, every: 3 }],
          [
            { do: 'wait', time: 1.4 },
            { do: 'telegraph', shape: 'cone', time: 0.7, spread: 70 },
            { do: 'fan', count: 5, spread: 70, speed: 75, repeat: 4, every: 1.15 },
          ],
        ] },
        { do: 'open', time: 1.9 },
      ],
    },
    {
      // He lets go of his post and walks at you, spinning, and hay bales roll through.
      from: 0.3,
      heart: true,
      loop: [
        { do: 'together', tracks: [
          [
            { do: 'telegraph', shape: 'circle', time: 0.8 },
            { do: 'spiral', arms: 1, turn: 13, speed: 65, repeat: 75, every: 0.08 },
          ],
          [{ do: 'wait', time: 0.8 }, { do: 'move', to: 'player', speed: 28, time: 6 }],
          [{ do: 'wait', time: 2.2 }, { do: 'boulder', radius: 16, speed: 105, telegraph: 0.8, damage: 2, repeat: 2, every: 2 }],
        ] },
        { do: 'open', time: 2.4 },
        { do: 'together', tracks: [
          [
            { do: 'telegraph', shape: 'circle', time: 0.8 },
            { do: 'spiral', arms: 1, turn: -16, speed: 70, repeat: 70, every: 0.08 },
          ],
          [{ do: 'wait', time: 0.8 }, { do: 'move', to: 'player', speed: 34, time: 5.5 }],
          [{ do: 'wait', time: 1.6 }, { do: 'footfall', radius: 18, telegraph: 0.85, repeat: 5, every: 0.8 }],
        ] },
        { do: 'open', time: 2.4 },
      ],
    },
  ],
};
