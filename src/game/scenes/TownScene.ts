import * as Phaser from 'phaser';
import { levelFor } from '../../core/economy';
import type { Point } from '../../core/geometry';
import { buildings, clampStage, mawStage, spotAt, walk, type Spot } from '../../core/town';
import { PALETTE } from '../../data/palette';
import { TOWN } from '../../data/town';
import { MenuInput } from '../../ui/input';
import { closedView, keepView, mapView, merchantView, yardView, type MenuContext } from '../../ui/menus';
import { Panel } from '../../ui/Panel';
import { openSaveDialog } from '../../ui/save-dialog';
import { FONT } from '../assets';
import { session } from '../session';
import { TownView } from '../TownView';
import type { BossParams } from './BossScene';
import type { RunParams } from './RunScene';

/** The town between runs: walk up to a place and open its panel. */
export class TownScene extends Phaser.Scene {
  private stage = 1;
  private at: Point = TOWN.spawn;
  private view!: TownView;
  private panel!: Panel;
  private menu!: MenuInput;
  private context!: MenuContext;
  private player!: Phaser.GameObjects.Sprite;
  private prompt!: Phaser.GameObjects.BitmapText;
  private purse!: Phaser.GameObjects.BitmapText;
  private keys!: Phaser.Input.Keyboard.Key[][];
  private closeDialog: (() => void) | null = null;

  constructor() {
    super('town');
  }

  /** `stage` is for the debug hook: it shows the Maw at that size whatever the save says. */
  create(params: { stage?: number }): void {
    this.registry.set('practice', false);
    this.stage = params.stage ? clampStage(params.stage) : mawStage(session.save);
    this.at = { ...TOWN.spawn };
    this.closeDialog = null;
    this.view = new TownView(this, this.stage);
    this.player = this.add.sprite(this.at.x, this.at.y, 'player', 0).setOrigin(0.5, 0.75).setDepth(10);
    this.add.bitmapText(8, 8, FONT, `MAW STAGE ${this.stage}/7`).setTint(PALETTE.d);
    this.purse = this.add.bitmapText(472, 8, FONT, '').setOrigin(1, 0);
    this.prompt = this.add.bitmapText(240, 260, FONT, '').setOrigin(0.5, 0).setTint(PALETTE.y).setDepth(20);
    if (import.meta.env.DEV) {
      this.add.bitmapText(8, 18, FONT, 'TEST: 1-7 MAW  O GATES  G GOLD').setTint(PALETTE.d);
    }
    this.panel = new Panel(this);
    this.context = {
      panel: this.panel,
      startRun: () => this.scene.start('run', {}),
      startAtCheckpoint: () => this.scene.start('run', { checkpoint: true } satisfies RunParams),
      startAtBoss: (id) => this.scene.start('boss', { id } satisfies BossParams),
      exportSave: () => this.dialog('Your save. Copy this text and keep it somewhere safe.', session.export()),
      importSave: () => this.dialog('Paste a save. It replaces the one you have now.'),
      reload: () => this.scene.restart({}),
    };
    this.menu = new MenuInput(this, {
      up: () => { if (!this.closeDialog) this.panel.move(-1); },
      down: () => { if (!this.closeDialog) this.panel.move(1); },
      confirm: () => {
        if (this.closeDialog) return;
        if (this.panel.isOpen) this.panel.confirm();
        else this.enter(spotAt(this.at, this.stage));
      },
      back: () => {
        if (this.closeDialog) this.closeDialog();
        else this.panel.back();
      },
    });
    const keyboard = this.input.keyboard!;
    this.keys = [['A', 'LEFT'], ['D', 'RIGHT'], ['W', 'UP'], ['S', 'DOWN']]
      .map((names) => names.map((name) => keyboard.addKey(name)));
    this.step(0);
  }

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.menu.poll(dt);
    this.step(dt);
  }

  private step(dt: number): void {
    const [left, right, up, down] = this.keys.map((pair) => Number(pair.some((k) => k.isDown)));
    const x = this.panel.isOpen ? 0 : right! - left! + this.menu.pad.x;
    const y = this.panel.isOpen ? 0 : down! - up! + this.menu.pad.y;
    this.at = walk(this.at, x, y, dt, this.stage);
    this.pose(x, y);
    this.view.update(dt);
    const { save } = session;
    this.purse.setText(`GOLD ${save.gold}  MAT ${save.materials}  LEVEL ${levelFor(save.xp)}`);
    const spot = this.panel.isOpen ? null : spotAt(this.at, this.stage);
    this.prompt.setText(spot ? `E: ${this.nameOf(spot)}` : '');
  }

  private pose(x: number, y: number): void {
    this.player.setPosition(Math.round(this.at.x), Math.round(this.at.y));
    const side = Math.abs(x) > Math.abs(y);
    if (x || y) {
      this.player.setFlipX(side && x < 0).play(`walk-${side ? 'side' : y < 0 ? 'up' : 'down'}`, true);
    } else if (this.player.anims.isPlaying) {
      const key = this.player.anims.getName();
      this.player.stop().setFrame(key === 'walk-up' ? 3 : key === 'walk-side' ? 6 : 0);
    }
  }

  private nameOf(spot: Spot): string {
    if (spot === 'maw') return 'THE MAW';
    const b = buildings(this.stage).find((p) => p.id === spot)!;
    return b.open ? b.name : `${b.name} (CLOSED)`;
  }

  private enter(spot: Spot | null): void {
    if (!spot) return;
    if (spot === 'maw') this.panel.open(mapView(this.context));
    else if (spot === 'keep') this.panel.open(keepView(this.context));
    else if (spot === 'yard') this.panel.open(yardView(this.context));
    else if (spot === 'merchant') this.panel.open(merchantView(this.context));
    else {
      const place = buildings(this.stage).find((p) => p.id === spot)!;
      this.panel.open(closedView(this.panel, place.name, place.opensAfter ?? 1));
    }
  }

  private dialog(title: string, text?: string): void {
    this.closeDialog = openSaveDialog(this, {
      title,
      text,
      load: text === undefined ? (pasted) => {
        session.import(pasted);
        this.time.delayedCall(0, () => this.scene.restart({}));
      } : undefined,
      onClose: () => { this.closeDialog = null; },
    });
  }

  /** Debug only: advances walking, with the keys held right now. */
  debugStep(seconds: number): void {
    for (let left = seconds; left > 0; left -= 1 / 60) this.step(1 / 60);
  }

  /** Debug only: picks a panel row. */
  debugChoose(index: number): void {
    this.panel.confirm(index);
  }

  debugState() {
    const r = Math.round;
    return {
      stage: this.stage, x: r(this.at.x), y: r(this.at.y), at: spotAt(this.at, this.stage),
      gold: session.save.gold, panel: this.panel.debugState(), dialog: this.closeDialog !== null,
    };
  }
}
