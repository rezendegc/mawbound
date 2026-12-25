import { LANES } from '../../data/setpieces';
import type { ChartDef, LaneLayout } from '../../data/setpiece-types';
import { InputBuffer } from '../buffer';
import type { Point } from '../geometry';
import { BeatClock } from './beat-clock';
import { CROSS, isRed, isStriped, neighbor, sectionAt, type LaneKey } from './chart';
import { ease, mix, SetPiece, type SetPieceKey, type SetPieceWorld } from './setpiece';

export type LanesEvent =
  | { type: 'step'; square: number }
  | { type: 'gold'; square: number }
  /** `good` if it was on a striped beat. */
  | { type: 'dash'; good: boolean }
  | { type: 'hit' }
  /** The squares take another shape, with the player in the middle. */
  | { type: 'turn' }
  | { type: 'beat'; beat: number };

/** Plays the loop. The set piece works the same without it. */
export interface Music {
  /** Keeps the loop playing and returns the position being heard, or null if there is no sound. */
  sync(position: number): number | null;
  stop(): void;
}

/** The rhythm section: five squares, one step per press, notes that land on the beat. */
export class Lanes extends SetPiece<LanesEvent> {
  readonly chart: ChartDef;
  readonly clock: BeatClock;
  /** The shape the squares have now, or are moving to. */
  layout: LaneLayout;
  squares: readonly Point[];
  square: number = LANES.start;
  golds = 0;
  hits = 0;
  readonly goldTotal: number;
  /** Gold already taken, by beat. */
  readonly taken: boolean[];
  /** Beat until which reds do nothing. */
  safeUntil = -Infinity;
  private readonly music: Music | null;
  private readonly from: { player: Point; boss: Point };
  private bossSpot: Point;
  /** Where the squares and the boss were before a turn, and seconds since it began. */
  private before: { squares: readonly Point[]; boss: Point } | null = null;
  private turned = 0;
  private readonly buffer = new InputBuffer(LANES.buffer);
  private wanted: LaneKey = 'left';
  private previous: number = LANES.start;
  private stepLeft = 0;
  private dashRest = 0;
  /** The player was on a free square, dashed, or touched the gold at some moment of the beat's window. */
  private readonly safe: boolean[];
  private readonly touched: boolean[];
  /** Beats before this one are settled. */
  private next = 0;
  /** The furthest the song has got, so a count-in does not repeat anything. */
  private reached = -Infinity;

  /** How much wider the timing windows are (accessibility). */
  private readonly widen: number;

  constructor(world: SetPieceWorld, chart: ChartDef, music: Music | null = null, tempo = 1, widen = 1) {
    super(world);
    this.widen = widen;
    this.chart = chart;
    this.music = music;
    this.clock = new BeatClock(chart.bpm * tempo, -LANES.countIn);
    this.layout = chart.layout;
    const { squares, boss } = this.spots(chart.layout);
    this.squares = squares;
    this.bossSpot = boss;
    this.from = { player: { x: world.player.x, y: world.player.y }, boss: { x: world.boss.x, y: world.boss.y } };
    const none = () => chart.rows.map(() => false);
    this.taken = none();
    this.safe = none();
    this.touched = none();
    this.goldTotal = chart.rows.filter((r) => r.includes('G')).length;
  }

  private spots(layout: LaneLayout): { squares: Point[]; boss: Point } {
    const center = this.lookAt;
    const at = LANES[layout];
    return {
      squares: CROSS.map(([dx, dy], i) => (layout === 'row'
        ? { x: center.x + (i - 2) * at.spacing, y: center.y + at.y }
        : { x: center.x + dx * at.spacing, y: center.y + at.y + dy * at.spacing })),
      boss: { x: center.x + at.boss.x, y: center.y + at.boss.y },
    };
  }

  get locked(): boolean {
    return true;
  }

  get lookAt(): Point {
    const b = this.world.bounds;
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  }

  /** Beats left of a count-in after a pause, else 0. */
  get waiting(): number {
    return Math.max(0, this.reached / this.clock.beatTime - this.clock.beat);
  }

  override press(key: SetPieceKey): void {
    if (this.phase !== 'play' || key === 'parry') return;
    if (key === 'dash') {
      this.dash();
      return;
    }
    this.wanted = key;
    this.buffer.press();
    this.tryStep();
  }

  override pause(): void {
    this.music?.stop();
  }

  override resume(): void {
    if (this.phase === 'play') this.clock.rewind(LANES.countIn);
  }

  override end(): void {
    this.music?.stop();
  }

  protected override enter(t: number): void {
    Object.assign(this.world.player, mix(this.from.player, this.squares[LANES.start]!, ease(t)));
    Object.assign(this.world.boss, mix(this.from.boss, this.bossSpot, ease(t)));
  }

  protected override leave(t: number): void {
    this.move(0);
    Object.assign(this.world.boss, mix(this.bossSpot, this.from.boss, ease(t)));
  }

  protected play(dt: number): void {
    const { clock } = this;
    const before = clock.position;
    clock.advance(dt, this.music?.sync(before + dt) ?? null);
    const start = Math.max(before, this.reached);
    this.reached = Math.max(this.reached, clock.position);
    for (let b = Math.floor(before / clock.beatTime) + 1; b <= clock.beat; b++) this.emit({ type: 'beat', beat: b });
    if (clock.position > start) this.judge(start, clock.position);
    this.turn(dt);
    this.move(dt);
    if (this.next < this.chart.rows.length || this.world.player.dead) return;
    const perfect = this.golds === this.goldTotal;
    if (perfect) this.world.boss.vitals.stun(LANES.stun);
    this.music?.stop();
    this.finish(perfect ? 'perfect' : 'passed');
  }

  /** Between two parts of the chart. Going back for a count-in does not undo it. */
  private turn(dt: number): void {
    const { layout } = sectionAt(this.chart, this.reached / this.clock.beatTime + LANES.turnEarly);
    if (layout !== this.layout) {
      this.layout = layout;
      this.before = { squares: this.squares, boss: this.bossSpot };
      this.turned = 0;
      this.square = this.previous = LANES.start;
      this.stepLeft = 0;
      this.buffer.clear();
      this.emit({ type: 'turn' });
    }
    if (!this.before) return;
    this.turned += dt;
    const t = ease(Math.min(1, this.turned / LANES.turnTime));
    const { squares, boss } = this.spots(layout);
    this.squares = squares.map((s, i) => mix(this.before!.squares[i]!, s, t));
    this.bossSpot = mix(this.before.boss, boss, t);
    Object.assign(this.world.boss, this.bossSpot);
    if (t >= 1) this.before = null;
  }

  private move(dt: number): void {
    this.dashRest = Math.max(0, this.dashRest - dt);
    this.stepLeft = Math.max(0, this.stepLeft - dt);
    this.tryStep();
    this.buffer.tick(dt);
    const t = 1 - this.stepLeft / LANES.stepTime;
    Object.assign(this.world.player, mix(this.squares[this.previous]!, this.squares[this.square]!, t));
  }

  private tryStep(): void {
    if (!this.buffer.pending || this.stepLeft > 1e-9) return;
    this.buffer.clear();
    const to = neighbor(this.layout, this.square, this.wanted);
    if (to < 0) return;
    this.previous = this.square;
    this.square = to;
    this.stepLeft = LANES.stepTime;
    this.emit({ type: 'step', square: to });
  }

  private dash(): void {
    if (this.dashRest > 0) return;
    this.dashRest = LANES.dashRest;
    const beat = Math.round(this.clock.beat);
    const row = this.chart.rows[beat];
    const off = Math.abs(this.clock.position - beat * this.clock.beatTime);
    const good = !!row && isStriped(row) && off <= LANES.dashWindow * this.widen;
    if (good) this.safe[beat] = true;
    this.emit({ type: 'dash', good });
  }

  /** The player stood on `square` from one song position to the other. */
  private judge(from: number, to: number): void {
    const { rows } = this.chart;
    const { beatTime } = this.clock;
    for (let b = this.next; b < rows.length; b++) {
      const row = rows[b]!;
      const cell = row[this.square];
      const at = b * beatTime;
      const window = (isStriped(row) ? LANES.dashWindow : LANES.window) * this.widen;
      if (to < at - window) break;
      if (!isStriped(row) && !isRed(cell)) this.safe[b] = true;
      if (cell === 'G') this.touched[b] = true;
      // Paid on the beat, never before it, so the sound stays in time.
      if (this.touched[b] && !this.taken[b] && to >= at) this.takeGold(b);
      if (to < at + window) break;
      if (!this.safe[b]) this.hit(at / beatTime);
      this.next = b + 1;
      this.touchLong(b, from, to);
    }
    if (this.next > 0) this.touchLong(this.next - 1, from, to);
  }

  /** Between its beats, a long red still blocks its square. */
  private touchLong(beat: number, from: number, to: number): void {
    const { rows } = this.chart;
    if (rows[beat]?.[this.square] !== '=' || rows[beat + 1]?.[this.square] !== '=') return;
    const { beatTime } = this.clock;
    const window = LANES.window * this.widen;
    if (to > beat * beatTime + window && from < (beat + 1) * beatTime - window) this.hit(from / beatTime);
  }

  private takeGold(beat: number): void {
    this.taken[beat] = true;
    this.golds++;
    this.world.focus.gain(LANES.goldFocus);
    this.world.boss.vitals.take(LANES.goldDamage);
    this.emit({ type: 'gold', square: this.chart.rows[beat]!.indexOf('G') });
  }

  private hit(beat: number): void {
    if (beat < this.safeUntil || this.world.player.dead) return;
    this.hits++;
    this.safeUntil = beat + LANES.safeBeats;
    this.world.player.hurt(1);
    this.emit({ type: 'hit' });
  }
}
