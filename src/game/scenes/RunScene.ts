import type * as Phaser from 'phaser';
import { Encounter } from '../../core/enemies/encounter';
import { deepStats, healthFactor, clampDepth } from '../../core/depth';
import { checkpointRun, clearArena, descend, die, drinkFocus, newRun, takeDoor, type RunState } from '../../core/run';
import { applyRun, outfit, reachCheckpoint } from '../../core/economy';
import { finalStats } from '../../core/stats';
import { loadoutOf } from '../../core/unlocks';
import { planArena } from '../../core/waves';
import { runMap, type RunMapDef } from '../../data/maps';
import { FOCUS } from '../../data/combat';
import { PALETTE } from '../../data/palette';
import { WEAPONS } from '../../data/weapons';
import { ARENA_COUNT } from '../../data/run';
import { ArenaHost } from '../ArenaHost';
import { FONT } from '../assets';
import { Combat, type Target } from '../Combat';
import { EnemyView } from '../EnemyView';
import { RunOverlay } from '../RunOverlay';
import { session } from '../session';
import { settings } from '../settings';
import type { BossParams } from './BossScene';
import { StepScene } from './StepScene';

const HINT = '{move} MOVE - {attack} ATTACK - {dash} DASH - {burst} BURST';
const TEST_HINT = '   TEST: N WAVE  M ARENA';
const RETRY_DELAY = 1;

export interface RunParams {
  seed?: number;
  /** 1 if absent. */
  map?: number;
  /** Start at the map's checkpoint, if it has one. */
  checkpoint?: boolean;
  /** Depth tier of a beaten map; 0 or absent is the story. */
  depth?: number;
}

/** A run through a map: five arenas, a door after each, then the boss, which has its own scene. */
export class RunScene extends StepScene {
  private run!: RunState;
  private map!: RunMapDef;
  private host!: ArenaHost;
  private encounter!: Encounter;
  private enemies!: EnemyView;
  private overlay!: RunOverlay;
  private rocks!: Phaser.GameObjects.Graphics;
  /** What the results screen offers. */
  private options: { label: string; act: () => void }[] = [];
  private status!: Phaser.GameObjects.BitmapText;
  private readonly targets: Target[] = [];

  constructor() {
    super('run');
  }

  create(params: RunParams): void {
    this.manual = false;
    this.targets.length = 0;
    const seed = params.seed ?? Date.now() >>> 0;
    const depth = clampDepth(params.depth ?? 0);
    const stats = deepStats(finalStats(session.save), depth);
    const map = this.map = runMap(params.map ?? 1);
    const hearts = stats.player.hearts + settings.current.extraHearts;
    const from = params.checkpoint && !depth ? session.save.checkpoints[map.id] : undefined;
    this.run = from
      ? checkpointRun(seed, hearts, from, map.id, stats.goldGain)
      : newRun(seed, hearts, map.id, session.save.runs === 0, stats.goldGain);
    descend(this.run, depth);
    outfit(session.save, this.run);
    const loadout = loadoutOf(session.save);
    const hint = (depth ? `DEPTH ${depth} - ` : '') + HINT + (loadout.weapons.length > 1 ? ' - {swap} SWAP WEAPON' : '') + (import.meta.env.DEV ? TEST_HINT : '');
    this.combat = new Combat(this, {
      room: map.room, start: map.layouts[0]!.start, targets: this.targets, seed, hint, stats, loadout, colors: map.colors,
      boss: () => (this.host = new ArenaHost(this, map)), asker: () => this.encounter,
      retryDelay: RETRY_DELAY, onDeath: () => this.lose(), music: { map: map.id, boss: false },
      onHearts: (max) => {
        this.run.maxHearts = max;
        this.run.hearts = Math.min(this.run.hearts, max);
      },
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
    this.host.follow(this.encounter.asking, !!this.combat.pieces?.running);
    this.combat.tick(realDt);
    this.enemies.update(this.encounter.enemies, this.targets);
    this.showStatus();
    if (this.encounter.done && !this.combat.pieces?.running && !this.combat.player.dead) this.win();
  }

  private enterArena(): void {
    const plan = planArena(this.run.seed, this.run.arena, this.map.id);
    const layout = this.map.layouts[plan.layout]!;
    const setpiece = this.map.arenas[this.run.arena]!.setpiece;
    this.combat.enterArena(layout.start, layout.rocks, this.run.hearts);
    this.encounter = new Encounter(plan.waves, {
      seed: plan.seed, bounds: this.map.room, blocks: layout.rocks, spawns: this.map.spawns, opening: setpiece?.step, health: healthFactor(this.run.depth),
    });
    this.combat.field.actor = this.encounter;
    this.combat.focus.value = Math.min(FOCUS.max, this.combat.focus.value + drinkFocus(this.run));
    this.rocks.clear();
    for (const r of layout.rocks) {
      this.rocks.fillStyle(this.map.colors.rock).fillRect(r.x, r.y, r.width, r.height);
      this.rocks.lineStyle(1, PALETTE.k).strokeRect(r.x + 0.5, r.y + 0.5, r.width - 1, r.height - 1);
    }
    this.enemies.update(this.encounter.enemies, this.targets);
    this.showStatus();
  }

  private win(): void {
    clearArena(this.run, this.combat.player.hearts);
    this.combat.field.bullets.clear();
    this.combat.field.areas.length = 0;
    const checkpoint = reachCheckpoint(session.save, this.run);
    // Kept at once, so it survives closing the page mid-run.
    if (checkpoint) session.store();
    this.overlay.doors(this.run, checkpoint);
  }

  private lose(): void {
    die(this.run);
    this.finish();
  }

  private finish(): void {
    applyRun(session.save, this.run);
    session.store();
    const { map, depth } = this.run;
    const from = depth ? undefined : session.save.checkpoints[map];
    this.options = [
      ...(from ? [{ label: `RETRY FROM ARENA ${from + 1}`, act: () => { this.scene.restart({ map, checkpoint: true } satisfies RunParams); } }] : []),
      { label: 'BACK TO TOWN', act: () => { this.scene.start('town', {}); } },
      { label: 'NEW RUN', act: () => { this.scene.restart({ map, depth } satisfies RunParams); } },
      ...(session.save.reached.includes(map)
        ? [{ label: 'START AT BOSS', act: () => { this.scene.start('boss', { id: map, depth } satisfies BossParams); } }] : []),
    ];
    this.overlay.results(this.run, this.options.map((o) => o.label));
  }

  private choose(index: number): void {
    if (this.run.stage === 'over') {
      this.options[index]?.act();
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
      `ARENA ${run.arena + 1}/${ARENA_COUNT}  WAVE ${encounter.wave}/${encounter.waves.length}`
      + `  GOLD ${run.gold}  MAT ${run.materials}`,
    );
  }

  /** Test key: ends the current wave. */
  debugWave(): void {
    if (!this.overlay.open) this.encounter.killWave();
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
