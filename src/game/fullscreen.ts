/** Full screen for phones and tablets. The browser may refuse it: iPhones do, and so do some framed pages. */

let changed = () => {};

if (typeof document !== 'undefined') document.addEventListener('fullscreenchange', () => changed());

export const fullscreen = {
  get allowed(): boolean {
    return !!document.fullscreenEnabled;
  },

  get on(): boolean {
    return !!document.fullscreenElement;
  },

  /** Called after any change, also when the player leaves with a system gesture. Only the last one set is kept. */
  watch(act: () => void): void {
    changed = act;
  },

  /** Menus act when a finger lands, but browsers allow this only once it lifts, so it waits for that. */
  toggleOnRelease(): void {
    const wait = new AbortController();
    const options = { capture: true, signal: wait.signal };
    const go = () => {
      wait.abort();
      // The whole page, not the canvas: the touch controls are elements beside it.
      const done = fullscreen.on ? document.exitFullscreen() : document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      // Refused: the menu keeps showing OFF.
      done.catch(() => {});
    };
    window.addEventListener('touchend', go, options);
    window.addEventListener('mouseup', go, options);
    window.addEventListener('touchcancel', () => wait.abort(), options);
  },
};
