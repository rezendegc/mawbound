import type * as Phaser from 'phaser';
import { Encounter } from '../../core/enemies/encounter';
import { clearArena, die, newRun, takeDoor, type RunState } from '../../core/run';
import { applyRun } from '../../core/economy';
import { finalStats } from '../../core/stats';
import { planArena } from '../../core/waves';
import { LAYOUTS, MEADOW_ROOM, SPAWNS } from '../../data/meadow';
import { PALETTE } from '../../data/palette';
import { WEAPONS } from '../../data/weapons';
import { ARENAS } from '../../data/run';
import { FONT } from '../assets';
import { Combat, type Target } from '../Combat';
import { EnemyView } from '../EnemyView';
import { RunOverlay } from '../RunOverlay';
import { session } from '../session';
import type { BossParams } from './BossScene';
import { StepScene } from './StepScene';

const HINT = 'WASD MOVE - CLICK ATTACK - SPACE DASH - Q BURST - E SWAP WEAPON';
const RETRY_DELAY = 1;

/** A run through map 1: five arenas, a door after each, then the boss, which has its own scene. */
export class RunScene extends StepScene {
  private run!: RunState;
  private encounter!: Encounter;
  private enemies!: EnemyView;
  private overlay!: RunOverlay;
  private rocks!: Phaser.GameObjects.Graphics;
  private status!: Phaser.GameObjects.BitmapText;
  private readonly targets: Target[] = [];

  constructor() {
    super('run');
  }

  create(params: { seed?: number }): void {
    this.manual = false;
    this.targets.length = 0;
    const seed = params.seed ?? Date.now() >>> 0;
    const stats = finalStats(session.save);
    this.run = newRun(seed, stats.player.hearts, 1, session.save.runs === 0, stats.goldGain);
    this.combat = new Combat(this, {
      room: MEADOW_ROOM, start: LAYOUTS[0]!.start, targets: this.targets, seed, hint: HINT, stats,
      retryDelay: RETRY_DELAY, onDeath: () => this.lose(),
    });
    this.enemies = new EnemyView(this);
    this.rocks = this.add.graphics().setDepth(2);
    this.status = this.add.bitmapText(472, 10, FONT, '').setOrigin(1, 0).setDepth(95).setScrollFactor(0);
    this.overlay = new RunOverlay(this, (i) => this.choose(i));
    if (import.meta.env.DEV && this.registry.get('practice')) this.input.keyboard!.on('keydown-ESC', () => this.scene.start('practice'));
    this.enterArena();
    this.tick(0);
  }

  protected tick(realDt: number): void {
    if (this.overlay.open) {
      this.overlay.tick(realDt);
      return;
    }
    this.combat.tick(realDt);
    this.enemies.update(this.encounter.enemies, this.targets);
    this.showStatus();
    if (this.encounter.done && !this.combat.player.dead) this.win();
  }

  private enterArena(): void {
    const plan = planArena(this.run.seed, this.run.arena);
    const layout = LAYOUTS[plan.layout]!;
    this.combat.enterArena(layout.start, layout.rocks, this.run.hearts);
    this.encounter = new Encounter(plan.waves, {
      seed: plan.seed, bounds: MEADOW_ROOM, blocks: layout.rocks, spawns: SPAWNS,
    });
    this.combat.field.actor = this.encounter;
    this.rocks.clear();
    for (const r of layout.rocks) {
      this.rocks.fillStyle(PALETTE.w).fillRect(r.x, r.y, r.width, r.height);
      this.rocks.lineStyle(1, PALETTE.k).strokeRect(r.x + 0.5, r.y + 0.5, r.width - 1, r.height - 1);
    }
    this.enemies.update(this.encounter.enemies, this.targets);
    this.showStatus();
  }

  private win(): void {
    clearArena(this.run, this.combat.player.hearts);
    this.combat.field.bullets.clear();
    this.combat.field.areas.length = 0;
    this.overlay.doors(this.run);
  }

  private lose(): void {
    die(this.run);
    this.finish();
  }

  private finish(): void {
    applyRun(session.save, this.run);
    session.store();
    const boss = session.save.reached.includes(this.run.map) ? ['START AT BOSS'] : [];
    this.overlay.results(this.run, ['BACK TO TOWN', 'NEW RUN', ...boss]);
  }

  private choose(index: number): void {
    if (this.run.stage === 'over') {
      if (index === 0) this.scene.start('town', {});
      else if (index === 1) this.scene.restart({});
      else this.scene.start('boss', { id: this.run.map } satisfies BossParams);
      return;
    }
    takeDoor(this.run, index);
    this.overlay.close();
    if (this.run.stage === 'boss') {
      const weapon = WEAPONS.indexOf(this.combat.player.weapon);
      this.scene.start('boss', { id: this.run.map, run: this.run, weapon } satisfies BossParams);
    } else {
      this.enterArena();
    }
  }

  private showStatus(): void {
    const { run, encounter } = this;
    this.status.setText(
      `ARENA ${run.arena + 1}/${ARENAS.length}  WAVE ${encounter.wave}/${encounter.waves.length}`
      + `  GOLD ${run.gold}  MAT ${run.materials}`,
    );
  }

  /** Debug only: ends the current arena. */
  debugClear(): void {
    if (this.overlay.open) return;
    this.encounter.killAll();
    this.tick(0);
  }

  /** Debug only: picks a door or the button, without waiting. */
  debugChoose(index: number): void {
    if (!this.overlay.open) return;
    this.overlay.tick(1);
    this.overlay.pick(index);
  }

  override debugState() {
    const r = Math.round;
    const { run, encounter } = this;
    return {
      ...this.combat.debugState(),
      stage: run.stage, seed: run.seed, arena: run.arena, cleared: run.cleared, gold: run.gold,
      materials: run.materials, doors: run.doors, won: run.won,
      wave: `${encounter.wave}/${encounter.waves.length}`,
      enemies: encounter.enemies.map((e) => ({ id: e.id, x: r(e.x), y: r(e.y), hp: r(e.health), up: e.targetable })),
    };
  }
}
