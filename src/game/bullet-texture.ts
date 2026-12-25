/** The bullet sheet in the chosen colors and outline, made once per choice. */
import type * as Phaser from 'phaser';
import { recolorBullets } from '../core/recolor';

const SIZE = 24;

export function bulletTexture(scene: Phaser.Scene, colors: number, outline: number): string {
  if (colors === 0 && outline === 1) return 'bullets';
  const key = `bullets-${colors}-${outline}`;
  if (scene.textures.exists(key)) return key;
  const source = scene.textures.get('bullets').getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, source.width, source.height)!;
  const context = texture.getContext();
  context.drawImage(source, 0, 0);
  const image = context.getImageData(0, 0, source.width, source.height);
  recolorBullets(image.data, source.width, colors, outline);
  context.putImageData(image, 0, 0);
  texture.refresh();
  for (let i = 0; i < source.width / SIZE; i++) texture.add(i, 0, i * SIZE, 0, SIZE, SIZE);
  return key;
}
