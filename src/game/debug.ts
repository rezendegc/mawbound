import type * as Phaser from 'phaser';

export interface DebugHook {
  state(): Record<string, unknown>;
  goto(scene: string, params?: object): boolean;
}

declare global {
  interface Window {
    __game?: DebugHook;
  }
}

/** Development builds only. See docs/tech.md, "Debug hook". */
export function installDebugHook(game: Phaser.Game): void {
  const active = () => game.scene.getScenes(true)[0];
  window.__game = {
    state() {
      const scene = active() as (Phaser.Scene & { debugState?: () => object }) | undefined;
      return {
        scene: scene?.scene.key ?? null,
        fps: Math.round(game.loop.actualFps),
        ...scene?.debugState?.(),
      };
    },
    goto(key, params) {
      if (!(key in game.scene.keys)) return false;
      for (const s of game.scene.getScenes(true)) game.scene.stop(s.scene.key);
      game.scene.start(key, params);
      return true;
    },
  };
}
