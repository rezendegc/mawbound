/** What the training yard shows: the price of each upgrade and the change it makes. */
import { UPGRADES, type UpgradeDef, type UpgradeId } from '../data/upgrades';
import { DAGGER } from '../data/weapons';
import { upgradeCost } from './economy';
import type { SaveData } from './save';
import { finalStats, type Stats } from './stats';

const n = (value: number): string => String(Math.round(value * 100) / 100);
const percent = (factor: number): string => `+${n((factor - 1) * 100)}%`;

/** The number each upgrade changes, read from the stats the game really uses. */
const SHOWN: Record<UpgradeId, { label: string; read: (s: Stats) => string }> = {
  dash: { label: 'DASH', read: (s) => (s.player.dash.charges > 0 ? 'YES' : 'NO') },
  hold: { label: 'HOLD', read: (s) => (s.holdAttack ? 'YES' : 'NO') },
  might: { label: 'DPS', read: (s) => n(s.player.baseDps * DAGGER.dpsFactor) },
  haste: { label: 'ATK SPEED', read: (s) => percent(s.player.attackSpeed ?? 1) },
  swiftness: { label: 'SPEED', read: (s) => n(s.player.moveSpeed) },
  recovery: { label: 'COOLDOWN', read: (s) => `${s.player.dash.cooldown.toFixed(2)}S` },
  extraDash: { label: 'DASHES', read: (s) => n(s.player.dash.charges) },
  vitality: { label: 'HEARTS', read: (s) => n(s.player.hearts) },
  focus: { label: 'FOCUS', read: (s) => percent(s.focusGain) },
  fortune: { label: 'GOLD', read: (s) => percent(s.goldGain) },
};

export interface YardRow {
  id: UpgradeId;
  name: string;
  level: number;
  max: number;
  /** Null when maxed. */
  cost: number | null;
  status: 'buy' | 'dear' | 'maxed' | 'needsDash';
  /** Like "DPS 32 -> 32.64", or "DPS 41.6" when maxed. */
  change: string;
  text: string;
}

function row(save: SaveData, def: UpgradeDef): YardRow {
  const level = save.upgrades[def.id] ?? 0;
  const maxed = level >= def.max;
  const cost = maxed ? null : upgradeCost(def.id, level);
  const locked = (def.id === 'extraDash' || def.id === 'recovery') && !save.upgrades.dash;
  const { label, read } = SHOWN[def.id];
  const now = read(finalStats(save));
  // Locked dash upgrades are previewed as they will be once Dash is owned.
  const base = locked ? { ...save, upgrades: { ...save.upgrades, dash: 1 } } : save;
  const next = read(finalStats({ ...base, upgrades: { ...base.upgrades, [def.id]: level + 1 } }));
  const before = locked ? read(finalStats(base)) : now;
  return {
    id: def.id, name: def.name, level, max: def.max, cost, text: def.text,
    status: maxed ? 'maxed' : locked ? 'needsDash' : save.gold < cost! ? 'dear' : 'buy',
    change: maxed ? `${label} ${now}` : `${label} ${before} -> ${next}`,
  };
}

/** Every upgrade, Dash first. */
export const yardRows = (save: SaveData): YardRow[] => UPGRADES.map((def) => row(save, def));
