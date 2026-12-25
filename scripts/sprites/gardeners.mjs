/** The Twin Gardeners: glass figures in wide hats with one large pair of shears each. Briar is blue and thorny, Bloom gold. */
const SIZE = 48;

function frame({ coat, shade, light, hat, eye = 'W', lean = 0, sink = 0, open = 3, raise = 0, side }) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const put = (x, y, key) => {
    const px = side < 0 ? SIZE - 1 - x : x;
    if (px >= 0 && px < SIZE && y >= 0 && y < SIZE) g[y][px] = key;
  };
  const box = (x, y, w, h, key) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, key); };
  const framed = (x, y, w, h, key) => { box(x, y, w, h, 'k'); box(x + 1, y + 1, w - 2, h - 2, key); };
  const x = lean;
  const y = sink;
  // Coat, wider towards the floor, with facets of light.
  for (let row = 0; row < 22 - y; row++) {
    const half = 6 + Math.floor(row / 3);
    box(22 - half + x, 22 + y + row, half * 2, 1, 'k');
    box(23 - half + x, 22 + y + row, half * 2 - 2, 1, coat);
    box(23 - half + x, 22 + y + row, 3, 1, light);
    box(18 + half + x, 22 + y + row, 3, 1, shade);
  }
  box(10 + x, 44, 24, 1, 'k');
  // Head under a wide hat.
  framed(16 + x, 13 + y, 12, 10, light);
  box(19 + x, 17 + y, 2, 3, eye === 'k' ? 'd' : 'k');
  box(24 + x, 17 + y, 2, 3, eye === 'k' ? 'd' : 'k');
  put(19 + x, 17 + y, eye);
  put(24 + x, 17 + y, eye);
  framed(10 + x, 11 + y, 24, 4, hat);
  framed(15 + x, 4 + y, 14, 8, hat);
  box(16 + x, 9 + y, 12, 1, shade);
  // Shears: a handle at the hand and two blades that open upwards.
  const hy = 30 + y - raise;
  box(30 + x, hy, 6, 3, light);
  framed(34 + x, hy - 1, 5, 6, 'n');
  for (let i = 0; i < 16; i++) {
    const spread = Math.round((i / 15) * open);
    for (const way of [-1, 1]) {
      box(36 + x + way * spread + (way < 0 ? -1 : 0), hy - 2 - i, 2, 1, i > 12 ? 'W' : 'd');
    }
  }
  return g.map((row) => row.join(''));
}

/** Idle, attacking (shears up and wide), resting (bent), staggered. */
const sheet = (look) => [
  frame({ ...look }),
  frame({ ...look, raise: 7, open: 6 }),
  frame({ ...look, sink: 4, raise: -4, open: 1 }),
  frame({ ...look, lean: -3, sink: 2, raise: -6, open: 7, eye: 'k' }),
];

export const BRIAR = sheet({ coat: 'b', shade: 'B', light: 'l', hat: 'w', side: 1 });
export const BLOOM = sheet({ coat: 't', shade: 'T', light: 's', hat: 'n', side: -1 });
