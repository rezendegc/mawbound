/** Assumptions of the economy simulator. None of them is measured: check them by playtesting. */
export const SIM = {
  players: 200,
  seed: 1,
  /** Win chance of the first attempt. */
  firstWin: 0.05,
  maxWin: 0.95,
  /** Players differ: learning speed is scaled by 1 plus or minus up to this. */
  spread: 0.4,
  /** Win chance a kit adds over the empty kit. Chosen so that even the best kit stays within rule 2 (15 points). */
  bonus: { heart: 0.02, extraDash: 0.01, dps: 0.022 },
  /** Share of retries that replay the arenas for gold instead of using the boss gate. */
  fullRuns: 0.5,
  /** Share of doors that are gold. */
  goldDoors: 1 / 3,
  /** Chance to clear each arena of a full run. */
  arenaClear: 0.93,
  minutes: { arenas: 3, between: 0.75 },
  sessionAttempts: 3,
  /** What players buy first: cheapest next level, after these. */
  first: ['dash'] as const,
  /** Upgrade levels, affixes and hearts a map's boss expects: per map past the first. */
  expectedKit: { might: 1.2, haste: 0.8, vitalityFromMap: [3, 6], affixDamage: 0.012, armorFromMap: 4 },
};
