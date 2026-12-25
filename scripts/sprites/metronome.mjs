/** The Metronome: a clock face in a wooden case. Its hands tell the pose. */
const SIZE = 48;

function frame({ long, short, face = 'W', lean = 0 }) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const put = (x, y, key) => { if (x >= 0 && x < SIZE && y >= 0 && y < SIZE) g[y][x] = key; };
  const disc = (cx, cy, r, key) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) put(cx + x, cy + y, key);
  };
  const box = (x, y, w, h, key) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, key); };
  const cx = 24 + lean;
  const cy = 24;
  // Feet, case and bell.
  box(cx - 14, 40, 9, 6, 'k'); box(cx + 5, 40, 9, 6, 'k');
  disc(cx, 5, 4, 'k'); disc(cx, 5, 3, 'y');
  disc(cx, cy, 19, 'k'); disc(cx, cy, 18, 'n'); disc(cx, cy, 15, 't'); disc(cx, cy, 13, face);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    put(Math.round(cx + Math.cos(a) * 11), Math.round(cy + Math.sin(a) * 11), 'k');
  }
  const hand = (deg, length, wide) => {
    const a = ((deg - 90) * Math.PI) / 180;
    for (let d = 0; d <= length; d++) {
      const x = Math.round(cx + Math.cos(a) * d);
      const y = Math.round(cy + Math.sin(a) * d);
      box(x, y, wide, wide, 'k');
    }
  };
  hand(long, 11, 1);
  hand(short, 7, 2);
  disc(cx, cy, 2, 'y');
  return g.map((row) => row.join(''));
}

/** Idle, attacking, resting, staggered. */
export const METRONOME = [
  frame({ long: 0, short: 300 }),
  frame({ long: 90, short: 270, face: 'y' }),
  frame({ long: 180, short: 180, face: 'l' }),
  frame({ long: 130, short: 40, face: 'd', lean: -3 }),
];
