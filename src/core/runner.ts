import type { AreaStep, ProjectileStep, Side, Step, TelegraphShape } from '../data/pattern-types';
import type { SetPieceStep } from '../data/setpiece-types';
import { areasOf, type AttackContext } from './area-attacks';
import type { Area } from './areas';
import { CUSTOM_STEPS, type CustomTick } from './bosses/custom';
import type { BulletPool } from './bullets';
import { aimAngle, emittersOf, Firing } from './emitters';
import { clamp, type Bounds, type Point } from './geometry';
import { Rng } from './rng';

const EPS = 1e-9;
/** px a walking attacker keeps from the player, and from the walls. */
const WALK_GAP = 24;

/** What the attacker shows before firing. Follows the player until the shot. */
export interface Telegraph {
  shape: TelegraphShape;
  angle: number;
  /** Degrees. */
  spread: number;
  from: Side;
  /** 0 to 1. */
  progress: number;
}

export interface RunnerOptions {
  seed: number;
  bounds: Bounds;
  walkSpeed: number;
  /** Start over after the last step. */
  loop?: boolean;
  /** Where a loop starts over; the steps before it play once. */
  loopFrom?: number;
  /** Where `move` to home goes. */
  home?: Point;
  /** Of an attacker with two bodies; `by` in a `together` step counts through them. */
  bodies?: readonly Body[];
}

export interface Body {
  at: Point;
  home: Point;
}

/** Plays a list of steps, one after another. The same seed and player path give the same attack. */
export class PatternRunner {
  readonly telegraph: Telegraph = { shape: 'circle', angle: 0, spread: 0, from: 'top', progress: 0 };
  /** Times the whole list has been played. */
  loops = 0;
  /** The attacker. May move while the pattern runs. */
  readonly source: Point;
  private readonly steps: readonly Step[];
  private readonly options: RunnerOptions;
  private readonly rng: Rng;
  private index = -1;
  private time = 0;
  private shots = 0;
  /** When the current step ends; areas push it back. */
  private until = 0;
  private aim = 0;
  private firing: Firing[] = [];
  private paused = false;
  private stunLeft = 0;
  /** Seconds played, counted afresh after a set piece so that beats line up with the steps. */
  clock = 0;
  /** The lists of a `together` step. */
  private tracks: PatternRunner[] = [];
  private custom: CustomTick | null = null;

  constructor(steps: readonly Step[], source: Point, options: RunnerOptions) {
    this.steps = steps;
    this.source = source;
    this.options = options;
    this.rng = new Rng(options.seed);
  }

  get done(): boolean {
    return this.index >= this.steps.length;
  }

  get step(): Step | null {
    return this.steps[this.index] ?? null;
  }

  /** The runners at work right now: this one, or one per track of a `together` step. */
  get parts(): readonly PatternRunner[] {
    return this.step?.do === 'together' ? this.tracks : [this];
  }

  /** Set while a set piece runs. The scene plays it and then calls `resume`. */
  get waiting(): SetPieceStep | null {
    return this.paused && this.step?.do === 'setpiece' ? this.step : null;
  }

  /** Goes on with the next step after `rest` seconds, for example while the attacker is stunned. */
  resume(rest = 0): void {
    this.paused = false;
    this.time = 0;
    this.until = rest;
    this.clock = -rest;
  }

  /** Holds everything for a while. */
  stun(seconds: number): void {
    this.stunLeft = Math.max(this.stunLeft, seconds);
  }

  tick(dt: number, target: Point, bullets: BulletPool, areas: Area[]): void {
    if (this.stunLeft > 0) {
      this.stunLeft -= dt;
      return;
    }
    if (this.index < 0) this.enter(0, target);
    if (this.done || this.paused) return;
    this.time += dt;
    this.clock += dt;
    while (this.time >= this.until - EPS && this.fired(this.step!)) {
      const over = this.time - this.until;
      this.enter(this.index + 1, target);
      if (this.done || this.paused) return;
      this.time = Math.max(0, over);
    }
    const step = this.step!;
    if (isActing(step)) this.act(step, dt, target, bullets, areas);
    else this.play(step, target, bullets, areas);
  }

  private enter(index: number, target: Point): void {
    this.index = index;
    if (index >= this.steps.length) {
      this.loops++;
      if (!this.options.loop) return;
      this.index = this.options.loopFrom ?? 0;
    }
    this.time = 0;
    this.shots = 0;
    const step = this.step!;
    if (step.do === 'telegraph') {
      this.until = step.time;
      this.aim = aimAngle(step.aim ?? 'player', this.source, target, this.rng);
    } else if (step.do === 'wait' || step.do === 'open' || step.do === 'swap') {
      this.until = step.time;
    } else if (step.do === 'setpiece') {
      this.paused = true;
    } else if (step.do === 'move') {
      this.until = step.time;
    } else if (step.do === 'together') {
      this.until = Infinity;
      this.tracks = step.tracks.map((track, i) => {
        const body = this.options.bodies?.[step.by?.[i] ?? 0];
        return new PatternRunner(track, body?.at ?? this.source, {
          ...this.options, home: body?.home ?? this.options.home, seed: this.rng.int(0, 0x7fffffff), loop: false,
        });
      });
    } else if (step.do === 'custom') {
      this.until = Infinity;
      const start = CUSTOM_STEPS[step.id];
      if (!start) throw new Error(`No custom step '${step.id}'`);
      this.custom = start({
        telegraph: step.telegraph, source: this.source, bounds: this.options.bounds, rng: this.rng,
        bodies: this.options.bodies?.map((b) => b.at) ?? [this.source],
      });
    } else {
      this.until = ((step.repeat ?? 1) - 1) * (step.every ?? 0);
      this.firing = isProjectile(step) ? emittersOf(step).map((e) => new Firing(e)) : [];
    }
  }

  private fired(step: Step): boolean {
    if (step.do === 'telegraph' || isIdle(step) || isActing(step)) return true;
    return this.shots >= (step.repeat ?? 1);
  }

  /** Steps that last until they say so. */
  private act(step: ActingStep, dt: number, target: Point, bullets: BulletPool, areas: Area[]): void {
    let over: boolean;
    if (step.do === 'move') {
      over = this.walk(step.to === 'home' ? this.options.home ?? this.source : target, step.speed * dt,
        step.to === 'home' ? 0 : WALK_GAP) && step.to === 'home';
    } else if (step.do === 'together') {
      for (const track of this.tracks) track.tick(dt, target, bullets, areas);
      over = this.tracks.every((track) => track.done);
    } else {
      over = this.custom!(dt, target, bullets, areas);
    }
    if (over) this.until = this.time;
  }

  /** Returns true on arrival. */
  private walk(to: Point, step: number, gap: number): boolean {
    const { source, options: { bounds: b } } = this;
    const dx = to.x - source.x;
    const dy = to.y - source.y;
    const left = Math.hypot(dx, dy) - gap;
    if (left <= EPS) return true;
    const part = Math.min(step, left) / (left + gap);
    source.x = clamp(source.x + dx * part, b.x + WALK_GAP, b.x + b.width - WALK_GAP);
    source.y = clamp(source.y + dy * part, b.y + WALK_GAP, b.y + b.height - WALK_GAP);
    return left <= step;
  }

  private play(step: ShownStep, target: Point, bullets: BulletPool, areas: Area[]): void {
    if (isIdle(step)) return;
    if (step.do === 'telegraph') {
      const t = this.telegraph;
      t.shape = step.shape;
      t.spread = step.spread ?? 60;
      t.from = step.from ?? 'top';
      t.angle = (step.aim ?? 'player') === 'player' ? aimAngle('player', this.source, target, this.rng) : this.aim;
      t.progress = Math.min(1, this.time / step.time);
      return;
    }
    const every = step.every ?? 0;
    while (this.shots < (step.repeat ?? 1) && this.time >= this.shots * every - EPS) {
      if (isProjectile(step)) {
        for (const f of this.firing) {
          f.volley(this.shots, this.shots * every, this.source, target, this.options.bounds, this.rng, bullets);
        }
      } else {
        this.addAreas(step, target, areas);
      }
      this.shots++;
    }
  }

  private addAreas(step: AreaStep, target: Point, areas: Area[]): void {
    const ctx: AttackContext = {
      source: this.source, target, bounds: this.options.bounds, rng: this.rng, walkSpeed: this.options.walkSpeed,
    };
    for (const a of areasOf(step, this.shots, ctx)) {
      areas.push(a);
      // Cracks and mirrors stay on the floor, so the attack counts as over once they are there.
      const busy = a.telegraph + (step.do === 'crack' || step.do === 'mirrors' ? 0 : a.active);
      this.until = Math.max(this.until, this.time + busy);
    }
  }
}

const PROJECTILES = new Set<Step['do']>([
  'fan', 'ring', 'spiral', 'counterspiral', 'star', 'flower', 'rain',
  'snake', 'stopgo', 'split', 'homing', 'boomerang', 'bounce',
]);

export function isProjectile(step: Step): step is ProjectileStep {
  return PROJECTILES.has(step.do);
}

type IdleStep = Extract<Step, { do: 'wait' | 'open' | 'swap' | 'setpiece' }>;

/** Steps that throw nothing. */
function isIdle(step: Step): step is IdleStep {
  return step.do === 'wait' || step.do === 'open' || step.do === 'swap' || step.do === 'setpiece';
}

type ActingStep = Extract<Step, { do: 'move' | 'together' | 'custom' }>;
type ShownStep = Exclude<Step, ActingStep>;

function isActing(step: Step): step is ActingStep {
  return step.do === 'move' || step.do === 'together' || step.do === 'custom';
}

export function isArea(step: Step): step is AreaStep {
  return !isProjectile(step) && step.do !== 'telegraph' && !isIdle(step) && !isActing(step);
}
