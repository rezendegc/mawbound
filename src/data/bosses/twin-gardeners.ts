import type { BossDef } from '../boss-types';
import { ORCHARD_ROOM } from '../maps/orchard';
import type { Step } from '../pattern-types';
import { BOSS_TARGETS } from '../progression';

/** Which body acts: Briar on the left, Bloom on the right. */
type Who = 0 | 1;
const BRIAR: Who = 0;
const BLOOM: Who = 1;

const by = (who: Who, ...steps: Step[]): Step => ({ do: 'together', by: [who], tracks: [steps] });

/** They trade places; the green twin plants panes, then the other fires shots that turn on them and on the walls. */
const planting = (planter: Who, shooter: Who): readonly Step[] => [
  { do: 'swap', time: 0.8 },
  by(planter, { do: 'mirrors', count: 4, length: 40, time: 8, telegraph: 0.9 }),
  by(shooter,
    { do: 'telegraph', shape: 'cone', time: 0.6, spread: 110 },
    { do: 'bounce', count: 6, spread: 110, bounces: 2, speed: 92, repeat: 4, every: 1.1 },
    { do: 'wait', time: 1.4 }),
  { do: 'open', time: 1.8 },
];

/** Shears thrown out and back, first from one side, then from the other while the first still fly. */
const shears = (first: Who, second: Who): readonly Step[] => [first, second].map((who) => by(who,
  { do: 'telegraph', shape: 'cone', time: 0.6, spread: 100 },
  { do: 'boomerang', count: 5, spread: 100, reach: 150, speed: 120, radius: 6, color: 'orange' },
  { do: 'wait', time: 1.2 }));

const CRACKS: Step = { do: 'crack', width: 8, time: 4, telegraph: 0.9, repeat: 3, every: 1.1 };

/** Boss 4: two bodies on one health bar. Hitting the green one heals them both. */
export const TWIN_GARDENERS: BossDef = {
  id: 4,
  sprite: 'briar',
  name: 'TWIN GARDENERS',
  title: 'BRIAR AND BLOOM OF THE GLASS ORCHARD',
  radius: 13,
  seconds: BOSS_TARGETS[3]!.seconds,
  room: ORCHARD_ROOM,
  home: { x: 156, y: 96 },
  playerStart: { x: 240, y: 226 },
  twin: { sprite: 'bloom', home: { x: 324, y: 96 } },
  phases: [
    {
      // One plants, one shoots, and they trade places. Hit the one that shoots.
      from: 1,
      green: BLOOM,
      loop: [...planting(BRIAR, BLOOM), ...planting(BLOOM, BRIAR)],
    },
    {
      // Your reflection first; then shears from both sides, and a floor that splits.
      from: 0.65,
      green: BLOOM,
      first: [
        { do: 'setpiece', id: 'mirror' },
        { do: 'open', time: 1.6 },
      ],
      loop: [
        { do: 'swap', time: 0.8 },
        ...shears(BRIAR, BLOOM),
        { do: 'open', time: 2 },
        CRACKS,
        { do: 'open', time: 1.8 },
        { do: 'swap', time: 0.8 },
        { do: 'together', by: [BLOOM, BRIAR], tracks: [
          [
            { do: 'telegraph', shape: 'cone', time: 0.6, spread: 90 },
            { do: 'boomerang', count: 4, spread: 90, reach: 140, speed: 110, radius: 6, repeat: 2, every: 2, color: 'orange' },
            { do: 'wait', time: 1.6 },
          ],
          [{ do: 'wait', time: 0.6 }, { ...CRACKS, repeat: 2, every: 1.6 }],
        ] },
        { do: 'open', time: 2.2 },
      ],
    },
    {
      // Tennis against both; then joined by a beam, with nobody green any more.
      from: 0.3,
      heart: true,
      first: [
        { do: 'setpiece', id: 'rally' },
        { do: 'open', time: 1.6 },
      ],
      loop: [
        { do: 'together', by: [BRIAR, BLOOM], tracks: [
          [{ do: 'custom', id: 'twin-beam', telegraph: 0.9 }],
          [
            { do: 'wait', time: 1.6 },
            { do: 'telegraph', shape: 'circle', time: 0.7 },
            { do: 'flower', count: 9, period: 4.5, speed: 85, repeat: 3, every: 1.4 },
          ],
        ] },
        { do: 'open', time: 2.2 },
        { do: 'together', by: [BRIAR, BLOOM], tracks: [
          [{ do: 'move', to: 'home', speed: 90, time: 1.6 }],
          [{ do: 'move', to: 'home', speed: 90, time: 1.6 }],
        ] },
        ...shears(BLOOM, BRIAR),
        { do: 'open', time: 2.2 },
      ],
    },
  ],
};
