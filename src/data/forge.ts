/** The forge and the alchemist. Neither may add damage, hearts against bosses, or anything "Skill first" forbids. */
export const FORGE = {
  max: 10,
  /** Each level makes an item's own effect this much stronger. */
  perLevel: 0.03,
  /** Armor with a heart and nothing else: px added to the circle of bullets wiped when hit, per level. */
  heartWipe: 2,
  /** Material for the step from level L: (base + step x L) x growth^(tier - 1). */
  base: 12,
  step: 6,
  tierGrowth: 1.25,
  /** From this level on a step also needs essence: (level - from + 1) x this, by tier. */
  essenceFrom: 7,
  essence: 2,
  /** Share of the materials spent on the levels that moving them costs. */
  transfer: 0.2,
};

export type FlaskKind = 'heart' | 'focus' | 'gold';

/** One flask per run, brewed from herbs. It is drunk by itself. */
export const FLASKS: Readonly<Record<FlaskKind, { name: string; text: string; herbs: number }>> = {
  heart: { name: 'HEART FLASK', text: 'AFTER AN ARENA, HEALS 1 LOST HEART. NOT IN BOSS FIGHTS', herbs: 8 },
  focus: { name: 'FOCUS FLASK', text: '+50 FOCUS AT THE START OF YOUR NEXT FIGHT', herbs: 6 },
  gold: { name: 'GOLD FLASK', text: '+20% GOLD FROM THE RUN', herbs: 5 },
};

export const FLASK_EFFECT = { heart: 1, focus: 50, gold: 0.2 };
