import * as Phaser from 'phaser';

/** Same order as the glyphs in scripts/sprites/font.mjs. */
const FONT_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ !-/:.,+>%?'()";
export const FONT = 'font';
const BOSS_SHEETS = ['thresher'];

export function loadSprites(scene: Phaser.Scene): void {
  scene.load.setPath('sprites/');
  scene.load.spritesheet('player', 'player.png', { frameWidth: 16, frameHeight: 24 });
  scene.load.spritesheet('dummy', 'dummy.png', { frameWidth: 16, frameHeight: 24 });
  scene.load.spritesheet('heart', 'heart.png', { frameWidth: 9, frameHeight: 8 });
  scene.load.spritesheet('bullets', 'bullets.png', { frameWidth: 24, frameHeight: 24 });
  for (const key of ['boar', 'sprout', 'crow', 'mole']) scene.load.image(key, `${key}.png`);
  for (const key of BOSS_SHEETS) scene.load.spritesheet(key, `${key}.png`, { frameWidth: 48, frameHeight: 48 });
  scene.load.image('spark', 'spark.png');
  scene.load.image('font-sheet', 'font.png');
}

/** Call once after loading. */
export function registerSprites(scene: Phaser.Scene): void {
  scene.cache.bitmapFont.add(FONT, Phaser.GameObjects.RetroFont.Parse(scene, {
    image: 'font-sheet', width: 4, height: 6, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length,
  }));
  const walk = (key: string, first: number) => scene.anims.create({
    key,
    frames: scene.anims.generateFrameNumbers('player', { frames: [first + 1, first, first + 2, first] }),
    frameRate: 10,
    repeat: -1,
  });
  walk('walk-down', 0);
  walk('walk-up', 3);
  walk('walk-side', 6);
}
