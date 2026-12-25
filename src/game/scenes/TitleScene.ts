import * as Phaser from 'phaser';
import { homeScene } from '../../core/ending';
import { PALETTE } from '../../data/palette';
import { MenuInput } from '../../ui/input';
import { confirmView } from '../../ui/menus';
import { optionsView } from '../../ui/options-menus';
import { audioContext } from '../audio';
import { Panel, type PanelView } from '../../ui/Panel';
import { session } from '../session';
import { FONT } from '../assets';
import { HEIGHT, WIDTH } from '../config';
import { touchMode } from '../touch/mode';

/** Browsers play sound only after a click or key press, so the first title screen asks for one. */
let woken = false;

/** Continue, start over, or (in development) practice. */
export class TitleScene extends Phaser.Scene {
  private panel!: Panel;
  private menu!: MenuInput;

  constructor() {
    super('title');
  }

  create(): void {
    this.registry.set('practice', false);
    this.cameras.main.setBackgroundColor(PALETTE.k);
    this.panel = new Panel(this);
    this.menu = new MenuInput(this, {
      up: () => this.panel.move(-1),
      down: () => this.panel.move(1),
      confirm: () => this.panel.confirm(),
      back: () => this.panel.back(),
      left: () => this.panel.adjust(-1),
      right: () => this.panel.adjust(1),
    });
    this.add.bitmapText(WIDTH - 8, HEIGHT - 10, FONT, `V${__APP_VERSION__}`).setOrigin(1, 0).setTint(PALETTE.d).setDepth(90);
    this.panel.open(woken ? this.main : this.start);
  }

  override update(_time: number, delta: number): void {
    this.menu.poll(delta / 1000);
  }

  private readonly start = (): PanelView => ({
    title: 'MAWBOUND',
    rows: [{
      label: touchMode ? 'TAP HERE' : 'CLICK HERE OR PRESS ENTER',
      act: () => {
        woken = true;
        this.panel.open(this.main);
      },
    }],
  });

  private readonly main = (): PanelView => {
    const { save } = session;
    const played = save.prologue;
    const play = () => this.scene.start(homeScene(session.save), {});
    const prologue = () => this.scene.start('prologue', {});
    const skip = () => {
      session.save.prologue = true;
      session.store();
      play();
    };
    const startOver = () => {
      const again = session.knowsPrologue;
      session.reset();
      if (!again) prologue();
      else {
        this.panel.open(() => ({
          title: 'YOU KNOW HOW IT STARTS',
          rows: [{ label: 'SKIP THE PROLOGUE', act: skip }, { label: 'PLAY THE PROLOGUE', act: prologue }],
        }));
      }
    };
    const ask = confirmView('NEW GAME', ['THIS REPLACES YOUR SAVE.'], 'YES, START OVER', startOver,
      () => this.panel.open(this.main));
    return {
      title: 'MAWBOUND',
      rows: [
        ...(played ? [{ label: 'CONTINUE', right: `RUNS: ${save.runs}  GOLD: ${save.gold}`, act: play }] : []),
        { label: 'NEW GAME', act: played ? () => this.panel.open(ask) : startOver },
        { label: 'OPTIONS', act: () => this.panel.open(optionsView({ panel: this.panel, audio: audioContext(this), leave: () => this.panel.open(this.main) })) },
        ...(import.meta.env.DEV ? [{ label: 'PRACTICE MENU', act: () => this.scene.start('practice') }] : []),
      ],
    };
  };

  /** Debug only: picks a row. */
  debugChoose(index: number): void {
    this.panel.confirm(index);
  }

  debugState() {
    return { panel: this.panel.debugState() };
  }
}
