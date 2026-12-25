/** Far Sight: whether the aim line crosses a shape. */
import { TALENT } from '../data/talents';
import { shapeDistance, type Shape } from './areas';
import type { Point } from './geometry';

export function aimedAt(s: Shape, from: Point & { angle: number }): boolean {
  for (let d = TALENT.sight.step; d <= TALENT.sight.length; d += TALENT.sight.step) {
    if (shapeDistance(s, from.x + Math.cos(from.angle) * d, from.y + Math.sin(from.angle) * d) <= 0) return true;
  }
  return false;
}
