import { CLOCK_HANDS } from '../../data/bosses/metronome-hands';
import { makeArea, makeShape } from '../areas';
import { DEG } from '../geometry';
import type { CustomContext, CustomTick } from './custom';

/** Two `sweep`s of different speeds from the boss: the fast one follows the player, the slow one waits ahead. */
export function clockHands({ telegraph, source, bounds: b, rng }: CustomContext): CustomTick {
  const { time, long, short } = CLOCK_HANDS;
  const way = rng.next() < 0.5 ? 1 : -1;
  let age = -1;
  return (dt, player, _bullets, areas) => {
    if (age < 0) {
      age = 0;
      const aim = Math.atan2(player.y - source.y, player.x - source.x);
      for (const hand of [long, short]) {
        areas.push(makeArea('sweep', makeShape('line', source.x, source.y, {
          angle: aim + way * hand.lead * DEG, w: b.width + b.height, h: hand.width,
        }), telegraph, time, { spin: (way * hand.turn * DEG) / time }));
      }
    }
    age += dt;
    return age >= telegraph + time;
  };
}
