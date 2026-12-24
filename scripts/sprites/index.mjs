import { BULLETS, SPARK } from './bullets.mjs';
import { DUMMY, HEART } from './objects.mjs';
import { FONT } from './font.mjs';
import { PLAYER } from './player.mjs';

export const SHEETS = [
  { name: 'player', width: 16, height: 24, frames: PLAYER },
  { name: 'dummy', width: 16, height: 24, frames: DUMMY },
  { name: 'heart', width: 9, height: 8, frames: HEART },
  { name: 'bullets', width: 24, height: 24, frames: BULLETS },
  { name: 'spark', width: 3, height: 3, frames: SPARK },
  { name: 'font', width: 4, height: 6, frames: FONT },
];
