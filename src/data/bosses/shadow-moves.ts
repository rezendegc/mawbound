/** The Shadow's dagger and spear, for the custom steps `shadow-dagger` and `shadow-spear`. Times in seconds, angles in degrees. */
export const SHADOW_DAGGER = {
  slashes: 3,
  every: 0.8,
  active: 0.15,
  /** The cut covers `radius - width / 2` to `radius + width / 2` px, `half` to each side. */
  radius: 26,
  width: 36,
  half: 45,
  /** It steps after the player between two cuts, up to `gap` px away. */
  step: { speed: 110, gap: 24 },
};

export const SHADOW_SPEAR = { thrusts: 4, every: 0.75, active: 0.15, length: 130, width: 14 };
