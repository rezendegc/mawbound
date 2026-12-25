import type { BossDef } from '../boss-types';
import { MINE_ROOM } from '../maps/mine';
import type { Step } from '../pattern-types';
import { BOSS_TARGETS } from '../progression';

/** A leap at the player: the ring spreads from where it lands. */
const LEAP: readonly Step[] = [
  { do: 'move', to: 'player', speed: 100, time: 0.8 },
  { do: 'shockwave', speed: 80, width: 8, reach: 100, telegraph: 0.7 },
];

/** One lantern's arm; the other turns the opposite way. */
const beam = (turn: number): readonly Step[] => [
  { do: 'telegraph', shape: 'circle', time: 0.8 },
  { do: 'spiral', arms: 2, turn, speed: 50, repeat: 12, every: 0.3, color: 'orange' },
  { do: 'open', time: 2 },
];

/** Boss 2, an anglerfish with the only light in the mine. The first rhythm boss. */
export const LANTERNMAW: BossDef = {
  id: 2,
  sprite: 'lanternmaw',
  name: 'LANTERNMAW',
  title: 'THE LIGHT IN THE DROWNED MINE',
  radius: 15,
  seconds: BOSS_TARGETS[1]!.seconds,
  room: MINE_ROOM,
  home: { x: 240, y: 110 },
  playerStart: { x: 240, y: 226 },
  phases: [
    {
      // Rings of light, a leap that must be dashed, and a thrown net.
      from: 1,
      loop: [
        { do: 'telegraph', shape: 'circle', time: 0.8 },
        { do: 'ring', count: 20, gap: 60, drift: 45, speed: 70, repeat: 4, every: 0.9 },
        { do: 'open', time: 1.6 },
        ...LEAP,
        ...LEAP,
        { do: 'open', time: 2.2 },
        { do: 'setpiece', id: 'cage', how: 'thrown' },
        { do: 'open', time: 1.6 },
      ],
    },
    {
      // It surfaces and spits to the beat, then puts its light out: only what it throws glows.
      from: 0.65,
      dark: true,
      first: [
        { do: 'setpiece', id: 'lanes', chart: 'lantern' },
        { do: 'open', time: 1.2 },
      ],
      loop: [
        { do: 'telegraph', shape: 'circle', time: 0.8 },
        { do: 'homing', count: 4, spread: 360, speed: 50, turn: 55, time: 2.5, radius: 6, repeat: 3, every: 1.3 },
        { do: 'open', time: 1.8 },
        { do: 'surge', speed: 80, thickness: 14, telegraph: 1.1 },
        { do: 'open', time: 1.8 },
        { do: 'together', tracks: [
          [
            { do: 'telegraph', shape: 'circle', time: 0.8 },
            { do: 'ring', count: 16, gap: 70, drift: 40, speed: 65, repeat: 3, every: 1.2 },
          ],
          [{ do: 'wait', time: 1.2 }, { do: 'footfall', radius: 18, telegraph: 0.8, repeat: 4, every: 0.8 }],
        ] },
        { do: 'open', time: 2.2 },
      ],
    },
    {
      // Two lanterns turn against each other. Break one to stun it.
      from: 0.3,
      heart: true,
      lanterns: {
        health: 90, relight: 12, stun: 3,
        lamps: [{ offset: { x: -80, y: 14 }, steps: beam(13) }, { offset: { x: 80, y: 14 }, steps: beam(-13) }],
      },
      loop: [
        { do: 'wait', time: 2 },
        ...LEAP,
        { do: 'open', time: 2.2 },
        { do: 'move', to: 'home', speed: 60, time: 2 },
        { do: 'footfall', radius: 18, telegraph: 0.8, repeat: 4, every: 0.7 },
        { do: 'open', time: 2.2 },
      ],
    },
  ],
};
