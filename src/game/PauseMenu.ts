/** What a paused fight shows: resume, or the options. Also opens the pause with Esc. */
import type * as Phaser from 'phaser';
import { MenuInput } from '../ui/input';
import { optionsView } from '../ui/options-menus';
import { Panel, type PanelView } from '../ui/Panel';
import { audioContext } from './audio';

export class PauseMenu {
  private readonly panel: Panel;
  private readonly menu: MenuInput;
  private readonly audio: AudioContext | null;
  private readonly setPaused: (on: boolean) => void;
  private live = false;
  /** Frame of the last update: no pausing while the fight is not running, such as on the doors. */
  private frame = -1;
  private readonly scene: Phaser.Scene;
  /** Acted on next frame, so the press does not also reach the fight. */
  private wanted: boolean | null = null;

  constructor(scene: Phaser.Scene, setPaused: (on: boolean) => void) {
    this.scene = scene;
    this.setPaused = setPaused;
    this.panel = new Panel(scene);
    this.audio = audioContext(scene);
    const paused = (act: () => void) => () => { if (this.panel.isOpen) act(); };
    this.menu = new MenuInput(scene, {
      up: paused(() => this.panel.move(-1)),
      down: paused(() => this.panel.move(1)),
      left: paused(() => this.panel.adjust(-1)),
      right: paused(() => this.panel.adjust(1)),
      confirm: paused(() => this.panel.confirm()),
      back: () => {
        if (this.panel.isOpen) this.panel.back();
        // In practice, Esc leaves instead.
        else if (this.live && scene.game.loop.frame - this.frame <= 1 && !scene.registry.get('practice')) this.wanted = true;
      },
    });
  }

  /** Call every frame. `live` is false while a scene plays. */
  update(dt: number, paused: boolean, live: boolean): void {
    this.live = live;
    this.frame = this.scene.game.loop.frame;
    this.menu.poll(dt);
    if (this.wanted !== null) {
      const on = this.wanted;
      this.wanted = null;
      this.setPaused(on);
      paused = on;
    }
    if (paused && live && !this.panel.isOpen) this.panel.open(this.view);
    else if ((!paused || !live) && this.panel.isOpen) this.panel.close();
  }

  private readonly view = (): PanelView => {
    const resume = () => { this.wanted = false; };
    return {
      title: 'PAUSED', back: resume,
      rows: [
        { label: 'RESUME', act: resume },
        { label: 'OPTIONS', act: () => this.panel.open(optionsView({ panel: this.panel, audio: this.audio, fight: true, leave: () => this.panel.open(this.view) })) },
      ],
    };
  };
}
