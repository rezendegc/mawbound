/** The Bellows: a furnace built into the wall, with a mouth of fire and two air bags. */
const SIZE = 48;

function frame({ mouth, fire = 'o', eye = 'y', squeeze = 0, lean = 0 }) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const box = (x, y, w, h, key) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && i < SIZE && j >= 0 && j < SIZE) g[j][i] = key;
  };
  const framed = (x, y, w, h, key) => {
    box(x, y, w, h, 'k');
    box(x + 1, y + 1, w - 2, h - 2, key);
  };
  const x = lean;
  // Chimney, air bags and body.
  framed(18 + x, 1, 12, 10, 'd');
  framed(1 + squeeze, 18, 12 - squeeze, 20, 'n');
  framed(35, 18, 12 - squeeze, 20, 'n');
  for (let y = 22; y < 36; y += 4) {
    box(2 + squeeze, y, 10 - squeeze, 1, 'k');
    box(36, y, 10 - squeeze, 1, 'k');
  }
  framed(10 + x, 9, 28, 37, 'w');
  framed(12 + x, 11, 24, 8, 'd');
  framed(15 + x, 12, 6, 5, eye);
  framed(27 + x, 12, 6, 5, eye);
  // The mouth, with grate bars over the fire.
  framed(13 + x, 23, 22, mouth + 4, 'k');
  box(15 + x, 25, 18, mouth, fire);
  box(19 + x, 25 + Math.floor(mouth / 2), 10, Math.ceil(mouth / 2), 'y');
  for (let i = 17; i < 33; i += 4) box(i + x, 25, 1, mouth, 'k');
  return g.map((row) => row.join(''));
}

/** Idle, attacking (mouth wide), resting (fire low, bags shut), staggered. */
export const BELLOWS = [
  frame({ mouth: 10 }),
  frame({ mouth: 17, eye: 'r' }),
  frame({ mouth: 5, fire: 'r', eye: 'h', squeeze: 4 }),
  frame({ mouth: 12, fire: 'T', eye: 'W', lean: -2 }),
];
