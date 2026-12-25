import type { BossDef } from '../boss-types';
import { CHAPEL_ROOM } from '../maps/chapel';
import type { Step } from '../pattern-types';
import { BOSS_TARGETS } from '../progression';

const BPM = { first: 110, second: 120, third: 130 } as const;

/** Seconds of `count` beats at `bpm`. Every time in a phase is a multiple of half a beat. */
const beats = (bpm: number) => (count: number): number => (count * 60) / bpm;

const a = beats(BPM.first);
const b = beats(BPM.second);
const c = beats(BPM.third);

/** The ring of the bell. Fast enough that a dash is ready again for the next bar. */
const BELL = { speed: 140, width: 8, reach: 170 } as const;

/** Warned by the boss's glow, then one beat of rest before the custom step's first bar. */
const bars = (beat: (n: number) => number, id: string): Step[] => [
  { do: 'telegraph', shape: 'circle', time: beat(2) },
  { do: 'custom', id, telegraph: beat(1) },
];

/** Boss 5, a clock face. The main rhythm boss: everything lands on the beat, and can be read with the sound off. */
export const METRONOME: BossDef = {
  id: 5,
  sprite: 'metronome',
  name: 'THE METRONOME',
  title: 'KEEPER OF TIME IN THE CLOCKWORK CHAPEL',
  radius: 16,
  seconds: BOSS_TARGETS[4]!.seconds,
  room: CHAPEL_ROOM,
  home: { x: 240, y: 112 },
  playerStart: { x: 240, y: 226 },
  phases: [
    {
      from: 1,
      bpm: BPM.first,
      loop: [
        // Two bars of stars alone first, then with the ticks between them.
        ...bars(a, 'clock-stars'),
        { do: 'open', time: a(4) },
        ...bars(a, 'clock-ticks'),
        { do: 'open', time: a(4) },
      ],
    },
    {
      from: 0.65,
      bpm: BPM.second,
      first: [
        { do: 'setpiece', id: 'lanes', chart: 'metronomeRow' },
        { do: 'open', time: b(3) },
      ],
      loop: [
        { do: 'together', tracks: [
          [{ do: 'custom', id: 'clock-hands', telegraph: b(2) }],
          [{ do: 'shockwave', ...BELL, telegraph: b(2) }],
        ] },
        { do: 'open', time: b(3) },
        // Then the bell alone, on each bar.
        { do: 'shockwave', ...BELL, telegraph: b(2), repeat: 3, every: b(4) },
        { do: 'open', time: b(4) },
        { do: 'move', to: 'player', speed: 60, time: b(3) },
        { do: 'move', to: 'home', speed: 80, time: b(4) },
        { do: 'open', time: b(2) },
      ],
    },
    {
      from: 0.3,
      bpm: BPM.third,
      heart: true,
      first: [
        { do: 'setpiece', id: 'lanes', chart: 'metronomeCross' },
        { do: 'open', time: c(3) },
      ],
      loop: [
        ...bars(c, 'clock-spiral'),
        { do: 'open', time: c(4) },
        { do: 'together', tracks: [
          bars(c, 'clock-spiral'),
          [{ do: 'wait', time: c(3) }, { do: 'footfall', radius: 18, telegraph: c(2), repeat: 4, every: c(2) }],
        ] },
        { do: 'open', time: c(5) },
      ],
    },
  ],
};
