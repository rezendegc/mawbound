/** Lanternmaw: an anglerfish seen head on, built from ellipses. */
const SIZE = 48;

function frame({ mouth, eye = 'y', light = 'y', lean = 0 }) {
  const g = Array.from({ length: SIZE }, () => Array(SIZE).fill('.'));
  const oval = (cx, cy, rx, ry, key) => {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) g[y][x] = key;
    }
  };
  const cx = 23.5 + lean;
  // Fins, body and belly.
  for (const side of [-1, 1]) {
    oval(cx + side * 17, 31, 7, 5, 'k');
    oval(cx + side * 17, 31, 6, 4, 'B');
  }
  oval(cx, 30, 18, 15, 'k');
  oval(cx, 30, 17, 14, 'B');
  oval(cx, 27, 14, 9, 'b');
  // The stalk and its lamp.
  for (let y = 6; y < 18; y++) g[y][Math.round(cx + Math.sin((y - 6) / 4) * 3)] = 'k';
  oval(cx, 6, 5, 5, 'k');
  oval(cx, 6, 4, 4, light);
  if (light === 'y') oval(cx - 1, 5, 1.5, 1.5, 'W');
  for (const side of [-1, 1]) {
    oval(cx + side * 8, 25, 4, 4, 'k');
    oval(cx + side * 8, 25, 3, 3, eye);
    oval(cx + side * 8, 26, 1, 1.5, 'k');
  }
  // Jaws with teeth.
  oval(cx, 36, 12, mouth, 'k');
  for (let x = -9; x <= 9; x += 3) {
    const reach = Math.floor(mouth * Math.sqrt(1 - (x / 12) ** 2));
    for (let i = 0; i < Math.min(3, reach); i++) {
      g[36 - reach + 1 + i][Math.round(cx + x)] = 'W';
      g[36 + reach - 1 - i][Math.round(cx + x + 1)] = 'W';
    }
  }
  return g.map((row) => row.join(''));
}

/** Idle, attacking (jaws wide), resting (jaws shut, light low), staggered. */
export const LANTERNMAW = [
  frame({ mouth: 4 }),
  frame({ mouth: 8, eye: 'o' }),
  frame({ mouth: 2, eye: 'h', light: 't' }),
  frame({ mouth: 6, eye: 'W', light: 'n', lean: -2 }),
];
