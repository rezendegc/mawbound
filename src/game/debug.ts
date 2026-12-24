import type * as Phaser from 'phaser';

export interface DebugHook {
  state(): Record<string, unknown>;
  goto(scene: string, params?: object): boolean;
  /** Stops the real clock and advances the scene. `goto` starts the clock again. */
  step(seconds: number): boolean;
  /** Hits do nothing until the scene restarts. */
  god(on: boolean): boolean;
  /** In a run: ends the current arena. In a boss fight: ends the current phase. */
  clear(): boolean;
  /** In a run: takes door 0 or 1, or the button on the results screen. */
  choose(index: number): boolean;
}

declare global {
  interface Window {
    __game?: DebugHook;
  }
}

/** Development builds only. See docs/tech.md, "Debug hook". */
export function installDebugHook(game: Phaser.Game): void {
  type DebugScene = Phaser.Scene & { debugState?: () => object; debugStep?: (seconds: number) => void; debugGod?: (on: boolean) => void;
    debugClear?: () => void; debugChoose?: (index: number) => void;
  };
  const active = () => game.scene.getScenes(true)[0] as DebugScene | undefined;
  window.__game = {
    state() {
      const scene = active();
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
    step(seconds) {
      const scene = active();
      scene?.debugStep?.(seconds);
      return !!scene?.debugStep;
    },
    god(on) {
      const scene = active();
      scene?.debugGod?.(on);
      return !!scene?.debugGod;
    },
    clear() {
      const scene = active();
      scene?.debugClear?.();
      return !!scene?.debugClear;
    },
    choose(index) {
      const scene = active();
      scene?.debugChoose?.(index);
      return !!scene?.debugChoose;
    },
  };
}
