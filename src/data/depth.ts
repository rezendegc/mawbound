/** Depth tiers: an optional harder pass of a beaten map. See "Depth tiers" in docs/design/progression.md. */
export const DEPTH = {
  max: 10,
  /** Per level. */
  health: 0.05,
  gold: 0.15,
  /** Box odds moved per level, out of common. */
  odds: { rare: 0.006, epic: 0.003, legendary: 0.001 },
};

/** Numbers the modifiers below use. */
export const MODIFY = {
  ringGap: 0.85,
  /** Spirals and counterspirals never pass this many arms. */
  maxArms: 5,
  speed: 1.1,
  opening: 0.75,
  tempo: 1.1,
  warning: 0.85,
  /** Floor circles widen, but never past this. */
  floorRadius: 1.15,
  maxRadius: 24,
  focus: 0.6,
  mercy: 0.5,
};

export type ModifierId =
  | 'rings' | 'arms' | 'swift' | 'openings' | 'songs' | 'warnings' | 'floor' | 'focus' | 'mercy' | 'hearts';

/** Depth n has the first n of these. */
export const MODIFIERS: readonly { id: ModifierId; name: string; text: string }[] = [
  { id: 'rings', name: 'TIGHT RINGS', text: 'THE HOLE IN A RING IS NARROWER' },
  { id: 'arms', name: 'EXTRA ARM', text: 'SPIRALS GROW ANOTHER ARM' },
  { id: 'swift', name: 'SWIFT SHOTS', text: 'BOSS BULLETS FLY FASTER' },
  { id: 'openings', name: 'SHORT OPENINGS', text: 'THE BOSS RESTS FOR LESS TIME' },
  { id: 'songs', name: 'FASTER SONGS', text: 'RHYTHM SECTIONS PLAY FASTER' },
  { id: 'warnings', name: 'SHORT WARNINGS', text: 'ATTACKS ARE ANNOUNCED LATER' },
  { id: 'floor', name: 'WIDE FIRE', text: 'CIRCLES ON THE FLOOR ARE WIDER' },
  { id: 'focus', name: 'THIN FOCUS', text: 'FOCUS FILLS SLOWER' },
  { id: 'mercy', name: 'NO MERCY', text: 'YOU BLINK FOR HALF AS LONG AFTER A HIT' },
  { id: 'hearts', name: 'NO HEARTS', text: 'NO HEART DOORS AND NO HEART DROPS' },
];
