/** The Training yard. The next level costs `base x growth^level`. */
export type UpgradeId =
  | 'dash' | 'hold' | 'might' | 'haste' | 'swiftness' | 'recovery' | 'extraDash' | 'vitality' | 'focus' | 'fortune';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  text: string;
  max: number;
  base: number;
  growth: number;
  /** Added per level, in the unit of its stat. */
  step: number;
}

export const UPGRADES: readonly UpgradeDef[] = [
  { id: 'dash', name: 'DASH', text: 'Unlocks the dash', max: 1, base: 30, growth: 1, step: 1 },
  { id: 'hold', name: 'HOLD TO ATTACK', text: 'Hold attack to keep swinging. Heavy Strike gets its own key', max: 1, base: 100, growth: 1, step: 1 },
  { id: 'might', name: 'MIGHT', text: '+3% damage', max: 5, base: 50, growth: 2, step: 0.03 },
  { id: 'haste', name: 'HASTE', text: '+2% attack speed', max: 3, base: 80, growth: 2.5, step: 0.02 },
  { id: 'swiftness', name: 'SWIFTNESS', text: '+2 move speed', max: 10, base: 50, growth: 1.5, step: 2 },
  { id: 'recovery', name: 'DASH RECOVERY', text: '-0.05 s dash cooldown', max: 10, base: 60, growth: 1.5, step: 0.05 },
  { id: 'extraDash', name: 'EXTRA DASH', text: '+1 dash charge', max: 1, base: 4000, growth: 1, step: 1 },
  { id: 'vitality', name: 'VITALITY', text: '+1 heart. Bosses allow one extra', max: 2, base: 200, growth: 4, step: 1 },
  { id: 'focus', name: 'FOCUS', text: '+3% Focus gained', max: 10, base: 80, growth: 1.5, step: 0.03 },
  { id: 'fortune', name: 'FORTUNE', text: '+4% gold', max: 10, base: 70, growth: 1.45, step: 0.04 },
];
