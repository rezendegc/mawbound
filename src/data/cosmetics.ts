import { PALETTE } from './palette';

/** Looks only, from style boxes. No stats. See "Boxes" in progression.md. */
export const COSMETIC_KINDS = ['cape', 'hat', 'trail', 'hit', 'bell', 'banner'] as const;
export type CosmeticKind = (typeof COSMETIC_KINDS)[number];

export interface CosmeticDef {
  id: string;
  name: string;
  kind: CosmeticKind;
  text: string;
}

export const COSMETICS: readonly CosmeticDef[] = [
  { id: 'cape-patch', name: 'PATCHWORK CAPE', kind: 'cape', text: 'MOSTLY CAPE' },
  { id: 'cape-moss', name: 'MOSS CLOAK', kind: 'cape', text: 'IT IS STILL GROWING' },
  { id: 'cape-tide', name: 'TIDEWATER CAPE', kind: 'cape', text: 'NEVER QUITE DRIES' },
  { id: 'cape-ember', name: 'EMBER MANTLE', kind: 'cape', text: 'WARM, WITH HOLES TO PROVE IT' },
  { id: 'cape-glass', name: 'GLASSTHREAD CAPE', kind: 'cape', text: 'CLINKS POLITELY' },
  { id: 'cape-choir', name: 'CHOIR ROBE', kind: 'cape', text: 'BORROWED. SERVICE IS OVER' },
  { id: 'cape-ink', name: 'INKBLOT SHAWL', kind: 'cape', text: 'LOOKS LIKE WHATEVER YOU FEAR' },
  { id: 'cape-royal', name: 'SPARE ROYAL CAPE', kind: 'cape', text: 'THE KING HAS NOT NOTICED' },
  { id: 'hat-straw', name: 'STRAW HAT', kind: 'hat', text: 'THE CROWS ARE NOT FOOLED' },
  { id: 'hat-miner', name: 'CANDLE HELMET', kind: 'hat', text: 'THE CANDLE IS DECORATIVE' },
  { id: 'hat-bucket', name: 'FOUNDRY BUCKET', kind: 'hat', text: 'ONE SIZE. THE WRONG ONE' },
  { id: 'hat-bloom', name: 'GLASS BLOSSOM', kind: 'hat', text: 'DO NOT SNEEZE' },
  { id: 'hat-mitre', name: 'PAPER MITRE', kind: 'hat', text: 'ORDAINED BY NOBODY' },
  { id: 'hat-reading', name: 'NIGHTCAP', kind: 'hat', text: 'FOR VERY LONG BOOKS' },
  { id: 'hat-crown', name: 'DENTED CROWN', kind: 'hat', text: 'FOUND, NOT STOLEN' },
  { id: 'hat-cat', name: 'SLEEPING CAT', kind: 'hat', text: 'REFUSES TO GET OFF' },
  { id: 'trail-chaff', name: 'CHAFF TRAIL', kind: 'trail', text: 'SOMEBODY ELSE CAN SWEEP' },
  { id: 'trail-bubble', name: 'BUBBLE TRAIL', kind: 'trail', text: 'ON DRY LAND TOO' },
  { id: 'trail-spark', name: 'SPARK TRAIL', kind: 'trail', text: 'PURELY FOR SHOW' },
  { id: 'trail-petal', name: 'PETAL TRAIL', kind: 'trail', text: 'WEDDING NOT INCLUDED' },
  { id: 'trail-note', name: 'NOTE TRAIL', kind: 'trail', text: 'SLIGHTLY OFF KEY' },
  { id: 'trail-page', name: 'LOOSE PAGES', kind: 'trail', text: 'OUT OF ORDER' },
  { id: 'trail-dawn', name: 'DAWN TRAIL', kind: 'trail', text: 'FIRST LIGHT, FOLLOWING YOU' },
  { id: 'hit-feather', name: 'FEATHER BURST', kind: 'hit', text: 'A CROW WAS SOMEHOW INVOLVED' },
  { id: 'hit-splash', name: 'SPLASH', kind: 'hit', text: 'EVEN ON DRY THINGS' },
  { id: 'hit-cinder', name: 'CINDER POP', kind: 'hit', text: 'LOUD AND HARMLESS' },
  { id: 'hit-shatter', name: 'SHATTER', kind: 'hit', text: 'SOUNDS EXPENSIVE' },
  { id: 'hit-gear', name: 'LOOSE SCREWS', kind: 'hit', text: 'FROM WHOM, IS UNCLEAR' },
  { id: 'hit-letter', name: 'ALPHABET SOUP', kind: 'hit', text: 'MOSTLY VOWELS' },
  { id: 'bell-cow', name: 'COWBELL', kind: 'bell', text: 'MORE OF IT' },
  { id: 'bell-ship', name: 'SHIP BELL', kind: 'bell', text: 'ALL HANDS. BOTH OF THEM' },
  { id: 'bell-chapel', name: 'CHAPEL BELL', kind: 'bell', text: 'SOLEMN, FOR A MENU' },
  { id: 'bell-shop', name: 'SHOP BELL', kind: 'bell', text: 'SOMEONE WILL BE WITH YOU' },
  { id: 'bell-glass', name: 'WINE GLASS', kind: 'bell', text: 'A TOAST TO SURVIVING' },
  { id: 'banner-wheat', name: 'WHEAT BANNER', kind: 'banner', text: 'THE HARVEST CAME BACK' },
  { id: 'banner-lamp', name: 'LAMP BANNER', kind: 'banner', text: 'LEFT ON FOR THE MINERS' },
  { id: 'banner-anvil', name: 'ANVIL BANNER', kind: 'banner', text: 'HEAVY FOR A FLAG' },
  { id: 'banner-tree', name: 'ORCHARD BANNER', kind: 'banner', text: 'NOW WITH FEWER MIRRORS' },
  { id: 'banner-clock', name: 'CLOCK BANNER', kind: 'banner', text: 'RIGHT TWICE A DAY' },
  { id: 'banner-maw', name: 'MAW BANNER', kind: 'banner', text: 'KNOW YOUR NEIGHBOR' },
];

const TINTS = [PALETTE.t, PALETTE.e, PALETTE.c, PALETTE.y, PALETTE.W, PALETTE.m, PALETTE.b, PALETTE.r];

/** Each of a kind has its own color, and a bell its own pitch, by its place among them. */
export const lookOf = (def: CosmeticDef): { tint: number; pitch: number; index: number } => {
  const index = COSMETICS.filter((c) => c.kind === def.kind).indexOf(def);
  return { tint: TINTS[index % TINTS.length]!, pitch: 330 * 2 ** (index / 5), index };
};
