/** How late the player hears a click track, from the times they pressed. */
import { CALIBRATION, RANGES } from '../data/options';

/** Times in seconds. Each press is measured from its nearest click. Null until there are enough presses. */
export function measuredDelay(presses: readonly number[], first: number, beat: number): number | null {
  if (presses.length < CALIBRATION.needed) return null;
  const off = presses.map((p) => p - first - Math.max(0, Math.round((p - first) / beat)) * beat).sort((a, b) => a - b);
  const mid = off.length >> 1;
  const median = off.length % 2 ? off[mid]! : (off[mid - 1]! + off[mid]!) / 2;
  const { min, max, step } = RANGES.delay;
  return Math.min(max, Math.max(min, Math.round((median * 1000) / step) * step)) || 0;
}
