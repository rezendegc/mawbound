/**
 * Stand-in music, one track per map until there is real audio: a bass layer that always plays and a drum
 * layer that joins in boss fights. Written like `loops.ts`: 16 steps per bar, bass digits are semitones above A.
 */
import type { LoopDef } from './setpiece-types';

const REST = '................';
const silent = [REST, REST, REST, REST];

export interface Track {
  base: LoopDef;
  drums: LoopDef;
}

const track = (bpm: number, bass: string[], kick: string, snare: string, hat: string): Track => ({
  base: { bpm, kick: silent, snare: silent, hat: silent, crash: silent, bass },
  drums: {
    bpm, kick: [kick, kick, kick, kick], snare: [snare, snare, snare, snare], hat: [hat, hat, hat, hat],
    crash: silent, bass: silent,
  },
});

export const TRACKS: Record<number, Track> = {
  1: track(96, ['0.......7.......', '5.......3.......', '0.......7.......', '8.......7.......'],
    'x.......x.x.....', '....x.......x...', 'x.o.x.o.x.o.x.o.'),
  2: track(84, ['0...........1...', '0...........3...', '5...........4...', '0...............'],
    'x.........x.....', '........x.......', '..o...o...o...o.'),
  3: track(112, ['0.0...0.3.....0.', '0.0...0.5.....3.', '0.0...0.3.....0.', '6...5...3...1...'],
    'x...x...x...x...', '....x.......x..o', 'o.x.o.x.o.x.o.x.'),
  4: track(104, ['0.7.c.7.0.7.c.7.', '5.c.h.c.5.c.h.c.', '3.a.f.a.3.a.f.a.', '7.e.j.e.7.e.j.e.'],
    'x.........x.....', '....x.......x...', 'x.x.x.x.x.x.x.x.'),
  5: track(120, ['0...0...0...0...', '5...5...5...5...', '7...7...7...7...', '3...3...5...5...'],
    'x...x...x...x...', '....x.......x...', 'o.o.o.o.o.o.o.o.'),
  6: track(76, ['0.......3.......', '2.......1.......', '0.......8.......', '6.......7.......'],
    'x...............', '........o.......', '....o.......o...'),
  7: track(132, ['0.0.7.0.8.0.7.0.', '5.5.c.5.7.5.3.5.', '0.0.7.0.8.0.a.8.', '7...7...8...b...'],
    'x..x..x.x..x..x.', '....x.......x.xx', 'x.x.x.x.x.x.x.x.'),
};
