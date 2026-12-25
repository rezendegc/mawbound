import * as Phaser from 'phaser';

/** Same order as the glyphs in scripts/sprites/font.mjs. */
const FONT_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ !-/:.,+>%?'()";
export const FONT = 'font';
const BOSS_SHEETS = ['thresher', 'lanternmaw', 'bellows', 'briar', 'bloom', 'metronome', 'shadow', 'vael'];

const PATTERNS = ['dirt', 'grass', 'flowers', 'rubble', 'plates', 'flags', 'planks', 'bricks'];
const TOWN_PIECES = ['roof-blue', 'roof-red', 'wall-wood', 'wall-stone', 'door', 'window'];

/** Sprite sheets of the player: normal, and in the First Dawn cape. */
export type PlayerLook = 'player' | 'dawn';
const LOOKS: readonly PlayerLook[] = ['player', 'dawn'];
/** First frame of each direction: standing, then two steps. */
export const POSES = { down: 0, up: 3, side: 6 };
export const walkKey = (look: PlayerLook, dir: keyof typeof POSES): string => `walk-${look}-${dir}`;

export function loadSprites(scene: Phaser.Scene): void {
  scene.load.setPath('sprites/');
  for (const key of [...LOOKS, 'king']) scene.load.spritesheet(key, `${key}.png`, { frameWidth: 16, frameHeight: 24 });
  scene.load.spritesheet('dummy', 'dummy.png', { frameWidth: 16, frameHeight: 24 });
  scene.load.spritesheet('heart', 'heart.png', { frameWidth: 9, frameHeight: 8 });
  scene.load.spritesheet('bullets', 'bullets.png', { frameWidth: 24, frameHeight: 24 });
  for (const key of ['boar', 'sprout', 'crow', 'mole', 'crab', 'lampfish', 'netter', 'shell', 'lantern', 'folk', 'slag', 'turret', 'imp', 'smelter', 'prism', 'thornback', 'glassboar', 'watcher', 'pendulum', 'ticker', 'acolyte', 'bellringer', 'blot', 'pagestorm', 'censor', 'binder']) scene.load.image(key, `${key}.png`);
  for (const key of BOSS_SHEETS) scene.load.spritesheet(key, `${key}.png`, { frameWidth: 48, frameHeight: 48 });
  for (const name of PATTERNS) scene.load.image(`tile-${name}`, `tile-${name}.png`);
  for (const key of TOWN_PIECES) scene.load.image(key, `${key}.png`);
  scene.load.image('spark', 'spark.png');
  scene.load.image('font-sheet', 'font.png');
}

/** Call once after loading. */
export function registerSprites(scene: Phaser.Scene): void {
  scene.cache.bitmapFont.add(FONT, Phaser.GameObjects.RetroFont.Parse(scene, {
    image: 'font-sheet', width: 4, height: 6, chars: FONT_CHARS, charsPerRow: FONT_CHARS.length,
  }));
  for (const look of LOOKS) {
    for (const [dir, first] of Object.entries(POSES)) {
      scene.anims.create({
        key: walkKey(look, dir as keyof typeof POSES),
        frames: scene.anims.generateFrameNumbers(look, { frames: [first + 1, first, first + 2, first] }),
        frameRate: 10,
        repeat: -1,
      });
    }
  }
}
