import type * as Phaser from 'phaser';
import type { BossFight } from '../core/bosses/fight';
import { LanternsView } from './LanternsView';
import { clamp, type Point } from '../core/geometry';
import type { Vitals } from '../core/vitals';
import { ABILITIES, type AbilityId } from '../data/abilities';
import { BOSS } from '../data/bosses';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { BossBar } from '../ui/BossBar';
import { AlliesView } from './AlliesView';
import { TwinView } from './TwinView';
import type { BossTarget, Combat, Target } from './Combat';
import { text } from './setpieces/view';

const FRAME = { idle: 0, attack: 1, rest: 2, stagger: 3 };
/** Share of the intro spent falling in, and px fallen. */
const FALL = { time: 0.3, height: 150 };
/** Intros shorter than this skip the name card. */
const CARD_TIME = 1;
const BLAST_EVERY = 0.22;
const CLEAR_RING = 90;

/** Draws a boss fight, and is what the player hits. Knows no particular boss. */
export class BossView implements BossTarget {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly fight: BossFight;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly dim: Phaser.GameObjects.Rectangle;
  /** The lamps of the current phase. */
  readonly lanterns: LanternsView;
  private readonly twin: TwinView | null;
  private readonly allies: AlliesView;
  private readonly bar: BossBar;
  private readonly heart: Phaser.GameObjects.Image;
  private readonly card: Phaser.GameObjects.BitmapText[] = [];
  private readonly end: Phaser.GameObjects.BitmapText;
  private shown: BossFight['state'] = 'intro';
  private landed = false;
  private stolen: AbilityId | null = null;
  private blasts = 0;
  private time = 0;

  constructor(scene: Phaser.Scene, fight: BossFight) {
    this.fight = fight;
    const { def } = fight;
    // The origin puts the hit circle on the chest.
    this.sprite = scene.add.sprite(def.home.x, def.home.y, def.sprite, FRAME.idle).setOrigin(0.5, 0.6);
    this.floor = scene.add.graphics().setDepth(2);
    this.lanterns = new LanternsView(scene);
    this.twin = def.twin ? new TwinView(scene, fight, def.twin.sprite) : null;
    this.allies = new AlliesView(scene, fight);
    const { x: left, y: top, width, height } = def.room;
    this.dim = scene.add.rectangle(left, top, width, height, PALETTE.k, 0.6).setOrigin(0).setDepth(2.2).setVisible(false);
    this.heart = scene.add.image(0, 0, 'heart', 0).setDepth(9).setVisible(false);
    this.bar = new BossBar(scene, def.name, def.phases.slice(1).map((p) => (p.from - (def.end ?? 0)) / (1 - (def.end ?? 0))));
    const x = def.room.x + def.room.width / 2;
    if (fight.introTime > CARD_TIME) {
      this.card.push(text(scene, x, 58, def.name, PALETTE.y, 4), text(scene, x, 78, def.title, PALETTE.W));
    }
    this.end = text(scene, x, 70, 'DEFEATED', PALETTE.y, 4).setVisible(false);
  }

  get resting(): boolean { return this.fight.open; }

  /** The results screen takes the banner's place. */
  hideBanner(): void { this.end.setVisible(false); }

  get x(): number { return this.fight.x; }
  set x(value: number) { this.fight.x = value; }
  get y(): number { return this.fight.y; }
  set y(value: number) { this.fight.y = value; }
  get radius(): number { return this.fight.radius; }
  get vitals(): Vitals { return this.fight.vitals; }

  get bodies(): readonly Point[] { return this.fight.bodies; }

  /** Everything of it that can be hit now. */
  get targets(): Target[] {
    return [this, ...(this.twin ? [this.twin] : []), ...this.lanterns.targets];
  }

  /** Bosses are too heavy to be pushed. */
  take(damage: number): number | void {
    return this.fight.strike(0, damage) ?? undefined;
  }

  /** The fight moves with the field, and drawing happens in `draw`. */
  update(): void {}

  draw(dt: number, combat: Combat): void {
    const { fight, sprite } = this;
    this.time += dt;
    if (fight.state !== this.shown) {
      this.shown = fight.state;
      if (fight.state === 'change' || fight.state === 'defeat') {
        combat.fx.burst(fight.x, fight.y, CLEAR_RING);
        combat.sfx.burst();
      }
    }
    this.steal(combat);
    let y = fight.y;
    if (fight.state === 'intro') {
      const t = clamp(fight.time / (fight.introTime * FALL.time), 0, 1);
      y -= FALL.height * (1 - t * t);
      if (t === 1 && !this.landed) {
        this.landed = true;
        combat.fx.shake(IMPACT.hurtShake);
        combat.sfx.thud();
      }
    }
    for (const line of this.card) line.setVisible(fight.state === 'intro' && this.landed);
    this.end.setVisible(fight.state === 'defeat' || fight.state === 'done');

    const shiver = fight.state === 'change' || fight.state === 'defeat' ? Math.round(Math.sin(this.time * 50)) : 0;
    sprite.setPosition(Math.round(fight.x) + shiver, Math.round(y)).setDepth(10 + fight.y / 1000).setFrame(this.pose(0));
    this.floor.clear().fillStyle(PALETTE.k, 0.45).fillEllipse(Math.round(fight.x), Math.round(fight.y) + 18, 34, 10);
    const dark = !!fight.def.phases[fight.phase]!.dark && fight.state === 'fight';
    this.dim.setVisible(dark);
    if (dark) sprite.setTint(0x5a5478);
    else sprite.clearTint();
    this.lanterns.update(fight.lanterns);
    this.allies.update(dt, combat);
    this.swing(combat);
    this.feed();
    if (fight.state === 'defeat') this.fall(combat);
    if (fight.state === 'done') {
      sprite.setVisible(false);
      this.floor.clear();
    }
    this.twin?.draw(sprite, this.pose(1), fight.y - y, shiver, this.time);

    this.heart.setVisible(!!fight.heart);
    if (fight.heart) this.heart.setPosition(fight.heart.x, fight.heart.y + Math.round(Math.sin(this.time * 5) * 2));
    const fill = fight.state === 'intro' ? clamp(fight.time / fight.introTime, 0, 1) : 1;
    this.bar.update(fill * fight.left);
  }

  /** A pendulum under a boss that keeps time: at one end on every beat, and lit as it gets there. */
  private swing({ field }: Combat): void {
    const { fight } = this;
    const { bpm } = fight.def.phases[fight.phase]!;
    if (!bpm || fight.state !== 'fight' || !field.runner || field.runner.waiting) return;
    const beat = (field.runner.clock * bpm) / 60;
    const angle = Math.PI / 2 + Math.cos(Math.PI * beat) * 0.8;
    const x = fight.x + Math.cos(angle) * 30;
    const y = fight.y + Math.sin(angle) * 30;
    const lit = beat - Math.floor(beat) < 0.2;
    this.floor.lineStyle(1, PALETTE.y, 0.7).lineBetween(fight.x, fight.y, x, y);
    this.floor.fillStyle(lit ? PALETTE.W : PALETTE.y).fillCircle(x, y, lit ? 5 : 3);
  }

  /** The Focus a feeding boss has taken from hits: a ring that closes, in the player's own color. */
  private feed(): void {
    const { fight } = this;
    if (!fight.def.phases[fight.phase]!.feeds || fight.state !== 'fight') return;
    const { charge } = fight.hunger;
    this.floor.lineStyle(1, PALETTE.d).strokeCircle(fight.x, fight.y, 24);
    if (charge <= 0) return;
    const from = -Math.PI / 2;
    this.floor.lineStyle(3, charge < 1 ? PALETTE.c : PALETTE.W)
      .beginPath().arc(fight.x, fight.y, 24, from, from + charge * Math.PI * 2).strokePath();
  }

  /** Shows what a thieving boss took, and locks it. */
  private steal({ abilities, fx, sfx, player }: Combat): void {
    const { stolen } = this.fight;
    if (stolen === this.stolen) return;
    this.stolen = abilities.locked = stolen;
    if (!stolen) return;
    const { name } = ABILITIES.find((a) => a.id === stolen)!;
    fx.fly(name, player, this.fight);
    fx.float(this.fight.x, this.fight.y - 34, `TAKES ${name}`, PALETTE.m, 1.6);
    sfx.whoosh(false);
  }

  private pose(body: number): number {
    const { fight } = this;
    if (fight.state === 'change' || fight.state === 'defeat' || fight.vitals.stunned) return FRAME.stagger;
    if (fight.open) return FRAME.rest;
    return fight.acting(body) ? FRAME.attack : FRAME.idle;
  }

  /** Comes apart in a row of small blasts. */
  private fall({ fx, sfx }: Combat): void {
    const { fight, sprite } = this;
    while (fight.time > this.blasts * BLAST_EVERY && fight.time < BOSS.defeat - 0.4) {
      const angle = this.blasts++ * 2.4;
      fx.spark(fight.x + Math.cos(angle) * 14, fight.y + Math.sin(angle) * 16, 8);
      fx.shake(IMPACT.bigShake);
      sfx.thud();
    }
    sprite.setAlpha(clamp((BOSS.defeat - fight.time) / 0.8, 0, 1));
  }
}
