import type { LoopDef } from '../data/setpiece-types';
import { Rng } from './rng';

const STEPS_PER_BEAT = 4;
const LOW_A = 55;

/** Turns a loop into sound samples, from -1 to 1. Tails wrap around, so it repeats without a click. */
export function renderLoop(loop: LoopDef, rate: number): Float32Array<ArrayBuffer> {
  const stepTime = 60 / loop.bpm / STEPS_PER_BEAT;
  const steps = loop.kick.length * 16;
  const out = new Float32Array(Math.round(steps * stepTime * rate));
  const rng = new Rng(loop.bpm);
  const noise = () => rng.next() * 2 - 1;

  /** Adds `seconds` of a voice; it gets the time since its start. */
  const add = (step: number, seconds: number, voice: (t: number) => number) => {
    const start = Math.round(step * stepTime * rate);
    const count = Math.floor(seconds * rate);
    for (let i = 0; i < count; i++) {
      // A 2 ms fade at each end avoids clicks.
      const fade = Math.min(1, i / (0.002 * rate), (count - i) / (0.002 * rate));
      out[(start + i) % out.length]! += voice(i / rate) * fade;
    }
  };
  const hits = (bars: readonly string[], play: (step: number, volume: number) => void) => {
    [...bars.join('')].forEach((c, step) => {
      if (c !== '.') play(step, c === 'o' ? 0.35 : 1);
    });
  };

  hits(loop.kick, (step, v) => {
    // The pitch falls from 150 to 45 Hz; the phase is its integral.
    add(step, 0.28, (t) => v * 0.95 * Math.exp(-t * 11) * Math.sin(2 * Math.PI * (45 * t + (105 / 32) * (1 - Math.exp(-32 * t)))));
  });
  hits(loop.snare, (step, v) => {
    add(step, 0.2, (t) => v * (0.42 * Math.exp(-t * 22) * noise() + 0.35 * Math.exp(-t * 28) * Math.sin(2 * Math.PI * 190 * t)));
  });
  const bright = (step: number, seconds: number, volume: number, decay: number) => {
    let last = 0;
    add(step, seconds, (t) => {
      const n = noise();
      const high = n - last;
      last = n;
      return volume * Math.exp(-t * decay) * high;
    });
  };
  hits(loop.hat, (step, v) => bright(step, 0.05, 0.11 * v, 70));
  hits(loop.crash, (step, v) => bright(step, 1.1, 0.2 * v, 4));

  const bass = [...loop.bass.join('')];
  bass.forEach((c, step) => {
    if (c === '.') return;
    let length = 1;
    while (step + length < steps && bass[step + length] === '.') length++;
    const f = LOW_A * 2 ** (parseInt(c, 36) / 12);
    let low = 0;
    add(step, Math.min(length * stepTime, 0.6) * 0.92, (t) => {
      const saw = (x: number) => 2 * (x - Math.floor(x + 0.5));
      const raw = saw(f * t) + saw(f * 1.007 * t) + Math.sin(2 * Math.PI * f * t);
      const open = 0.03 + 0.1 * Math.exp(-t * 9);
      low += (raw - low) * Math.min(1, open * (48000 / rate));
      return 0.34 * low * Math.exp(-t * 1.8);
    });
  });

  let peak = 0;
  for (const s of out) peak = Math.max(peak, Math.abs(s));
  for (let i = 0; i < out.length; i++) out[i]! *= 0.9 / peak;
  return out;
}
