import type * as Phaser from 'phaser';
import { Field, type FieldEvent } from '../core/field';
import { Focus } from '../core/focus';
import { Gear } from '../core/gear';
import type { Bounds, Point } from '../core/geometry';
import { weaponDamage, type Circle } from '../core/melee';
import { Player, type MoveInput } from '../core/player';
import { Rng } from '../core/rng';
import { EMPTY_KIT, finalStats, type Stats } from '../core/stats';
import type { Vitals } from '../core/vitals';
import { BURST, FIELD, FOCUS } from '../data/combat';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { PLAYER } from '../data/player';
import { WEAPONS } from '../data/weapons';
import type { BurstDef, MeleeWeaponDef } from '../data/types';
import { Hud } from '../ui/Hud';
import { AreaView } from './AreaView';
import { BulletView } from './BulletView';
import { Controls } from './controls';
import { Effects } from './effects';
import { PlayerView } from './PlayerView';
import { drawRoom } from './room';
import { SetPieces } from './setpieces/SetPieces';
import { text } from './setpieces/view';
import { Sfx } from './sfx';

/** Something the player can hit. */
export interface Target extends Circle {
  readonly sprite: Phaser.GameObjects.Sprite;
  take(damage: number, angle: number, knockback: number): void;
  update(dt: number): void;
}

/** A target that can start set pieces. */
export interface BossTarget extends Target {
  x: number;
  y: number;
  readonly vitals: Vitals;
}

export interface CombatOptions {
  room: Bounds;
  start: Point;
  targets: readonly Target[];
  /** One of the targets, or what builds it from the field. Needed for attacks with set pieces. */
  boss?: BossTarget | ((field: Field) => BossTarget);
  seed: number;
  /** The player's kit. Without it: the base player, with Dash. */
  stats?: Stats;
  /** What E swaps between. Without it: every weapon. */
  weapons?: readonly MeleeWeaponDef[];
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
  readonly gear: Gear;
  readonly view: PlayerView;
  /** Everything stands still. Set by P, by losing the window, and cleared by P or a click. */
  paused = false;
  readonly pieces: SetPieces | null;
  private readonly options: CombatOptions;
  private readonly stats: Stats;
  private readonly burstDef: BurstDef;
  private readonly pauseText: Phaser.GameObjects.BitmapText;
  private readonly controls: Controls;
  private readonly hud: Hud;
  readonly sfx: Sfx;
  private readonly bulletView: BulletView;
  private readonly areaView: AreaView;
  private deadFor = 0;
  private blocks: readonly Bounds[] = [];
  private start: Point;

  constructor(scene: Phaser.Scene, options: CombatOptions) {
    this.options = options;
    this.stats = options.stats ?? finalStats({ ...EMPTY_KIT, upgrades: { dash: 1 } });
    this.start = options.start;
    drawRoom(scene, options.room);
    const { traits } = this.stats;
    const focus = { ...FOCUS, grazeRange: FOCUS.grazeRange + traits.grazeRange, closeRange: FOCUS.closeRange + traits.closeRange };
    const cost = BURST.cost + traits.burstCost;
    this.burstDef = { cost, radius: BURST.radius + traits.burstRadius, damageFactor: (BURST.damageFactor * cost) / BURST.cost };
    this.focus = new Focus(focus, this.stats.focusGain);
    this.field = new Field({ ...FIELD, hurtClear: FIELD.hurtClear + traits.hurtClear }, focus, PLAYER.hitboxRadius, options.room);
    this.gear = new Gear(this.stats.rules, this.field, this.focus);
    this.areaView = new AreaView(scene, options.room, () => this.sfx.stomp());
    this.view = new PlayerView(scene);
    this.bulletView = new BulletView(scene, FIELD.maxBullets);
    this.fx = new Effects(scene, new Rng(options.seed));
    this.sfx = new Sfx(scene);
    this.hud = new Hud(scene, this.stats.player.hearts, options.hint);
    this.spawn(0);
    const boss = typeof options.boss === 'function' ? options.boss(this.field) : options.boss;
    this.pieces = boss
      ? new SetPieces({ scene, fx: this.fx, sfx: this.sfx, boss, playerSprite: this.view.sprite },
        this.field, this.focus, options.room, options.seed)
      : null;
    this.pauseText = text(scene, 240, 135, 'PAUSED', PALETTE.W, 4).setScrollFactor(0).setDepth(99).setVisible(false);
    const free = (act: () => void) => () => { if (!this.paused && !this.pieces?.locked) act(); };
    this.controls = new Controls(scene, {
      dash: () => {
        if (this.paused) return;
        if (this.pieces?.locked) this.pieces.press('dash');
        else this.player.pressDash();
      },
      attack: () => {
        if (this.paused) this.setPaused(false);
        else free(() => this.player.pressAttack())();
      },
      swap: free(() => {
        const own = options.weapons ?? WEAPONS;
        if (own.length > 1) this.player.equip(own[(own.indexOf(this.player.weapon) + 1) % own.length]!);
      }),
      burst: free(() => this.burst()),
      pause: () => this.setPaused(!this.paused),
      step: (key) => { if (!this.paused) this.pieces?.press(key); },
    });
    const lose = () => this.setPaused(true);
    scene.game.events.on('blur', lose).on('hidden', lose);
    scene.events.once('shutdown', () => {
      scene.game.events.off('blur', lose).off('hidden', lose);
      this.pieces?.pause();
    });
  }

  /** Advances the fight and returns the time that passed in it, which hit stop shortens. */
  tick(realDt: number, danger = Infinity): number {
    this.pauseText.setVisible(this.paused);
    const p = this.player;
    const input = this.controls.update(p.x, p.y);
    if (this.paused) return 0;
    const dt = this.fx.takeStop(realDt);
    const { pieces } = this;
    pieces?.poll(p);
    if (pieces?.locked) {
      input.moveX = input.moveY = 0;
      input.aim = -Math.PI / 2;
      p.rest(dt);
    } else {
      this.fight(dt, input);
    }
    // Hit stop must not hold up the music.
    pieces?.update(pieces.locked ? realDt : dt);

    this.areaView.update(this.field);
    this.bulletView.update(this.field.bullets, this.field.lag);
    this.view.update(dt, p, input, Math.min(danger, this.field.nearest) < FIELD.dotRange, this.fx);
    this.hud.update(p.hearts, p.weapon.name, this.focus.value / FOCUS.max, this.focus.value >= this.burstDef.cost);
    this.view.drawTrail(this.gear.trail);
    this.fx.update(realDt);

    if (p.dead) {
      this.deadFor += dt;
      if (this.deadFor >= this.options.retryDelay && this.options.onDeath) {
        this.options.onDeath();
      } else if (this.deadFor >= this.options.retryDelay) {
        this.field.reset();
        this.spawn(WEAPONS.indexOf(p.weapon));
        this.options.onRetry?.();
      }
    }
    return dt;
  }

  setPaused(on: boolean): void {
    if (on === this.paused) return;
    this.paused = on;
    if (on) this.pieces?.pause();
    else this.pieces?.resume();
  }

  /** Normal play: the player acts, then everything that can hurt them. */
  private fight(dt: number, input: MoveInput): void {
    const p = this.player;
    const extra = this.pieces?.targets ?? [];
    const targets = extra.length ? [...this.options.targets, ...extra] : this.options.targets;
    for (const e of p.update(dt, input, targets)) {
      if (e.type !== 'hit') continue;
      this.focus.hit(Math.hypot(e.target.x - p.x, e.target.y - p.y));
      this.strike(e.target, e.damage, e.angle, e.knockback * (1 + this.stats.traits.knockback));
    }
    for (const t of this.options.targets) t.update(dt);
    for (const cut of this.gear.before(dt, p)) this.fx.spark(cut.x, cut.y, 2);
    const events = this.field.update(dt, p, this.focus);
    this.gear.after(events, p);
    this.show(events);
  }

  /** Clears the fight and puts a fresh player in a new arena, keeping weapon and god mode. */
  enterArena(start: Point, blocks: readonly Bounds[], hearts: number): void {
    const { weapon, god } = this.player;
    this.start = start;
    this.blocks = blocks;
    this.paused = false;
    this.pieces?.end();
    this.field.reset();
    this.spawn(WEAPONS.indexOf(weapon));
    this.player.hearts = hearts;
    this.player.god = god;
  }

  private spawn(weaponIndex: number): void {
    const { room } = this.options;
    const { start, blocks } = this;
    this.gear.reset();
    this.focus.value = Math.min(FOCUS.max, this.stats.traits.startFocus);
    this.player = new Player(this.stats.player, WEAPONS[weaponIndex]!, room, start.x, start.y, blocks);
    this.deadFor = 0;
  }

  private strike(target: Target, damage: number, angle: number, knockback: number): void {
    if (this.pieces?.takesHit(target, damage)) return;
    target.take(damage, angle, knockback);
    this.fx.hit(target.sprite, target.x, target.y - 18, damage);
  }

  private burst(): void {
    const p = this.player;
    const cleared = this.field.burst(this.burstDef, p, this.focus);
    if (!cleared) return;
    this.gear.burst(cleared.length);
    this.fx.burst(p.x, p.y, this.burstDef.radius);
    this.sfx.burst();
    this.show(cleared);
    const damage = weaponDamage(p.weapon, this.stats.player.baseDps) * this.burstDef.damageFactor;
    for (const t of [...this.options.targets, ...(this.pieces?.targets ?? [])]) {
      if (Math.hypot(t.x - p.x, t.y - p.y) > this.burstDef.radius + t.radius) continue;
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
      attack: this.field.runner?.step?.do ?? null, paused: this.paused, ...this.pieces?.debugState(),
    };
  }
}
