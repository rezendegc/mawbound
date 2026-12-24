/** Numbers shared by stats, the simulator and boss health. See docs/design/progression.md. */
export const SCALING = {
  /** Damage growth per item tier (tier = map number). */
  tierGrowth: 1.1,
  /** Expected damage growth per map: what boss health assumes. */
  mapGrowth: 1.18,
  /** Share of a fight spent attacking. */
  uptime: 0.5,
};

/** Per boss, map 1 first: target fight seconds, and the typical number of attempts to win. */
export const BOSS_TARGETS: readonly { seconds: number; attempts: readonly [number, number] }[] = [
  { seconds: 75, attempts: [3, 6] },
  { seconds: 90, attempts: [5, 8] },
  { seconds: 105, attempts: [8, 12] },
  { seconds: 120, attempts: [10, 15] },
  { seconds: 135, attempts: [10, 15] },
  { seconds: 150, attempts: [15, 20] },
  { seconds: 240, attempts: [20, 30] },
];

export const XP = {
  arena: 10,
  boss: 50,
  /** Growth of both per map. */
  mapGrowth: 1.2,
  /** Level n (from 1) costs `base + step * n`. Each level gives one talent point. */
  maxLevel: 30,
  base: 40,
  step: 10,
};
