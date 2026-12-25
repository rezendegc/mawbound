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

  swap(): void {
    this.tone('triangle', 700, 1100, 0.06, 0.06);
  }

  heavy(): void {
    this.tone('sawtooth', 260, 70, 0.2, 0.12);
  }

  parry(): void {
    this.tone('triangle', 1900, 2600, 0.12, 0.1);
  }

  cast(): void {
    this.tone('sine', 420, 1300, 0.25, 0.1);
  }

  /** The bell tower. */
  bell(): void {
    for (const [f, volume] of [[196, 0.2], [392, 0.1], [587, 0.06], [932, 0.03]] as const) this.tone('sine', f, f * 0.99, 2.6, volume);
  }

  /** The Maw opening. */
  rumble(): void {
    this.tone('sawtooth', 70, 28, 2.2, 0.2);
  }

  dawn(): void {
    for (const f of [440, 660, 880]) this.tone('triangle', f, f * 1.5, 0.6, 0.06);
  }

  burst(): void {
    this.tone('sawtooth', 500, 60, 0.35, 0.12);
  }

  /** One step in a rhythm section, or one press in a cage. */
  pluck(frequency: number): void {
    this.tone('triangle', frequency * 2, frequency * 2, 0.22, 0.2);
    this.tone('square', frequency, frequency, 0.08, 0.04);
  }

  /** Gold: the step's note, an octave and a fifth higher. */
  chime(frequency: number): void {
    this.tone('sine', frequency * 4, frequency * 4, 0.45, 0.12);
    this.tone('triangle', frequency * 6, frequency * 6, 0.3, 0.05);
  }

  whoosh(good: boolean): void {
    this.tone('sawtooth', good ? 300 : 200, good ? 1200 : 120, 0.14, good ? 0.09 : 0.04);
  }

  thud(): void {
    this.tone('square', 130, 45, 0.25, 0.16);
  }

  /** Something bursts out of the floor. */
  stomp(): void {
    this.tone('square', 180, 60, 0.12, 0.07);
  }

  /** Counting in. */
  tick(first: boolean): void {
    const f = first ? 1760 : 1174.66;
    this.tone('square', f, f, 0.05, 0.05);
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
