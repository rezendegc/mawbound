import type { ChartDef } from './setpiece-types';

/**
 * One line per beat, one character per square:
 *   . free   x red   = long red   G gold   S striped (the whole line: dash)
 * Neighboring reds are drawn as one wide red.
 * Row reads left to right. Cross reads left, up, center, down, right.
 * The player starts in the middle, also after a turn to the other layout, which needs one empty bar. Blank lines separate bars; four bars are one pass of the loop.
 * Following the gold plays a tune: each square is a note of the loop's scale.
 */
const chart = (text: string): readonly string[] => text.trim().split(/\s+/);

const EASY = chart(`
..G.. ..... ...G. .....
..G.. ..... .G... .....
..G.. ..x.. ...G. ...xx
..G.. xxx.. ...G. SSSSS

...G. ..G.. .G... x....
.G... ..G.. ...G. ....x
.==.. .==G. .==.G ....x
...G. ..G.. ..G.. SSSSS
`);

const MEDIUM = chart(`
..G.. ...G. x.x.G xx...
..G.. .G... G.x.x ...xx
..G.. .x.G. xxx.G x.x.x
xxG.. .Gxx. .G.xx SSSSS

.Gx.. x.Gx. .Gx.. x..xx
..xG. .xGx. ..xG. xx..x
==.G. ==x.G ==.G. ..G..
.Gxx. x.G.x xx.G. SSSSS
`);

const HARD = chart(`
..G.. .G... ..G.. ...G.
..G.. G.... ..G.. ....G
xxG.. .Gx.. x.G.x ..x.G
.xGx. G.x.x x.Gx. SSSSS

.Gx.. x.xxx xxG.x xxxG.
..G.. ..x.G x.G.. G.xx.
.=G=. G=.=. .=G=. .=.=G
..G.. xGx.x .xGxx SSSSS
`);

/** Map 2's arena: the boss's figure with nothing else going on. */
const MINE_INTRO = chart(`
..G.. .Gx.. ..G.. ..xG.
..G.. .Gx.. ..G.. xx.xx
.Gx.. G.x.. .Gx.. ..G..
..xG. ..x.G ..xG. SSSSS
`);

/** Lanternmaw: a rocking figure (middle, left, middle, right), repeated, then carried to the edges. */
const LANTERN = chart(`
..G.. .G... ..G.. ...G.
x.G.. .Gx.. ..G.x ..xG.
..G.x .Gx.. G.x.. .Gx..
x.G.. ..xG. ..x.G SSSSS

..xGx ..G.x .Gx.. x.G..
..xG. .xGx. ..xG. ..x.G
...G. x.G.. .Gx.. G.x..
=G..x =.G.x =..G. SSSSS
`);

/** Map 5's arena: the boss's swinging figure, slower to vary. */
const CHAPEL_INTRO = chart(`
..G.. .Gx.. ..G.. ..xG.
x.G.. .Gx.. x.G.x ..xG.
.xGx. .Gx.. .xGx. ..xG.
..G.. .Gx.x x.G.. SSSSS
`);

/** The Metronome: tick, tock, out to each side. Repeated, then swung wide, then with long reds. */
const METRONOME_ROW = chart(`
.G... x...x ...G. x...x
.G... x..xx ...G. xx..x
.Gx.. xx.xx ..xG. xx..x
.Gx.. ..G.. ...G. SSSSS

...G. ....G ...G. ..G..
..xG. .xGx. .Gx.. .Gx.x
=.G.x =..G. =...G =..G.
..xG. .xGx. x.G.x SSSSS
`);

/** The same swing on the cross: left, center, right, center, then up and down. */
const METRONOME_CROSS = chart(`
G.... ..G.. ....G ..G..
G.x.. ..Gx. ..x.G .xG..
.G... ..G.. ...G. ..G..
Gx... .xGx. ...xG SSSSS

..x.G .xG.. G.x.. .xG..
.Gx.. x.G.x ..xG. x.G..
G.x.. ..G.. .Gx.. ..G..
..Gx. .xG.. G.x.x SSSSS
`);

/** Your Shadow, 8 bars: the lantern's rocking, the clock's swing, then both carried to the edges. */
const SHADOW_ROW = chart(`
..G.. .G... ..G.. ...G.
x.G.. .Gx.. ..G.x ..xG.
x...x .G... x...x ...G.
x..xx .G..x ..G.. SSSSS

..xGx ..G.x .Gx.. G.x..
.Gx.. x.G.x ..xG. ..x.G
=..G. =.G.x =..G. =...G
..xG. .xGx. x.G.x SSSSS
`);

/** Vael: out and back in, on squares that keep changing shape. Row, cross, row. */
const VAEL = chart(`
..G.. .Gx.. G.x.. .Gx..
..G.x ...G. x...G x..G.
x.G.. .Gx.. ..G.x ..xG.
..xGx xxG.x xxG.x SSSSS

..... ..... ..... .....
G.x.. .xG.. ..x.G ..Gx.
.Gx.. ..G.. x.xG. x.G.x
..x.G .xG.. Gxx.. SSSSS

..... ..... ..... .....
.Gx.. G.x.x .Gx.. ..G.x
=..G. =.x.G =.xG. =.G..
.xGx. .Gx.x x.G.x SSSSS
`);

export const CHARTS = {
  vael: { layout: 'row', bpm: 150, rows: VAEL, turns: [{ beat: 16, layout: 'cross' }, { beat: 32, layout: 'row' }] },
  shadowRow: { layout: 'row', bpm: 130, rows: SHADOW_ROW },
  chapelIntro: { layout: 'row', bpm: 120, rows: CHAPEL_INTRO },
  metronomeRow: { layout: 'row', bpm: 120, rows: METRONOME_ROW },
  metronomeCross: { layout: 'cross', bpm: 130, rows: METRONOME_CROSS },
  mineIntro: { layout: 'row', bpm: 100, rows: MINE_INTRO },
  lantern: { layout: 'row', bpm: 100, rows: LANTERN },
  easy: { layout: 'row', bpm: 100, rows: EASY },
  medium: { layout: 'row', bpm: 130, rows: MEDIUM },
  hard: { layout: 'cross', bpm: 130, rows: HARD },
} as const satisfies Record<string, ChartDef>;
export type ChartId = keyof typeof CHARTS;
