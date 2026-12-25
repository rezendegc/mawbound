/** Repaints the bullet sheet for a color set and an outline strength. */
import { COLOR_SETS } from '../data/options';
import { PALETTE } from '../data/palette';

type Pixels = Uint8ClampedArray;

const rgbAt = (p: Pixels, i: number) => (p[i]! << 16) | (p[i + 1]! << 8) | p[i + 2]!;
const paint = (p: Pixels, i: number, color: number) => {
  p[i] = color >> 16;
  p[i + 1] = (color >> 8) & 255;
  p[i + 2] = color & 255;
  p[i + 3] = 255;
};

/** Changes RGBA pixels in place. `outline`: 0 none, 1 the white rim, 2 a dark edge around it, 3 a thicker rim too. */
export function recolorBullets(pixels: Pixels, width: number, colors: number, outline: number): void {
  const set = COLOR_SETS[colors] ?? COLOR_SETS[0];
  const base = COLOR_SETS[0];
  const rim: number[] = [];
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const color = rgbAt(pixels, i);
    if (color === base.small) paint(pixels, i, set.small);
    else if (color === base.big) paint(pixels, i, set.big);
    else if (color === PALETTE.W) rim.push(i);
  }
  if (outline === 0) for (const i of rim) pixels[i + 3] = 0;
  const grow = (color: number) => {
    const height = pixels.length / 4 / width;
    const next: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (pixels[(y * width + x) * 4 + 3]) continue;
        const near = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => {
          const nx = x + dx!;
          const ny = y + dy!;
          return nx >= 0 && nx < width && ny >= 0 && ny < height && !!pixels[(ny * width + nx) * 4 + 3];
        });
        if (near) next.push((y * width + x) * 4);
      }
    }
    for (const i of next) paint(pixels, i, color);
  };
  if (outline === 3) grow(PALETTE.W);
  if (outline >= 2) grow(PALETTE.k);
}
