import type { HazardDef } from './types';

/** The step 01 test room: a dummy to hit and one floor trap to be hit by. */
export const ARENA = {
  x: 32,
  y: 30,
  width: 416,
  height: 224,
  playerStart: { x: 160, y: 150 },
  dummy: { x: 240, y: 140, radius: 7, returnSpeed: 30, health: 1000 },
  /** The hitbox dot shows when the player is this close to the trap. */
  dotRange: 40,
  retryDelay: 1.0,
  hazard: {
    x: 340, y: 100, width: 64, height: 80,
    rest: 1.0, telegraph: 0.8, strike: 0.25, damage: 1,
  } satisfies HazardDef,
};
