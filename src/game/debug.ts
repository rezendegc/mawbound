import type * as Phaser from 'phaser';
import { makeItem, wear } from '../core/loot';
import { Rng } from '../core/rng';
import type { SaveData } from '../core/save';
import { itemDef } from '../data/items';
import { UPGRADES, type UpgradeId } from '../data/upgrades';
import { session } from './session';

export interface DebugHook {
  state(): Record<string, unknown>;
  goto(scene: string, params?: object): boolean;
  /** Stops the real clock and advances the scene. `goto` starts the clock again. */
  step(seconds: number): boolean;
  /** Hits do nothing until the scene restarts. */
  god(on: boolean): boolean;
  /** In a run: ends the current arena. In a boss fight: ends the current phase. */
  clear(): boolean;
  /** In a run: takes a door or a results button. On the title or in town: picks a panel row. */
  choose(index: number): boolean;
  /** Opens the town with the Maw at this stage (1-7, 8 after the ending). The save is not changed. */
  maw(stage: number): boolean;
  /** Adds gold, XP, boxes, one level of an upgrade or a worn item (by id) to the save, and stores it. Takes effect on the next run. */
  give(what: { gold?: number; xp?: number; upgrade?: UpgradeId; boxes?: number; item?: string }): SaveData;
  save: { export(): string; import(text: string): void };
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
    maw(stage) {
      return window.__game!.goto('town', { stage });
    },
    give({ gold = 0, xp = 0, upgrade, boxes = 0, item }) {
      const { save } = session;
      save.gold += gold;
      save.xp += xp;
      const def = UPGRADES.find((u) => u.id === upgrade);
      if (def) save.upgrades[def.id] = Math.min(def.max, (save.upgrades[def.id] ?? 0) + 1);
      for (let i = 0; i < boxes; i++) save.boxes.push({ kind: 'boss', map: 1 });
      const made = itemDef(item);
      if (made) {
        save.bag.push(makeItem(new Rng(save.boxSeed), made));
        wear(save, save.bag.at(-1)!);
      }
      session.store();
      return save;
    },
    save: { export: () => session.export(), import: (text) => session.import(text) },
  };
}
