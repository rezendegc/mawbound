import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from './game/config';
import { installCheats } from './game/cheats';
import { installDebugHook } from './game/debug';
import { useIntegerScaling } from './game/scale';
import { installTouchOverlay } from './game/touch/overlay';
import { setUpTouchPage } from './game/touch/page';
import { ArenaScene } from './game/scenes/ArenaScene';
import { BootScene } from './game/scenes/BootScene';
import { BossScene } from './game/scenes/BossScene';
import { EndingScene } from './game/scenes/EndingScene';
import { PatternScene } from './game/scenes/PatternScene';
import { PracticeScene } from './game/scenes/PracticeScene';
import { PrologueScene } from './game/scenes/PrologueScene';
import { RunScene } from './game/scenes/RunScene';
import { SetPieceScene } from './game/scenes/SetPieceScene';
import { TitleScene } from './game/scenes/TitleScene';
import { TownScene } from './game/scenes/TownScene';

/** A framed page may be refused gamepads, and Phaser asks for them every frame without a guard. */
const gamepad = (() => {
  try {
    navigator.getGamepads();
    return true;
  } catch {
    return false;
  }
})();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#1a1423',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE },
  // Space, Tab, the arrows and the page keys would scroll a page around the game.
  input: { gamepad, keyboard: { capture: [9, 32, 33, 34, 35, 36, 37, 38, 39, 40] } },
  // The practice menu exists in development builds only.
  scene: import.meta.env.DEV
    ? [BootScene, TitleScene, PrologueScene, TownScene, RunScene, BossScene, EndingScene, PracticeScene, PatternScene, SetPieceScene, ArenaScene]
    : [BootScene, TitleScene, PrologueScene, TownScene, RunScene, BossScene, EndingScene],
});

setUpTouchPage(game);
installTouchOverlay(game);
useIntegerScaling(game);
const frame = document.getElementById('game')!;
frame.addEventListener('contextmenu', (e) => e.preventDefault());
frame.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
if (import.meta.env.DEV) {
  installDebugHook(game);
  installCheats(game);
}
