import type { AreaStep, Side } from '../data/pattern-types';
import { makeArea, makeShape, type Area, type Shape } from './areas';
import { clamp, DEG, type Bounds, type Point } from './geometry';
import type { Rng } from './rng';

export interface AttackContext {
  source: Point;
  target: Point;
  bounds: Bounds;
  rng: Rng;
  /** px/s an unhelped player walks; attacks with one safe spot keep it within reach. */
  walkSpeed: number;
}

/** Share of the warning a player needs to spend walking; the rest is time to react. */
const WALK_SHARE = 0.55;
const FLASH = 0.18;
/** Closest that eruption centers may be to each other, in radii. */
const ERUPTION_SPACING = 2.4;
/** Thickness of a mirror, and px it keeps from the attacker, the player and other mirrors. */
const PANE = { width: 6, gap: 56 };

/** Creates the areas for shot number `shot` of a ground or big attack. */
export function areasOf(step: AreaStep, shot: number, ctx: AttackContext): Area[] {
  const areas = build(step, shot, ctx);
  if (step.damage !== undefined) for (const a of areas) a.damage = step.damage;
  return areas;
}

function build(step: AreaStep, shot: number, ctx: AttackContext): Area[] {
  const { source, target, bounds: b, rng } = ctx;
  const { telegraph } = step;
  const aim = Math.atan2(target.y - source.y, target.x - source.x);
  switch (step.do) {
    case 'footfall':
      return [makeArea(step.do, makeShape('circle', target.x, target.y, { r: step.radius }), telegraph, FLASH)];
    case 'eruption':
      return scatter(step.count, step.radius, ctx)
        .map((p) => makeArea(step.do, makeShape('circle', p.x, p.y, { r: step.radius }), telegraph, FLASH));
    case 'safezone': {
      const p = reachable(ctx, telegraph, step.radius);
      return [makeArea(step.do, makeShape('outCircle', p.x, p.y, { r: step.radius }), telegraph, FLASH)];
    }
    case 'checker':
      return [makeArea(step.do, makeShape('checker', b.x, b.y, {
        w: b.width, h: b.height, r: step.tile, half: shot % 2,
      }), telegraph, FLASH)];
    case 'crack': {
      const angle = rng.next() * Math.PI;
      const reach = b.width + b.height;
      const x = target.x + rng.int(-20, 20);
      const y = target.y + rng.int(-20, 20);
      return [makeArea(step.do, makeShape('line', x - Math.cos(angle) * reach, y - Math.sin(angle) * reach, {
        angle, w: reach * 2, h: step.width,
      }), telegraph, step.time)];
    }
    case 'shockwave':
      return [makeArea(step.do, makeShape('ring', source.x, source.y, { r: step.width, w: step.width }),
        telegraph, (step.reach - step.width) / step.speed, { grow: step.speed, striped: true })];
    case 'wave': {
      // The crescent is part of a circle whose radius equals its width, so it spans 60 degrees.
      const r = step.width;
      const v = { x: Math.cos(aim), y: Math.sin(aim) };
      return [makeArea(step.do, makeShape('arc', source.x - v.x * r * 0.8, source.y - v.y * r * 0.8, {
        r, w: 12, angle: aim, half: 30 * DEG,
      }), telegraph, exitTime(b, source, r) / step.speed, { vx: v.x * step.speed, vy: v.y * step.speed })];
    }
    case 'tide':
    case 'surge':
      return wall(step, ctx);
    case 'boulder': {
      if (!step.falls) return [boulder(step.radius, step.speed, telegraph, aim, ctx)];
      const from = { x: b.x + step.radius + rng.next() * (b.width - step.radius * 2), y: b.y + step.radius };
      const down = Math.atan2(Math.max(1, target.y - from.y), target.x - from.x);
      return [boulder(step.radius, step.speed, telegraph, down, { ...ctx, source: from })];
    }
    case 'sweep': {
      const way = rng.next() < 0.5 ? 1 : -1;
      const start = aim - way * 100 * DEG;
      return [makeArea(step.do, makeShape('line', source.x, source.y, {
        angle: start, w: b.width + b.height, h: step.width,
      }), telegraph, step.time, { spin: (way * step.turn * DEG) / step.time })];
    }
    case 'gust':
      return [makeArea(step.do, makeShape('circle', source.x, source.y, { r: step.reach ?? b.width + b.height }),
        telegraph, step.time, { push: step.way === 'out' ? step.speed : -step.speed, damage: 0 })];
    case 'freeze':
      return [makeArea(step.do, makeShape('circle', source.x, source.y, { r: step.reach ?? b.width + b.height }),
        telegraph, step.time, { gaze: true })];
    case 'mirrors':
      return plant(step.count, step.length, ctx).map((s) => makeArea(step.do, s, telegraph, step.time, { pane: true, damage: 0 }));
    case 'shrink': {
      const to = {
        x: b.x + (b.width - step.width) / 2, y: b.y + (b.height - step.height) / 2,
        width: step.width, height: step.height,
      };
      return [makeArea(step.do, makeShape('outBox', b.x, b.y, { w: b.width, h: b.height }),
        telegraph, step.time + step.hold, { close: { to, time: step.time } })];
    }
  }
}

/** Distance from a point until something of size `r` has surely left the room. */
const exitTime = (b: Bounds, from: Point, r: number): number =>
  Math.hypot(Math.max(from.x - b.x, b.x + b.width - from.x), Math.max(from.y - b.y, b.y + b.height - from.y)) + r;

/** A point the player can walk to within `time`, `margin` px away from the walls. */
function reachable(ctx: AttackContext, time: number, margin: number): Point {
  const { bounds: b, target, rng } = ctx;
  const angle = rng.next() * Math.PI * 2;
  const far = time * ctx.walkSpeed * WALK_SHARE + margin * 0.5;
  const dist = far * (0.6 + 0.4 * rng.next());
  return {
    x: clamp(target.x + Math.cos(angle) * dist, b.x + margin, b.x + b.width - margin),
    y: clamp(target.y + Math.sin(angle) * dist, b.y + margin, b.y + b.height - margin),
  };
}

/** Spaced points. The first is on the player, so standing still is never the answer. */
function scatter(count: number, radius: number, ctx: AttackContext): Point[] {
  const { bounds: b, rng } = ctx;
  const points: Point[] = [{ x: ctx.target.x, y: ctx.target.y }];
  for (let tries = 0; points.length < count && tries < count * 20; tries++) {
    const p = { x: b.x + radius + rng.next() * (b.width - radius * 2), y: b.y + radius + rng.next() * (b.height - radius * 2) };
    if (points.every((q) => Math.hypot(p.x - q.x, p.y - q.y) >= radius * ERUPTION_SPACING)) points.push(p);
  }
  return points;
}

/** Panes standing and lying in turn, spread over the room. */
function plant(count: number, length: number, { bounds: b, source, target, rng }: AttackContext): Shape[] {
  const taken: Point[] = [source, target];
  const panes: Shape[] = [];
  for (let tries = 0; panes.length < count && tries < count * 30; tries++) {
    const w = panes.length % 2 ? length : PANE.width;
    const h = panes.length % 2 ? PANE.width : length;
    const at = { x: b.x + length + rng.next() * (b.width - length * 2), y: b.y + length + rng.next() * (b.height - length * 2) };
    if (taken.some((p) => Math.hypot(p.x - at.x, p.y - at.y) < PANE.gap)) continue;
    taken.push(at);
    panes.push(makeShape('box', at.x - w / 2, at.y - h / 2, { w, h }));
  }
  return panes;
}

/** Tide and surge: a wall across the room, cut into pieces by its gaps. */
function wall(step: Extract<AreaStep, { do: 'tide' | 'surge' }>, ctx: AttackContext): Area[] {
  const { bounds: b, target, rng } = ctx;
  const from = step.from ?? farSide(b, target);
  const sideways = from === 'left' || from === 'right';
  const forward = from === 'left' || from === 'top';
  const length = sideways ? b.height : b.width;
  const depth = sideways ? b.width : b.height;
  const thick = step.thickness;
  const origin = sideways ? b.y : b.x;
  const half = step.do === 'tide' ? step.gapSize / 2 : 0;

  const gaps: number[] = [];
  if (step.do === 'tide') {
    const at = sideways ? target.x - b.x : target.y - b.y;
    const travel = forward ? at : depth - at;
    const reach = (step.telegraph + travel / step.speed) * ctx.walkSpeed * WALK_SHARE;
    const near = (sideways ? target.y : target.x) - origin + (rng.next() * 2 - 1) * reach;
    gaps.push(clamp(near, half + 4, length - half - 4));
    if (step.gaps > 1) gaps.push(clamp((gaps[0]! + length / 2) % length, half + 4, length - half - 4));
    gaps.sort((p, q) => p - q);
  }

  const v = step.speed * (forward ? 1 : -1);
  const start = (sideways ? b.x : b.y) + (forward ? 0 : depth - thick);
  const pieces: Area[] = [];
  let begin = 0;
  for (const gap of [...gaps, length + half]) {
    const end = gap - half;
    if (end > begin) {
      const shape = sideways
        ? makeShape('box', start, origin + begin, { w: thick, h: end - begin })
        : makeShape('box', origin + begin, start, { w: end - begin, h: thick });
      pieces.push(makeArea(step.do, shape, step.telegraph, (depth - thick) / step.speed, {
        vx: sideways ? v : 0, vy: sideways ? 0 : v, striped: step.do === 'surge',
      }));
    }
    begin = gap + half;
  }
  return pieces;
}

function farSide(b: Bounds, p: Point): Side {
  const gaps: [Side, number][] = [
    ['left', p.x - b.x], ['right', b.x + b.width - p.x], ['top', p.y - b.y], ['bottom', b.y + b.height - p.y],
  ];
  return gaps.reduce((best, g) => (g[1] > best[1] ? g : best))[0];
}

/** Rolls at the player, bounces off the first wall, then leaves the room. */
function boulder(r: number, speed: number, telegraph: number, aim: number, ctx: AttackContext): Area {
  const { bounds: b, source } = ctx;
  const vx = Math.cos(aim) * speed;
  const vy = Math.sin(aim) * speed;
  const until = (p: number, v: number, min: number, max: number) =>
    (v > 1e-6 ? (max - p) / v : v < -1e-6 ? (min - p) / v : Infinity);
  const tx = until(source.x, vx, b.x + r, b.x + b.width - r);
  const ty = until(source.y, vy, b.y + r, b.y + b.height - r);
  const at = Math.max(0, Math.min(tx, ty));
  const after = tx < ty ? { vx: -vx, vy } : { vx, vy: -vy };
  const leave = Math.min(
    until(source.x + vx * at, after.vx, b.x - r, b.x + b.width + r),
    until(source.y + vy * at, after.vy, b.y - r, b.y + b.height + r),
  );
  return makeArea('boulder', makeShape('circle', source.x, source.y, { r }), telegraph,
    at + leave, { vx, vy, bounce: { at, ...after } });
}
