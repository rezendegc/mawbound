/** Town rules: the Maw's stage, what it has taken, and walking around. No drawing. */
import { DISTRICTS, MAW, PLACES, TENT, TOWN, type DistrictDef, type PlaceDef, type PlaceId } from '../data/town';
import { pushOut, type Bounds, type Point } from './geometry';
import type { SaveData } from './save';

export const MAX_STAGE = MAW.radius.length;

export const clampStage = (stage: number): number => Math.min(MAX_STAGE, Math.max(1, Math.floor(stage) || 1));

/** Bosses beaten + 1. */
export const mawStage = (save: SaveData): number => clampStage(save.beaten.length + 1);

export const mawRadius = (stage: number): number => MAW.radius[clampStage(stage) - 1]!;

export interface Building extends Bounds {
  id: PlaceId;
  name: string;
  open: boolean;
  opensAfter?: number;
  /** The keeper has moved to a tent. */
  tent: boolean;
}

const building = (p: PlaceDef, stage: number): Building => {
  const moved = p.tent !== undefined && p.swallowedAt !== undefined && stage >= p.swallowedAt;
  const box = moved ? { ...p.tent!, ...TENT } : { x: p.x, y: p.y, width: p.width, height: p.height };
  const open = p.opensAfter === undefined || stage > p.opensAfter;
  return { id: p.id, name: p.name, open, opensAfter: p.opensAfter, tent: moved, ...box };
};

/** Every place at this stage. Services are never lost. */
export const buildings = (stage: number): Building[] => PLACES.map((p) => building(p, clampStage(stage)));

export type DistrictState = 'standing' | 'frayed' | 'swallowed';

export function districtState(d: DistrictDef, stage: number): DistrictState {
  if (d.swallowedAt !== undefined && stage >= d.swallowedAt) return 'swallowed';
  return d.frayedAt !== undefined && stage >= d.frayedAt ? 'frayed' : 'standing';
}

export const districts = (stage: number) =>
  DISTRICTS.map((d) => ({ ...d, state: districtState(d, clampStage(stage)) }));

/** Moves by (moveX, moveY), longer than 1 shortened to 1, sliding around buildings and the Maw. */
export function walk(from: Point, moveX: number, moveY: number, dt: number, stage: number): Point {
  const length = Math.hypot(moveX, moveY);
  const step = (TOWN.walkSpeed * dt) / Math.max(1, length);
  const r = TOWN.playerRadius;
  const { bounds } = TOWN;
  let x = from.x + moveX * step;
  let y = from.y + moveY * step;

  const rim = mawRadius(stage) + r;
  const d = Math.hypot(x - MAW.x, y - MAW.y);
  if (d < rim) {
    const angle = d > 0 ? Math.atan2(y - MAW.y, x - MAW.x) : -Math.PI / 2;
    x = MAW.x + Math.cos(angle) * rim;
    y = MAW.y + Math.sin(angle) * rim;
  }
  const at = { x, y };
  pushOut(at, r, buildings(stage));
  return {
    x: Math.min(bounds.x + bounds.width - r, Math.max(bounds.x + r, at.x)),
    y: Math.min(bounds.y + bounds.height - r, Math.max(bounds.y + r, at.y)),
  };
}

export type Spot = PlaceId | 'maw';

/** What the player is standing at, closest first. */
export function spotAt(at: Point, stage: number): Spot | null {
  const limit = TOWN.playerRadius + TOWN.reach;
  let best: Spot | null = null;
  let least = limit;
  const consider = (spot: Spot, gap: number) => {
    if (gap <= least) {
      least = gap;
      best = spot;
    }
  };
  consider('maw', Math.hypot(at.x - MAW.x, at.y - MAW.y) - mawRadius(stage));
  for (const b of buildings(stage)) {
    const dx = at.x - Math.max(b.x, Math.min(at.x, b.x + b.width));
    const dy = at.y - Math.max(b.y, Math.min(at.y, b.y + b.height));
    consider(b.id, Math.hypot(dx, dy));
  }
  return best;
}
