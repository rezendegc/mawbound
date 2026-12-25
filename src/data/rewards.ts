/** Style tokens come from no-hit phases, bounties and achievements, and buy cosmetics only. */
export const STYLE = {
  /** Price of one style box. */
  box: 3,
  flawlessPhase: 1,
  rush: 5,
};

export type BountyKind = 'arenas' | 'bosses' | 'flawless' | 'depth';

export const BOUNTIES: Readonly<Record<BountyKind, { need: number; tokens: number; text: string }>> = {
  arenas: { need: 10, tokens: 2, text: 'CLEAR ARENAS' },
  bosses: { need: 2, tokens: 2, text: 'BEAT BOSSES' },
  flawless: { need: 3, tokens: 3, text: 'PASS BOSS PHASES WITHOUT A HIT' },
  depth: { need: 1, tokens: 3, text: 'BEAT A BOSS AT DEPTH' },
};

/** Bounties on the board at once. */
export const BOUNTY_SLOTS = 3;

/** What an achievement counts; it is earned when the count reaches `at`. */
export type AchievementStat = 'beaten' | 'flawless' | 'perfect' | 'depth' | 'deepMaps' | 'rush' | 'rematch' | 'cosmetics' | 'dawn';

export const ACHIEVEMENTS: readonly { id: string; name: string; text: string; stat: AchievementStat; at: number; tokens: number }[] = [
  { id: 'first-boss', name: 'FIRST HARVEST', text: 'BEAT A BOSS', stat: 'beaten', at: 1, tokens: 2 },
  { id: 'half-way', name: 'HALF THE GIFTS', text: 'BEAT 3 BOSSES', stat: 'beaten', at: 3, tokens: 3 },
  { id: 'ending', name: 'THE MAW IS CLOSED', text: 'BEAT EVERY BOSS', stat: 'beaten', at: 7, tokens: 6 },
  { id: 'first-dawn', name: 'FIRST DAWN', text: 'BEAT VAEL IN THE PROLOGUE', stat: 'dawn', at: 1, tokens: 6 },
  { id: 'untouched', name: 'UNTOUCHED', text: 'PASS A BOSS PHASE WITHOUT A HIT', stat: 'flawless', at: 1, tokens: 1 },
  { id: 'dancer', name: 'DANCER', text: 'PASS 25 BOSS PHASES WITHOUT A HIT', stat: 'flawless', at: 25, tokens: 5 },
  { id: 'spotless', name: 'NOT A SCRATCH', text: 'BEAT A BOSS WITHOUT A HIT', stat: 'perfect', at: 1, tokens: 4 },
  { id: 'deeper', name: 'DEEPER', text: 'CLEAR DEPTH 1', stat: 'depth', at: 1, tokens: 2 },
  { id: 'deep', name: 'FAR DOWN', text: 'CLEAR DEPTH 5', stat: 'depth', at: 5, tokens: 4 },
  { id: 'bottom', name: 'THE BOTTOM', text: 'CLEAR DEPTH 10', stat: 'depth', at: 10, tokens: 8 },
  { id: 'all-deep', name: 'EVERY SHADE', text: 'CLEAR DEPTH 1 ON ALL 7 MAPS', stat: 'deepMaps', at: 7, tokens: 5 },
  { id: 'rush', name: 'ONE BREATH', text: 'FINISH THE BOSS RUSH', stat: 'rush', at: 1, tokens: 6 },
  { id: 'rematch', name: 'FAIR FIGHT', text: 'WIN THE PROLOGUE REMATCH', stat: 'rematch', at: 1, tokens: 6 },
  { id: 'collector', name: 'COLLECTOR', text: 'OWN 20 COSMETICS', stat: 'cosmetics', at: 20, tokens: 4 },
];
