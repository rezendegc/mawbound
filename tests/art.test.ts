/** Sheet sizes, and bullets and the player against every floor. */
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';
import { VAEL_FINALE } from '../src/data/bosses/vael';
import { RUN_MAPS } from '../src/data/maps';
import { PALETTE } from '../src/data/palette';

const read = (name: string) => PNG.sync.read(readFileSync(new URL(`../public/sprites/${name}.png`, import.meta.url)));
const words = (text: string) => text.split(' ');

const SMALL = words('boar sprout crow mole crab lampfish netter shell lantern slag turret imp smelter prism thornback glassboar watcher pendulum ticker acolyte bellringer blot pagestorm censor binder folk');
const BOSSES = words('thresher lanternmaw bellows briar bloom metronome shadow vael');
const PATTERNS = words('dirt grass flowers rubble plates flags planks bricks');
const PIECES = words('roof-blue roof-red wall-wood wall-stone door window');

const SIZES: [string, number, number][] = [
  ['player', 144, 24], ['dawn', 144, 24], ['king', 16, 24],
  ...[...SMALL, ...PIECES].map((n): [string, number, number] => [n, 16, 16]),
  ...BOSSES.map((n): [string, number, number] => [n, 192, 48]),
  ...PATTERNS.map((n): [string, number, number] => [`tile-${n}`, 32, 32]),
];

/** WCAG relative luminance and contrast. */
function luminance(color: number): number {
  const [r, g, b] = [16, 8, 0].map((shift) => {
    const c = ((color >> shift) & 255) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
function contrast(a: number, b: number): number {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high! + 0.05) / (low! + 0.05);
}

/** Every floor in the game: the maps, the usual boss room, and Vael's. */
const FLOORS = [
  ...RUN_MAPS.map((map) => ({ name: `map ${map.id}`, ...map.colors })),
  { name: 'boss room', floor: PALETTE.f, tile: PALETTE.g },
  { name: 'vael', ...VAEL_FINALE.colors! },
];

describe('sheets', () => {
  it.each(SIZES)('%s is %ix%i with no empty frame', (name, width, height) => {
    const png = read(name);
    expect([png.width, png.height]).toEqual([width, height]);
    const frame = name === 'player' || name === 'dawn' || name === 'king' ? 16 : height;
    for (let x = 0; x < width; x += name.startsWith('tile-') ? width : frame) {
      let solid = 0;
      for (let y = 0; y < height; y++) {
        for (let dx = 0; dx < Math.min(frame, width); dx++) solid += png.data[(y * width + x + dx) * 4 + 3]! ? 1 : 0;
      }
      expect(solid, `frame at ${x}`).toBeGreaterThan(0);
    }
  });
});

describe('contrast', () => {
  it.each(FLOORS)('bullets and the player stand out on $name', ({ floor, tile }) => {
    // Bullets: pink, orange. The thin floor pattern may come a little closer.
    for (const bullet of [PALETTE.m, PALETTE.o]) {
      expect(contrast(bullet, floor)).toBeGreaterThanOrEqual(3);
      expect(contrast(bullet, tile)).toBeGreaterThanOrEqual(2.5);
    }
    // The hero's light blue, gold and white.
    for (const hero of [PALETTE.l, PALETTE.y, PALETTE.W]) expect(contrast(hero, floor)).toBeGreaterThanOrEqual(3);
  });

  it.each(PATTERNS)('the %s pattern stays thin', (name) => {
    if (name === 'planks' || name === 'bricks') return;
    const { data } = read(`tile-${name}`);
    const marked = data.filter((v, i) => i % 4 === 3 && v > 0).length;
    expect(marked / (32 * 32)).toBeLessThan(0.3);
  });
});

describe('palette use', () => {
  const ENEMIES = SMALL.filter((n) => !['lantern', 'pendulum', 'ticker', 'turret', 'folk'].includes(n));
  const RESERVED = [PALETTE.m, PALETTE.o, PALETTE.e, PALETTE.c] as number[];

  it.each(ENEMIES)('%s keeps off the bullet and effect colors', (name) => {
    const { data } = read(name);
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3]) expect(RESERVED).not.toContain(data.readUIntBE(i, 3));
    }
  });
});
