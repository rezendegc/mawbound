/** Finding a way around rocks. Rooms hold a handful of boxes, so this looks at every corner. */
import type { Bounds, Point } from './geometry';

/** Keeps a path this far outside a rock, so walking it never counts as touching. */
const MARGIN = 1;

/** Whether a circle can go straight from a to b without touching a block. */
export function clearLine(a: Point, b: Point, radius: number, blocks: readonly Bounds[]): boolean {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return blocks.every((r) => {
    let from = 0;
    let to = 1;
    for (const [start, move, low, high] of [
      [a.x, dx, r.x - radius, r.x + r.width + radius], [a.y, dy, r.y - radius, r.y + r.height + radius],
    ] as const) {
      // Sliding exactly along an edge is allowed.
      if (Math.abs(move) < 1e-9) {
        if (start <= low + 1e-6 || start >= high - 1e-6) return true;
        continue;
      }
      const t1 = (low - start) / move;
      const t2 = (high - start) / move;
      from = Math.max(from, Math.min(t1, t2));
      to = Math.min(to, Math.max(t1, t2));
    }
    return to - from <= 1e-6;
  });
}

/** Where to walk next on the shortest way from a to b: b itself, or the corner of a rock. */
export function nextStep(a: Point, b: Point, radius: number, blocks: readonly Bounds[], room: Bounds): Point {
  if (clearLine(a, b, radius, blocks)) return b;
  const r = radius + MARGIN;
  const corners = blocks.flatMap((k) => [k.x - r, k.x + k.width + r].flatMap((x) =>
    [k.y - r, k.y + k.height + r].map((y) => ({ x, y }))))
    .filter((p) => p.x >= room.x + radius && p.x <= room.x + room.width - radius
      && p.y >= room.y + radius && p.y <= room.y + room.height - radius);
  // Dijkstra from the goal back to a, so the first stop is known at the end.
  const nodes: Point[] = [a, ...corners, b];
  const cost = nodes.map(() => Infinity);
  const next = nodes.map(() => b);
  const open = new Set(nodes.keys());
  cost[nodes.length - 1] = 0;
  while (open.size) {
    let at = -1;
    for (const i of open) if (at < 0 || cost[i]! < cost[at]!) at = i;
    if (cost[at] === Infinity) break;
    if (at === 0) return next[0]!;
    open.delete(at);
    const from = nodes[at]!;
    for (const i of open) {
      const p = nodes[i]!;
      const total = cost[at]! + Math.hypot(p.x - from.x, p.y - from.y);
      if (total < cost[i]! && clearLine(p, from, radius, blocks)) {
        cost[i] = total;
        next[i] = from;
      }
    }
  }
  return b;
}
