import * as Phaser from 'phaser';
import { HEIGHT, WIDTH } from './game/config';
import { installDebugHook } from './game/debug';
import { useIntegerScaling } from './game/scale';
import { ArenaScene } from './game/scenes/ArenaScene';
import { BootScene } from './game/scenes/BootScene';

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: WIDTH,
  height: HEIGHT,
  backgroundColor: '#1a1423',
  pixelArt: true,
  scale: { mode: Phaser.Scale.NONE },
  input: { gamepad: true },
  scene: [BootScene, ArenaScene],
});

useIntegerScaling(game);
if (import.meta.env.DEV) installDebugHook(game);
