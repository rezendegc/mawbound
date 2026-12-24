import type { PlayerDef } from './types';

export const PLAYER: PlayerDef = {
  moveSpeed: 90,
  hitboxRadius: 3,
  hearts: 4,
  hurtInvuln: 1.0,
  inputBuffer: 0.12,
  baseDps: 20,
  dash: { distance: 64, time: 0.13, invuln: 0.18, cooldown: 1.5, charges: 1 },
};
