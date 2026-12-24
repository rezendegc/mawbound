import { BULLETS, SPARK } from './bullets.mjs';
import { DUMMY, HEART } from './objects.mjs';
import { FONT } from './font.mjs';
import { BOAR, CROW, MOLE, SPROUT } from './enemies.mjs';
import { PLAYER } from './player.mjs';
import { THRESHER } from './thresher.mjs';

export const SHEETS = [
  { name: 'player', width: 16, height: 24, frames: PLAYER },
  { name: 'dummy', width: 16, height: 24, frames: DUMMY },
  { name: 'boar', width: 16, height: 16, frames: BOAR },
  { name: 'sprout', width: 16, height: 16, frames: SPROUT },
  { name: 'crow', width: 16, height: 16, frames: CROW },
  { name: 'mole', width: 16, height: 16, frames: MOLE },
  { name: 'thresher', width: 48, height: 48, frames: THRESHER },
  { name: 'heart', width: 9, height: 8, frames: HEART },
  { name: 'bullets', width: 24, height: 24, frames: BULLETS },
  { name: 'spark', width: 3, height: 3, frames: SPARK },
  { name: 'font', width: 4, height: 6, frames: FONT },
];
