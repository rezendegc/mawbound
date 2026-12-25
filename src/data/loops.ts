import type { LoopDef, LoopId } from './setpiece-types';

const REST = '................';

/**
 * Stand-in music in A minor until there is real audio. Three bars of groove, then a bar with a fill.
 * The crash on beat 16 is where charts put their dash.
 */
export const LOOPS: Record<LoopId, LoopDef> = {
  100: {
    bpm: 100,
    kick: ['x.....x...x.....', 'x.....x...x.....', 'x.....x...x.....', 'x.....x...x.x...'],
    snare: ['....x.......x..o', '....x.......x...', '....x.......x..o', '....x..o.o..x...'],
    hat: ['x.o.x.o.x.o.x.o.', 'x.o.x.o.x.o.x.oo', 'x.o.x.o.x.o.x.o.', 'x.o.x.o.x.o.....'],
    crash: [REST, REST, REST, '............x...'],
    bass: ['0...0.0.3...5...', '0...0.0.3...7.5.', '0...0.0.3...5...', '3...5...7...0...'],
  },
  120: {
    bpm: 120,
    kick: ['x...x...x...x...', 'x...x...x...x...', 'x...x...x...x...', 'x...x...x...x.x.'],
    snare: ['....x.......x...', '....x.......x..o', '....x.......x...', '....x..o.o..x...'],
    hat: ['o.x.o.x.o.x.o.x.', 'o.x.o.x.o.x.o.x.', 'o.x.o.x.o.x.o.x.', 'o.x.o.x.o.x.....'],
    crash: [REST, REST, REST, '............x...'],
    bass: ['0...7...0...7...', '3...7...3...7...', '5...0...5...0...', '7...5...3...0...'],
  },
  130: {
    bpm: 130,
    kick: ['x.........x.....', 'x.........x.....', 'x.........x.....', 'x.....x...x.x...'],
    snare: ['....x..o.o..x...', '....x..o.o..x..o', '....x..o.o..x...', '....x..o.xoxx...'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.xo', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.....'],
    crash: [REST, REST, REST, '............x...'],
    bass: ['0.....0.3...5...', '7.....7.5...3...', '0.....0.3...5...', '3...5...7...0...'],
  },
  150: {
    bpm: 150,
    kick: ['x...x...x...x.x.', 'x...x...x...x...', 'x...x...x...x.x.', 'x...x...x.x.x...'],
    snare: ['....x..o....x...', '....x..o....x..o', '....x..o....x...', '....x.xoxxoxx...'],
    hat: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.x.xo', 'x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.....'],
    crash: [REST, REST, REST, '............x...'],
    bass: ['0.0.7.0.3.0.5.0.', '0.0.7.0.8.7.5.3.', '0.0.7.0.3.0.5.0.', '3.3.5.5.7.7.0...'],
  },
};
