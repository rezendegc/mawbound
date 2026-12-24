import { ENEMIES, type EnemyDef, type EnemyId } from '../../data/enemies';
import { WAVES } from '../../data/run';
import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import type { FieldActor } from '../field';
import type { Bounds, Point } from '../geometry';
import { Rng } from '../rng';
import type { PatternRunner } from '../runner';
import { Charger } from './charger';
import { Digger } from './digger';
import type { Enemy, World } from './enemy';
import { Healer } from './healer';
import { Shooter } from './shooter';

export interface EncounterOptions {
  seed: number;
  bounds: Bounds;
  blocks: readonly Bounds[];
  spawns: readonly Point[];
}

/** The waves of one arena. */
export class Encounter implements FieldActor {
  /** Living enemies of the current wave. */
  readonly enemies: Enemy[] = [];
  readonly runners: PatternRunner[] = [];
  /** Waves started. */
  wave = 0;
  done = false;
  readonly waves: readonly (readonly EnemyId[])[];
  private readonly options: EncounterOptions;
  private readonly rng: Rng;
  private gap = 0;

  constructor(waves: readonly (readonly EnemyId[])[], options: EncounterOptions) {
    this.waves = waves;
    this.options = options;
    this.rng = new Rng(options.seed);
  }

  step(dt: number, player: Point, bullets: BulletPool, areas: Area[]): void {
    if (this.done) return;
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
    const world: World = {
      player, bullets, areas, rng: this.rng, allies: this.enemies,
      bounds: this.options.bounds, blocks: this.options.blocks,
    };
    for (const e of this.enemies) e.step(dt, world);
  }

  threat(x: number, y: number): number {
    let gap = Infinity;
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
    this.wave = this.waves.length;
    for (const e of this.enemies) e.health = 0;
    this.prune();
    this.done = true;
  }

  private prune(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]!;
      if (!e.dead) continue;
      this.enemies.splice(i, 1);
      if (e instanceof Shooter) this.runners.splice(this.runners.indexOf(e.runner), 1);
    }
  }

  private spawn(wave: readonly EnemyId[], player: Point): void {
    const far = this.options.spawns.filter((s) => Math.hypot(s.x - player.x, s.y - player.y) >= WAVES.spawnDistance);
    for (const id of wave) {
      const at = far.splice(this.rng.int(0, far.length - 1), 1)[0]!;
      const enemy = this.create(ENEMIES[id], at);
      this.enemies.push(enemy);
      if (enemy instanceof Shooter) this.runners.push(enemy.runner);
    }
  }

  private create(def: EnemyDef, at: Point): Enemy {
    switch (def.role) {
      case 'charger':
        return new Charger(def, at, WAVES.appear);
      case 'shooter':
        return new Shooter(def, at, WAVES.appear, this.rng.int(0, 0x7fffffff), this.options.bounds,
          this.rng.next() * def.delay);
      case 'healer':
        return new Healer(def, at, WAVES.appear);
      case 'digger':
        return new Digger(def, at, WAVES.appear);
    }
  }
}
