import type * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from './config';

/** Keeps the canvas at the largest whole multiple of the base size that fits. */
export function useIntegerScaling(game: Phaser.Game): void {
  const apply = () => {
    const zoom = Math.max(1, Math.floor(Math.min(window.innerWidth / WIDTH, window.innerHeight / HEIGHT)));
    game.scale.setZoom(zoom);
  };
  game.events.once('ready', apply);
  window.addEventListener('resize', apply);
}
