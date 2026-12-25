import type { AbilityId } from '../../data/abilities';
import type { BossDef } from '../../data/boss-types';
import { BOSS, bossHealth } from '../../data/bosses';
import type { Step } from '../../data/pattern-types';
import { PLAYER } from '../../data/player';
import type { Field } from '../field';
import { clamp, type Point } from '../geometry';
import { subSeed } from '../run';
import { PatternRunner } from '../runner';
import { Assists, type Ally } from './assists';
import { Hunger } from './hunger';
import { Lanterns } from './lanterns';
import { Theft } from './theft';
import { Vitals } from '../vitals';

export interface FightPlayer extends Point {
  hearts: number;
  readonly maxHearts: number;
  readonly dead: boolean;
}

export interface FightOptions {
  seed: number;
  /** Seconds before it starts. */
  intro: number;
  /** Start here instead of at the first phase. */
  phase?: number;
  /** Who stands with the player. */
  allies?: readonly Ally[];
}

/** Steps in which nothing is thrown. */
const CALM = new Set<Step['do']>(['wait', 'open', 'move', 'swap', 'setpiece']);

/** One boss fight: intro, phases by health, the change between them, and defeat. Its attacks play on the field. */
export class BossFight implements Point {
  x: number;
  y: number;
  readonly def: BossDef;
  readonly radius: number;
  readonly vitals: Vitals;
  /** `change` is the pause between two phases. */
  state: 'intro' | 'fight' | 'change' | 'defeat' | 'done' = 'intro';
  /** Seconds spent in the current state. */
  time = 0;
  /** From 0. */
  phase: number;
  /** Phases passed without a hit taken, and whether this one still can be. */
  flawless = 0;
  private clean = true;
  private seenHearts = 0;
  /** A heart on the floor, waiting to be picked up. */
  heart: Point | null = null;
  /** Those of the current phase. */
  lanterns: Lanterns | null = null;
  readonly introTime: number;
  /** The boss, and its twin if it has one. */
  readonly bodies: readonly Point[];
  /** The body that heals when hit. Null while it passes on, and for bosses with one body. */
  green: 0 | 1 | null = null;
  /** The one that was green last, or is. */
  private lastGreen: 0 | 1 | null = null;
  private healed = 0;
  /** Charged by hits outside the openings, in phases that feed. */
  readonly hunger = new Hunger();
  readonly assists: Assists;
  private readonly theft: Theft;
  private readonly field: Field;
  private readonly seed: number;

  constructor(def: BossDef, field: Field, options: FightOptions) {
    this.def = def;
    this.field = field;
    this.seed = options.seed;
    this.theft = new Theft(options.seed);
    this.assists = new Assists(options.allies ?? []);
    this.introTime = options.intro;
    this.phase = clamp(options.phase ?? 0, 0, def.phases.length - 1);
    this.x = def.home.x;
    this.y = def.home.y;
    this.bodies = def.twin ? [this, { ...def.twin.home }] : [this];
    this.radius = def.radius;
    this.vitals = new Vitals(bossHealth(def));
    this.vitals.health *= def.phases[this.phase]!.from;
  }

  /** The ability the boss holds right now. */
  get stolen(): AbilityId | null {
    return this.theft.stolen;
  }

  get hittable(): boolean {
    return this.state === 'fight' || this.state === 'change';
  }

  /** The player's turn: he rests, is stunned, or is between phases. */
  get open(): boolean {
    if (this.state === 'change') return true;
    const { runner } = this.field;
    return this.state === 'fight' && !runner?.waiting && (this.vitals.stunned || runner?.step?.do === 'open');
  }

  /** What is left of the health this fight is about, from 1 to 0. */
  get left(): number {
    const end = this.def.end ?? 0;
    return Math.max(0, (this.vitals.health / this.vitals.max - end) / (1 - end));
  }

  /** This body is attacking: 0 is the boss, 1 its twin. */
  acting(body: number): boolean {
    if (this.state === 'fight' && this.hunger.bursting) return body === 0;
    return this.state === 'fight' && !!this.field.runner?.parts
      .some(({ step, source }) => source === this.bodies[body] && step && !CALM.has(step.do));
  }

  /** Damage stops at the health where the next phase starts, so no phase is skipped. */
  take(damage: number): void {
    if (!this.hittable) return;
    const { feeds } = this.def.phases[this.phase]!;
    if (feeds && !this.open) this.hunger.feed(damage / this.vitals.max, feeds);
    this.vitals.take(Math.min(damage, Math.max(0, this.vitals.health - this.floor)));
  }

  /** A hit on one of two bodies. Returns the health it gave back, or null for an ordinary hit. */
  strike(body: number, damage: number): number | null {
    if (body !== this.green || !this.hittable) {
      this.take(damage);
      return null;
    }
    const { max, health } = this.vitals;
    // Never back into an earlier phase.
    const room = Math.min(max * BOSS.greenCap - this.healed, this.def.phases[this.phase]!.from * max - health);
    const amount = this.vitals.heal(Math.max(0, Math.min(damage, room)));
    this.healed += amount;
    return amount;
  }

  /** Follows the pattern's `swap` steps: nobody is green during one, and the other body is after it. */
  private passGreen(): void {
    const swapping = this.field.runner?.step?.do === 'swap';
    if (this.lastGreen === null || swapping === (this.green === null)) return;
    if (swapping) {
      this.green = null;
      return;
    }
    this.green = this.lastGreen = this.lastGreen ? 0 : 1;
    this.healed = 0;
  }

  /** The body about to turn green, while a `swap` runs. */
  get greening(): 0 | 1 | null {
    return this.state === 'fight' && this.lastGreen !== null && this.green === null ? (this.lastGreen ? 0 : 1) : null;
  }

  /** Call once per frame, after the field. */
  update(dt: number, player: FightPlayer): void {
    if (player.dead || this.state === 'done') return;
    this.time += dt;
    if (player.hearts < this.seenHearts) this.clean = false;
    this.seenHearts = player.hearts;
    if (this.state === 'intro') {
      if (this.time >= this.introTime) this.begin();
      return;
    }
    if (this.state === 'defeat') {
      if (this.time >= BOSS.defeat) this.enter('done');
      return;
    }
    this.collect(player);
    if (this.state === 'change') {
      if (this.time >= BOSS.change) this.begin();
      return;
    }
    // A set piece has its own rules for the boss.
    if (this.field.runner?.waiting) return;
    this.vitals.tick(dt);
    this.passGreen();
    const { steals, feeds, assists } = this.def.phases[this.phase]!;
    if (feeds && !this.open) this.hunger.update(this, this.field, feeds);
    if (steals) this.theft.update(dt, steals);
    if (assists) this.assists.update(dt, this, this.field, player);
    if (this.vitals.health > this.floor + 1e-9) return;
    this.field.clear();
    this.field.runner = null;
    if (this.lanterns) this.field.actor = this.lanterns = null;
    this.vitals.stunLeft = 0;
    this.theft.drop();
    this.assists.drop(this.field);
    this.hunger.drop();
    this.green = this.lastGreen = null;
    if (this.clean) this.flawless++;
    this.clean = true;
    if (this.phase === this.def.phases.length - 1) {
      this.enter('defeat');
      return;
    }
    this.phase++;
    if (this.def.phases[this.phase]!.heart) this.dropHeart();
    this.enter('change');
  }

  /** Debug: takes the boss to its next phase, or defeats it. */
  skip(): void {
    this.take(Infinity);
  }

  /** Health at which the current phase ends. */
  private get floor(): number {
    return (this.def.phases[this.phase + 1]?.from ?? this.def.end ?? 0) * this.vitals.max;
  }

  private begin(): void {
    const { first = [], loop, lanterns, green = null } = this.def.phases[this.phase]!;
    this.green = this.lastGreen = green;
    this.healed = 0;
    const homes = [this.def.home, this.def.twin?.home ?? this.def.home];
    if (lanterns) {
      this.lanterns = new Lanterns(lanterns, this, this.def.room, subSeed(this.seed, 20 + this.phase), (seconds) => {
        this.vitals.stun(seconds);
        this.field.runner?.stun(seconds);
        this.field.clear();
      });
      this.field.actor = this.lanterns;
    }
    this.field.runner = new PatternRunner([...first, ...loop], this, {
      seed: subSeed(this.seed, this.phase), bounds: this.def.room, walkSpeed: PLAYER.moveSpeed,
      home: this.def.home, loop: true, loopFrom: first.length,
      bodies: this.bodies.map((at, i) => ({ at, home: homes[i]! })),
    });
    this.enter('fight');
  }

  private enter(state: BossFight['state']): void {
    this.state = state;
    this.time = 0;
  }

  /** Beside the boss, on the side with room. */
  dropHeart(): void {
    const { room } = this.def;
    const down = this.y + BOSS.heart.drop < room.y + room.height - 8;
    this.heart = { x: this.x, y: this.y + (down ? BOSS.heart.drop : -BOSS.heart.drop) };
  }

  private collect(player: FightPlayer): void {
    if (!this.heart || player.hearts >= player.maxHearts) return;
    if (Math.hypot(player.x - this.heart.x, player.y - this.heart.y) > BOSS.heart.reach) return;
    player.hearts++;
    this.heart = null;
  }
}
