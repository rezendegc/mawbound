import type * as Phaser from 'phaser';
import { audioContext, buses } from './audio';

/** Short made-up sounds until there is real audio. Phaser unlocks the sound after the first click or key. */
export class Sfx {
  private readonly context: AudioContext | null;

  constructor(scene: Phaser.Scene) {
    this.context = audioContext(scene);
  }

  private streak = 0;
  private lastGraze = -Infinity;
  private readonly last = new Map<string, number>();

  /** The tick rises with a streak of grazes, and a little as Focus fills (`strength`, 0 to 1). */
  graze(strength: number): void {
    const now = this.context?.currentTime ?? 0;
    this.streak = now - this.lastGraze < 0.6 ? Math.min(20, this.streak + 1) : 0;
    this.lastGraze = now;
    const f = 1300 + 60 * this.streak + 300 * strength;
    this.tone('square', f, f, 0.025, 0.03);
  }

  dash(): void {
    this.tone('triangle', 260, 900, 0.09, 0.07);
  }

  /** A swing or shot landed. */
  hit(): void {
    if (this.rested('hit', 0.05)) this.tone('square', 320, 110, 0.06, 0.07);
  }

  hurt(): void {
    this.tone('sawtooth', 220, 55, 0.3, 0.18);
    this.tone('square', 110, 40, 0.3, 0.1);
  }

  /** An attack is about to come. */
  telegraph(): void {
    if (this.rested('telegraph', 0.25)) this.tone('sine', 520, 660, 0.12, 0.06);
  }

  /** A box rattling before it opens. */
  rattle(): void {
    for (let i = 0; i < 6; i++) this.tone('square', 150 + 15 * i, 90, 0.05, 0.05, i * 0.13);
  }

  /** The box's color shows: higher rarities ring longer. `rank` from 0. */
  reveal(rank: number): void {
    for (let i = 0; i <= rank + 1; i++) this.tone('triangle', 440 * 2 ** (i / 3), 440 * 2 ** (i / 3), 0.3 + 0.1 * rank, 0.09, i * 0.09);
  }

  /** False if this sound played a moment ago. */
  private rested(name: string, gap: number): boolean {
    const now = this.context?.currentTime ?? 0;
    if (now - (this.last.get(name) ?? -Infinity) < gap) return false;
    this.last.set(name, now);
    return true;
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

  private tone(type: OscillatorType, from: number, to: number, time: number, volume: number, after = 0): void {
    const c = this.context;
    if (c?.state !== 'running') return;
    const now = c.currentTime + after;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(to, now + time);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + time);
    osc.connect(gain).connect(buses(c).sfx);
    osc.start(now);
    osc.stop(now + time);
  }
}
