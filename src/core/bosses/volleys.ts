/** The Metronome's bullets, fired on the beats of its phase after `telegraph` seconds of rest. */
import { CLOCK_SPIRAL, CLOCK_STARS, CLOCK_TICKS } from '../../data/bosses/metronome-hands';
import type { BulletPool } from '../bullets';
import { emittersOf, Firing } from '../emitters';
import { DEG, type Point } from '../geometry';
import type { CustomContext, CustomTick } from './custom';

/** Calls `fire` once for each half beat from the end of the warning, `count` times in all. */
function onHalfBeats(
  telegraph: number, bpm: number, count: number, fire: (n: number, player: Point, bullets: BulletPool) => void,
): CustomTick {
  const half = 30 / bpm;
  let age = 0;
  let next = 0;
  return (dt, player, bullets) => {
    age += dt;
    while (next < count && age >= telegraph + next * half - 1e-9) fire(next++, player, bullets);
    // The last half beat is played out, so what follows is on the beat too.
    return age >= telegraph + count * half - 1e-9;
  };
}

function stars(ctx: CustomContext, beats: number, ticks: boolean): CustomTick {
  const { bpm, count, speed } = CLOCK_STARS;
  const beat = 60 / bpm;
  const star = new Firing(emittersOf({ do: 'star', count, speed })[0]!);
  const tick = new Firing(emittersOf({
    do: 'stopgo', ...CLOCK_TICKS, after: beat, hold: beat, then: 'aim', color: 'orange',
  })[0]!);
  return onHalfBeats(ctx.telegraph, bpm, beats * 2, (n, player, bullets) => {
    if (n % 2 && !ticks) return;
    (n % 2 ? tick : star).volley(n >> 1, (n * beat) / 2, ctx.source, player, ctx.bounds, ctx.rng, bullets);
  });
}

export const clockStars = (ctx: CustomContext): CustomTick => stars(ctx, CLOCK_STARS.beats, false);
export const clockTicks = (ctx: CustomContext): CustomTick => stars(ctx, CLOCK_STARS.tickBeats, true);

export function clockSpiral({ telegraph, source, rng }: CustomContext): CustomTick {
  const { bpm, bars, arms, turn, speed } = CLOCK_SPIRAL;
  /** Half beats in a bar. */
  const bar = 8;
  let angle = rng.next() * Math.PI * 2;
  return onHalfBeats(telegraph, bpm, bars * bar, (n, _player, bullets) => {
    angle += (Math.floor(n / bar) % 2 ? -turn : turn) * DEG;
    for (let i = 0; i < arms; i++) {
      bullets.spawn(source.x, source.y, angle + (i / arms) * Math.PI * 2, { speed, radius: 4, color: 0, life: Infinity, motion: null });
    }
  });
}
