import { ENEMIES, type EnemyDef, type EnemyId } from '../../data/enemies';
import { WAVES } from '../../data/run';
import type { SetPieceStep } from '../../data/setpiece-types';
import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import type { FieldActor } from '../field';
import type { Bounds, Point } from '../geometry';
import { Rng } from '../rng';
import type { PatternRunner } from '../runner';
import { Blot } from './blot';
import { Blower } from './blower';
import { Bomber } from './bomber';
import { Caster } from './caster';
import { Charger } from './charger';
import { Digger } from './digger';
import type { Enemy, World } from './enemy';
import { Healer } from './healer';
import { Shield } from './shield';
import { Shooter } from './shooter';
import { Snatcher } from './snatcher';
import { Stomper } from './stomper';
import { Thornback } from './thornback';
import { Watcher } from './watcher';

export interface EncounterOptions {
  seed: number;
  bounds: Bounds;
  blocks: readonly Bounds[];
  spawns: readonly Point[];
  /** Played before the first wave. */
  opening?: SetPieceStep;
  /** Factor on enemy health; 1 if absent. */
  health?: number;
}

/** The waves of one arena. */
export class Encounter implements FieldActor {
  /** Living enemies of the current wave. */
  readonly enemies: Enemy[] = [];
  /** Waves started. */
  wave = 0;
  done = false;
  readonly waves: readonly (readonly EnemyId[])[];
  private readonly options: EncounterOptions;
  private readonly rng: Rng;
  private gap = 0;
  private opening: SetPieceStep | null;
  /** The last enemy killed, blots aside: the shape the next blot takes. */
  private fallen: EnemyId | null = null;

  constructor(waves: readonly (readonly EnemyId[])[], options: EncounterOptions) {
    this.waves = waves;
    this.options = options;
    this.rng = new Rng(options.seed);
    this.opening = options.opening ?? null;
  }

  /** The set piece asked for: the arena's own, or a snatcher's net. */
  get waiting(): SetPieceStep | null {
    return this.opening ?? this.asker?.wants ?? null;
  }

  /** Where the set piece comes from: a snatcher, or the back of the room. */
  get asking(): Point | null {
    return this.asker;
  }

  /** A watcher's eye is open. */
  private get watched(): boolean {
    return this.enemies.some((e) => e instanceof Watcher && e.gazing);
  }

  /** Everyone's patterns, for drawing what they announce. */
  get runners(): PatternRunner[] {
    return this.enemies.flatMap((e) => (e instanceof Shooter ? [e.runner] : e instanceof Thornback && e.answer ? [e.answer] : []));
  }

  resume(): void {
    if (this.opening) this.opening = null;
    else this.asker?.resume();
  }

  private get asker(): Snatcher | null {
    return this.enemies.find((e): e is Snatcher => e instanceof Snatcher && !!e.wants) ?? null;
  }

  step(dt: number, player: Point, bullets: BulletPool, areas: Area[]): void {
    if (this.done || this.opening) return;
    this.prune();
    if (!this.enemies.length) {
      if (this.wave >= this.waves.length) {
        this.done = true;
        return;
      }
      this.gap -= dt;
      if (this.gap > 0) return;
      this.spawn(this.waves[this.wave++]!, player);
      this.gap = WAVES.gap;
    }
    this.reshape();
    const world: World = {
      player, bullets, areas, rng: this.rng, allies: this.enemies,
      bounds: this.options.bounds, blocks: this.options.blocks,
    };
    // Under an open eye nobody else moves either, so standing still is always the right answer.
    const { watched } = this;
    for (const e of this.enemies) if (!watched || e instanceof Watcher) e.step(dt, world);
  }

  threat(x: number, y: number): number {
    let gap = Infinity;
    // Stopped beside a player who may not step back, a body must not hurt.
    if (this.watched) return gap;
    for (const e of this.enemies) gap = Math.min(gap, e.threat(x, y));
    return gap;
  }

  /** Debug: ends the wave, and the next one starts as usual. */
  killWave(): void {
    for (const e of this.enemies) e.health = 0;
    this.gap = 0;
  }

  /** Debug: ends the arena at once. */
  killAll(): void {
    this.opening = null;
    this.wave = this.waves.length;
    for (const e of this.enemies) e.health = 0;
    this.prune();
    this.done = true;
  }

  private prune(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i]!;
      if (!enemy.dead) continue;
      if (!(enemy instanceof Blot)) this.fallen = enemy.id;
      this.enemies.splice(i, 1);
    }
  }

  /** A blot becomes the last enemy killed, keeping its own health, unless enough of those are about already. */
  private reshape(): void {
    const id = this.fallen;
    if (!id) return;
    this.enemies.forEach((blot, i) => {
      if (!(blot instanceof Blot) || !blot.ready) return;
      if (this.enemies.filter((e) => e.id === id).length >= ENEMIES[id].limit) return;
      const copy = this.create({ ...ENEMIES[id], health: blot.maxHealth }, blot);
      copy.health = blot.health;
      copy.inked = true;
      this.enemies[i] = copy;
    });
  }

  private spawn(wave: readonly EnemyId[], player: Point): void {
    const far = this.options.spawns.filter((s) => Math.hypot(s.x - player.x, s.y - player.y) >= WAVES.spawnDistance);
    for (const id of wave) {
      const at = far.splice(this.rng.int(0, far.length - 1), 1)[0]!;
      const def = ENEMIES[id];
      this.enemies.push(this.create({ ...def, health: def.health * (this.options.health ?? 1) }, at));
    }
  }

  private create(def: EnemyDef, at: Point): Enemy {
    switch (def.role) {
      case 'blot':
        return new Blot(def, at, WAVES.appear, this.rng.int(0, 0x7fffffff), this.options.bounds, this.rng.next() * def.delay);
      case 'bomber':
        return new Bomber(def, at, WAVES.appear);
      case 'blower':
        return new Blower(def, at, WAVES.appear);
      case 'caster':
        return new Caster(def, at, WAVES.appear);
      case 'charger':
        return new Charger(def, at, WAVES.appear);
      case 'shooter':
        return new Shooter(def, at, WAVES.appear, this.rng.int(0, 0x7fffffff), this.options.bounds,
          this.rng.next() * def.delay);
      case 'healer':
        return new Healer(def, at, WAVES.appear);
      case 'digger':
        return new Digger(def, at, WAVES.appear);
      case 'stomper':
        return new Stomper(def, at, WAVES.appear);
      case 'snatcher':
        return new Snatcher(def, at, WAVES.appear);
      case 'thornback':
        return new Thornback(def, at, WAVES.appear);
      case 'watcher':
        return new Watcher(def, at, WAVES.appear);
      case 'shield':
        return new Shield(def, at, WAVES.appear);
    }
  }
}
