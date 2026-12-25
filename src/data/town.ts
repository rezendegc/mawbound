/** The town, one 480x270 screen. See docs/design/town.md and story.md, "Maw stages". */

export type PlaceId = 'keep' | 'yard' | 'merchant' | 'tavern' | 'forge' | 'alchemist';

export interface PlaceDef {
  id: PlaceId;
  name: string;
  /** Top left corner of the building, and its size. */
  x: number;
  y: number;
  width: number;
  height: number;
  /** Has a panel. The others are visible but closed. */
  open: boolean;
  /** Not built yet: the boss after which it will open. */
  opensAfter?: number;
  /** Stage at which the Maw takes the building, and where its keeper's tent then stands. */
  swallowedAt?: number;
  tent?: { x: number; y: number };
}

export const TENT = { width: 30, height: 20 };

export const PLACES: readonly PlaceDef[] = [
  { id: 'keep', name: 'KEEP', x: 206, y: 18, width: 68, height: 36, open: true },
  { id: 'yard', name: 'TRAINING YARD', x: 58, y: 106, width: 60, height: 32, open: true, swallowedAt: 7, tent: { x: 150, y: 26 } },
  { id: 'forge', name: 'FORGE', x: 366, y: 106, width: 50, height: 32, open: false, opensAfter: 1, swallowedAt: 4, tent: { x: 300, y: 26 } },
  { id: 'tavern', name: 'TAVERN', x: 62, y: 190, width: 52, height: 32, open: false, opensAfter: 1, swallowedAt: 7, tent: { x: 108, y: 26 } },
  { id: 'merchant', name: 'MERCHANT', x: 362, y: 190, width: 56, height: 30, open: true, swallowedAt: 2, tent: { x: 342, y: 26 } },
  { id: 'alchemist', name: 'ALCHEMIST', x: 150, y: 222, width: 44, height: 28, open: false, opensAfter: 2, swallowedAt: 7, tent: { x: 384, y: 26 } },
];

export type DistrictId = 'fountain' | 'market' | 'houses' | 'woods' | 'quarry' | 'garden';

export interface DistrictDef {
  id: DistrictId;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  /** Stage at which the Maw swallows it. */
  swallowedAt?: number;
  /** Stage at which it turns frayed. */
  frayedAt?: number;
}

export const DISTRICTS: readonly DistrictDef[] = [
  { id: 'fountain', name: 'FOUNTAIN', x: 228, y: 196, width: 24, height: 16, swallowedAt: 1 },
  { id: 'market', name: 'MARKET STREET', x: 340, y: 228, width: 96, height: 14, swallowedAt: 2 },
  { id: 'houses', name: 'HOUSES', x: 250, y: 236, width: 60, height: 20, swallowedAt: 6 },
  { id: 'woods', name: 'OLD WOODS', x: 8, y: 30, width: 72, height: 40, swallowedAt: 7, frayedAt: 3 },
  { id: 'quarry', name: 'QUARRY', x: 428, y: 80, width: 44, height: 52, swallowedAt: 7, frayedAt: 5 },
  { id: 'garden', name: 'GARDEN', x: 8, y: 236, width: 64, height: 22, swallowedAt: 7, frayedAt: 6 },
];

export const MAW = {
  x: 240,
  y: 150,
  /** Drawn radius at stages 1 to 7. */
  radius: [20, 28, 37, 46, 55, 64, 76],
};

export const TOWN = {
  bounds: { x: 4, y: 4, width: 472, height: 262 },
  /** The player arrives below the keep. */
  spawn: { x: 240, y: 66 },
  /** Where the king waits. */
  king: { x: 284, y: 62 },
  walkSpeed: 140,
  playerRadius: 6,
  /** How close to a building or the Maw's rim counts as standing at it. */
  reach: 14,
};

export interface MapDef {
  id: number;
  name: string;
  /** Built and playable. */
  built: boolean;
}

export const MAPS: readonly MapDef[] = [
  { id: 1, name: 'HOLLOW MEADOW', built: true },
  { id: 2, name: 'MAP 2', built: false },
  { id: 3, name: 'MAP 3', built: false },
  { id: 4, name: 'MAP 4', built: false },
  { id: 5, name: 'MAP 5', built: false },
  { id: 6, name: 'MAP 6', built: false },
  { id: 7, name: 'MAP 7', built: false },
];

/** What the king says at each stage: at most 3 lines of 90 characters. */
export const KING_LINES: readonly (readonly string[])[] = [
  ['THE BELL CAN PULL YOU BACK FROM THE MAW.', 'BUT EVERY TOLL CRACKS IT. THIS IS OUR LAST CHANCE.'],
  ['ONE OF YOUR GIFTS IS HOME.', 'THE MAW GREW ALL THE SAME. NOBODY CAN SAY WHY.'],
  ['THE OLD WOODS ARE FRAYING.', 'KEEP GOING. WHAT ELSE IS THERE?'],
  ['THE FORGE IS GONE. THE SMITH SLEEPS IN A TENT.', 'I HAVE SOMETHING TO TELL YOU. NOT YET.'],
  ['THEY WERE PLUGGING IT. I KNEW.', 'WITHOUT YOUR STRENGTH NOBODY BEATS VAEL.'],
  ['THE HOUSES ARE GONE.', 'SOME OF THEM STILL CHEER FOR YOU. I WOULD NOT.'],
  ['ONLY THE KEEP IS LEFT.', 'THE LAST GATE IS OPEN. GO.'],
];
