import type { LeechDef, LeechLook } from '../../data/enemies';
import { PLAYER } from '../../data/player';
import { LEECHES, SETPIECE } from '../../data/setpieces';
import type { Area } from '../areas';
import type { BulletPool } from '../bullets';
import { Enemy, type World } from '../enemies/enemy';
import type { FieldActor } from '../field';
import { DEG, type Bounds, type Point } from '../geometry';
import { Rng } from '../rng';
import { PatternRunner } from '../runner';
import { SetPiece, type SetPieceWorld } from './setpiece';

export type LeechesEvent = { type: 'heal'; amount: number };

/** Circles the boss and shoots at the player. */
export class Leech extends Enemy {
  readonly runner: PatternRunner;
  private readonly def: LeechDef;
  private readonly boss: Point;
  private angle: number;
  private wait: number;

  constructor(def: LeechDef, boss: Point, angle: number, bounds: Bounds, seed: number, wait: number) {
    super(def, { x: boss.x + Math.cos(angle) * def.orbit, y: boss.y + Math.sin(angle) * def.orbit }, SETPIECE.intro);
    this.def = def;
    this.boss = boss;
    this.angle = angle;
    this.wait = wait;
    this.runner = new PatternRunner(def.steps, this, { seed, bounds, walkSpeed: PLAYER.moveSpeed, loop: true });
  }

  protected act(dt: number, world: World): void {
    this.angle += this.def.turn * DEG * dt;
    const dx = this.boss.x + Math.cos(this.angle) * this.def.orbit - this.x;
    const dy = this.boss.y + Math.sin(this.angle) * this.def.orbit - this.y;
    const distance = Math.hypot(dx, dy);
    const part = distance > 0 ? Math.min(1, (this.def.speed * dt) / distance) : 0;
    this.move(dx * part, dy * part, world);
    if (this.wait > 0) this.wait -= dt;
    else this.runner.tick(dt, world.player, world.bullets, world.areas);
  }
}

/** Minions feed the boss: while one lives, hitting the boss heals it. Put this on the field as its actor. */
export class Leeches extends SetPiece<LeechesEvent> implements FieldActor {
  readonly enemies: Leech[] = [];
  readonly runners: PatternRunner[] = [];
  /** Health the boss got back. */
  healed = 0;
  private bossHit = false;
  private readonly rng: Rng;

  constructor(world: SetPieceWorld, count: number, seed: number, look: LeechLook = LEECHES.def.id) {
    super(world);
    this.rng = new Rng(seed);
    const first = this.rng.next() * Math.PI * 2;
    for (let i = 0; i < count; i++) {
      const leech = new Leech({ ...LEECHES.def, id: look }, world.boss, first + (i / count) * Math.PI * 2, world.bounds,
        this.rng.int(0, 0x7fffffff), (i / count) * LEECHES.def.delay);
      this.enemies.push(leech);
      this.runners.push(leech.runner);
    }
  }

  get locked(): boolean {
    return false;
  }

  get lookAt(): null {
    return null;
  }

  /** The boss is green: hits on it heal. */
  get feeding(): boolean {
    return this.phase !== 'outro' && this.phase !== 'done' && this.enemies.length > 0;
  }

  /** Call instead of damaging the boss while `feeding`. */
  feed(damage: number): void {
    const { vitals } = this.world.boss;
    this.bossHit = true;
    const amount = vitals.heal(Math.min(damage, vitals.max * LEECHES.cap - this.healed));
    this.healed += amount;
    this.emit({ type: 'heal', amount });
  }

  step(dt: number, player: Point, bullets: BulletPool, areas: Area[]): void {
    this.prune();
    if (!this.feeding) return;
    const world: World = { player, bullets, areas, rng: this.rng, allies: this.enemies, bounds: this.world.bounds, blocks: [] };
    for (const e of this.enemies) e.step(dt, world);
  }

  threat(): number {
    return Infinity;
  }

  override end(): void {
    this.enemies.length = 0;
    this.runners.length = 0;
  }

  protected play(): void {
    this.prune();
    if (!this.enemies.length) {
      this.world.boss.vitals.stun(LEECHES.stun);
      this.finish(this.bossHit ? 'passed' : 'perfect');
    } else if (this.time >= LEECHES.time) {
      this.end();
      this.finish('failed');
    }
  }

  private prune(): void {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      if (!this.enemies[i]!.dead) continue;
      this.enemies.splice(i, 1);
      this.runners.splice(i, 1);
    }
  }
}
