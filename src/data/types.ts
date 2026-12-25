/** Shapes of the content in this folder. `core` imports only these types. */

export interface PlayerDef {
  /** px/s. No acceleration: start and stop are instant. */
  moveSpeed: number;
  hitboxRadius: number;
  hearts: number;
  /** Seconds of invulnerability after losing hearts. */
  hurtInvuln: number;
  /** Seconds an early dash or attack press is remembered. */
  inputBuffer: number;
  /** Damage per second before the weapon's DPS factor. */
  baseDps: number;
  /** Hearts every hit costs, whatever it is. Without it, hits cost what they say. */
  hitCost?: number;
  /** Swing speed factor; 1 if absent. */
  attackSpeed?: number;
  /** Reach factor of the first swing after a dash; 1 if absent. */
  lungeReach?: number;
  /** Ids of the talents learned. */
  talents?: ReadonlySet<string>;
  dash: DashDef;
}

export interface DashDef {
  distance: number;
  time: number;
  /** Counted from the start of the dash, so it outlasts the movement. */
  invuln: number;
  /** Seconds to refill one charge, counted from the start of the dash. */
  cooldown: number;
  charges: number;
  /** Dashes pass through rocks. */
  blink?: boolean;
}

/** One swing in a weapon's combo. Times in seconds. */
export interface SwingDef {
  windup: number;
  /** The hit area is live for this long. Each target is hit once per swing. */
  active: number;
  recover: number;
  /** Full angle of the hit area, in degrees. */
  arc: number;
  /** Multiplies the weapon's range. */
  reach: number;
  /** Relative damage. Total DPS stays the same however this is split. */
  weight: number;
}

export interface WeaponDef {
  id: string;
  name: string;
  /** px from the player's center to the far edge of the hit area. */
  range: number;
  dpsFactor: number;
  /** Most targets one swing can hit, nearest first. */
  pierce: number;
  /** Move speed multiplier while swinging. */
  moveFactor: number;
  /** px a small enemy is pushed. */
  knockback: number;
  /** Seconds without attacking before the combo starts over. */
  comboReset: number;
  combo: readonly SwingDef[];
  /** For the kit screen. */
  text: string;
  /** The map whose boss gives it. */
  boss?: number;
  /** Hits closer than the last `length` px of the range deal only `near` of their damage. */
  tip?: { length: number; near: number };
  /** Swings erase small bullets they touch. */
  sweeps?: boolean;
  /** Swings throw this instead of hitting an area. */
  shot?: ShotDef;
  /** Hits the nearest enemy in range by itself, once per combo step. Clicks do nothing. */
  auto?: boolean;
  /** Focus for a Heavy Strike, if not the usual. */
  heavyCost?: number;
}

export interface ShotDef {
  kind: 'glaive' | 'bolt';
  /** px/s */
  speed: number;
  radius: number;
  /** Comes back to the player, hits again on the way, and must be back before the next throw. */
  returns?: boolean;
}

export interface HazardDef {
  x: number;
  y: number;
  width: number;
  height: number;
  rest: number;
  /** The red outline fills for this long before the strike. */
  telegraph: number;
  strike: number;
  damage: number;
}

export interface FocusDef {
  max: number;
  graze: number;
  /** Most Focus per second from grazing. */
  grazePerSecond: number;
  /** px between a bullet's edge and the hitbox. */
  grazeRange: number;
  closeHit: number;
  /** px between player and enemy. */
  closeRange: number;
}

export interface BurstDef {
  cost: number;
  /** Bullets and enemies within this many px are hit. */
  radius: number;
  /** In seconds of the weapon's normal attacks. */
  damage: number;
  /** If set, only this slice is hit: radians, and degrees wide. */
  cone?: { angle: number; arc: number };
}

export interface FieldDef {
  maxBullets: number;
  /** Bullets that appear away from their thrower are harmless until this far from the player. */
  spawnGap: number;
  /** Bullets this close vanish when the player is hit. */
  hurtClear: number;
  /** The hitbox dot shows when danger is this close. */
  dotRange: number;
}
