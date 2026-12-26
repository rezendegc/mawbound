import { BACKUP_LABEL, BACKUP_REMINDER, backupSave } from '../backup';
import { BossFight } from '../../core/bosses/fight';
import { settings } from '../settings';
import { clampDepth, deepen, deepStats } from '../../core/depth';
import { advanceRush, creditPostgame, newRush, type Rush } from '../../core/rush';
import { VAEL_PROLOGUE } from '../../data/bosses/vael';
import { applyRun, outfit } from '../../core/economy';
import { endingDue } from '../../core/ending';
import { standing } from '../../core/helpers';
import { beatBoss, descend, die, drinkFocus, gateRun, type RunState } from '../../core/run';
import { bossStats } from '../../core/stats';
import { firstTime } from '../../core/story';
import { loadoutOf } from '../../core/unlocks';
import { ABILITIES } from '../../data/abilities';
import { BOSS, BOSSES, findBoss } from '../../data/bosses';
import { FOCUS } from '../../data/combat';
import { PLAYER } from '../../data/player';
import type { SceneId } from '../../data/story';
import { WEAPONS } from '../../data/weapons';
import { Dialogue } from '../../ui/Dialogue';
import { BossView } from '../BossView';
import { Combat, type Target } from '../Combat';
import { RunOverlay } from '../RunOverlay';
import { session } from '../session';
import { keyWords } from '../touch/words';
import { StepScene } from './StepScene';

export interface BossParams {
  id?: number;
  seed?: number;
  /** The run that got here. Without one, the fight starts at the boss gate. */
  run?: RunState;
  /** Index in `WEAPONS`. */
  weapon?: number;
  /** Short intro. */
  retry?: boolean;
  /** From the practice menu: base player, and nothing is saved. */
  practice?: boolean;
  /** Practice: start at this phase, from 0. */
  phase?: number;
  /** Depth tier, if there is no run to carry it. */
  depth?: number;
  /** One fight of the boss rush. */
  rush?: Rush;
  /** The prologue again, with the player's own kit. */
  rematch?: boolean;
}

/** Any boss: the fight, then results with an instant retry. */
export class BossScene extends StepScene {
  private params: BossParams = {};
  private run!: RunState;
  private fight!: BossFight;
  private view!: BossView;
  private overlay!: RunOverlay;
  private dialogue: Dialogue | null = null;
  /** What the results screen's buttons do. */
  private actions: (() => void)[] = [];
  private closeBackup: (() => void) | null = null;
  /** Seconds of fighting, for the rush. */
  private seconds = 0;
  /** Won for the first time: the ending follows, not the results. */
  private leaving = false;
  private readonly targets: Target[] = [];

  constructor() {
    super('boss');
  }

  create(params: BossParams): void {
    this.params = params;
    this.manual = this.leaving = false;
    this.dialogue = null;
    this.targets.length = 0;
    this.actions = [];
    this.seconds = 0;
    const depth = clampDepth(params.run?.depth ?? params.depth ?? 0);
    const def = deepen(params.rematch ? VAEL_PROLOGUE
      : params.rush ? BOSSES[params.rush.index]! : findBoss(params.id ?? 1) ?? BOSSES[0]!, depth);
    const seed = params.seed ?? params.run?.seed ?? Date.now() >>> 0;
    const stats = params.practice ? undefined : deepStats(bossStats(session.save), depth);
    const hearts = (stats?.player.hearts ?? PLAYER.hearts) + settings.current.extraHearts;
    this.run = params.run ?? descend(gateRun(seed, hearts, def.id, stats?.goldGain), depth);
    if (!params.run && !params.practice && !this.postgame) outfit(session.save, this.run);
    if (!params.practice && !this.postgame && !session.save.reached.includes(def.id)) {
      session.save.reached.push(def.id);
      session.store();
    }

    this.combat = new Combat(this, {
      room: def.room, start: def.playerStart, targets: this.targets, seed, hint: depth ? `DEPTH ${depth}` : '', stats, colors: def.colors,
      loadout: params.practice ? undefined : loadoutOf(session.save),
      boss: (field) => {
        this.fight = new BossFight(def, field, {
          seed, phase: params.phase, intro: params.retry ? BOSS.retryIntro : BOSS.intro,
          allies: params.practice || params.rematch ? [] : standing(session.save),
        });
        this.view = new BossView(this, this.fight);
        return this.view;
      },
      retryDelay: BOSS.deathDelay, onDeath: () => this.lose(), music: { map: def.id, boss: true },
      onHearts: (max) => { this.run.maxHearts = max; },
    });
    this.combat.player.hearts = Math.min(params.rush?.hearts ?? this.run.hearts, hearts);
    if (params.weapon !== undefined) this.combat.player.equip(WEAPONS[params.weapon]!);
    this.combat.focus.value = Math.min(FOCUS.max, this.combat.focus.value + drinkFocus(this.run));
    this.overlay = new RunOverlay(this, (i) => this.choose(i));
    this.bindTalk();
    if (def.talk && !params.practice && !this.postgame && firstTime(session.save, def.talk.before)) {
      session.store();
      this.say(def.talk.before, () => {});
    }
    this.tick(0);
  }

  private bindTalk(): void {
    const press = () => this.dialogue?.press();
    const keyboard = this.input.keyboard!;
    for (const key of ['E', 'SPACE', 'ENTER']) keyboard.on(`keydown-${key}`, press);
    keyboard.on('keydown-ESC', () => {
      if (this.dialogue) this.dialogue.skip();
      else if (import.meta.env.DEV && this.registry.get('practice')) this.scene.start('practice');
    });
    this.input.on('pointerdown', press);
    this.input.gamepad?.on('down', (_: unknown, button: { index: number }) => {
      if (button.index === 0) press();
      if (button.index === 1) this.dialogue?.skip();
    });
  }

  private say(id: SceneId, then: () => void): void {
    this.dialogue = new Dialogue(this, id, () => {
      this.dialogue = null;
      then();
    });
  }

  protected tick(realDt: number): void {
    if (this.overlay.open) {
      this.overlay.tick(realDt);
      return;
    }
    if (this.dialogue || this.leaving) {
      this.combat.idle(realDt);
      this.dialogue?.update(realDt);
      return;
    }
    // Before Combat, so the player can only hit a boss that can be hurt.
    this.targets.length = 0;
    if (this.fight.hittable) this.targets.push(...this.view.targets);
    const dt = this.combat.tick(realDt);
    if (this.fight.state === 'fight') this.seconds += dt;
    if (this.overlay.open) return;
    this.fight.update(dt, this.combat.player);
    this.view.draw(dt, this.combat);
    if (this.fight.state === 'done') this.win();
  }

  /** The rush and the rematch pay no gold and record no run. */
  private get postgame(): boolean {
    return !!(this.params.rush || this.params.rematch);
  }

  private win(): void {
    if (!this.params.practice && this.fight.flawless === this.fight.def.phases.length) session.save.feats.perfect++;
    if (this.postgame) {
      this.finishPostgame(true);
      return;
    }
    this.run.flawless = this.fight.flawless;
    beatBoss(this.run, this.combat.player.hearts);
    const gifts = this.record();
    const { talk } = this.fight.def;
    if (talk && !this.params.practice && endingDue(session.save)) {
      this.leaving = true;
      this.combat.stopFight();
      this.say(talk.after, () => {
        this.actions = [() => this.scene.start('ending', {}), () => this.backUp()];
        this.view.hideBanner();
        this.overlay.show('VICTORY', [], ['CONTINUE', BACKUP_LABEL], BACKUP_REMINDER);
      });
      return;
    }
    this.view.hideBanner();
    this.actions = [() => this.leave(), () => this.again(), () => this.backUp()];
    const kept = !this.params.practice;
    this.overlay.results(this.run, [this.leaveLabel, 'FIGHT AGAIN', ...(kept ? [BACKUP_LABEL] : [])], !kept ? [] : [
      `BOXES TO OPEN IN TOWN: ${session.save.boxes.length}`,
      ...(gifts.length ? [`IT GIVES BACK: ${gifts.join(', ')}`] : []),
      ...ABILITIES.filter((a) => gifts.includes(a.name)).map((a) => `${a.name}: ${keyWords(session.save.upgrades.hold ? a.text.replace('{attack}', '{heavy}') : a.text)}`),
    ], kept ? BACKUP_REMINDER : '');
  }

  private lose(): void {
    if (this.postgame) {
      this.finishPostgame(false);
      return;
    }
    const { health, max } = this.fight.vitals;
    this.run.flawless = this.fight.flawless;
    die(this.run, 1 - health / max);
    this.record();
    this.actions = [() => this.again(), () => this.leave()];
    this.overlay.results(this.run, ['RETRY BOSS', this.leaveLabel]);
  }

  private finishPostgame(won: boolean): void {
    const { rush, rematch } = this.params;
    this.view.hideBanner();
    creditPostgame(session.save, this.fight.flawless, won && !!rematch);
    const next = rush && won
      ? advanceRush(session.save, rush, this.combat.player.hearts, this.combat.player.maxHearts, this.seconds) : null;
    session.store();
    const lines = [`STYLE TOKENS: ${session.save.style}`];
    if (next) {
      this.actions = [() => this.scene.restart({ rush: next } satisfies BossParams), () => this.leave()];
      this.actions.push(() => this.backUp());
      this.overlay.show(`BOSS ${next.index} OF ${BOSSES.length} DOWN`, lines, ['NEXT BOSS', 'GIVE UP', BACKUP_LABEL], BACKUP_REMINDER);
      return;
    }
    this.actions = [() => this.again(), () => this.leave()];
    if (rush && won) lines.unshift(`BEST TIME: ${session.save.feats.rushBest} S`);
    if (won) this.actions.push(() => this.backUp());
    this.overlay.show(won ? (rush ? 'BOSS RUSH COMPLETE' : 'REMATCH WON') : 'DEFEAT', lines,
      [rush ? 'RUSH AGAIN' : 'FIGHT AGAIN', 'BACK TO TOWN', ...(won ? [BACKUP_LABEL] : [])], won ? BACKUP_REMINDER : '');
  }

  /** Where the results screen leads besides another fight. */
  private get leaveLabel(): string {
    return this.params.practice ? 'PRACTICE MENU' : 'BACK TO TOWN';
  }

  /** Returns what the boss gave. */
  private record(): string[] {
    if (this.params.practice) return [];
    const gifts = applyRun(session.save, this.run);
    session.store();
    return gifts;
  }

  private choose(index: number): void {
    if (!this.closeBackup) this.actions[index]?.();
  }

  private backUp(): void {
    this.closeBackup = backupSave(this, () => { this.closeBackup = null; });
  }

  private leave(): void {
    this.scene.start(this.params.practice ? 'practice' : 'town', {});
  }

  /** The same fight from the start; a rush starts over at its first boss. */
  private again(): void {
    const { id, phase, seed, practice, rematch, rush } = this.params;
    const weapon = WEAPONS.indexOf(this.combat.player.weapon);
    this.scene.restart({
      id, phase, seed, practice, rematch, weapon, retry: true, depth: this.run.depth,
      rush: rush && newRush(this.combat.player.maxHearts),
    } satisfies BossParams);
  }

  /** Debug only: ends the current phase, or the talking. */
  debugClear(): void {
    if (this.dialogue) this.dialogue.skip();
    else this.fight.skip();
  }

  /** Debug only: picks a button, without waiting. */
  debugChoose(index: number): void {
    if (!this.overlay.open) return;
    this.overlay.tick(1);
    this.overlay.pick(index);
  }

  override debugState() {
    const r = Math.round;
    const { fight, run } = this;
    return {
      ...this.combat.debugState(),
      boss: { id: fight.def.id, x: r(fight.x), y: r(fight.y), hp: r(fight.vitals.health), max: fight.vitals.max },
      state: fight.state, phase: fight.phase, open: fight.open, heart: fight.heart,
      dialogue: this.dialogue !== null, results: this.overlay.open, won: run.won, gold: run.gold,
    };
  }
}
