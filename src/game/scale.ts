import type * as Phaser from 'phaser';
import { touchZoom } from '../core/touch';
import { HEIGHT, WIDTH } from './config';
import { touchMode } from './touch/mode';

/** The largest whole multiple of the base size that fits; on a phone or tablet, the screen is filled. */
function zoomFor(game: Phaser.Game): number {
  if (!touchMode) return Math.max(1, Math.floor(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT)));
  // Inside the padding, which keeps clear of notches.
  const frame = game.canvas.parentElement!;
  const pad = getComputedStyle(frame);
  const width = frame.clientWidth - parseFloat(pad.paddingLeft) - parseFloat(pad.paddingRight);
  const height = frame.clientHeight - parseFloat(pad.paddingTop) - parseFloat(pad.paddingBottom);
  return touchZoom(Math.min(width / WIDTH, height / HEIGHT), window.devicePixelRatio || 1);
}

export function useIntegerScaling(game: Phaser.Game): void {
  const apply = () => { game.scale.setZoom(zoomFor(game)); };
  game.events.once('ready', apply);
  window.addEventListener('resize', apply);
}
