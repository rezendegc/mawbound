import type { ChartDef } from './setpiece-types';

/**
 * One line per beat, one character per square:
 *   . free   x red   = long red   G gold   S striped (the whole line: dash)
 * Neighboring reds are drawn as one wide red.
 * Row reads left to right. Cross reads left, up, center, down, right.
 * The player starts in the middle. Blank lines separate bars; four bars are one pass of the loop.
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

export const CHARTS = {
  mineIntro: { layout: 'row', bpm: 100, rows: MINE_INTRO },
  lantern: { layout: 'row', bpm: 100, rows: LANTERN },
  easy: { layout: 'row', bpm: 100, rows: EASY },
  medium: { layout: 'row', bpm: 130, rows: MEDIUM },
  hard: { layout: 'cross', bpm: 130, rows: HARD },
} as const satisfies Record<string, ChartDef>;
export type ChartId = keyof typeof CHARTS;
