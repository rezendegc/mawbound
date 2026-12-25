import type * as Phaser from 'phaser';
import { CHECKPOINT_EVERY } from '../data/run';
import { MAPS } from '../data/town';
import { session } from './session';

type TestScene = Phaser.Scene & {
  debugWave?: () => void; debugClear?: () => void; debugChoose?: (index: number) => void; debugState?: () => object;
};

const GOLD = 1000;

/**
 * Test keys, development builds only.
 * - Run: N ends the wave, M ends the arena or takes the first door.
 * - Boss and prologue: N or M ends the phase, or skips the talking.
 * - Town: 1-7 shows a Maw stage (not saved), O opens every built checkpoint and boss gate, G gives gold.
 */
export function installCheats(game: Phaser.Game): void {
  window.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLTextAreaElement) return;
    const scene = game.scene.getScenes(true)[0] as TestScene | undefined;
    const key = event.key.toUpperCase();
    if (scene?.scene.key === 'run') {
      if (key === 'N') scene.debugWave?.();
      if (key === 'M') {
        const { stage } = scene.debugState?.() as { stage: string };
        if (stage === 'door') scene.debugChoose?.(0);
        else if (stage === 'arena') scene.debugClear?.();
      }
    } else if (scene?.scene.key === 'boss' || scene?.scene.key === 'prologue') {
      if (key === 'N' || key === 'M') scene.debugClear?.();
    } else if (scene?.scene.key === 'town') {
      const { dialog, panel } = scene.debugState?.() as { dialog: boolean; panel: unknown };
      if (dialog) return;
      if (key >= '1' && key <= '7' && key.length === 1 && !panel) scene.scene.restart({ stage: Number(key) });
      if (key === 'G') session.save.gold += GOLD;
      if (key === 'O') {
        const built = MAPS.filter((m) => m.built).map((m) => m.id);
        session.save.reached = [...new Set([...session.save.reached, ...built])];
        for (const id of built) session.save.checkpoints[id] ??= CHECKPOINT_EVERY;
      }
      if (key === 'G' || key === 'O') session.store();
    }
  });
}
