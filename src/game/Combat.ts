import type * as Phaser from 'phaser';
import { Field, type FieldEvent } from '../core/field';
import { Focus } from '../core/focus';
import type { Bounds, Point } from '../core/geometry';
import { weaponDamage, type Circle } from '../core/melee';
import { Player } from '../core/player';
import { Rng } from '../core/rng';
import { BURST, FIELD, FOCUS } from '../data/combat';
import { IMPACT } from '../data/impact';
import { PLAYER } from '../data/player';
import { WEAPONS } from '../data/weapons';
import { Hud } from '../ui/Hud';
import { AreaView } from './AreaView';
import { BulletView } from './BulletView';
import { Controls } from './controls';
import { Effects } from './effects';
import { PlayerView } from './PlayerView';
import { drawRoom } from './room';
import { Sfx } from './sfx';

/** Something the player can hit. */
export interface Target extends Circle {
  readonly sprite: Phaser.GameObjects.Sprite;
  take(damage: number, angle: number, knockback: number): void;
  update(dt: number): void;
}

export interface CombatOptions {
  room: Bounds;
  start: Point;
  targets: readonly Target[];
  seed: number;
  hint: string;
  /** Seconds between dying and the next try. */
  retryDelay: number;
  onRetry?: () => void;
  /** If set, death is final and this is called instead of a retry. */
  onDeath?: () => void;
}

/** The player, everything that can hurt them, and all of its drawing. Every fighting scene uses one. */
export class Combat {
  player!: Player<Target>;
  readonly focus: Focus;
  readonly field: Field;
  readonly fx: Effects;
  readonly view: PlayerView;
  private readonly options: CombatOptions;
  private readonly controls: Controls;
  private readonly hud: Hud;
  private readonly sfx: Sfx;
  private readonly bulletView: BulletView;
  private readonly areaView: AreaView;
  private deadFor = 0;
  private blocks: readonly Bounds[] = [];
  private start: Point;

  constructor(scene: Phaser.Scene, options: CombatOptions) {
    this.options = options;
    this.start = options.start;
    drawRoom(scene, options.room);
    this.focus = new Focus(FOCUS);
    this.field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, options.room);
    this.areaView = new AreaView(scene, options.room);
    this.view = new PlayerView(scene);
    this.bulletView = new BulletView(scene, FIELD.maxBullets);
    this.fx = new Effects(scene, new Rng(options.seed));
    this.sfx = new Sfx(scene);
    this.hud = new Hud(scene, PLAYER.hearts, options.hint);
    this.spawn(0);
    this.controls = new Controls(scene, {
      dash: () => this.player.pressDash(),
      attack: () => this.player.pressAttack(),
      swap: () => this.player.equip(WEAPONS[(WEAPONS.indexOf(this.player.weapon) + 1) % WEAPONS.length]!),
      burst: () => this.burst(),
    });
  }

  /** Advances the fight and returns the time that passed in it, which hit stop shortens. */
  tick(realDt: number, danger = Infinity): number {
    const dt = this.fx.takeStop(realDt);
    const p = this.player;
    const input = this.controls.update(p.x, p.y);
    for (const e of p.update(dt, input, this.options.targets)) {
      if (e.type !== 'hit') continue;
      this.focus.hit(Math.hypot(e.target.x - p.x, e.target.y - p.y));
      this.strike(e.target, e.damage, e.angle, e.knockback);
    }
    for (const t of this.options.targets) t.update(dt);
    this.show(this.field.update(dt, p, this.focus));

    this.areaView.update(this.field);
    this.bulletView.update(this.field.bullets, this.field.lag);
    this.view.update(dt, p, input, Math.min(danger, this.field.nearest) < FIELD.dotRange, this.fx);
    this.hud.update(p.hearts, p.weapon.name, this.focus.value / FOCUS.max);
    this.fx.update(realDt);

    if (p.dead) {
      this.deadFor += dt;
      if (this.deadFor >= this.options.retryDelay && this.options.onDeath) {
        this.options.onDeath();
      } else if (this.deadFor >= this.options.retryDelay) {
        this.field.reset();
        this.focus.value = 0;
        this.spawn(WEAPONS.indexOf(p.weapon));
        this.options.onRetry?.();
      }
    }
    return dt;
  }

  /** Clears the fight and puts a fresh player in a new arena, keeping weapon and god mode. */
  enterArena(start: Point, blocks: readonly Bounds[], hearts: number): void {
    const { weapon, god } = this.player;
    this.start = start;
    this.blocks = blocks;
    this.field.reset();
    this.focus.value = 0;
    this.spawn(WEAPONS.indexOf(weapon));
    this.player.hearts = hearts;
    this.player.god = god;
  }

  private spawn(weaponIndex: number): void {
    const { room } = this.options;
    const { start, blocks } = this;
    this.player = new Player(PLAYER, WEAPONS[weaponIndex]!, room, start.x, start.y, blocks);
    this.deadFor = 0;
  }

  private strike(target: Target, damage: number, angle: number, knockback: number): void {
    target.take(damage, angle, knockback);
    this.fx.hit(target.sprite, target.x, target.y - 18, damage);
  }

  private burst(): void {
    const p = this.player;
    const cleared = this.field.burst(BURST, p, this.focus);
    if (!cleared) return;
    this.fx.burst(p.x, p.y, BURST.radius);
    this.sfx.burst();
    this.show(cleared);
    const damage = weaponDamage(p.weapon, PLAYER.baseDps) * BURST.damageFactor;
    for (const t of this.options.targets) {
      if (Math.hypot(t.x - p.x, t.y - p.y) > BURST.radius + t.radius) continue;
      this.strike(t, damage, Math.atan2(t.y - p.y, t.x - p.x), IMPACT.burstPush);
    }
  }

  private show(events: readonly FieldEvent[]): void {
    for (const e of events) {
      if (e.type === 'hurt') {
        this.fx.hurt(this.view.sprite);
      } else if (e.type === 'clear') {
        this.fx.spark(e.x, e.y, 3);
      } else {
        // The spark sits between the bullet and the player.
        this.fx.spark((e.x + this.player.x) / 2, (e.y + this.player.y) / 2, 2);
        if (e.paid) this.sfx.graze(this.focus.value / FOCUS.max);
      }
    }
  }

  debugState() {
    const p = this.player;
    const r = (n: number) => Math.round(n * 100) / 100;
    return {
      x: r(p.x), y: r(p.y), hearts: p.hearts, weapon: p.weapon.id, dashCharges: p.dash.charges,
      invulnerable: p.invulnerable, swing: p.swing ? `${p.swing.step}:${p.swing.phase}` : null,
      focus: this.focus.value, bullets: this.field.bullets.count, areas: this.field.areas.length,
      attack: this.field.runner?.step?.do ?? null,
    };
  }
}
