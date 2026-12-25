import type * as Phaser from 'phaser';
import { BossFight } from '../../core/bosses/fight';
import { Hints } from '../../core/hints';
import { settings } from '../settings';
import { championLoadout, championStats, finishPrologue } from '../../core/story';
import { BOSS } from '../../data/bosses';
import { VAEL_PROLOGUE } from '../../data/bosses/vael';
import { FOCUS } from '../../data/combat';
import { PALETTE } from '../../data/palette';
import { PROLOGUE } from '../../data/prologue';
import type { SceneId } from '../../data/story';
import { Dialogue } from '../../ui/Dialogue';
import { FONT } from '../assets';
import { BossView } from '../BossView';
import { Combat, type Target } from '../Combat';
import { session } from '../session';
import { TearAway } from '../TearAway';
import { keyWords } from '../touch/words';
import { touchMode } from '../touch/mode';
import { StepScene } from './StepScene';
import type { TownParams } from './TownScene';

export interface PrologueParams {
  seed?: number;
  /** From the practice menu: nothing is saved. */
  practice?: boolean;
  /** Practice: only this phase, from 0, and no story. */
  phase?: number;
}

/** The champion against Vael. Win or lose, everything is torn away and the Maw opens. */
export class PrologueScene extends StepScene {
  private params: PrologueParams = {};
  private stage: 'talk' | 'fight' | 'tear' | 'maw' = 'talk';
  private fight!: BossFight;
  private view!: BossView;
  private tearing!: TearAway;
  private maw!: Phaser.GameObjects.Graphics;
  private hintText!: Phaser.GameObjects.BitmapText;
  private hints = new Hints();
  private dialogue: Dialogue | null = null;
  private won = false;
  private time0 = 0;
  private readonly targets: Target[] = [];

  constructor() {
    super('prologue');
  }

  create(params: PrologueParams): void {
    this.params = params;
    this.manual = this.won = false;
    this.targets.length = 0;
    this.hints = new Hints();
    this.dialogue = null;
    const seed = params.seed ?? Date.now() >>> 0;
    const def = VAEL_PROLOGUE;
    this.combat = new Combat(this, {
      room: def.room, start: def.playerStart, targets: this.targets, seed, hint: '', look: 'dawn',
      stats: championStats(), loadout: championLoadout(),
      boss: (field) => {
        this.fight = new BossFight(def, field, { seed, phase: params.phase, intro: BOSS.intro });
        this.view = new BossView(this, this.fight);
        return this.view;
      },
      retryDelay: BOSS.deathDelay, onDeath: () => this.end(false), music: { map: def.id, boss: true },
    });
    this.tearing = new TearAway(this, this.combat);
    this.maw = this.add.graphics().setDepth(4);
    this.hintText = this.add.bitmapText(240, 236, FONT, '').setOrigin(0.5, 0).setScale(2).setTint(PALETTE.y).setDepth(94);

    const keyboard = this.input.keyboard!;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard.on(`keydown-${key}`, () => this.press());
    keyboard.on('keydown-ESC', () => {
      if (this.dialogue) this.dialogue.skip();
      else if (this.stage === 'tear') this.press();
      else if (params.practice) this.scene.start('practice');
    });
    this.input.on('pointerdown', () => this.press());
    this.input.gamepad?.on('down', (_: unknown, button: { index: number }) => {
      if (button.index === 0) this.press();
      if (button.index === 1) this.dialogue?.skip();
    });
    if (params.phase === undefined) {
      this.stage = 'talk';
      this.say('vaelIntro', () => this.begin());
    } else {
      this.begin();
    }
    this.tick(0);
  }

  private begin(): void {
    this.stage = 'fight';
    this.time0 = 0;
  }

  protected tick(realDt: number): void {
    if (this.stage === 'fight') {
      this.fightOn(realDt);
      return;
    }
    this.combat.idle(realDt);
    if (this.dialogue) {
      this.dialogue.update(realDt);
    } else if (this.stage === 'tear') {
      this.tearing.update(realDt);
      if (this.tearing.done) this.openMaw();
    } else if (this.stage === 'maw') {
      this.fall(realDt);
    }
  }

  private fightOn(realDt: number): void {
    // Before Combat, so the player can only hit a boss that can be hurt.
    this.targets.length = 0;
    if (this.fight.hittable) this.targets.push(this.view);
    const dt = this.combat.tick(realDt);
    if (this.stage !== 'fight') return;
    this.fight.update(dt, this.combat.player);
    this.view.draw(dt, this.combat);
    this.showHint(dt);
    if (this.fight.state === 'done') this.end(true);
  }

  private showHint(dt: number): void {
    const { combat, fight } = this;
    this.time0 += dt;
    const busy = combat.pieces?.running || fight.state === 'defeat';
    const hint = busy ? null : this.hints.update(dt, {
      used: combat.used, time: this.time0, open: fight.open, near: combat.field.nearest,
      focus: (combat.focus.value / FOCUS.max) * 100, hearts: combat.player.hearts, stolen: fight.stolen,
    });
    const pad = combat.controls.usingPad;
    // With hold-to-attack, the heavy strike has its own button.
    const keys = hint && (pad ? hint.pad : hint.keys);
    const template = hint?.id === 'heavy' && settings.current.holdAttack ? keys!.replace('{attack}', '{heavy}') : keys;
    const words = hint && (touchMode && hint.touch ? hint.touch : `${keyWords(template!, pad)}: ${hint.text}`);
    this.hintText.setText(words ?? '');
  }

  /** The fight is over, one way or the other. */
  private end(won: boolean): void {
    if (this.params.phase !== undefined) {
      this.scene.start('practice');
      return;
    }
    this.won = won;
    this.stage = 'tear';
    this.hintText.setText('');
    this.combat.stopFight();
    this.tearing.start({ x: this.fight.x, y: this.fight.y });
    this.say(won ? 'vaelWin' : 'vaelLoss', () => {});
  }

  private say(id: SceneId, then: () => void): void {
    this.dialogue = new Dialogue(this, id, () => {
      this.dialogue = null;
      then();
    });
  }

  private press(): void {
    if (this.dialogue) this.dialogue.press();
    else if (this.stage === 'tear') this.tearing.finish();
  }

  private openMaw(): void {
    this.stage = 'maw';
    this.time0 = 0;
    this.combat.sfx.rumble();
  }

  /** The Maw opens under the player, who falls in. Then the bell. */
  private fall(dt: number): void {
    const { time, radius } = PROLOGUE.maw;
    const before = this.time0;
    this.time0 += dt;
    const t = Math.min(1, this.time0 / time);
    const { x, y } = this.combat.player;
    const r = radius * Math.min(1, t * 2);
    this.maw.clear().fillStyle(PALETTE.k).fillCircle(x, y, r);
    this.maw.lineStyle(2, PALETTE.m).strokeCircle(x, y, r + Math.sin(this.time0 * 20));
    for (let i = 1; i <= 3; i++) this.maw.lineStyle(1, PALETTE.w).strokeCircle(x, y, r * (((i / 3 - this.time0) % 1) + 1) % r);
    const sink = Math.max(0, t * 2 - 1);
    this.combat.view.sprite.setScale(1 - sink).setAngle(sink * 200);
    if (before < time * 0.6 && this.time0 >= time * 0.6) this.combat.sfx.bell();
    if (t < 1) return;
    if (this.params.practice) {
      this.scene.start('practice');
      return;
    }
    const scene = finishPrologue(session.save, this.won);
    session.store();
    this.scene.start('town', { scene } satisfies TownParams);
  }

  /** Debug only: ends the current phase, or the scene that is playing. */
  debugClear(): void {
    if (this.dialogue) this.dialogue.skip();
    else if (this.stage === 'fight') this.fight.skip();
    else if (this.stage === 'tear') this.tearing.finish();
  }

  override debugState() {
    const { fight } = this;
    return {
      ...this.combat.debugState(), stage: this.stage, dialogue: this.dialogue !== null, state: fight.state, phase: fight.phase,
      left: Math.round(fight.left * 100) / 100, stolen: fight.stolen, hint: this.hints.current?.id ?? null, won: this.won,
    };
  }
}
