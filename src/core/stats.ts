import { BLINK } from '../data/abilities';
import { FOCUS } from '../data/combat';
import { FORGE } from '../data/forge';
import { AFFIX_MAX, AFFIX_TOTAL, MAX_BOSS_HEARTS, MAX_HEARTS, type AffixStat, type Item } from '../data/equipment';
import { itemDef, RULES, type RuleId, type Traits } from '../data/items';
import { PLAYER } from '../data/player';
import { SCALING } from '../data/progression';
import { forgeScale } from './forge';
import { TALENT, TALENTS } from '../data/talents';
import type { FocusDef, PlayerDef } from '../data/types';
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
  /** Holding attack keeps swinging; Heavy Strike is then charged on its own button. */
  holdAttack: boolean;
  focusGain: number;
  goldGain: number;
  traits: Traits;
  talents: ReadonlySet<string>;
  /** DPS the talents add on average. They add it in the fight, not in `baseDps`. */
  talentDps: number;
  rules: ReadonlySet<RuleId>;
  /** How much forging strengthens each rule. */
  ruleScale: Partial<Record<RuleId, number>>;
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
  const talents = new Set(kit.talents);
  const armor = Math.min(1, kit.equipment.find((i) => i.slot === 'armor')?.hearts ?? 0);
  const { dash } = PLAYER;
  const worn = kit.equipment.flatMap((item) => {
    const def = itemDef(item.def);
    return def ? [{ def, level: item.level ?? 0 }] : [];
  });
  const traits = { ...NO_TRAITS };
  const ruleScale: Stats['ruleScale'] = {};
  for (const { def, level } of worn) {
    const scale = forgeScale(level);
    for (const [name, value] of Object.entries(def.traits ?? {})) {
      const key = name as keyof Traits;
      // Forging strengthens what an item does, not its drawbacks. The Burst cost moves with its damage.
      traits[key] += value > 0 || key === 'burstCost' ? value * scale : value;
    }
    if (def.hearts && !def.traits && !def.rule) traits.hurtClear += FORGE.heartWipe * level;
    if (def.rule) ruleScale[def.rule] = scale;
  }
  if (talents.has('drift.far')) traits.dashDistance += TALENT.far.distance;
  if (talents.has('drift.short')) traits.dashDistance += TALENT.short.distance;
  if (talents.has('drift.graze')) traits.grazeRange += TALENT.graze.range;
  if (talents.has('arcana.wide')) traits.burstRadius += TALENT.wide.radius;
  if (talents.has('arcana.cheap')) {
    traits.burstCost += TALENT.cheap.cost;
    traits.burstRadius += TALENT.cheap.radius;
  }
  const lunge = (ruleScale.lunge ? 1 + (RULES.lunge - 1) * ruleScale.lunge : 1) * (talents.has('edge.lunge') ? TALENT.lunge.reach : 1);
  return {
    holdAttack: up('hold') > 0,
    player: {
      ...PLAYER,
      baseDps: PLAYER.baseDps * (1 + up('might')) * (1 + affix('damage')),
      ...(lunge > 1 ? { lungeReach: lunge } : {}),
      ...(talents.size ? { talents } : {}),
      attackSpeed: (1 + up('haste')) * (1 + affix('attackSpeed')),
      moveSpeed: (PLAYER.moveSpeed + up('swiftness')) * (1 + affix('moveSpeed')),
      hearts: Math.min(MAX_HEARTS, PLAYER.hearts + up('vitality') + armor),
      dash: {
        ...dash,
        distance: dash.distance + traits.dashDistance,
        charges: up('dash') ? dash.charges + up('extraDash') : 0,
        cooldown: dash.cooldown - up('recovery') + (talents.has('drift.short') ? TALENT.short.cooldown : 0),
        ...(kit.abilities?.includes('blink') ? { blink: true, invuln: BLINK.invuln } : {}),
      },
    },
    focusGain: (1 + up('focus')) * (1 + affix('focusGain')),
    goldGain: (1 + up('fortune')) * (1 + affix('goldGain')),
    traits,
    talents,
    talentDps,
    rules: new Set(worn.flatMap(({ def }) => def.rule ?? [])),
    ruleScale,
  };
}

/** How this kit fills the Focus meter. */
export function focusDef({ traits, talents }: Stats): FocusDef {
  return {
    ...FOCUS, grazeRange: FOCUS.grazeRange + traits.grazeRange, closeRange: FOCUS.closeRange + traits.closeRange,
    closeHit: FOCUS.closeHit * (talents.has('edge.hungry') ? TALENT.hungry.closeHit : 1),
  };
}

/** Stats for a boss fight: one extra heart counts, the rest only help on the way there. */
export function bossStats(kit: Kit): Stats {
  const stats = finalStats(kit);
  return { ...stats, player: { ...stats.player, hearts: Math.min(MAX_BOSS_HEARTS, stats.player.hearts) } };
}
