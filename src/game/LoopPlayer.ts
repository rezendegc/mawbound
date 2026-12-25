import type * as Phaser from 'phaser';
import type { Music } from '../core/setpieces/lanes';
import { renderLoop } from '../core/synth';
import { LANES } from '../data/setpieces';
import { audioContext, buses } from './audio';
import { settings } from './settings';
import type { LoopDef } from '../data/setpiece-types';

/** Time given to the browser to start the sound exactly when asked. */
const AHEAD = 0.05;
const FADE = 0.15;
/** Rendering takes a moment, so each loop is made once. */
const buffers = new Map<string, AudioBuffer>();

/** Plays a drum-and-bass loop and says which part of it is being heard now. */
export class LoopPlayer implements Music {
  /** Debug: when true there is no music, so the clock follows simulation time. */
  muted = false;
  private readonly context: AudioContext | null;
  private readonly loop: LoopDef;
  private playing: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  /** Song position minus the audio clock, as heard. */
  private offset = 0;

  constructor(scene: Phaser.Scene, loop: LoopDef) {
    this.context = audioContext(scene);
    this.loop = loop;
    if (this.context) this.buffer(this.context);
  }

  sync(position: number): number | null {
    const c = this.context;
    if (this.muted || c?.state !== 'running') {
      this.stop();
      return null;
    }
    if (!this.playing) this.start(c, position);
    return c.currentTime + this.offset - settings.current.delay / 1000;
  }

  stop(): void {
    const p = this.playing;
    if (!p) return;
    this.playing = null;
    const now = this.context!.currentTime;
    p.gain.gain.setValueAtTime(LANES.musicVolume, now);
    p.gain.gain.linearRampToValueAtTime(0, now + FADE);
    p.source.stop(now + FADE);
  }

  private start(c: AudioContext, position: number): void {
    const delay = c.outputLatency || c.baseLatency || 0;
    const when = c.currentTime + AHEAD;
    const buffer = this.buffer(c);
    // Sound sent out at `when` is heard `delay` later.
    this.offset = position - c.currentTime;
    const heard = position + AHEAD + delay;
    const source = c.createBufferSource();
    const gain = c.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.value = LANES.musicVolume;
    source.connect(gain).connect(buses(c).music);
    source.start(when, ((heard % buffer.duration) + buffer.duration) % buffer.duration);
    this.playing = { source, gain };
  }

  private buffer(c: AudioContext): AudioBuffer {
    const key = `${this.loop.bpm}@${c.sampleRate}`;
    let buffer = buffers.get(key);
    if (!buffer) {
      const samples = renderLoop(this.loop, c.sampleRate);
      buffer = c.createBuffer(1, samples.length, c.sampleRate);
      buffer.copyToChannel(samples, 0);
      buffers.set(key, buffer);
    }
    return buffer;
  }
}
