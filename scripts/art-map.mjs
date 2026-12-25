// Which cell of which pack becomes which sheet. Tiles are counted left to right, top to bottom.
export const PACKS = {
  dungeon: { file: 'tiny-dungeon/tilemap_packed.png', columns: 12 },
  town: { file: 'tiny-town/tilemap_packed.png', columns: 12 },
  creatures: { file: 'tiny-creatures/tilemap_packed.png', columns: 10 },
};

const d = (tile) => ({ pack: 'dungeon', tile });
const c = (tile) => ({ pack: 'creatures', tile });

/** 16x16 sheets of one frame. `ice` turns the browns of a beast into glass. */
export const SINGLES = {
  boar: c(160), sprout: c(7), crow: c(136), mole: d(124),
  crab: d(110), lampfish: c(64), netter: d(122), shell: c(149),
  slag: c(83), imp: c(38), smelter: c(45),
  prism: c(49), thornback: c(143), glassboar: { ...c(160), ice: true }, watcher: c(5),
  acolyte: d(111), bellringer: c(4),
  blot: c(86), pagestorm: c(48), censor: c(19), binder: c(95),
  folk: d(85),
};

/** The king is the pack's old wizard, out of the hat and into a crown. */
export const KING = d(84);

/** The champion: the green archer in blue. Rows of its sheet: toward us, right, away. */
export const HERO = { file: 'puny-characters/Archer-Green.png', cell: 32, rows: [0, 4, 2], columns: [0, 2, 3] };

/** Town pieces, kept in color. */
export const PIECES = {
  'roof-blue': { pack: 'town', tile: 49 }, 'roof-red': { pack: 'town', tile: 53 },
  'wall-wood': { pack: 'town', tile: 73 }, 'wall-stone': { pack: 'town', tile: 77 },
  door: { pack: 'town', tile: 85 }, window: { pack: 'town', tile: 84 },
};

/** Floor and wall patterns: 2x2 cells, null is bare. The game tints them in the map's own colors. */
const t = (tile) => ({ pack: 'town', tile });
export const PATTERNS = {
  dirt: [d(49), null, null, d(49)],
  grass: [t(1), null, null, null],
  flowers: [t(1), null, null, t(2)],
  rubble: [d(24), null, null, null],
  plates: [d(42), null, null, null],
  flags: [t(43), null, null, null],
  planks: [d(37), d(37), d(37), d(37)],
  bricks: [d(40), d(40), d(40), d(40)],
};

/** Sheets that come from here, so `npm run sprites` leaves their text grids unused. */
export const ART_NAMES = new Set(['player', 'dawn', 'king', ...Object.keys(SINGLES)]);
