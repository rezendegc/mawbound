/** Vael: a tall, thin robe with nobody much inside, and two hands that float beside it. */
const SIZE = 48;
/** Left half of the robe; mirrored. `e` marks the eyes. */
const HALF = `
...........k
..........kw
.........kww
........kwwg
.......kwwgk
......kwwgkk
......kwgkkk
.....kwwgkek
.....kwwgkek
.....kwwgkkk
.....kwwggkk
......kwwggk
.....kkwwwgg
...kkwwwwwwg
..kwwwwwwwyy
.kwwwwwwwwwy
.kwwgwwwwwwm
.kwgkwwwwwwm
.kggkwwwwwww
..kk.kwwwwwg
.....kwwwwwg
.....kwwgwwg
.....kwwgwwg
....kwwwgwwg
....kwwwgwwg
....kwwggwwg
...kwwwggwwg
...kwwwgwwwg
...kwwggwwgg
..kwwwggwwgg
..kwwgkgwwgk
..kwgk.kwgkk
..kgk..kgk..
..kk...kk...`.trim().split('\n').map((row) => row.padStart(12, '.'));
const HAND = ['.kkk.', 'ksssk', 'ksssk', 'kskks', '.k.k.'];

function frame({ x = 0, y = 0, eyes = 'm', hands, glow }) {
  const grid = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const put = (px, py, key) => {
    if (key !== '.' && px >= 0 && py >= 0 && px < SIZE && py < SIZE) grid[py][px] = key;
  };
  HALF.forEach((half, row) => {
    [...half, ...[...half].reverse()].forEach((key, col) => put(col + 12 + x, row + 7 + y, key === 'e' ? eyes : key));
  });
  for (const [hx, hy] of hands) {
    if (glow) for (let a = 0; a < 16; a++) put(hx + 2 + Math.round(Math.cos(a * 0.4) * 5), hy + 2 + Math.round(Math.sin(a * 0.4) * 5), glow);
    HAND.forEach((line, row) => [...line].forEach((key, col) => put(hx + col, hy + row, key)));
  }
  return grid.map((row) => row.join(''));
}

/** Idle, attacking (hands raised), resting (hands down, eyes dim), staggered. */
export const VAEL = [
  frame({ hands: [[4, 24], [39, 24]] }),
  frame({ y: -2, eyes: 'W', hands: [[4, 8], [39, 8]], glow: 'm' }),
  frame({ y: 3, eyes: 'd', hands: [[7, 34], [36, 34]] }),
  frame({ x: -2, y: 2, eyes: 'k', hands: [[2, 38], [41, 14]] }),
];
