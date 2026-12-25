import type * as Phaser from 'phaser';
import { Leeches } from '../../core/setpieces/leeches';
import { Cage } from '../../core/setpieces/cage';
import { Lanes } from '../../core/setpieces/lanes';
import { keyWords } from '../touch/words';
import type { SetPieceKey, SetPieceResult } from '../../core/setpieces/setpiece';
import type { Field, FieldActor } from '../../core/field';
import type { SetPieceStep } from '../../data/setpiece-types';
import type { Focus } from '../../core/focus';
import type { Bounds } from '../../core/geometry';
import type { Player } from '../../core/player';
import { PALETTE } from '../../data/palette';
import { HEIGHT, WIDTH } from '../config';
import type { Target } from '../Combat';
import { createSetPiece } from './modules';
import { keyCaps, text, type ActiveSetPiece, type Stage } from './view';

const RESULTS: Record<SetPieceResult, [string, number]> = {
  failed: ['FAILED', PALETTE.r], passed: ['PASSED', PALETTE.W], perfect: ['PERFECT', PALETTE.y],
};

/** Who asks for set pieces: the boss's pattern, or an arena. */
export interface Asker {
  readonly waiting: SetPieceStep | null;
  resume(rest?: number): void;
}

/** Starts the set piece a boss asks for, owns the controls and camera meanwhile, and gives them back. */
export class SetPieces {
  /** Of the latest set piece. */
  result: SetPieceResult | null = null;
  private active: ActiveSetPiece | null = null;
  private readonly stage: Stage;
  private readonly field: Field;
  private readonly focus: Focus;
  private readonly bounds: Bounds;
  private seed: number;
  private actor: FieldActor | null = null;
  private keys: Phaser.GameObjects.Container | null = null;
  private label: Phaser.GameObjects.BitmapText | null = null;
  private muted = false;

  private readonly asker: () => Asker | null;

  constructor(stage: Stage, field: Field, focus: Focus, bounds: Bounds, seed: number, asker = (): Asker | null => field.runner) {
    this.asker = asker;
    this.stage = stage;
    this.field = field;
    this.focus = focus;
    this.bounds = bounds;
    this.seed = seed;
  }

  get running(): boolean {
    return this.active !== null;
  }

  /** The player cannot walk or fight. */
  get locked(): boolean {
    return this.active?.piece.locked ?? false;
  }

  get targets(): readonly Target[] {
    return this.active?.view.targets ?? [];
  }

  /** Starts what the boss's current step asks for, if anything. */
  poll(player: Player<Target>): void {
    const step = this.asker()?.waiting;
    if (!step || this.active || player.dead) return;
    const { scene, boss } = this.stage;
    this.field.clear();
    player.halt();
    const world = { player, boss, focus: this.focus, bounds: this.bounds };
    this.active = createSetPiece(step, world, this.stage, this.seed++);
    if (this.muted) this.active.mute?.();
    const { piece } = this.active;
    if (piece instanceof Leeches) {
      this.actor = this.field.actor;
      this.field.actor = piece;
    }
    this.result = null;
    this.keys = keyCaps(scene, this.bounds.x + this.bounds.width / 2, this.bounds.y + 74,
      this.active.keys.map((k) => keyWords(k)), keyWords(this.active.hint));
  }

  /** For the on-screen controls, while the player is locked. */
  get controlKeys(): { keys: readonly string[]; steps: boolean } {
    return { keys: this.active?.keys ?? [], steps: !!this.active?.steps };
  }

  press(key: SetPieceKey): void {
    this.active?.piece.press(key);
  }

  /** Leeches turn hits on the boss into healing. Returns true if the hit was taken care of. */
  takesHit(target: Target, damage: number): boolean {
    const piece = this.active?.piece;
    if (piece?.bossSafe) return true;
    if (target !== this.stage.boss || !(piece instanceof Leeches) || !piece.feeding) return false;
    piece.feed(damage);
    return true;
  }

  /** `real` is unscaled time: the rhythm section is slowed by its song's tempo instead. */
  update(dt: number, real = dt): void {
    if (!this.active) return;
    const { piece, view } = this.active;
    const { boss, fx } = this.stage;
    piece.update(piece instanceof Lanes ? real : dt);
    view.update(dt);
    if (piece.locked) boss.sprite.setPosition(Math.round(boss.x), Math.round(boss.y));
    const look = piece.lookAt;
    fx.look(look ? look.x - WIDTH / 2 : 0, look ? look.y - HEIGHT / 2 : 0);
    if (piece.phase !== 'intro') this.dropKeys();
    if (piece.phase === 'outro' && !this.label) {
      const [name, color] = RESULTS[piece.result!];
      this.label = text(this.stage.scene, this.bounds.x + this.bounds.width / 2, this.bounds.y + 70, name, color, 4);
    }
    if (piece.phase === 'done') this.end();
  }

  /** Cage assist: a direction is held. */
  hold(down: boolean): void {
    const piece = this.active?.piece;
    if (piece instanceof Cage) piece.holding = down;
  }

  /** The rhythm section has its own song. */
  get musical(): boolean {
    return this.active?.piece instanceof Lanes;
  }

  pause(): void {
    this.active?.piece.pause();
  }

  resume(): void {
    this.active?.piece.resume();
  }

  /** Ends at once and gives everything back. Also used when a fight is reset. */
  end(): void {
    if (!this.active) return;
    const { piece, view } = this.active;
    this.active = null;
    this.result = piece.result;
    piece.end();
    view.destroy();
    if (piece instanceof Leeches && this.field.actor === piece) this.field.actor = this.actor;
    this.actor = null;
    this.field.clear();
    this.stage.fx.look(0, 0);
    this.dropKeys();
    this.label?.destroy();
    this.label = null;
    this.asker()?.resume(this.stage.boss.vitals.stunLeft);
  }

  /** Debug: from now on the beat follows simulation time. */
  mute(): void {
    this.muted = true;
    this.active?.mute?.();
  }

  debugState() {
    const piece = this.active?.piece;
    if (!piece) return { setpiece: null, result: this.result };
    const own = piece as unknown as Record<string, unknown> & { clock?: { beat: number } };
    const extra = Object.fromEntries(['square', 'golds', 'hits', 'bar', 'left', 'healed'].flatMap((k) => (k in own ? [[k, own[k]]] : [])));
    return { setpiece: piece.phase, result: piece.result, locked: piece.locked, beat: own.clock?.beat, ...extra };
  }

  private dropKeys(): void {
    this.keys?.destroy();
    this.keys = null;
  }
}
