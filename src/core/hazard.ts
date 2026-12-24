import type { HazardDef } from '../data/types';

/** A floor trap that repeats rest, telegraph, strike. */
export function hazardAt(def: HazardDef, time: number): { phase: 'rest' | 'telegraph' | 'strike'; progress: number } {
  const t = time % (def.rest + def.telegraph + def.strike);
  if (t < def.rest) return { phase: 'rest', progress: t / def.rest };
  if (t < def.rest + def.telegraph) return { phase: 'telegraph', progress: (t - def.rest) / def.telegraph };
  return { phase: 'strike', progress: (t - def.rest - def.telegraph) / def.strike };
}

/** Gap in px between a point and the trap's edge; 0 inside. */
export function hazardDistance(def: HazardDef, x: number, y: number): number {
  const dx = Math.max(def.x - x, 0, x - def.x - def.width);
  const dy = Math.max(def.y - y, 0, y - def.y - def.height);
  return Math.hypot(dx, dy);
}
