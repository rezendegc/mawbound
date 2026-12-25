import { SETPIECE } from '../../data/setpieces';
import type { Focus } from '../focus';
import { clamp, type Bounds, type Point } from '../geometry';
import type { Vitals } from '../vitals';

export type SetPieceResult = 'failed' | 'passed' | 'perfect';
export type SetPieceKey = 'left' | 'right' | 'up' | 'down' | 'dash' | 'parry';

export interface SetPieceWorld {
  player: Point & { readonly dead: boolean; hurt(amount: number): boolean; noBlocks?: boolean };
  boss: Point & { readonly vitals: Vitals; /** All of them, if it has more than one. */ readonly bodies?: readonly Point[] };
  focus: Focus;
  bounds: Bounds;
}

/**
 * A short sequence with its own rules: intro, play, outro, done.
 * `E` is what the drawing and sound react to.
 */
export abstract class SetPiece<E = unknown> {
  phase: 'intro' | 'play' | 'outro' | 'done' = 'intro';
  /** Known from the start of the outro. */
  result: SetPieceResult | null = null;
  /** Seconds spent in the current phase. */
  time = 0;
  protected readonly world: SetPieceWorld;
  private events: E[] = [];

  constructor(world: SetPieceWorld) {
    this.world = world;
  }

  /** While true, the player cannot walk, dash or attack, and keys go to `press`. */
  abstract get locked(): boolean;
  /** What the camera should center on, or null to leave it alone. */
  abstract get lookAt(): Point | null;
  /** Hits on the boss do nothing while it runs. */
  get bossSafe(): boolean {
    return false;
  }

  protected abstract play(dt: number): void;

  press(_key: SetPieceKey): void {}
  pause(): void {}
  resume(): void {}
  /** Runs once, however the set piece ends. */
  end(): void {}

  /** 0 to 1 through the intro or outro. */
  get progress(): number {
    return clamp(this.time / (this.phase === 'intro' ? SETPIECE.intro : SETPIECE.outro), 0, 1);
  }

  update(dt: number): void {
    if (this.phase === 'done') return;
    this.time += dt;
    if (this.phase === 'intro') {
      this.enter(this.progress);
      if (this.time < SETPIECE.intro - 1e-9) return;
      this.phase = 'play';
      this.time = 0;
    } else if (this.phase === 'play') {
      this.play(dt);
      if (this.world.player.dead) this.finish('failed');
    } else {
      this.leave(this.progress);
      if (this.time >= SETPIECE.outro - 1e-9) this.phase = 'done';
    }
  }

  /** Everything that happened since the last call. */
  takeEvents(): E[] {
    const events = this.events;
    this.events = [];
    return events;
  }

  protected enter(_t: number): void {}
  protected leave(_t: number): void {}

  protected emit(event: E): void {
    this.events.push(event);
  }

  protected finish(result: SetPieceResult): void {
    if (this.phase !== 'play') return;
    this.result = result;
    // Nothing is left to show once the player is dead.
    this.phase = this.world.player.dead ? 'done' : 'outro';
    this.time = 0;
  }
}

export const mix = (a: Point, b: Point, t: number): Point => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
/** Starts and ends slowly. */
export const ease = (t: number): number => t * t * (3 - 2 * t);
