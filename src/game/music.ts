/** The map's track under a fight. */
import { renderLoop } from '../core/synth';
import { TRACKS } from '../data/music';
import type * as Phaser from 'phaser';
import { audioContext, buses } from './audio';

const LEVEL = { base: 0.28, drums: 0.3 };
const FADE = 0.4;
const buffers = new Map<string, AudioBuffer>();

export class MapMusic {
  private readonly context: AudioContext | null;
  private readonly map: number;
  private readonly boss: boolean;
  private playing: { sources: AudioBufferSourceNode[]; gain: GainNode } | null = null;
  private quiet = false;

  constructor(scene: Phaser.Scene, map: number, boss: boolean) {
    this.context = audioContext(scene);
    this.map = map;
    this.boss = boss;
    scene.events.once('shutdown', () => this.stop());
  }

  /** Call every frame. Silent while `quiet`, such as under a rhythm section. */
  update(quiet: boolean): void {
    const c = this.context;
    if (c?.state !== 'running' || !TRACKS[this.map]) return;
    if (!this.playing) this.start(c);
    if (quiet === this.quiet) return;
    this.quiet = quiet;
    const { gain } = this.playing!;
    gain.gain.cancelScheduledValues(c.currentTime);
    gain.gain.setTargetAtTime(quiet ? 0 : 1, c.currentTime, FADE / 3);
  }

  stop(): void {
    if (!this.playing) return;
    for (const s of this.playing.sources) s.stop();
    this.playing.gain.disconnect();
    this.playing = null;
    this.quiet = false;
  }

  private start(c: AudioContext): void {
    const track = TRACKS[this.map]!;
    const gain = c.createGain();
    gain.connect(buses(c).music);
    const when = c.currentTime + 0.05;
    const layers = this.boss ? (['base', 'drums'] as const) : (['base'] as const);
    const sources = layers.map((layer) => {
      const key = `${this.map}:${layer}@${c.sampleRate}`;
      let buffer = buffers.get(key);
      if (!buffer) {
        const samples = renderLoop(track[layer], c.sampleRate);
        buffer = c.createBuffer(1, samples.length, c.sampleRate);
        buffer.copyToChannel(samples, 0);
        buffers.set(key, buffer);
      }
      const source = c.createBufferSource();
      const level = c.createGain();
      source.buffer = buffer;
      source.loop = true;
      level.gain.value = LEVEL[layer];
      source.connect(level).connect(gain);
      source.start(when);
      return source;
    });
    this.playing = { sources, gain };
  }
}
