/** The player's own weapons, turned on them. Every strike is aimed when its warning starts, then stays put. */
import { SHADOW_DAGGER, SHADOW_SPEAR } from '../../data/bosses/shadow-moves';
import { makeArea, makeShape, type Area } from '../areas';
import { DEG, type Point } from '../geometry';
import type { CustomContext, CustomTick } from './custom';

/** Pushes `count` strikes, `every` seconds apart, and calls `between` while none is on the floor. */
function strikes(
  { telegraph, source }: CustomContext, def: { every: number; active: number }, count: number,
  strike: (angle: number) => Area, between?: (dt: number, player: Point) => void,
): CustomTick {
  let age = 0;
  let next = 0;
  return (dt, player, _bullets, areas) => {
    if (next < count && age >= next * def.every - 1e-9) {
      areas.push(strike(Math.atan2(player.y - source.y, player.x - source.x)));
      next++;
    }
    age += dt;
    const over = age - (next - 1) * def.every - telegraph - def.active;
    if (over >= 0) between?.(dt, player);
    return next === count && over >= -1e-9;
  };
}

export function shadowDagger(ctx: CustomContext): CustomTick {
  const { radius, width, half, active, slashes, step } = SHADOW_DAGGER;
  const { source } = ctx;
  return strikes(ctx, SHADOW_DAGGER, slashes, (angle) => makeArea('slash',
    makeShape('arc', source.x, source.y, { r: radius, w: width, half: half * DEG, angle }), ctx.telegraph, active),
  (dt, player) => {
    const dist = Math.hypot(player.x - source.x, player.y - source.y);
    const part = Math.max(0, Math.min(step.speed * dt, dist - step.gap)) / (dist || 1);
    source.x += (player.x - source.x) * part;
    source.y += (player.y - source.y) * part;
  });
}

export function shadowSpear(ctx: CustomContext): CustomTick {
  const { length, width, active, thrusts } = SHADOW_SPEAR;
  const { source } = ctx;
  return strikes(ctx, SHADOW_SPEAR, thrusts, (angle) => makeArea('thrust',
    makeShape('line', source.x, source.y, { angle, w: length, h: width }), ctx.telegraph, active));
}
