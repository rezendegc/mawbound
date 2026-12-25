import type * as Phaser from 'phaser';
import type { Field } from '../core/field';
import type { Bounds, Point } from '../core/geometry';
import type { Circle } from '../core/melee';
import type { Stats } from '../core/stats';
import type { Loadout } from '../core/unlocks';
import type { Vitals } from '../core/vitals';
import type { PlayerLook } from './assets';
import type { Asker } from './setpieces/SetPieces';

/** Something the player can hit. */
export interface Target extends Circle {
  readonly sprite: Phaser.GameObjects.Sprite;
  /** A boss between attacks. */
  readonly resting?: boolean;
  /** False if the hit was stopped, a number if it healed that much instead. */
  take(damage: number, angle: number, knockback: number): boolean | number | void;
  update(dt: number): void;
}

/** A target that can start set pieces. */
export interface BossTarget extends Target {
  x: number;
  y: number;
  readonly vitals: Vitals;
  /** All of them, if it has more than one. */
  readonly bodies?: readonly Point[];
}

export interface CombatOptions {
  room: Bounds;
  start: Point;
  targets: readonly Target[];
  /** Who asks for set pieces, if not the field's pattern. */
  asker?: () => Asker;
  colors?: { floor: number; tile: number; cracks?: number };
  /** One of the targets, or what builds it from the field. Needed for attacks with set pieces. */
  boss?: BossTarget | ((field: Field) => BossTarget);
  seed: number;
  /** The player's kit. Without it: the base player, with Dash. */
  stats?: Stats;
  /** Weapons and abilities. Without it: all of them, and C changes the spell. */
  loadout?: Loadout;
  /** The player's clothes, if not the save's. */
  look?: PlayerLook;
  /** Control hints, with `{action}` for the bound key (`fillKeys`). */
  hint: string;
  /** Seconds between dying and the next try. */
  retryDelay: number;
  onRetry?: () => void;
  /** If set, death is final and this is called instead of a retry. */
  onDeath?: () => void;
  /** The map's track, with its drum layer in a boss fight. */
  music?: { map: number; boss: boolean };
  /** The most hearts changed because of the extra-hearts option. */
  onHearts?: (max: number) => void;
}
