/** Where all sound goes: one volume for effects and one for music. */
import type * as Phaser from 'phaser';
import { settings } from './settings';

export interface Buses {
  sfx: GainNode;
  music: GainNode;
}

const made = new Map<AudioContext, Buses>();

export const audioContext = (scene: Phaser.Scene): AudioContext | null =>
  ('context' in scene.sound ? (scene.sound.context as AudioContext) : null);

function apply({ sfx, music }: Buses): void {
  const o = settings.current;
  sfx.gain.value = o.mute ? 0 : o.sfx / 100;
  music.gain.value = o.mute ? 0 : o.music / 100;
}

/** Turning a bus down never stops what plays on it, so the beat clock runs with the sound off. */
export function buses(context: AudioContext): Buses {
  let b = made.get(context);
  if (!b) {
    b = { sfx: context.createGain(), music: context.createGain() };
    b.sfx.connect(context.destination);
    b.music.connect(context.destination);
    apply(b);
    made.set(context, b);
  }
  return b;
}

settings.onChange(() => made.forEach(apply));
