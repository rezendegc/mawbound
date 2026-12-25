import { MIRROR } from '../../data/setpieces';
import { PLAYER } from '../../data/player';
import { clamp, type Bounds, type Point } from '../geometry';
import { Rng } from '../rng';
import { ease, mix, SetPiece, type SetPieceWorld } from './setpiece';

export type MirrorEvent = { type: 'burst' } | { type: 'hit'; who: 'player' | 'reflection' };

export interface Tile extends Bounds {
  /** On the reflection's half. */
  far: boolean;
}

/**
 * Glass divides the room. The player keeps to the left half, and a reflection does the same moves on the right.
 * Tiles burst on both halves; the only safe places are those that are clean on both.
 */
export class Mirror extends SetPiece<MirrorEvent> {
  /** About to burst, or bursting. */
  tiles: Tile[] = [];
  hits = 0;
  /** Volleys sent. */
  volleys = 0;
  /** Seconds since the current volley was shown. */
  age = 0;
  /** Column (from the glass) and row that this volley leaves clean on both halves. */
  safe: { col: number; row: number };
  private struck = false;
  private burst = false;
  private from: Point | null = null;
  private readonly rng: Rng;

  constructor(world: SetPieceWorld, seed: number) {
    super(world);
    this.rng = new Rng(seed);
    this.safe = { col: 1, row: 1 };
    if (world.player.noBlocks !== undefined) world.player.noBlocks = true;
  }

  get locked(): boolean {
    return this.phase === 'intro';
  }

  get lookAt(): null {
    return null;
  }

  override get bossSafe(): boolean {
    return true;
  }

  /** x of the glass. */
  get glass(): number {
    const { bounds: b } = this.world;
    return b.x + b.width / 2;
  }

  get reflection(): Point {
    const { player } = this.world;
    return { x: this.glass * 2 - player.x, y: player.y };
  }

  /** The shown tiles burst now. */
  get live(): boolean {
    return this.age >= MIRROR.telegraph && this.age < MIRROR.telegraph + MIRROR.flash;
  }

  /** 0 to 1 while tiles fill up. */
  get filled(): number {
    return clamp(this.age / MIRROR.telegraph, 0, 1);
  }

  /** The player is carried to the middle of the left half while the keys are shown. */
  protected override enter(t: number): void {
    const { player } = this.world;
    this.from ??= { x: player.x, y: player.y };
    const cell = this.cell(this.safe.col, this.safe.row, false);
    Object.assign(player, mix(this.from, { x: cell.x + cell.width / 2, y: cell.y + cell.height / 2 }, ease(t)));
  }

  override end(): void {
    const { player } = this.world;
    if (player.noBlocks !== undefined) player.noBlocks = false;
    this.tiles = [];
  }

  protected play(dt: number): void {
    const { player } = this.world;
    player.x = Math.min(player.x, this.glass - PLAYER.hitboxRadius - 1);
    if (this.volleys === 0) this.send();
    this.age += dt;
    if (this.live) {
      if (!this.burst) this.emit({ type: 'burst' });
      this.burst = true;
      this.touch();
    }
    if (this.age >= MIRROR.telegraph + MIRROR.flash) this.tiles = [];
    if (this.age < MIRROR.every) return;
    if (this.volleys < MIRROR.volleys) {
      this.send();
      return;
    }
    if (!this.hits) this.world.boss.vitals.stun(MIRROR.stun);
    this.finish(!this.hits ? 'perfect' : this.hits < MIRROR.fail ? 'passed' : 'failed');
  }

  private touch(): void {
    if (this.struck) return;
    const { player } = this.world;
    const on = (p: Point, far: boolean) => this.tiles.some((t) => t.far === far
      && p.x > t.x && p.x < t.x + t.width && p.y > t.y && p.y < t.y + t.height);
    const who = on(player, false) ? 'player' : on(this.reflection, true) ? 'reflection' : null;
    if (!who || !player.hurt(MIRROR.damage)) return;
    this.struck = true;
    this.hits++;
    this.emit({ type: 'hit', who });
  }

  /** The clean place is one step from the last one. Every other tile bursts on one half, and some on both. */
  private send(): void {
    const { cols, rows, both } = MIRROR;
    const steps = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([c, r]) => ({ col: this.safe.col + c!, row: this.safe.row + r! }))
      .filter((s) => s.col >= 0 && s.col < cols && s.row >= 0 && s.row < rows);
    this.safe = this.rng.pick(steps);
    this.tiles = [];
    for (let col = 0; col < cols; col++) {
      for (let row = 0; row < rows; row++) {
        if (col === this.safe.col && row === this.safe.row) continue;
        const roll = this.rng.next();
        const near = roll < (1 + both) / 2;
        const far = roll >= (1 - both) / 2;
        if (near) this.tiles.push(this.cell(col, row, false));
        if (far) this.tiles.push(this.cell(col, row, true));
      }
    }
    this.volleys++;
    this.age = 0;
    this.struck = this.burst = false;
  }

  /** `col` counts away from the glass, so a cell and its mirror image share their numbers. */
  private cell(col: number, row: number, far: boolean): Tile {
    const { bounds: b } = this.world;
    const width = b.width / 2 / MIRROR.cols;
    const height = b.height / MIRROR.rows;
    return { x: far ? this.glass + col * width : this.glass - (col + 1) * width, y: b.y + row * height, width, height, far };
  }
}
