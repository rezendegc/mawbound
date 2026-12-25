// Turns the text grids in scripts/sprites/ plus the palette into PNG sheets in public/sprites/.
// Run with `npm run sprites`. In a grid, '.' is transparent and letters are palette keys.
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { PALETTE } from '../src/data/palette.ts';
import { SHEETS } from './sprites/index.mjs';
import { ART_NAMES } from './art-map.mjs';

const OUT = new URL('../public/sprites/', import.meta.url);

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

function png(width, height, rgba) {
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8); // 8 bits, RGBA
  const rows = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(rows, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', deflateSync(rows)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUT, { recursive: true });
for (const { name, width, height, frames } of SHEETS.filter((sheet) => !ART_NAMES.has(sheet.name))) {
  const w = width * frames.length;
  const rgba = Buffer.alloc(w * height * 4);
  frames.forEach((grid, f) => {
    if (grid.length !== height || grid.some((row) => row.length !== width)) {
      throw new Error(`${name} frame ${f}: expected ${width}x${height}, got ${grid.map((r) => r.length)}`);
    }
    grid.forEach((row, y) => [...row].forEach((key, x) => {
      if (key === '.') return;
      const color = PALETTE[key];
      if (color === undefined) throw new Error(`${name} frame ${f}: no palette color '${key}'`);
      rgba.writeUInt32BE(((color << 8) | 0xff) >>> 0, (y * w + f * width + x) * 4);
    }));
  });
  writeFileSync(new URL(`${name}.png`, OUT), png(w, height, rgba));
  console.log(`${name}.png ${w}x${height}, ${frames.length} frames`);
}

// Sheets made from the free packs.
await import('./convert-art.mjs');

// Sheets made from the free packs.
await import('./convert-art.mjs');
