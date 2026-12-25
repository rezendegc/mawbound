import type * as Phaser from 'phaser';
import { capture } from './capture';

export interface MenuHandlers {
  up(): void;
  down(): void;
  confirm(): void;
  back(): void;
  /** Changes the selected setting. */
  left?(): void;
  right?(): void;
}

/** Seconds before confirm and back count, so the press that opened a screen does not also use it. */
const ARM = 0.25;
const TIP = 0.6;

/** Menu input from the keyboard and from a gamepad. */
export class MenuInput {
  /** Stick or D-pad, for walking. Zero without a gamepad. */
  readonly pad = { x: 0, y: 0 };
  private readonly scene: Phaser.Scene;
  private readonly on: MenuHandlers;
  private held: boolean[] | null = null;
  private wait = ARM;

  constructor(scene: Phaser.Scene, on: MenuHandlers) {
    this.scene = scene;
    this.on = on;
    const bind = (keys: string[], act: () => void, repeat: boolean) => {
      for (const key of keys) {
        scene.input.keyboard!.on(`keydown-${key}`, (e: KeyboardEvent) => {
          if (repeat || (!e.repeat && this.wait <= 0)) act();
        });
      }
    };
    bind(['W', 'UP'], () => on.up(), true);
    bind(['S', 'DOWN'], () => on.down(), true);
    bind(['ENTER', 'E', 'SPACE'], () => on.confirm(), false);
    bind(['ESC', 'BACKSPACE'], () => on.back(), false);
    bind(['A', 'LEFT'], () => on.left?.(), true);
    bind(['D', 'RIGHT'], () => on.right?.(), true);
  }

  /** Call once per frame. */
  poll(dt: number): void {
    this.wait = Math.max(0, this.wait - dt);
    const pad = this.scene.input.gamepad?.getAll().find((p) => p.connected);
    this.pad.x = this.pad.y = 0;
    if (!pad) return;
    const button = (i: number) => !!pad.buttons[i]?.pressed;
    const stick = pad.leftStick;
    if (stick.length() > 0.25) {
      this.pad.x = stick.x;
      this.pad.y = stick.y;
    }
    this.pad.x += Number(button(15)) - Number(button(14));
    this.pad.y += Number(button(13)) - Number(button(12));
    const now = [this.pad.y < -TIP, this.pad.y > TIP, button(0), button(1), this.pad.x < -TIP, this.pad.x > TIP];
    const acts = [() => this.on.up(), () => this.on.down(), () => this.on.confirm(), () => this.on.back(),
      () => this.on.left?.(), () => this.on.right?.()];
    // The first reading only records what is already held.
    const before = this.held;
    this.held = now;
    // While a button is being rebound, presses are only recorded.
    if (before && !capture.active) now.forEach((down, i) => { if (down && !before[i] && (i < 2 || i > 3 || this.wait <= 0)) acts[i]!(); });
  }
}
