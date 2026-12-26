/** What hits look and feel like. Times in seconds, distances in px. */
export const IMPACT = {
  /** The game freezes for this long when a swing lands. Off: it read as the game stalling. */
  hitStop: 0,
  /** px the screen moves, fading out. Ordinary hits do not shake it. */
  bigShake: 1,
  shakeTime: 0.12,
  flashTime: 0.07,
  numberTime: 0.6,
  numberRise: 14,
  /** The game freezes for this long when the player is hit. */
  hurtStop: 0,
  hurtShake: 2,
  hurtFlashTime: 0.35,
  /** Seconds for a pushed enemy to slide its knockback distance. */
  knockbackTime: 0.1,
  sparkTime: 0.25,
  sparkSpeed: 60,
  burstStop: 0.08,
  burstTime: 0.3,
  burstPush: 10,
  boltTime: 0.15,
  flyTime: 0.7,
  dashGhosts: 5,
  dashGhostTime: 0.2,
};
