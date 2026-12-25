/** The Metronome's clock hands, for the custom step `clock-hands`. Times in seconds, angles in degrees. */
export const CLOCK_HANDS = {
  /** Both turn the same way for `time`. */
  time: 6,
  /** The long hand starts this far behind the player, the short one this far ahead. */
  long: { lead: -100, turn: 180, width: 8 },
  short: { lead: 120, turn: 72, width: 12 },
};

/** Phase 1, `clock-stars` and `clock-ticks`: a star on every beat, with ticks on the off-beats. */
export const CLOCK_STARS = { bpm: 110, beats: 8, tickBeats: 16, count: 8, speed: 70 };
export const CLOCK_TICKS = { count: 3, spread: 50, speed: 80 };

/** Phase 3, `clock-spiral`: arms that turn round on each bar. `turn` is per volley, two volleys a beat. */
export const CLOCK_SPIRAL = { bpm: 130, bars: 4, arms: 3, turn: 11, speed: 80 };
