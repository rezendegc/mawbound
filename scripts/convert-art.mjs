// Turns the packs in assets/raw/ into sheets in public/sprites/, in the game's palette.
// Run with `npm run sprites` (or `node scripts/convert-art.mjs`). Credits: docs/CREDITS.md.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { PALETTE } from '../src/data/palette.ts';
import { HERO, KING, PACKS, PATTERNS, PIECES, SINGLES } from './art-map.mjs';

const RAW = new URL('../assets/raw/', import.meta.url);
const OUT = new URL('../public/sprites/', import.meta.url);
/** Bullets, danger, healing and the player's effects keep these to themselves. */
const RESERVED = ['m', 'o', 'e', 'c', 'r'];
const ART_KEYS = Object.keys(PALETTE).filter((key) => !RESERVED.includes(key));

const read = (file) => PNG.sync.read(readFileSync(new URL(file, RAW)));
const sheets = new Map();
const sheet = (pack) => sheets.get(pack) ?? sheets.set(pack, read(PACKS[pack].file)).get(pack);

/** A cell as a grid of [r, g, b] or null. */
function cell(image, x0, y0, width, height) {
  return Array.from({ length: height }, (_, y) => Array.from({ length: width }, (_, x) => {
    const i = ((y0 + y) * image.width + x0 + x) * 4;
    return image.data[i + 3] < 128 ? null : [...image.data.subarray(i, i + 3)];
  }));
}
const tileOf = ({ pack, tile }) => {
  const { columns } = PACKS[pack];
  return cell(sheet(pack), (tile % columns) * 16, Math.floor(tile / columns) * 16, 16, 16);
};

function hsv([r, g, b]) {
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) h = max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s: max ? d / max : 0, v: max / 255 };
}

/** Nearest palette key, weighted the way eyes are. The packs' dark outlines become `k`. */
function nearest(color) {
  const [r, g, b] = color;
  if (0.299 * r + 0.587 * g + 0.114 * b < 62) return 'k';
  let best = 'k';
  let least = Infinity;
  for (const key of ART_KEYS) {
    const p = PALETTE[key];
    const dr = r - (p >> 16), dg = g - ((p >> 8) & 255), db = b - (p & 255);
    const mean = (r + (p >> 16)) / 2;
    const away = (2 + mean / 256) * dr * dr + 4 * dg * dg + (2 + (255 - mean) / 256) * db * db;
    if (away < least) [best, least] = [key, away];
  }
  return best;
}
const keys = (grid, remap = () => undefined) => grid.map((row) => row.map((c) => (c ? remap(c) ?? nearest(c) : '.')));

/** Colors in a hue range become a three-step ramp by brightness. */
const ramp = (from, to, [dark, mid, light]) => (color) => {
  const { h, s, v } = hsv(color);
  if (s < 0.25 || v < 0.3 || h < from || h > to) return undefined;
  return v > 0.72 ? light : v > 0.48 ? mid : dark;
};

function heroFrames() {
  const image = read(HERO.file);
  const cells = HERO.rows.flatMap((row) => HERO.columns.map((column) =>
    keys(cell(image, column * HERO.cell, row * HERO.cell, HERO.cell, HERO.cell), ramp(55, 170, ['b', 'l', 'l']))));
  const solid = (grid) => grid.flatMap((row, y) => row.flatMap((k, x) => (k === '.' ? [] : [[x, y]])));
  const feet = Math.max(...cells.flatMap(solid).map(([, y]) => y));
  const left = (HERO.cell - 16) / 2;
  const top = feet - 22;
  return cells.map((grid) => {
    if (solid(grid).some(([x, y]) => x < left || x >= left + 16 || y < top || y >= top + 24)) throw new Error('hero does not fit 16x24');
    return Array.from({ length: 24 }, (_, y) => Array.from({ length: 16 }, (_, x) => grid[top + y]?.[left + x] ?? '.'));
  });
}

const CROWN = ['.y..yy..y.', '.yy.yy.yy.', '.yyyyyyyy.', '.yTyRRyTy.'];

function kingFrame() {
  const coat = ramp(240, 340, ['R', 'R', 'R']);
  const body = keys(tileOf(KING), coat);
  const brim = 5; // Rows of hat to take off.
  const frame = Array.from({ length: 24 }, () => Array(16).fill('.'));
  body.slice(brim).forEach((row, y) => row.forEach((k, x) => { frame[22 - 15 + brim + y][x] = k; }));
  CROWN.forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') frame[7 + brim - 4 + y][3 + x] = k; }));
  return frame;
}

function save(name, frames) {
  const width = frames[0][0].length, height = frames[0].length;
  const png = new PNG({ width: width * frames.length, height });
  png.data.fill(0);
  frames.forEach((grid, f) => grid.forEach((row, y) => row.forEach((k, x) => {
    if (k === '.') return;
    png.data.writeUInt32BE(((PALETTE[k] << 8) | 0xff) >>> 0, (y * png.width + f * width + x) * 4);
  })));
  writeFileSync(new URL(`${name}.png`, OUT), PNG.sync.write(png));
}

/** White where a tile differs from its own most common color. */
function pattern(cells) {
  const grid = Array.from({ length: 32 }, () => Array(32).fill('.'));
  cells.forEach((from, i) => {
    if (!from) return;
    const tile = tileOf(from);
    const count = new Map();
    for (const c of tile.flat()) if (c) count.set(String(c), (count.get(String(c)) ?? 0) + 1);
    const base = [...count].sort((a, b) => b[1] - a[1])[0][0];
    tile.forEach((row, y) => row.forEach((c, x) => {
      if (c && String(c) !== base) grid[(i >> 1) * 16 + y][(i & 1) * 16 + x] = 'W';
    }));
  });
  // A pattern is the thin part: if most of a tile differed, take the rest instead.
  const size = cells.filter(Boolean).length * 256;
  const marked = grid.flat().filter((k) => k === 'W').length;
  if (marked * 2 <= size) return grid;
  return grid.map((row, y) => row.map((k, x) => (cells[(y >> 4) * 2 + (x >> 4)] && k === '.' ? 'W' : '.')));
}

mkdirSync(OUT, { recursive: true });
const hero = heroFrames();
const DAWN = { b: 'y', B: 't', l: 'W', y: 'W' }; // Gold over white.
save('player', hero);
save('dawn', hero.map((grid) => grid.map((row) => row.map((k) => DAWN[k] ?? k))));
save('king', [kingFrame()]);
for (const [name, from] of Object.entries(SINGLES)) {
  const glass = ramp(0, 50, ['B', 'l', 'W']);
  save(name, [keys(tileOf(from), from.ice ? glass : undefined)]);
}
for (const [name, from] of Object.entries(PIECES)) save(name, [keys(tileOf(from))]);
for (const [name, cells] of Object.entries(PATTERNS)) save(`tile-${name}`, [pattern(cells)]);
console.log(`art: ${3 + Object.keys(SINGLES).length} sheets, ${Object.keys(PIECES).length} town pieces, ${Object.keys(PATTERNS).length} patterns`);
