import { BULLETS, SPARK } from './bullets.mjs';
import { DUMMY, HEART } from './objects.mjs';
import { FONT } from './font.mjs';
import { BOAR, CROW, MOLE, SPROUT } from './enemies.mjs';
import { FOLK, KING } from './people.mjs';
import { PLAYER } from './player.mjs';
import { THRESHER } from './thresher.mjs';
import { VAEL } from './vael.mjs';
import { CRAB, LAMPFISH, LANTERN, NETTER, SHELL } from './mine.mjs';
import { BELLOWS } from './bellows.mjs';
import { IMP, SLAG, SMELTER, TURRET } from './foundry.mjs';
import { LANTERNMAW } from './lanternmaw.mjs';
import { BLOOM, BRIAR } from './gardeners.mjs';
import { ACOLYTE, BELLRINGER, PENDULUM, TICKER } from './chapel.mjs';
import { METRONOME } from './metronome.mjs';
import { BINDER, BLOT, CENSOR, PAGESTORM } from './library.mjs';
import { SHADOW } from './shadow.mjs';
import { GLASSBOAR, PRISM, THORNBACK, WATCHER } from './orchard.mjs';

/** The champion in the Dawn Set, and the First Dawn cape: gold over white. */
const DAWN_COLORS = { b: 't', B: 'T', l: 'W', y: 'r', T: 'r' };
const DAWN = PLAYER.map((grid) => grid.map((row) => [...row].map((key) => DAWN_COLORS[key] ?? key).join('')));

export const SHEETS = [
  { name: 'player', width: 16, height: 24, frames: PLAYER },
  { name: 'dawn', width: 16, height: 24, frames: DAWN },
  { name: 'king', width: 16, height: 24, frames: KING },
  { name: 'folk', width: 16, height: 16, frames: FOLK },
  { name: 'dummy', width: 16, height: 24, frames: DUMMY },
  { name: 'boar', width: 16, height: 16, frames: BOAR },
  { name: 'sprout', width: 16, height: 16, frames: SPROUT },
  { name: 'crow', width: 16, height: 16, frames: CROW },
  { name: 'mole', width: 16, height: 16, frames: MOLE },
  { name: 'thresher', width: 48, height: 48, frames: THRESHER },
  { name: 'crab', width: 16, height: 16, frames: CRAB },
  { name: 'lampfish', width: 16, height: 16, frames: LAMPFISH },
  { name: 'netter', width: 16, height: 16, frames: NETTER },
  { name: 'shell', width: 16, height: 16, frames: SHELL },
  { name: 'lantern', width: 16, height: 16, frames: LANTERN },
  { name: 'lanternmaw', width: 48, height: 48, frames: LANTERNMAW },
  { name: 'slag', width: 16, height: 16, frames: SLAG },
  { name: 'turret', width: 16, height: 16, frames: TURRET },
  { name: 'imp', width: 16, height: 16, frames: IMP },
  { name: 'smelter', width: 16, height: 16, frames: SMELTER },
  { name: 'bellows', width: 48, height: 48, frames: BELLOWS },
  { name: 'prism', width: 16, height: 16, frames: PRISM },
  { name: 'thornback', width: 16, height: 16, frames: THORNBACK },
  { name: 'glassboar', width: 16, height: 16, frames: GLASSBOAR },
  { name: 'watcher', width: 16, height: 16, frames: WATCHER },
  { name: 'briar', width: 48, height: 48, frames: BRIAR },
  { name: 'bloom', width: 48, height: 48, frames: BLOOM },
  { name: 'pendulum', width: 16, height: 16, frames: PENDULUM },
  { name: 'ticker', width: 16, height: 16, frames: TICKER },
  { name: 'acolyte', width: 16, height: 16, frames: ACOLYTE },
  { name: 'bellringer', width: 16, height: 16, frames: BELLRINGER },
  { name: 'metronome', width: 48, height: 48, frames: METRONOME },
  { name: 'blot', width: 16, height: 16, frames: BLOT },
  { name: 'pagestorm', width: 16, height: 16, frames: PAGESTORM },
  { name: 'censor', width: 16, height: 16, frames: CENSOR },
  { name: 'binder', width: 16, height: 16, frames: BINDER },
  { name: 'shadow', width: 48, height: 48, frames: SHADOW },
  { name: 'vael', width: 48, height: 48, frames: VAEL },
  { name: 'heart', width: 9, height: 8, frames: HEART },
  { name: 'bullets', width: 24, height: 24, frames: BULLETS },
  { name: 'spark', width: 3, height: 3, frames: SPARK },
  { name: 'font', width: 4, height: 6, frames: FONT },
];
