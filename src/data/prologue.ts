import type { AbilityId } from './abilities';

/** The fight nearly everybody loses. Times in seconds. */
export const PROLOGUE = {
  hearts: 6,
  /** Hearts lost per hit, however small. */
  hitCost: 2,
  weapons: ['sword', 'glaive'],
  /** Between two things torn away. */
  tearEvery: 0.34,
  /** The Maw opens under the player. */
  maw: { time: 2.8, radius: 46 },
};

export const DAWN_SET = ['BLADE', 'PLATE', 'BOOTS', 'CHARM', 'RELIC'] as const;

/** One thing Vael tears away, and what goes with it on screen. */
export interface TornPart {
  name: string;
  ability?: AbilityId;
  /** The weapon left in hand. */
  hold?: string;
  dash?: boolean;
  gear?: (typeof DAWN_SET)[number];
}

/** In order. The abilities go in the opposite order to the bosses that will give them back. */
export const TORN: readonly TornPart[] = [
  { name: 'DAWN', ability: 'dawn' },
  { name: 'BLINK', ability: 'blink' },
  { name: 'SPELLS', ability: 'spells' },
  { name: 'PARRY', ability: 'parry' },
  { name: 'SECOND WEAPON', ability: 'swap', hold: 'sword' },
  { name: 'HEAVY STRIKE', ability: 'heavy' },
  { name: 'SWORD', hold: 'dagger' },
  { name: 'DASH', dash: true },
  ...DAWN_SET.toReversed().map((gear) => ({ name: `DAWN ${gear}`, gear })),
];

export interface HintDef {
  /** The action it teaches. It is never shown again once this was done. */
  id: string;
  /** With `{action}` for the bound key or button (`fillKeys`). */
  keys: string;
  pad: string;
  text: string;
  /** The whole line on a touch screen, where naming a button would not help. */
  touch?: string;
}

/** Most important first: only one shows at a time. */
export const HINTS: readonly HintDef[] = [
  { id: 'move', keys: '{move}', pad: '{move}', text: 'MOVE', touch: 'LEFT THUMB: MOVE' },
  { id: 'dash', keys: '{dash}', pad: '{dash}', text: 'DASH THROUGH DANGER' },
  { id: 'burst', keys: '{burst}', pad: '{burst}', text: 'BURST: CLEARS BULLETS AROUND YOU' },
  { id: 'attack', keys: '{attack}', pad: '{attack}', text: 'ATTACK', touch: 'YOU ATTACK WHERE YOU FACE' },
  { id: 'dawn', keys: '{dawn}', pad: '{dawn}', text: 'DAWN: DOUBLE DAMAGE, ONCE PER FIGHT' },
  { id: 'heavy', keys: 'HOLD {attack}, THEN LET GO', pad: 'HOLD {attack}, THEN LET GO', text: 'HEAVY STRIKE' },
  { id: 'parry', keys: '{parry}', pad: '{parry}', text: 'SEND SMALL BULLETS BACK' },
  { id: 'spell', keys: '{spell}', pad: '{spell}', text: 'SPELL' },
  { id: 'swap', keys: '{swap}', pad: '{swap}', text: 'CHANGE WEAPON' },
];

/** How long a hint stays if it is ignored, and the pause between two. */
export const HINT_TIME = { show: 7, rest: 0.8 };
