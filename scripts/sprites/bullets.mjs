/** Bullets are 24x24 so all sizes share one sheet. Order: radius 3, 4, 6, 10, each magenta then orange. */
const SIZE = 24;
const disc = (radius, color) => Array.from({ length: SIZE }, (_, y) =>
  Array.from({ length: SIZE }, (_, x) => {
    const d = Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2);
    // The white rim sits just outside the part that hurts.
    return d <= radius ? color : d <= radius + 1.1 ? 'W' : '.';
  }).join(''));

export const BULLETS = [3, 4, 6, 10].flatMap((r) => [disc(r, 'm'), disc(r, 'o')]);
export const SPARK = [['.c.', 'cWc', '.c.']];
