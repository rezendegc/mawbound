/** What the on-screen controls are doing, for the game to read. */
import type * as Phaser from 'phaser';

type Listener = (id: string) => void;
const listeners = new Set<Listener>();

export const touchInput = {
  stick: { x: 0, y: 0 },
  /** Buttons under a finger now. */
  held: new Set<string>(),
  press(id: string): void {
    // A copy: a press may add or remove listeners.
    for (const listener of [...listeners]) listener(id);
  },
  /** One call per press until the returned function is called. */
  listen(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** One call per press for as long as the scene runs. */
export function onTouch(scene: Phaser.Scene, listener: Listener): () => void {
  const off = touchInput.listen(listener);
  scene.events.once('shutdown', off);
  return off;
}
