/** The game's one palette (at most 32 colors). Keys are the characters used in sprite grids. */
export const PALETTE = {
  k: 0x1a1423, // outline, void
  f: 0x2a2438, // floor
  g: 0x342d45, // floor line
  w: 0x4d4463, // wall
  W: 0xffffff,
  s: 0xe8b796, // skin
  h: 0x6b3f2a, // hair
  b: 0x3b6ea5, // cloak
  B: 0x28507d, // cloak shade
  l: 0x6fa3d8, // cloak light
  c: 0x5ee7f2, // player effects
  t: 0xc9a25e, // straw
  T: 0x8f6d3b, // straw shade
  n: 0x5c4030, // wood
  r: 0xe0364c, // hearts, floor danger
  y: 0xf2c14e, // gold, damage numbers
  m: 0xe83fb8, // enemy bullets
  o: 0xff8a2a, // enemy bullets, big attacks
  d: 0x6f6785, // dim text
  e: 0x5ee06a, // healing beam
} as const;
