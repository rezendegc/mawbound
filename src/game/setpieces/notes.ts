import type * as Phaser from 'phaser';
import { CROSS, isRed, isStriped, sectionAt } from '../../core/setpieces/chart';
import type { Lanes } from '../../core/setpieces/lanes';
import { PALETTE } from '../../data/palette';
import { LANES } from '../../data/setpieces';

const THICK = 11;
type G = Phaser.GameObjects.Graphics;

/** Draws every note on its way. A note touches the middle of its square exactly on its beat. */
export function drawNotes(g: G, piece: Lanes): void {
  const { chart, layout } = piece;
  const { rows } = chart;
  const { fall, visible } = LANES[layout];
  const beat = piece.clock.beat;
  const last = Math.min(rows.length - 1, Math.floor(beat + visible));
  // Far notes first, so near ones are on top. One beat back, for long reds still passing.
  for (let b = last; b >= Math.max(0, Math.floor(beat)); b--) {
    // Notes of the next part wait until the squares have turned.
    if (sectionAt(chart, b).layout !== layout) continue;
    const ahead = ((b - beat) / visible) * fall;
    const long = (s: number) => rows[b]![s] === '=' && rows[b + 1]?.[s] === '=';
    const tail = Math.min(fall, ahead + fall / visible);
    if (layout === 'row') row(g, piece, b, ahead, long, tail);
    else cross(g, piece, b, ahead, long, tail);
  }
}

function row(g: G, piece: Lanes, b: number, ahead: number, long: (s: number) => boolean, tail: number): void {
  const cells = piece.chart.rows[b]!;
  const { size } = LANES.row;
  const y = piece.squares[0]!.y;
  const left = (s: number) => piece.squares[s]!.x - size / 2;
  for (let s = 0; s < cells.length; s++) {
    if (long(s)) red(g, left(s) + 4, y - tail, size - 8, tail - Math.max(0, ahead), 0.75);
  }
  if (ahead < 0) return;
  const top = Math.round(y - ahead - THICK / 2);
  if (isStriped(cells)) {
    stripes(g, left(0), top, left(4) + size - left(0), THICK);
    return;
  }
  for (let s = 0; s < cells.length; s++) {
    if (cells[s] === 'G' && !piece.taken[b]) gold(g, piece.squares[s]!.x, y - ahead);
    if (!isRed(cells[s])) continue;
    let end = s;
    while (isRed(cells[end + 1])) end++;
    red(g, left(s) + 2, top, left(end) + size - left(s) - 4, THICK, 1);
    s = end;
  }
}

function cross(g: G, piece: Lanes, b: number, ahead: number, long: (s: number) => boolean, tail: number): void {
  const cells = piece.chart.rows[b]!;
  const { size } = LANES.cross;
  const wide = size - 4;
  CROSS.forEach(([dx, dy], s) => {
    const at = piece.squares[s]!;
    const cell = cells[s];
    if (long(s)) {
      const near = Math.max(0, ahead);
      const middle = (near + tail) / 2;
      const length = tail - near;
      const w = dx ? length : wide - 4;
      const h = dy ? length : wide - 4;
      red(g, at.x + dx * middle - w / 2, at.y + dy * middle - h / 2, w, h, 0.75);
    }
    if (ahead < 0) return;
    const x = at.x + dx * ahead;
    const y = at.y + dy * ahead;
    if (dx || dy) {
      const w = dx ? THICK : wide;
      const h = dy ? THICK : wide;
      if (cell === 'S') stripes(g, x - w / 2, y - h / 2, w, h);
      else if (isRed(cell)) red(g, x - w / 2, y - h / 2, w, h, 1);
      else if (cell === 'G' && !piece.taken[b]) gold(g, x, y);
      return;
    }
    // The center's notes come in from the four corners and meet on the beat.
    const far = ahead * 0.9;
    for (const [cx, cy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
      const px = at.x + cx * (far + 4);
      const py = at.y + cy * (far + 4);
      if (cell === 'S') stripes(g, px - 4, py - 4, 8, 8);
      else if (isRed(cell)) red(g, px - 4, py - 4, 8, 8, 1);
      else if (cell === 'G' && !piece.taken[b]) gold(g, px, py, 5);
    }
  });
}

function red(g: G, x: number, y: number, w: number, h: number, alpha: number): void {
  g.fillStyle(PALETTE.k).fillRect(x - 1, y - 1, w + 2, h + 2);
  g.fillStyle(PALETTE.r, alpha).fillRect(x, y, w, h);
  if (alpha === 1) g.fillStyle(PALETTE.W, 0.5).fillRect(x, y, w, 1);
}

/** A diamond, so gold differs from red in shape too. */
function gold(g: G, x: number, y: number, r = 8): void {
  const diamond = (size: number) => {
    g.fillTriangle(x - size, y, x + size, y, x, y - size);
    g.fillTriangle(x - size, y, x + size, y, x, y + size);
  };
  g.fillStyle(PALETTE.k);
  diamond(r + 2);
  g.fillStyle(PALETTE.y);
  diamond(r);
  g.fillStyle(PALETTE.W);
  diamond(r / 3);
}

function stripes(g: G, x: number, y: number, w: number, h: number): void {
  g.fillStyle(PALETTE.W).fillRect(x, y, w, h);
  g.fillStyle(PALETTE.o);
  if (w >= h) for (let i = 4; i < w; i += 8) g.fillRect(x + i, y + 1, Math.min(4, w - i), h - 2);
  else for (let i = 4; i < h; i += 8) g.fillRect(x + 1, y + i, w - 2, Math.min(4, h - i));
}
