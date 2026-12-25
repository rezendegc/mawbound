import { SEQUENCE } from '../../data/setpieces';
import { clamp, type Bounds, type Point } from '../geometry';
import { Rng } from '../rng';
import { SetPiece, type SetPieceWorld } from './setpiece';

export type SequenceEvent = { type: 'lit'; at: number } | { type: 'burst' } | { type: 'hit' };

/** Column and row. */
interface Cell {
  col: number;
  row: number;
}

/**
 * Tiles light up in order. Then the whole floor bursts again and again, except for one tile each time:
 * the lit ones, in the same order. One round per number in `tiles`.
 */
export class Sequence extends SetPiece<SequenceEvent> {
  /** This round's tiles, in order. Each is a neighbor of the one before it. */
  path: Cell[] = [];
  /** From 0. */
  round = -1;
  hits = 0;
  /** `show`: the tiles light up. `burst`: the floor bursts around them. */
  part: 'show' | 'burst' = 'show';
  /** Seconds spent in this part. */
  age = 0;
  /** Tiles lit so far, or bursts so far. */
  private count = 0;
  /** The burst that already hurt. */
  private struck = -1;
  private readonly tiles: readonly number[];
  private readonly rng: Rng;

  constructor(world: SetPieceWorld, seed: number, tiles: readonly number[]) {
    super(world);
    this.rng = new Rng(seed);
    this.tiles = tiles;
  }

  get locked(): boolean {
    return this.phase === 'intro';
  }

  get lookAt(): null {
    return null;
  }

  /** Index in `path` of the tile lit now, or -1. */
  get lit(): number {
    if (this.phase !== 'play' || this.part !== 'show') return -1;
    const i = Math.floor(this.age / SEQUENCE.show);
    return i < this.path.length ? i : -1;
  }

  /** Index of the burst that is on its way or happening. */
  get step(): number {
    return clamp(Math.floor((this.age - SEQUENCE.flash) / SEQUENCE.every) + 1, 0, this.path.length - 1);
  }

  /** Everything but `path[step]` is bursting. */
  get live(): boolean {
    if (this.phase !== 'play' || this.part !== 'burst') return false;
    const since = this.age - this.step * SEQUENCE.every;
    return since >= 0 && since < SEQUENCE.flash;
  }

  /** 0 to 1 until the next burst. Says when, never where. */
  get filled(): number {
    if (this.phase !== 'play') return 0;
    if (this.part === 'show') {
      const start = this.path.length * SEQUENCE.show;
      return clamp((this.age - start) / SEQUENCE.lead, 0, 1);
    }
    const next = this.step * SEQUENCE.every;
    // Between the last burst and the end, nothing is on its way.
    if (this.live || this.age >= next) return this.live ? 1 : 0;
    return clamp(1 - (next - this.age) / (SEQUENCE.every - SEQUENCE.flash), 0, 1);
  }

  /** Bursts to come in this round, counting the current one. */
  get left(): number {
    return this.part === 'show' ? this.path.length : this.path.length - this.step;
  }

  cell({ col, row }: Cell): Bounds {
    const { bounds: b } = this.world;
    const width = b.width / SEQUENCE.cols;
    const height = b.height / SEQUENCE.rows;
    return { x: b.x + col * width, y: b.y + row * height, width, height };
  }

  protected play(dt: number): void {
    if (this.round < 0) this.nextRound();
    this.age += dt;
    if (this.part === 'show') {
      while (this.count < this.path.length && this.age >= this.count * SEQUENCE.show) this.emit({ type: 'lit', at: this.count++ });
      if (this.age < this.path.length * SEQUENCE.show + SEQUENCE.lead) return;
      this.part = 'burst';
      this.age = this.count = 0;
    }
    if (this.live) {
      if (this.count <= this.step) {
        this.count = this.step + 1;
        this.emit({ type: 'burst' });
      }
      this.touch();
    }
    if (this.age < (this.path.length - 1) * SEQUENCE.every + SEQUENCE.flash + SEQUENCE.rest) return;
    if (this.round + 1 < this.tiles.length) {
      this.nextRound();
      return;
    }
    if (!this.hits) this.world.boss.vitals.stun(SEQUENCE.stun);
    this.finish(!this.hits ? 'perfect' : this.hits < SEQUENCE.fail ? 'passed' : 'failed');
  }

  private touch(): void {
    const { player } = this.world;
    if (this.struck === this.step) return;
    const here = this.cellAt(player);
    const safe = this.path[this.step]!;
    if ((here.col === safe.col && here.row === safe.row) || !player.hurt(SEQUENCE.damage)) return;
    this.struck = this.step;
    this.hits++;
    this.emit({ type: 'hit' });
  }

  private cellAt(p: Point): Cell {
    const { bounds: b } = this.world;
    return {
      col: clamp(Math.floor(((p.x - b.x) / b.width) * SEQUENCE.cols), 0, SEQUENCE.cols - 1),
      row: clamp(Math.floor(((p.y - b.y) / b.height) * SEQUENCE.rows), 0, SEQUENCE.rows - 1),
    };
  }

  /** Starts beside the player, so the first tile is always close. */
  private nextRound(): void {
    this.round++;
    this.part = 'show';
    this.age = this.count = 0;
    this.struck = -1;
    const start = this.cellAt(this.world.player);
    const length = this.tiles[this.round]!;
    do this.path = this.walk(start, length); while (this.path.length < length);
  }

  /** Neighbors only, and no tile twice. Shorter than asked if it runs into a corner. */
  private walk(from: Cell, length: number): Cell[] {
    const path: Cell[] = [];
    let at = from;
    while (path.length < length) {
      const free = [[1, 0], [-1, 0], [0, 1], [0, -1]]
        .map(([c, r]) => ({ col: at.col + c!, row: at.row + r! }))
        .filter(({ col, row }) => col >= 0 && col < SEQUENCE.cols && row >= 0 && row < SEQUENCE.rows
          && !path.some((p) => p.col === col && p.row === row));
      if (!free.length) return path;
      at = this.rng.pick(free);
      path.push(at);
    }
    return path;
  }
}
