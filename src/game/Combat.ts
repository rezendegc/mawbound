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
import { PLAYER } from '../data/player';
import { WEAPONS } from '../data/weapons';
import { SPELL_IDS } from '../data/abilities';
import { AbilityView } from './AbilityView';
import { Hud } from '../ui/Hud';
import { AreaView } from './AreaView';
import { BulletView } from './BulletView';
import type { CombatOptions, Target } from './combat-types';
import { burstOut, castSpell, strike } from './combat-attacks';
import { CombatCues } from './combat-cues';
import { combatHandlers } from './combat-input';
import { Controls } from './controls';
import { Effects } from './effects';
import { Outfit } from './Outfit';
import { PlayerView } from './PlayerView';
import { MapMusic } from './music';
import { PauseMenu } from './PauseMenu';
import { drawRoom } from './room';
import { settings } from './settings';
import { session } from './session';
import { SetPieces } from './setpieces/SetPieces';
import { Sfx } from './sfx';
import { attackInput } from '../core/touch';
import { showFightTouch } from './touch/fight';
import { touchMode } from './touch/mode';

export type { BossTarget, CombatOptions, Target } from './combat-types';

/** The player, everything that can hurt them, and all of its drawing. Every fighting scene uses one. */
export class Combat {
  player!: Player<Target>;
  readonly focus: Focus;
  readonly field: Field;
  readonly fx: Effects;
  readonly gear: Gear;
  readonly abilities: Abilities<Target>;
  readonly loadout: Loadout;
  private readonly abilityView: AbilityView;
  readonly view: PlayerView;
  /** Everything stands still. Set by P, by losing the window, and cleared by P or a click. */
  paused = false;
  /** A scene is playing: buttons do nothing. */
  asleep = false;
  readonly pieces: SetPieces | null;
  private readonly options: CombatOptions;
  private readonly stats: Stats;
  readonly burstDef: typeof BURST;
  private readonly pauseMenu: PauseMenu;
  private readonly cues: CombatCues;
  private readonly music: MapMusic | null;
  readonly controls: Controls;
  readonly hud: Hud;
  /** Actions done at least once, for control hints. */
  readonly used = new Set<string>();
  readonly sfx: Sfx;
  private readonly bulletView: BulletView;
  private readonly areaView: AreaView;
  private deadFor = 0;
  private blocks: readonly Bounds[] = [];
  private start: Point;
  private revision = settings.revision;

  constructor(scene: Phaser.Scene, options: CombatOptions) {
    this.options = options;
    this.stats = options.stats ?? finalStats({ ...EMPTY_KIT, upgrades: { dash: 1 } });
    this.loadout = options.loadout ?? FULL_LOADOUT;
    this.start = options.start;
    drawRoom(scene, options.room, options.colors);
    const { traits } = this.stats;
    const focus = { ...FOCUS, grazeRange: FOCUS.grazeRange + traits.grazeRange, closeRange: FOCUS.closeRange + traits.closeRange };
    const cost = BURST.cost + traits.burstCost;
    this.burstDef = { cost, radius: BURST.radius + traits.burstRadius, damage: (BURST.damage * cost) / BURST.cost };
    this.focus = new Focus(focus, this.stats.focusGain);
    this.field = new Field({ ...FIELD, hurtClear: FIELD.hurtClear + traits.hurtClear }, focus, PLAYER.hitboxRadius, options.room);
    this.gear = new Gear(this.stats.rules, this.field, this.focus, this.stats.ruleScale);
    this.abilities = new Abilities(this.loadout.abilities, this.loadout.spell, this.field, this.focus);
    this.areaView = new AreaView(scene, options.room, () => this.sfx.stomp());
    const outfit = new Outfit(scene, session.save.wearing);
    this.view = new PlayerView(scene, options.look ?? (session.save.firstDawn ? 'dawn' : 'player'), outfit);
    this.abilityView = new AbilityView(scene);
    this.bulletView = new BulletView(scene, FIELD.maxBullets);
    this.fx = new Effects(scene, new Rng(options.seed));
    this.sfx = new Sfx(scene);
    this.hud = new Hud(scene, options.hint);
    this.cues = new CombatCues(this.sfx);
    this.music = options.music ? new MapMusic(scene, options.music.map, options.music.boss) : null;
    this.spawn(WEAPONS.indexOf(this.loadout.weapons[0]!));
    const boss = typeof options.boss === 'function' ? options.boss(this.field) : options.boss;
    this.pieces = boss
      ? new SetPieces({ scene, fx: this.fx, sfx: this.sfx, boss, playerSprite: this.view.sprite },
        this.field, this.focus, options.room, options.seed, options.asker)
      : null;
    this.pauseMenu = new PauseMenu(scene, (on) => this.setPaused(on));
    this.controls = new Controls(scene, combatHandlers(this));
    if (!options.loadout) scene.input.keyboard!.on('keydown-C', () => this.nextSpell());
    const lose = () => this.setPaused(true);
    scene.game.events.on('blur', lose).on('hidden', lose);
    scene.events.once('shutdown', () => {
      scene.game.events.off('blur', lose).off('hidden', lose);
      this.pieces?.pause();
    });
  }

  /** Advances the fight and returns the time that passed in it, which hit stop shortens. */
  tick(realDt: number, danger = Infinity): number {
    this.asleep = false;
    this.pauseMenu.update(realDt, this.paused, true);
    this.applyHearts();
    this.music?.update(!!this.pieces?.musical);
    const p = this.player;
    const input = this.controls.update(p.x, p.y);
    if (this.paused) return 0;
    const speed = settings.current.speed / 100;
    const dt = this.fx.takeStop(realDt) * speed;
    const { pieces } = this;
    pieces?.poll(p);
    if (pieces?.locked) {
      input.moveX = input.moveY = 0;
      input.aim = -Math.PI / 2;
      p.rest(dt);
      this.abilities.drop();
      pieces.hold(settings.current.cageHold && this.controls.holdingSide);
    } else {
      this.fight(dt, input);
    }
    // Hit stop must not hold up the music.
    pieces?.update(pieces.locked ? realDt * speed : dt, realDt);

    this.draw(dt, realDt, input, danger);
    if (touchMode) showFightTouch(this);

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

  /** The extra-hearts option, also when it changes mid-fight. */
  private applyHearts(): void {
    if (this.revision === settings.revision) return;
    this.revision = settings.revision;
    const max = this.player.maxHearts;
    this.player.setExtraHearts(settings.current.extraHearts);
    if (this.player.maxHearts !== max) this.options.onHearts?.(this.player.maxHearts);
  }

  private draw(dt: number, realDt: number, input: MoveInput, danger: number): void {
    const { player: p } = this;
    this.cues.update(this.field, p.hearts);
    this.areaView.update(this.field);
    this.bulletView.update(this.field.bullets, this.field.lag);
    this.view.update(dt, p, input, settings.current.hitbox || Math.min(danger, this.field.nearest) < FIELD.dotRange, this.fx);
    this.hud.update(p.hearts, p.maxHearts, p.weapon.name, this.focus.value / FOCUS.max,
      this.abilities.dawning || this.focus.value >= this.burstDef.cost, this.abilities.slots(p));
    this.abilityView.update(dt, p, this.abilities, this.field.frost);
    this.view.drawTrail(this.gear.trail);
    this.fx.update(realDt);
  }

  /** Keeps the picture alive while a scene plays. Nothing fights. */
  idle(dt: number): void {
    this.asleep = true;
    this.pauseMenu.update(dt, this.paused, false);
    this.music?.update(false);
    this.draw(dt, dt, { moveX: 0, moveY: 0, aim: Math.PI / 2 }, Infinity);
  }

  /** The fight is over but the picture stays. The player stands up again. */
  stopFight(): void {
    this.paused = false;
    this.asleep = true;
    this.pieces?.end();
    this.field.reset();
    this.abilities.reset();
    this.player.halt();
    this.player.hearts = Math.max(1, this.player.hearts);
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
    if (input.moveX || input.moveY) this.used.add('move');
    const attack = attackInput(touchMode, this.controls, settings.current.holdAttack);
    this.abilities.hold(dt, attack.charge, p);
    if (attack.press && !p.swing) p.pressAttack();
    const dashing = p.dash.active;
    for (const e of p.update(dt, input, targets)) {
      if (e.type === 'heavy') {
        this.used.add('heavy');
        this.sfx.heavy();
      }
      if (e.type !== 'hit') continue;
      this.focus.hit(Math.hypot(e.target.x - p.x, e.target.y - p.y));
      strike(this, e.target, e.damage, e.angle, e.knockback * (1 + this.stats.traits.knockback));
      if (p.weapon.auto) this.fx.bolt([p, e.target]);
    }
    if (!dashing && p.dash.active) this.sfx.dash();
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
    this.player.setExtraHearts(settings.current.extraHearts);
    this.deadFor = 0;
  }

  get allTargets(): readonly Target[] {
    return [...this.options.targets, ...(this.pieces?.targets ?? [])];
  }

  /** Test rooms only. */
  private nextSpell(): void {
    this.abilities.spell = SPELL_IDS[(SPELL_IDS.indexOf(this.abilities.spell) + 1) % SPELL_IDS.length]!;
  }

  cast(): void { castSpell(this); }
  burst(): void { burstOut(this); }

  show(events: readonly FieldEvent[]): void {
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
