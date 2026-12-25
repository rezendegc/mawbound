/** Defaults, ranges and assist numbers for the options menu. None of these disable rewards. */
export const RANGES = {
  /** Percent. */
  sfx: { min: 0, max: 100, step: 10 },
  music: { min: 0, max: 100, step: 10 },
  speed: { min: 70, max: 100, step: 5 },
  extraHearts: { min: 0, max: 5, step: 1 },
  /** Percent of the shake in `data/impact`. */
  shake: { min: 0, max: 100, step: 25 },
  outline: { min: 0, max: 3, step: 1 },
  colors: { min: 0, max: 2, step: 1 },
  /** ms the music is heard later than the browser says. */
  delay: { min: -200, max: 300, step: 10 },
} as const;

export const ASSISTS = {
  /** Lanes windows are this much wider. */
  wideLanes: 1.6,
  /** Cage bar per second while a direction is held, before the drain: like six presses. */
  cageHold: 0.78,
  /** Share of a flash that is left with flash reduction. */
  flash: 0.3,
};

/** Bullet colors: the small attacks and the big ones. The first set is the sprite sheet's own. */
export const COLOR_SETS = [
  { name: 'CLASSIC', small: 0xe83fb8, big: 0xff8a2a },
  { name: 'YELLOW AND BLUE', small: 0xffe14a, big: 0x4a6cff },
  { name: 'LIME AND RED', small: 0xb6ff3a, big: 0xff4a6a },
] as const;
export const OUTLINES = ['NONE', 'NORMAL', 'DARK EDGE', 'THICK'] as const;

/** Every action that can be rebound. `pad` actions can also be rebound on a gamepad. */
export const ACTIONS = [
  { id: 'up', name: 'UP', key: 'K87', pad: null },
  { id: 'down', name: 'DOWN', key: 'K83', pad: null },
  { id: 'left', name: 'LEFT', key: 'K65', pad: null },
  { id: 'right', name: 'RIGHT', key: 'K68', pad: null },
  { id: 'attack', name: 'ATTACK', key: 'M0', pad: [5, 7] },
  { id: 'heavy', name: 'HEAVY (HOLD)', key: 'K86', pad: [10] },
  { id: 'parry', name: 'PARRY', key: 'M2', pad: [6] },
  { id: 'dash', name: 'DASH', key: 'K32', pad: [0, 4] },
  { id: 'swap', name: 'SWAP WEAPON', key: 'K69', pad: [3] },
  { id: 'burst', name: 'BURST', key: 'K81', pad: [1] },
  { id: 'spell', name: 'SPELL', key: 'K70', pad: [2] },
  { id: 'dawn', name: 'DAWN', key: 'K82', pad: [11] },
  { id: 'pause', name: 'PAUSE', key: 'K80', pad: [9] },
  { id: 'kit', name: 'KIT (TOWN)', key: 'K73', pad: null },
] as const;
export type ActionId = (typeof ACTIONS)[number]['id'];

export const CALIBRATION = {
  bpm: 100,
  /** Clicks played, and presses needed. */
  clicks: 16,
  needed: 6,
  /** Seconds before the first click. */
  lead: 1,
};
