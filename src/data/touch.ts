/** Touch controls: sizes, places and words. Used in touch mode only. */
export const STICK = {
  /** Sizes in layout units: CSS px on a screen 390 px tall. */
  radius: 52,
  /** Shares of the radius: below `dead` nothing moves, from `full` it is full speed. */
  dead: 0.18,
  full: 0.7,
};

export interface Place {
  /** From the right and bottom edge (top, if `top`), inside the safe area, in layout units. */
  right: number;
  bottom: number;
  size: number;
  top?: boolean;
}

const corner: Place = { right: 10, bottom: 46, size: 46, top: true };
const main: Place = { right: 16, bottom: 16, size: 76 };

/** Where each right-thumb button sits. A button that is not shown leaves its place empty. */
export const PLACES = {
  dash: main,
  heavy: { right: 102, bottom: 12, size: 60 },
  burst: { right: 20, bottom: 102, size: 60 },
  parry: { right: 98, bottom: 82, size: 58 },
  spell: { right: 170, bottom: 22, size: 54 },
  dawn: { right: 18, bottom: 172, size: 50 },
  swap: { right: 90, bottom: 150, size: 50 },
  pause: corner,
  skip: corner,
  options: corner,
  use: main,
  kit: { right: 104, bottom: 22, size: 58 },
} satisfies Record<string, Place>;
export type TouchButtonId = keyof typeof PLACES;

export const ARROW_SIZE = 54;

/** What `{action}` in a key hint says on a touch screen. */
export const TOUCH_WORDS: Record<string, string> = {
  move: 'STICK', up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', attack: 'ATTACK', heavy: 'HEAVY',
  dash: 'DASH', swap: 'SWAP', burst: 'BURST', parry: 'PARRY', spell: 'SPELL', dawn: 'DAWN', pause: 'PAUSE', kit: 'KIT',
};

/** Instead of the key list at the bottom of a fight. */
export const TOUCH_FIGHT_HINT = 'ATTACKS ARE AUTOMATIC, THE WAY YOU FACE';

/** The boss bar moves to the top, clear of both thumbs. */
export const TOUCH_BOSS_BAR = { x: 140, y: 6, width: 200, height: 5, nameY: 14 };

/** The menu box on a touch screen: rows as tall as fit, and a row of buttons below. */
export const TOUCH_PANEL = { rowMin: 13, rowMax: 24, footer: 24 };

/** Whole screen pixels are kept unless that would shrink the picture below this share of the largest fit. */
export const TOUCH_SHARP_MIN = 0.9;
