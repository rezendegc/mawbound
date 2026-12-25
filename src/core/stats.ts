import { BLINK } from '../data/abilities';
import { AFFIX_MAX, AFFIX_TOTAL, MAX_BOSS_HEARTS, MAX_HEARTS, type AffixStat, type Item } from '../data/equipment';
import { itemDef, RULES, type RuleId, type Traits } from '../data/items';
import { PLAYER } from '../data/player';
import { SCALING } from '../data/progression';
import { TALENTS } from '../data/talents';
import type { PlayerDef } from '../data/types';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { DAGGER } from '../data/weapons';

export interface Kit {
  upgrades: Partial<Record<UpgradeId, number>>;
  /** What is worn: at most one per slot. */
  equipment: readonly Item[];
  talents: readonly string[];
  /** Ids of the abilities owned. */
  abilities?: readonly string[];
}

export interface Stats {
  player: PlayerDef;
  focusGain: number;
  goldGain: number;
  traits: Traits;
  rules: ReadonlySet<RuleId>;
}

const NO_TRAITS: Traits = {
  dashDistance: 0, grazeRange: 0, closeRange: 0, burstRadius: 0, hurtClear: 0, knockback: 0, startFocus: 0, burstCost: 0,
};

export const EMPTY_KIT: Kit = { upgrades: {}, equipment: [], talents: [] };

/** The DPS boss health assumes on a map: the starting dagger's, grown per map. */
export const expectedDps = (map: number): number =>
  PLAYER.baseDps * DAGGER.dpsFactor * SCALING.mapGrowth ** (map - 1);

/** The one place upgrades, equipment and talents turn into numbers. */
export function finalStats(kit: Kit): Stats {
  const up = (id: UpgradeId): number => {
    const def = UPGRADES.find((u) => u.id === id)!;
    return Math.min(def.max, Math.max(0, kit.upgrades[id] ?? 0)) * def.step;
  };
  const affix = (stat: AffixStat): number =>
    Math.min(AFFIX_TOTAL[stat], kit.equipment.reduce((sum, item) => sum + item.affixes
      .filter((a) => a.stat === stat)
      .reduce((s, a) => s + Math.min(a.value, AFFIX_MAX[stat]), 0), 0));
  const talentDps = TALENTS.reduce((sum, t) => sum + (kit.talents.includes(t.id) ? t.dps ?? 0 : 0), 0);
  const armor = Math.min(1, kit.equipment.find((i) => i.slot === 'armor')?.hearts ?? 0);
  const { dash } = PLAYER;
  const defs = kit.equipment.flatMap((i) => itemDef(i.def) ?? []);
  const traits = { ...NO_TRAITS };
  for (const d of defs) for (const [key, value] of Object.entries(d.traits ?? {})) traits[key as keyof Traits] += value;
  return {
    player: {
      ...PLAYER,
      baseDps: PLAYER.baseDps * (1 + up('might')) * (1 + affix('damage')) * (1 + talentDps),
      ...(defs.some((d) => d.rule === 'lunge') ? { lungeReach: RULES.lunge } : {}),
      attackSpeed: (1 + up('haste')) * (1 + affix('attackSpeed')),
      moveSpeed: (PLAYER.moveSpeed + up('swiftness')) * (1 + affix('moveSpeed')),
      hearts: Math.min(MAX_HEARTS, PLAYER.hearts + up('vitality') + armor),
      dash: {
        ...dash,
        distance: dash.distance + traits.dashDistance,
        charges: up('dash') ? dash.charges + up('extraDash') : 0,
        cooldown: dash.cooldown - up('recovery'),
        ...(kit.abilities?.includes('blink') ? { blink: true, invuln: BLINK.invuln } : {}),
      },
    },
    focusGain: (1 + up('focus')) * (1 + affix('focusGain')),
    goldGain: (1 + up('fortune')) * (1 + affix('goldGain')),
    traits,
    rules: new Set(defs.flatMap((d) => d.rule ?? [])),
  };
}

/** Stats for a boss fight: one extra heart counts, the rest only help on the way there. */
export function bossStats(kit: Kit): Stats {
  const stats = finalStats(kit);
  return { ...stats, player: { ...stats.player, hearts: Math.min(MAX_BOSS_HEARTS, stats.player.hearts) } };
}
