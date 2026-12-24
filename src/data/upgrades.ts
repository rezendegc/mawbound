/** The Training yard. The next level costs `base x growth^level`. */
export type UpgradeId =
  | 'dash' | 'might' | 'haste' | 'swiftness' | 'recovery' | 'extraDash' | 'vitality' | 'focus' | 'fortune';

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
  { id: 'might', name: 'MIGHT', text: '+2% damage', max: 15, base: 40, growth: 1.25, step: 0.02 },
  { id: 'haste', name: 'HASTE', text: '+1% attack speed', max: 10, base: 60, growth: 1.3, step: 0.01 },
  { id: 'swiftness', name: 'SWIFTNESS', text: '+2 move speed', max: 10, base: 50, growth: 1.35, step: 2 },
  { id: 'recovery', name: 'DASH RECOVERY', text: '-0.06 s dash cooldown', max: 10, base: 60, growth: 1.35, step: 0.06 },
  { id: 'extraDash', name: 'EXTRA DASH', text: '+1 dash charge', max: 1, base: 2500, growth: 1, step: 1 },
  { id: 'vitality', name: 'VITALITY', text: '+1 heart', max: 2, base: 500, growth: 4, step: 1 },
  { id: 'focus', name: 'FOCUS', text: '+3% Focus gained', max: 10, base: 80, growth: 1.3, step: 0.03 },
  { id: 'fortune', name: 'FORTUNE', text: '+4% gold', max: 10, base: 70, growth: 1.3, step: 0.04 },
];
