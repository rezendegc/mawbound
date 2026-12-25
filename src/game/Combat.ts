import type * as Phaser from 'phaser';
import { Abilities } from '../core/abilities';
import { Field, type FieldEvent } from '../core/field';
import { Focus } from '../core/focus';
import { Gear } from '../core/gear';
import type { Bounds, Point } from '../core/geometry';
import { Player, type MoveInput } from '../core/player';
import { Rng } from '../core/rng';
import { EMPTY_KIT, finalStats, type Stats } from '../core/stats';
import { FULL_LOADOUT, type Loadout } from '../core/unlocks';
import { BURST, FIELD, FOCUS } from '../data/combat';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { PLAYER } from '../data/player';
import { WEAPONS } from '../data/weapons';
import { SPELL_IDS, SPELLS } from '../data/abilities';
import type { BurstDef } from '../data/types';
import { AbilityView } from './AbilityView';
import { Hud } from '../ui/Hud';
import { AreaView } from './AreaView';
import { BulletView } from './BulletView';
import type { CombatOptions, Target } from './combat-types';
import { Controls } from './controls';
import { Effects } from './effects';
import { PlayerView } from './PlayerView';
import { drawRoom } from './room';
import { SetPieces } from './setpieces/SetPieces';
import { text } from './setpieces/view';
import { Sfx } from './sfx';

export type { BossTarget, CombatOptions, Target } from './combat-types';

/** The player, everything that can hurt them, and all of its drawing. Every fighting scene uses one. */
export class Combat {
  player!: Player<Target>;
  readonly focus: Focus;
  readonly field: Field;
  readonly fx: Effects;
  readonly gear: Gear;
  readonly abilities: Abilities<Target>;
  private readonly loadout: Loadout;
  private readonly abilityView: AbilityView;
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
    this.loadout = options.loadout ?? FULL_LOADOUT;
    this.start = options.start;
    drawRoom(scene, options.room);
    const { traits } = this.stats;
    const focus = { ...FOCUS, grazeRange: FOCUS.grazeRange + traits.grazeRange, closeRange: FOCUS.closeRange + traits.closeRange };
    const cost = BURST.cost + traits.burstCost;
    this.burstDef = { cost, radius: BURST.radius + traits.burstRadius, damage: (BURST.damage * cost) / BURST.cost };
    this.focus = new Focus(focus, this.stats.focusGain);
    this.field = new Field({ ...FIELD, hurtClear: FIELD.hurtClear + traits.hurtClear }, focus, PLAYER.hitboxRadius, options.room);
    this.gear = new Gear(this.stats.rules, this.field, this.focus);
    this.abilities = new Abilities(this.loadout.abilities, this.loadout.spell, this.field, this.focus);
    this.areaView = new AreaView(scene, options.room, () => this.sfx.stomp());
    this.view = new PlayerView(scene);
    this.abilityView = new AbilityView(scene);
    this.bulletView = new BulletView(scene, FIELD.maxBullets);
    this.fx = new Effects(scene, new Rng(options.seed));
    this.sfx = new Sfx(scene);
    this.hud = new Hud(scene, this.stats.player.hearts, options.hint);
    this.spawn(WEAPONS.indexOf(this.loadout.weapons[0]!));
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
        const own = this.loadout.weapons;
        if (!this.player.swap(own[(own.indexOf(this.player.weapon) + 1) % own.length]!)) return;
        this.abilities.drop();
        this.sfx.swap();
      }),
      burst: free(() => this.burst()),
      parry: free(() => { if (this.abilities.parry()) this.sfx.swap(); }),
      spell: free(() => this.cast()),
      dawn: free(() => {
        if (!this.abilities.dawn()) return;
        this.fx.burst(this.player.x, this.player.y, 40);
        this.sfx.dawn();
      }),
      pause: () => this.setPaused(!this.paused),
      step: (key) => { if (!this.paused) this.pieces?.press(key); },
    });
    if (!options.loadout) {
      scene.input.keyboard!.on('keydown-C', free(() => {
        this.abilities.spell = SPELL_IDS[(SPELL_IDS.indexOf(this.abilities.spell) + 1) % SPELL_IDS.length]!;
      }));
    }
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
      this.abilities.drop();
    } else {
      this.fight(dt, input);
    }
    // Hit stop must not hold up the music.
    pieces?.update(pieces.locked ? realDt : dt);

    this.areaView.update(this.field);
    this.bulletView.update(this.field.bullets, this.field.lag);
    this.view.update(dt, p, input, Math.min(danger, this.field.nearest) < FIELD.dotRange, this.fx);
    this.hud.update(p.hearts, p.weapon.name, this.focus.value / FOCUS.max,
      this.abilities.dawning || this.focus.value >= this.burstDef.cost, this.abilities.slots(p));
    this.abilityView.update(dt, p, this.abilities, this.field.frost);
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
    const targets = this.allTargets;
    this.abilities.hold(dt, this.controls.attacking, p);
    for (const e of p.update(dt, input, targets)) {
      if (e.type === 'heavy') this.sfx.heavy();
      if (e.type !== 'hit') continue;
      this.focus.hit(Math.hypot(e.target.x - p.x, e.target.y - p.y));
      this.strike(e.target, e.damage, e.angle, e.knockback * (1 + this.stats.traits.knockback));
      if (p.weapon.auto) this.fx.bolt([p, e.target]);
    }
    for (const e of this.abilities.update(dt, p, input.aim)) {
      if (e.type === 'hit') continue;
      this.fx.spark(e.x, e.y, 2);
      if (e.type === 'reflect') this.sfx.parry();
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
    this.abilities.reset();
    this.focus.value = Math.min(FOCUS.max, this.stats.traits.startFocus);
    this.player = new Player(this.stats.player, WEAPONS[weaponIndex]!, room, start.x, start.y, blocks);
    this.deadFor = 0;
  }

  private strike(target: Target, damage: number, angle: number, knockback: number): void {
    if (this.pieces?.takesHit(target, damage)) return;
    target.take(damage, angle, knockback);
    this.fx.hit(target.sprite, target.x, target.y - 18, damage);
  }

  private get allTargets(): readonly Target[] {
    const extra = this.pieces?.targets ?? [];
    return extra.length ? [...this.options.targets, ...extra] : this.options.targets;
  }

  private cast(): void {
    const p = this.player;
    const hits = this.abilities.cast(p, this.allTargets);
    if (!hits) return;
    const { spell } = this.abilities;
    this.sfx.cast();
    if (spell !== 'spark') this.fx.burst(p.x, p.y, SPELLS[spell].radius);
    const struck = hits.flatMap((e) => (e.type === 'hit' ? [e] : []));
    if (spell === 'spark') this.fx.bolt([p, ...struck.map((e) => e.target)]);
    for (const e of struck) this.strike(e.target, e.damage, e.angle, e.knockback);
  }

  private burst(): void {
    const p = this.player;
    const def = this.abilities.burst(this.burstDef);
    const cleared = def && this.field.burst(def, p, this.focus);
    if (!cleared) return;
    this.gear.burst(cleared.length);
    this.fx.burst(p.x, p.y, this.burstDef.radius);
    this.sfx.burst();
    this.show(cleared);
    const damage = p.worth(this.burstDef.damage);
    for (const t of this.allTargets) {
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
      abilities: this.abilities.slots(p).map((s) => `${s.id}:${s.active ? 'on' : s.ready ? 'ready' : 'wait'}`), shots: p.shots.live.length,
      focus: this.focus.value, bullets: this.field.bullets.count, areas: this.field.areas.length,
      attack: this.field.runner?.step?.do ?? null, paused: this.paused, ...this.pieces?.debugState(),
    };
  }
}
