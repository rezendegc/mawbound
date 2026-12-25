import * as Phaser from 'phaser';
import { levelFor } from '../../core/economy';
import type { Point } from '../../core/geometry';
import { homeScene } from '../../core/ending';
import { buildings, clampStage, mawStage, MAX_STAGE, spotAt, townAt, walk, type Spot } from '../../core/town';
import { PALETTE } from '../../data/palette';
import { TOWN } from '../../data/town';
import { forgeView } from '../../ui/forge-menus';
import { kitView, merchantView } from '../../ui/gear-menus';
import { alchemistView, tavernView } from '../../ui/tavern-menus';
import { MenuInput } from '../../ui/input';
import { closedView, resourceLine, keepView, mapView, yardView, type MenuContext } from '../../ui/menus';
import { Panel } from '../../ui/Panel';
import { openSaveDialog } from '../../ui/save-dialog';
import { optionsView } from '../../ui/options-menus';
import { audioContext } from '../audio';
import { HeldKeys } from '../held-keys';
import { settings } from '../settings';
import { openBox } from '../../core/loot';
import { kingScene, nextTownScene } from '../../core/story';
import type { SceneId } from '../../data/story';
import { Dialogue } from '../../ui/Dialogue';
import { fillBounties, award } from '../../core/rewards';
import { newRush } from '../../core/rush';
import { bossStats } from '../../core/stats';
import { worn } from '../../core/wardrobe';
import { lookOf } from '../../data/cosmetics';
import { Outfit } from '../Outfit';
import { FONT, POSES, walkKey, type PlayerLook } from '../assets';
import { BoxOpening } from '../BoxOpening';
import { session } from '../session';
import { TownView } from '../TownView';
import type { BossParams } from './BossScene';
import type { RunParams } from './RunScene';
import { button } from '../../core/touch';
import { onTouch, touchInput } from '../touch/input';
import { touchMode } from '../touch/mode';
import { showTouch } from '../touch/overlay';
import { keyWords } from '../touch/words';

export interface TownParams {
  /** For the debug hook: shows the Maw at that size whatever the save says. */
  stage?: number;
  /** Said on arrival. */
  scene?: SceneId;
}

/** The town between runs: walk up to a place and open its panel. */
export class TownScene extends Phaser.Scene {
  private stage = 1;
  private at: Point = TOWN.spawn;
  private view!: TownView;
  private outfit!: Outfit;
  private panel!: Panel;
  private menu!: MenuInput;
  private context!: MenuContext;
  private player!: Phaser.GameObjects.Sprite;
  private prompt!: Phaser.GameObjects.BitmapText;
  private kitHint!: Phaser.GameObjects.BitmapText;
  private purse!: Phaser.GameObjects.BitmapText;
  private keys!: HeldKeys;
  private look: PlayerLook = 'player';
  private dialogue: Dialogue | null = null;
  private opening: BoxOpening | null = null;
  private closeDialog: (() => void) | null = null;

  constructor() {
    super('town');
  }

  create(params: TownParams): void {
    this.registry.set('practice', false);
    this.stage = params.stage ? clampStage(params.stage) : mawStage(session.save);
    this.at = { ...TOWN.spawn };
    this.closeDialog = null;
    this.opening = null;
    this.dialogue = null;
    this.look = session.save.firstDawn ? 'dawn' : 'player';
    award(session.save);
    fillBounties(session.save);
    session.store();
    const banner = worn(session.save, 'banner');
    this.view = new TownView(this, townAt(this.stage), banner && lookOf(banner).tint);
    this.outfit = new Outfit(this, session.save.wearing);
    this.player = this.add.sprite(this.at.x, this.at.y, this.look, 0).setOrigin(0.5, 0.75).setDepth(10);
    this.add.sprite(TOWN.king.x, TOWN.king.y, 'king', 0).setOrigin(0.5, 0.75).setDepth(9);
    this.add.bitmapText(8, 8, FONT, this.stage > MAX_STAGE ? 'THE MAW IS CLOSED' : `MAW STAGE ${this.stage}/${MAX_STAGE}`).setTint(PALETTE.d);
    this.purse = this.add.bitmapText(472, 8, FONT, '').setOrigin(1, 0);
    this.kitHint = this.add.bitmapText(472, 18, FONT, '').setOrigin(1, 0);
    this.prompt = this.add.bitmapText(240, 260, FONT, '').setOrigin(0.5, 0).setTint(PALETTE.y).setDepth(20);
    if (import.meta.env.DEV) {
      this.add.bitmapText(8, 18, FONT, 'TEST: 1-7 MAW  O GATES  G GOLD').setTint(PALETTE.d);
    }
    if (!touchMode) this.add.bitmapText(8, 260, FONT, 'ESC: OPTIONS').setTint(PALETTE.d);
    this.panel = new Panel(this);
    this.context = {
      panel: this.panel,
      startRun: (map) => this.scene.start('run', { map } satisfies RunParams),
      startAtCheckpoint: (map) => this.scene.start('run', { map, checkpoint: true } satisfies RunParams),
      startAtBoss: (id) => this.scene.start('boss', { id } satisfies BossParams),
      startDepth: (map, depth, atBoss) => (atBoss
        ? this.scene.start('boss', { id: map, depth } satisfies BossParams)
        : this.scene.start('run', { map, depth } satisfies RunParams)),
      startRush: () => this.scene.start('boss', { rush: newRush(bossStats(session.save).player.hearts + settings.current.extraHearts) } satisfies BossParams),
      startRematch: () => this.scene.start('boss', { rematch: true } satisfies BossParams),
      openBox: () => this.openBox(),
      exportSave: () => this.dialog('Your save. Copy this text and keep it somewhere safe.', session.export()),
      importSave: () => this.dialog('Paste a save. It replaces the one you have now.'),
      reload: () => this.scene.start(homeScene(session.save), {}),
      tellStory: () => this.say(kingScene(session.save)),
    };
    this.menu = new MenuInput(this, {
      up: () => { if (!this.modal) this.panel.move(-1); },
      down: () => { if (!this.modal) this.panel.move(1); },
      confirm: () => {
        if (this.opening) {
          this.opening.press();
          return;
        }
        if (this.dialogue) {
          this.dialogue.press();
          return;
        }
        if (this.closeDialog) return;
        if (this.panel.isOpen) this.panel.confirm();
        else this.enter(spotAt(this.at, this.stage));
      },
      back: () => {
        if (this.opening) this.opening.press();
        else if (this.dialogue) this.dialogue.skip();
        else if (this.closeDialog) this.closeDialog();
        else if (this.panel.isOpen) this.panel.back();
        else this.openOptions();
      },
      left: () => { if (!this.modal) this.panel.adjust(-1); },
      right: () => { if (!this.modal) this.panel.adjust(1); },
    });
    this.keys = new HeldKeys(this, (code) => { if (code === settings.current.bindings.keys.kit) this.openKit(); });
    this.input.gamepad?.on('down', (_: unknown, button: { index: number }) => { if (button.index === 3) this.openKit(); });
    if (touchMode) {
      // A tap that goes on with talk or a box must not also pick the row under it.
      this.panel.blocked = () => this.modal;
      onTouch(this, (id) => {
        if (this.modal || this.panel.isOpen) return;
        if (id === 'use') this.enter(spotAt(this.at, this.stage));
        else if (id === 'kit') this.openKit();
        else if (id === 'options') this.openOptions();
      });
    }
    this.input.on('pointerdown', () => {
      // On touch, the tap that opened a box does not also skip its reveal.
      if (!touchMode || this.opening?.started) this.opening?.press();
      this.dialogue?.press();
    });
    const scene = params.scene ?? (params.stage ? null : nextTownScene(session.save));
    if (scene) this.say(scene);
    // It has now been seen.
    if (scene && !params.scene) session.store();
    this.step(0);
  }

  private say(id: SceneId): void {
    this.dialogue = new Dialogue(this, id, () => { this.dialogue = null; });
  }

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.menu.poll(dt);
    this.opening?.update(dt);
    this.dialogue?.update(dt);
    this.step(dt);
  }

  /** Something covers the panel and takes the input. */
  private get modal(): boolean {
    return this.closeDialog !== null || this.opening !== null || this.dialogue !== null;
  }

  private openKit(): void {
    if (!this.modal && !this.panel.isOpen) this.panel.open(kitView(this.context));
  }

  private openOptions(): void {
    this.panel.open(optionsView({ panel: this.panel, audio: audioContext(this), leave: () => this.panel.close() }));
  }

  private openBox(): void {
    const opened = this.opening ? null : openBox(session.save);
    if (!opened) return;
    // Stored before the show, so closing the page cannot lose or repeat it.
    session.store();
    this.opening = new BoxOpening(this, opened, () => {
      this.opening = null;
      if (this.panel.isOpen) this.panel.refresh();
    });
  }

  private step(dt: number): void {
    const { keys } = settings.current.bindings;
    const held = (action: 'left' | 'right' | 'up' | 'down', arrow: number) =>
      Number(this.keys.has(keys[action]) || this.keys.has(`K${arrow}`));
    const [left, right, up, down] = [held('left', 37), held('right', 39), held('up', 38), held('down', 40)];
    const still = this.panel.isOpen || this.modal;
    const x = still ? 0 : right - left + this.menu.pad.x + touchInput.stick.x;
    const y = still ? 0 : down - up + this.menu.pad.y + touchInput.stick.y;
    this.at = walk(this.at, x, y, dt, this.stage);
    this.pose(x, y);
    this.outfit.draw(this.player.setDepth(10), y < 0 && Math.abs(y) > Math.abs(x));
    this.view.update(dt);
    const { save } = session;
    this.purse.setText(`GOLD ${save.gold}  ${resourceLine(save)}  LEVEL ${levelFor(save.xp)}`);
    const spot = still ? null : spotAt(this.at, this.stage);
    const boxes = save.boxes.length;
    this.kitHint.setText(`${touchMode ? '' : `${keyWords('{kit}')}: `}KIT${boxes ? ` (${boxes} BOX${boxes > 1 ? 'ES' : ''} TO OPEN)` : ''}`).setTint(boxes ? PALETTE.y : PALETTE.d);
    this.prompt.setText(spot ? `${touchMode ? '' : 'E: '}${this.nameOf(spot)}` : '');
    if (touchMode && !still) {
      const use = spot ? [button('use', 'ENTER')] : [];
      showTouch({ stick: true, arrows: [], buttons: [...use, button('kit', 'KIT'), button('options', 'MENU')] });
    }
  }

  private pose(x: number, y: number): void {
    this.player.setPosition(Math.round(this.at.x), Math.round(this.at.y));
    const side = Math.abs(x) > Math.abs(y);
    if (x || y) {
      this.player.setFlipX(side && x < 0).play(walkKey(this.look, side ? 'side' : y < 0 ? 'up' : 'down'), true);
    } else if (this.player.anims.isPlaying) {
      const key = this.player.anims.getName();
      this.player.stop().setFrame(key.endsWith('up') ? POSES.up : key.endsWith('side') ? POSES.side : POSES.down);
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
    else if (buildings(this.stage).find((p) => p.id === spot)!.open) {
      const views = { tavern: tavernView, forge: forgeView, alchemist: alchemistView };
      this.panel.open(views[spot](this.context));
    } else {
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
        this.time.delayedCall(0, () => this.scene.start(homeScene(session.save), {}));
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
      gold: session.save.gold, panel: this.panel.debugState(), dialog: this.closeDialog !== null, opening: this.opening !== null, dialogue: this.dialogue !== null, look: this.look,
    };
  }
}
