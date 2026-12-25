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
 * - Boss, prologue and ending: N or M ends the phase, or skips the talking or the credits.
 * - Town: 1-7 shows a Maw stage (not saved), O opens every checkpoint and boss gate, G gives gold.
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
    } else if (['boss', 'prologue', 'ending'].includes(scene?.scene.key ?? '')) {
      if (key === 'N' || key === 'M') scene?.debugClear?.();
    } else if (scene?.scene.key === 'town') {
      const { dialog, panel } = scene.debugState?.() as { dialog: boolean; panel: unknown };
      if (dialog) return;
      if (key >= '1' && key <= '7' && key.length === 1 && !panel) scene.scene.restart({ stage: Number(key) });
      if (key === 'G') session.save.gold += GOLD;
      if (key === 'O') {
        session.save.reached = MAPS.map((m) => m.id);
        for (const m of MAPS) if (!m.bossOnly) session.save.checkpoints[m.id] ??= CHECKPOINT_EVERY;
      }
      if (key === 'G' || key === 'O') session.store();
    }
  });
}
