/** Your Shadow: the player's own sprite in ink, with the stolen gold and a long blade. */
import { PLAYER } from './player.mjs';

const SIZE = 48;
const INK = { b: 'w', B: 'g', l: 'd', W: 'r', c: 'r', n: 'g', T: 'T', y: 'y' };

/** `drop` lowers it onto a knee, `lean` tips the upper half, `blade` is where its weapon points. */
function frame({ pose, blade, drop = 0, lean = 0 }) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const put = (x, y, key) => { if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) g[y][x] = key; };
  const [x0, y0, x1, y1] = blade;
  const long = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (const [wide, key] of [[1, 'k'], [0, 'W']]) {
    for (let i = 0; i <= long; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / long);
      const y = Math.round(y0 + ((y1 - y0) * i) / long);
      for (let dy = -wide; dy <= wide; dy++) for (let dx = -wide; dx <= wide; dx++) put(x + dx, y + dy, i < 4 && !wide ? 'y' : key);
    }
  }
  PLAYER[pose].forEach((row, y) => {
    const at = 19 + y + (y < 20 ? drop : 0);
    [...row].forEach((key, x) => { if (key !== '.') put(16 + x + (y < 12 ? lean : 0), at, INK[key] ?? key); });
  });
  return g.map((row) => row.join(''));
}

/** Idle, attacking, resting, staggered. */
export const SHADOW = [
  frame({ pose: 0, blade: [33, 34, 40, 20] }),
  frame({ pose: 1, blade: [32, 32, 46, 32] }),
  frame({ pose: 0, blade: [35, 26, 35, 43], drop: 3 }),
  frame({ pose: 2, blade: [32, 38, 42, 44], lean: -2 }),
];
