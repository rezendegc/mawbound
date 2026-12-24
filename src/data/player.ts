import type { PlayerDef } from './types';

export const PLAYER: PlayerDef = {
  moveSpeed: 90,
  hitboxRadius: 3,
  hearts: 4,
  hurtInvuln: 1.0,
  inputBuffer: 0.12,
  baseDps: 20,
  dash: { distance: 64, time: 0.16, invuln: 0.2, cooldown: 2.0, charges: 1 },
};
