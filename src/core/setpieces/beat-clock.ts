/** Beyond this many seconds apart, the clock jumps to the music. */
const SNAP = 0.06;
/** Share of a small difference corrected per update, so notes move smoothly. */
const PULL = 0.15;

/** Where the song is, in seconds; negative during the count-in. Follows the music if it plays, else simulation time. */
export class BeatClock {
  position: number;
  /** Seconds per beat. */
  readonly beatTime: number;

  constructor(bpm: number, beat: number) {
    this.beatTime = 60 / bpm;
    this.position = beat * this.beatTime;
  }

  get beat(): number {
    return this.position / this.beatTime;
  }

  /** `heard` is the position of the music now coming out of the speakers, or null while there is none. */
  advance(dt: number, heard: number | null): void {
    let next = this.position + dt;
    if (heard !== null) {
      const off = heard - next;
      next = Math.abs(off) > SNAP ? heard : next + off * PULL;
    }
    this.position = Math.max(this.position, next);
  }

  /** Goes back to `beats` whole beats before the current one. */
  rewind(beats: number): void {
    this.position = (Math.floor(this.beat) - beats) * this.beatTime;
  }
}
