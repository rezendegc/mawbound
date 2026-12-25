/** Assumptions of the economy simulator. None of them is measured: check them by playtesting. */
export const SIM = {
  players: 200,
  seed: 1,
  /** Win chance of the first attempt with the kit a map expects: this divided by the boss's target attempts, at most `firstWinMax`. */
  firstWin: 0.25,
  firstWinMax: 0.05,
  maxWin: 0.95,
  /** Players differ: learning speed is scaled by 1 plus or minus up to this. */
  spread: 0.4,
  /** Share of retries that replay the arenas for gold instead of using the boss gate. */
  fullRuns: 0.5,
  /** Share of doors that are gold. */
  goldDoors: 1 / 3,
  /** Chance to clear each arena of a full run. */
  arenaClear: 0.93,
  minutes: { arenas: 3, between: 0.75 },
  sessionAttempts: 3,
  /** Shifts that pass while away, between two sessions. */
  awayShifts: 3,
  /** What players buy first: cheapest next level, after these. */
  first: ['dash'] as const,
  /** Upgrade levels a map's boss expects, per map past the first, and the maps from which an extra heart and a damage affix are likely. */
  expectedKit: { might: 0.7, haste: 0.35, heartFromMap: 4, affixFromMap: 4 },
};
