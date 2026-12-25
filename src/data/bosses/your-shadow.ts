import type { BossDef } from '../boss-types';
import { LIBRARY_ROOM } from '../maps/library';
import type { Step } from '../pattern-types';
import { BOSS_TARGETS } from '../progression';

/** Your dash: at you, almost at once. It does not hurt; what follows does. */
const DASH: Step = { do: 'move', to: 'player', speed: 380, time: 0.4 };
const DAGGER: Step = { do: 'custom', id: 'shadow-dagger', telegraph: 0.5 };
const SPEAR: Step = { do: 'custom', id: 'shadow-spear', telegraph: 0.5 };
const HOME: Step = { do: 'move', to: 'home', speed: 200, time: 1.2 };
const open = (time: number): Step => ({ do: 'open', time });

const GLAIVE: readonly Step[] = [
  { do: 'telegraph', shape: 'cone', time: 0.55, spread: 100 },
  { do: 'boomerang', count: 5, spread: 100, reach: 150, speed: 130, radius: 6, repeat: 2, every: 1.3, color: 'orange' },
  { do: 'wait', time: 1.4 },
];

const STAFF: readonly Step[] = [
  { do: 'telegraph', shape: 'circle', time: 0.6 },
  { do: 'snake', count: 7, sway: 14, period: 3.4, speed: 95, repeat: 34, every: 0.11, radius: 3 },
];

/** Boss 6: the prologue champion in your stolen set. It fights the way you used to. */
export const YOUR_SHADOW: BossDef = {
  id: 6,
  sprite: 'shadow',
  name: 'YOUR SHADOW',
  title: 'THE CHAMPION IN THE STARLESS LIBRARY',
  radius: 11,
  seconds: BOSS_TARGETS[5]!.seconds,
  room: LIBRARY_ROOM,
  home: { x: 240, y: 112 },
  playerStart: { x: 240, y: 226 },
  phases: [
    {
      // Dash, dagger, spear. Hits outside its openings charge its Burst.
      from: 1,
      feeds: { share: 0.05, radius: 52, telegraph: 0.8, active: 0.2 },
      loop: [
        DASH, DAGGER,
        open(1.6),
        SPEAR,
        open(1.5),
        HOME,
        { do: 'telegraph', shape: 'circle', time: 0.6 },
        { do: 'star', count: 7, speed: 90, repeat: 6, every: 0.55 },
        DASH, DAGGER,
        open(1.8),
      ],
    },
    {
      // It holds you, then plays tennis. After that your thrown weapons, and an eye that lets it walk up to you.
      from: 0.65,
      first: [
        { do: 'setpiece', id: 'cage', how: 'grab' },
        open(1.2),
        { do: 'setpiece', id: 'rally' },
        open(1.6),
      ],
      loop: [
        HOME, ...GLAIVE,
        open(1.6),
        ...STAFF,
        open(1.8),
        { do: 'together', tracks: [
          [{ do: 'freeze', time: 1.1, telegraph: 0.9 }],
          [{ do: 'wait', time: 1.3 }, { ...DASH, time: 0.6 }],
        ] },
        DAGGER,
        open(1.8),
      ],
    },
    {
      // What you took from the others, in the order you took it. Then their song.
      from: 0.3,
      heart: true,
      loop: [
        HOME,
        { do: 'wave', width: 90, speed: 115, telegraph: 0.6, repeat: 3, every: 0.95 },
        open(1.2),
        { do: 'move', to: 'player', speed: 140, time: 0.7 },
        { do: 'shockwave', speed: 110, width: 8, reach: 130, telegraph: 0.6 },
        open(1.3),
        HOME,
        { do: 'together', tracks: [
          [{ do: 'sweep', turn: 200, time: 3.4, width: 10, telegraph: 0.8 }],
          [{ do: 'wait', time: 1.2 }, { do: 'eruption', count: 5, radius: 20, telegraph: 0.8, repeat: 2, every: 1.2 }],
        ] },
        open(1.3),
        { do: 'mirrors', count: 4, length: 40, time: 6, telegraph: 0.7 },
        { do: 'telegraph', shape: 'cone', time: 0.6, spread: 110 },
        { do: 'bounce', count: 6, spread: 110, bounces: 2, speed: 95, repeat: 3, every: 1 },
        { do: 'wait', time: 1.2 },
        open(1.3),
        { do: 'telegraph', shape: 'circle', time: 0.6 },
        { do: 'custom', id: 'clock-spiral', telegraph: 0.5 },
        open(1.4),
        { do: 'setpiece', id: 'lanes', chart: 'shadowRow' },
        open(2.4),
      ],
    },
  ],
};
