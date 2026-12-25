/** Which keys are down, and one call per press of a bound key. */
import type * as Phaser from 'phaser';

export class HeldKeys {
  private readonly down = new Set<string>();

  constructor(scene: Phaser.Scene, onPress: (code: string) => void = () => {}) {
    const keyboard = scene.input.keyboard!;
    keyboard.on('keydown', (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey) return;
      const code = `K${e.keyCode}`;
      // Space and the arrows would otherwise scroll the page.
      if ((e.keyCode >= 32 && e.keyCode <= 40) || e.keyCode === 9) e.preventDefault();
      this.down.add(code);
      if (!e.repeat) onPress(code);
    });
    keyboard.on('keyup', (e: KeyboardEvent) => this.down.delete(`K${e.keyCode}`));
    const clear = () => this.down.clear();
    scene.game.events.on('blur', clear);
    scene.events.once('shutdown', () => scene.game.events.off('blur', clear));
  }

  has(code: string): boolean {
    return this.down.has(code);
  }
}
