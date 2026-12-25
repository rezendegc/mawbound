import type * as Phaser from 'phaser';
import { aimedAt } from '../core/sight';
import { areaLive, makeShape, shapeAt, type Area, type Shape } from '../core/areas';
import type { Field } from '../core/field';
import type { PatternRunner } from '../core/runner';
import { DEG, type Bounds, type Point } from '../core/geometry';
import { PALETTE } from '../data/palette';

type Graphics = Phaser.GameObjects.Graphics;

/** Attacks with a body, drawn orange above the floor. The rest are red floor danger. */
const BODIES = new Set(['wave', 'tide', 'surge', 'boulder', 'sweep']);
/** px between two white stripes. */
const STRIPE = 8;
const FAR = 600;
/** Floor attacks that burst out of the ground. */
const CLAWS = new Set(['footfall', 'eruption', 'burst']);

/** Draws ground and big attacks, and the attacker's own telegraph. */
export class AreaView {
  private readonly floor: Graphics;
  private readonly body: Graphics;
  private readonly room: Bounds;
  private readonly shape = makeShape('circle', 0, 0);
  private readonly struck = new WeakSet<Area>();
  private readonly onStrike: () => void;

  /** `onStrike` is called once when a ground attack bursts out. */
  constructor(scene: Phaser.Scene, room: Bounds, onStrike: () => void = () => {}) {
    this.room = room;
    this.onStrike = onStrike;
    this.floor = scene.add.graphics().setDepth(1);
    this.body = scene.add.graphics().setDepth(30);
  }

  update(field: Field, sight: (Point & { angle: number }) | null = null): void {
    this.floor.clear();
    this.body.clear();
    for (const a of field.areas) {
      const s = shapeAt(a, a.age + field.lag, this.shape);
      if (a.push) this.drawWind(a);
      else if (a.pane) this.drawPane(a);
      else if (a.gaze) this.drawGaze(a);
      else if (areaLive(a)) this.drawLive(a, s);
      else {
        this.drawWarning(a, s, Math.min(1, a.age / a.telegraph));
        if (sight && aimedAt(s, sight)) this.highlight(s);
      }
    }
    for (const runner of [...(field.runner ? [field.runner] : []), ...(field.actor?.runners ?? [])]) {
      for (const part of runner.parts) this.drawTelegraph(part);
    }
  }

  /** Far Sight. */
  private highlight(s: Shape): void {
    this.floor.fillStyle(PALETTE.r, 0.25);
    this.fill(this.floor, s, 1);
    this.floor.lineStyle(2, PALETTE.W);
    this.outline(this.floor, s);
  }

  /** Streaks running with the wind, faint while it is still building. No red: it cannot hurt. */
  private drawWind(a: Area): void {
    const { x, y, r } = a.start;
    const live = areaLive(a);
    this.floor.lineStyle(1, PALETTE.l, live ? 0.8 : 0.35);
    const travel = (a.age * a.push) % 40;
    for (let i = 0; i < 24; i++) {
      const angle = (i / 24) * Math.PI * 2;
      for (let d = 24 + ((travel + i * 13) % 40 + 40) % 40; d < Math.min(r, FAR); d += 40) {
        this.floor.lineBetween(x + Math.cos(angle) * d, y + Math.sin(angle) * d,
          x + Math.cos(angle) * (d + 8), y + Math.sin(angle) * (d + 8));
      }
    }
  }

  /** Glass growing out of the floor. No red: it cannot hurt. */
  private drawPane(a: Area): void {
    const { x, y, w, h } = a.start;
    if (!areaLive(a)) {
      const part = Math.min(1, a.age / a.telegraph);
      this.floor.fillStyle(PALETTE.l, 0.5).fillRect(x + (w * (1 - part)) / 2, y + (h * (1 - part)) / 2, w * part, h * part);
      this.floor.lineStyle(1, PALETTE.l, 0.6).strokeRect(x, y, w, h);
      return;
    }
    // Blinks before it goes.
    const left = a.telegraph + a.active - a.age;
    this.body.fillStyle(PALETTE.l, left < 0.6 && Math.floor(left * 10) % 2 ? 0.3 : 0.9).fillRect(x, y, w, h);
    this.body.lineStyle(1, PALETTE.b).strokeRect(x, y, w, h);
  }

  /** The eye over its owner, opening through the warning, and the floor it sees. */
  private drawGaze(a: Area): void {
    const { x, y, r } = a.start;
    const live = areaLive(a);
    const open = Math.min(1, a.age / a.telegraph);
    this.floor.fillStyle(PALETTE.r, live ? 0.3 : 0.15 * open).fillCircle(x, y, r);
    this.floor.lineStyle(live ? 2 : 1, PALETTE.r).strokeCircle(x, y, r).strokeCircle(x, y, r * open);
    this.body.fillStyle(PALETTE.k).fillEllipse(x, y - 24, 26, 4 + 12 * open);
    this.body.fillStyle(live ? PALETTE.W : PALETTE.d).fillEllipse(x, y - 24, 22, 1 + 11 * open);
    if (live) this.body.fillStyle(PALETTE.r).fillCircle(x, y - 24, 4);
  }

  /** A red outline that fills up, plus the lane if the attack will move. */
  private drawWarning(a: Area, s: Shape, progress: number): void {
    const g = this.floor;
    if (a.vx || a.vy) this.drawLane(a, s);
    if (a.close) {
      const { to } = a.close;
      g.fillStyle(PALETTE.r, 0.35 * progress);
      this.fillOutside(g, (y) => (y < to.y || y > to.y + to.height ? null : [to.x, to.x + to.width]));
      g.lineStyle(1, PALETTE.r).strokeRect(to.x, to.y, to.width, to.height);
      return;
    }
    g.fillStyle(PALETTE.r, 0.15);
    this.fill(g, s, 1);
    g.fillStyle(PALETTE.r, 0.4);
    this.fill(g, s, progress);
    g.lineStyle(1, PALETTE.r);
    this.outline(g, s);
    if (a.striped) this.stripes(g, s, 0.6);
  }

  private drawLive(a: Area, s: Shape): void {
    const body = BODIES.has(a.name);
    const g = body ? this.body : this.floor;
    g.fillStyle(body ? PALETTE.o : PALETTE.r, a.name === 'crack' || a.close ? 0.65 : 0.9);
    this.fill(g, s, 1);
    if (a.striped) this.stripes(g, s, 1);
    if (CLAWS.has(a.name)) this.claws(a, s);
    g.lineStyle(1, body ? PALETTE.W : PALETTE.r);
    this.outline(g, s);
  }

  /** Spikes that shoot up and sink back, so a strike cannot be missed. */
  private claws(a: Area, s: Shape): void {
    if (!this.struck.has(a)) {
      this.struck.add(a);
      this.onStrike();
    }
    const t = Math.min(1, (a.age - a.telegraph) / a.active);
    const up = 22 * Math.sin(Math.PI * Math.min(1, 0.25 + t * 0.75));
    for (let i = 0; i < 7; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const r = i === 6 ? 0 : s.r * 0.62;
      const x = s.x + Math.cos(angle) * r;
      const y = s.y + Math.sin(angle) * r * 0.8 + 4;
      this.body.fillStyle(PALETTE.o).fillTriangle(x - 4, y, x + 4, y, x, y - up);
      this.body.lineStyle(1, PALETTE.W).lineBetween(x - 4, y, x, y - up).lineBetween(x + 4, y, x, y - up);
    }
  }

  /** Thin lines along the edges of the path the attack is about to take. */
  private drawLane(a: Area, s: Shape): void {
    const speed = Math.hypot(a.vx, a.vy);
    const dx = (a.vx / speed) * FAR;
    const dy = (a.vy / speed) * FAR;
    const g = this.floor.lineStyle(1, PALETTE.r, 0.5);
    const from = (x: number, y: number) => g.lineBetween(x, y, x + dx, y + dy);
    if (s.kind === 'box') {
      from(s.x, s.y);
      from(s.x + (a.vx ? 0 : s.w), s.y + (a.vx ? s.h : 0));
    } else {
      const side = Math.atan2(dy, dx) + Math.PI / 2;
      const half = s.kind === 'arc' ? s.r * Math.sin(s.half) : s.r;
      const ahead = s.kind === 'arc' ? s.r * Math.cos(s.half) : 0;
      const x = s.x + (a.vx / speed) * ahead;
      const y = s.y + (a.vy / speed) * ahead;
      from(x + Math.cos(side) * half, y + Math.sin(side) * half);
      from(x - Math.cos(side) * half, y - Math.sin(side) * half);
    }
  }

  /** Fills the shape, or the inner part of it for `part` below 1. */
  private fill(g: Graphics, s: Shape, part: number): void {
    switch (s.kind) {
      case 'circle':
        g.fillCircle(s.x, s.y, s.r * part);
        break;
      case 'box':
        g.fillRect(s.x + (s.w * (1 - part)) / 2, s.y + (s.h * (1 - part)) / 2, s.w * part, s.h * part);
        break;
      case 'line': {
        const [a, b, c, d] = this.lineCorners(s, (s.h / 2) * part);
        g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y).fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
        break;
      }
      case 'ring':
      case 'arc':
        for (const [x, y, r] of this.bandDots(s)) g.fillCircle(x, y, r * part);
        break;
      case 'outCircle':
        this.fillOutside(g, (y) => {
          const r = s.r + (1 - part) * FAR;
          const half = Math.sqrt(Math.max(0, r * r - (y - s.y) ** 2));
          return half > 0 ? [s.x - half, s.x + half] : null;
        });
        break;
      case 'outBox':
        this.fillOutside(g, (y) => (y < s.y || y > s.y + s.h ? null : [s.x, s.x + s.w]));
        break;
      case 'checker':
        this.eachTile(s, (x, y, w, h) => {
          g.fillRect(x + (w * (1 - part)) / 2, y + (h * (1 - part)) / 2, w * part, h * part);
        });
        break;
    }
  }

  private outline(g: Graphics, s: Shape): void {
    if (s.kind === 'circle' || s.kind === 'outCircle') g.strokeCircle(s.x, s.y, s.r);
    else if (s.kind === 'box' || s.kind === 'outBox') g.strokeRect(s.x, s.y, s.w, s.h);
    else if (s.kind === 'line') {
      const [a, b, c, d] = this.lineCorners(s, s.h / 2);
      g.lineBetween(a.x, a.y, b.x, b.y).lineBetween(c.x, c.y, d.x, d.y);
    }
    else if (s.kind === 'checker') this.eachTile(s, (x, y, w, h) => g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1));
    else {
      const half = s.kind === 'arc' ? s.half : Math.PI;
      for (const r of [s.r - s.w / 2, s.r + s.w / 2]) {
        g.beginPath().arc(s.x, s.y, Math.max(0, r), s.angle - half, s.angle + half).strokePath();
      }
    }
  }

  /** White bars across the shape: this one must be dashed through. */
  private stripes(g: Graphics, s: Shape, alpha: number): void {
    g.fillStyle(PALETTE.W, alpha);
    if (s.kind === 'box') {
      const tall = s.h > s.w;
      for (let d = 0; d < (tall ? s.h : s.w); d += STRIPE * 2) {
        g.fillRect(s.x + (tall ? 0 : d), s.y + (tall ? d : 0), tall ? s.w : STRIPE, tall ? STRIPE : s.h);
      }
    } else if (s.kind === 'ring') {
      this.bandDots(s).forEach(([x, y, r], i) => { if (i % 4 < 2) g.fillCircle(x, y, r); });
    }
  }

  /** Overlapping dots along a ring or arc. */
  private bandDots(s: Shape): [number, number, number][] {
    const half = s.kind === 'arc' ? s.half : Math.PI;
    const count = Math.max(8, Math.ceil((s.r * half * 2) / (s.w / 2)));
    return Array.from({ length: count + 1 }, (_, i) => {
      const angle = s.angle - half + (i / count) * half * 2;
      return [s.x + Math.cos(angle) * s.r, s.y + Math.sin(angle) * s.r, s.w / 2];
    });
  }

  private lineCorners(s: Shape, half: number): [Point, Point, Point, Point] {
    const c = Math.cos(s.angle);
    const n = Math.sin(s.angle);
    const at = (along: number, side: number) => ({ x: s.x + c * along - n * side, y: s.y + n * along + c * side });
    return [at(0, -half), at(s.w, -half), at(s.w, half), at(0, half)];
  }

  private eachTile(s: Shape, visit: (x: number, y: number, w: number, h: number) => void): void {
    for (let ty = 0; ty * s.r < s.h; ty++) {
      for (let tx = (ty + s.half) % 2; tx * s.r < s.w; tx += 2) {
        visit(s.x + tx * s.r, s.y + ty * s.r, Math.min(s.r, s.w - tx * s.r), Math.min(s.r, s.h - ty * s.r));
      }
    }
  }

  /** Fills the room except the part that `inside` gives for each 2 px row. */
  private fillOutside(g: Graphics, inside: (y: number) => [number, number] | null): void {
    const { x, y, width, height } = this.room;
    for (let row = y; row < y + height; row += 2) {
      const [from, to] = inside(row + 1) ?? [x + width, x + width];
      if (from > x) g.fillRect(x, row, Math.min(from, x + width) - x, 2);
      if (to < x + width) g.fillRect(Math.max(x, to), row, x + width - Math.max(x, to), 2);
    }
  }

  private drawTelegraph(runner: PatternRunner): void {
    if (runner.step?.do !== 'telegraph') return;
    const { shape, angle, spread, from, progress } = runner.telegraph;
    const { x, y } = runner.source;
    const g = this.floor;
    if (shape === 'cone') {
      const half = (Math.max(12, spread) / 2) * DEG;
      g.fillStyle(PALETTE.m, 0.12).slice(x, y, 90, angle - half, angle + half).fillPath();
      g.fillStyle(PALETTE.m, 0.35).slice(x, y, 90 * progress, angle - half, angle + half).fillPath();
    } else if (shape === 'circle') {
      g.fillStyle(PALETTE.m, 0.35 * progress).fillCircle(x, y, 28);
      g.lineStyle(2, PALETTE.m).strokeCircle(x, y, 28 + 30 * (1 - progress));
    } else {
      const r = this.room;
      const deep = 16 * progress;
      g.fillStyle(PALETTE.m, 0.5);
      if (from === 'top') g.fillRect(r.x, r.y, r.width, deep);
      else if (from === 'bottom') g.fillRect(r.x, r.y + r.height - deep, r.width, deep);
      else if (from === 'left') g.fillRect(r.x, r.y, deep, r.height);
      else g.fillRect(r.x + r.width - deep, r.y, deep, r.height);
    }
  }
}
