import type * as Phaser from 'phaser';

/** Short made-up sounds until there is real audio. Phaser unlocks the sound after the first click or key. */
export class Sfx {
  private readonly context: AudioContext | null;

  constructor(scene: Phaser.Scene) {
    this.context = 'context' in scene.sound ? (scene.sound.context as AudioContext) : null;
  }

  /** `strength` runs from 0 to 1: the tick rises as Focus fills. */
  graze(strength: number): void {
    this.tone('square', 1400 + 900 * strength, 1400 + 900 * strength, 0.025, 0.03);
  }

  burst(): void {
    this.tone('sawtooth', 500, 60, 0.35, 0.12);
  }

  private tone(type: OscillatorType, from: number, to: number, time: number, volume: number): void {
    const c = this.context;
    if (c?.state !== 'running') return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + time);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + time);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + time);
  }
}
