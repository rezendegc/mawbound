import { TWIN_BEAM } from '../../data/bosses/twin-beam';
import { makeArea, makeShape } from '../areas';
import { clamp, DEG } from '../geometry';
import type { CustomContext, CustomTick } from './custom';

/** Two bodies take opposite places on a circle, and the beam between them turns as a `sweep` with them at its ends. */
export function twinBeam({ telegraph, bodies, bounds: b, rng }: CustomContext): CustomTick {
  const { radius, width, turn, time, settle } = TWIN_BEAM;
  const center = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const from = bodies.map((p) => ({ x: p.x, y: p.y }));
  const way = rng.next() < 0.5 ? 1 : -1;
  const spin = (way * turn * DEG) / time;
  let start: number | null = null;
  let age = 0;
  return (dt, player, _bullets, areas) => {
    if (start === null) {
      // Square to the player, so both halves are equally far away; the first body takes the nearer end.
      const angle = Math.atan2(player.y - center.y, player.x - center.x) + Math.PI / 2;
      const near = Math.cos(angle) * (from[0]!.x - center.x) + Math.sin(angle) * (from[0]!.y - center.y);
      start = near < 0 ? angle + Math.PI : angle;
      for (const half of [0, Math.PI]) {
        areas.push(makeArea('sweep', makeShape('line', center.x, center.y, { angle: start + half, w: radius, h: width }),
          settle + telegraph, time, { spin }));
      }
    }
    age += dt;
    const walked = clamp(age / settle, 0, 1);
    const angle = start + spin * clamp(age - settle - telegraph, 0, time);
    bodies.forEach((body, i) => {
      const x = center.x + Math.cos(angle + i * Math.PI) * radius;
      const y = center.y + Math.sin(angle + i * Math.PI) * radius;
      body.x = from[i]!.x + (x - from[i]!.x) * walked;
      body.y = from[i]!.y + (y - from[i]!.y) * walked;
    });
    return age >= settle + telegraph + time;
  };
}
