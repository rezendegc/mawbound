/** What the page does differently on a phone or tablet. */
import type * as Phaser from 'phaser';
import { touchMode } from './mode';

export function setUpTouchPage(game: Phaser.Game): void {
  if (!touchMode) return;
  document.body.classList.add('touch');
  const rotate = document.createElement('div');
  rotate.id = 'rotate';
  rotate.textContent = 'TURN YOUR PHONE SIDEWAYS, OR TAP TO PLAY LIKE THIS';
  document.body.append(rotate);
  // Whatever frames the game may not turn with the phone.
  let passed = false;
  rotate.addEventListener('click', () => {
    passed = true;
    rotate.remove();
  });
  // A fight waits while the message is up.
  const upright = window.matchMedia('(orientation: portrait)');
  const pause = () => { if (upright.matches && !passed) game.events.emit('blur'); };
  upright.addEventListener('change', pause);
  game.events.once('ready', pause);
  // Scroll, zoom and the long-press menu, where styles alone are not enough.
  const block = (e: Event) => { if (!(e.target instanceof HTMLTextAreaElement)) e.preventDefault(); };
  for (const type of ['gesturestart', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(type, block);
  document.addEventListener('touchmove', block, { passive: false });
}
