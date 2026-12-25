import * as Phaser from 'phaser';
import type { MoveInput } from '../core/player';
import type { LaneKey } from '../core/setpieces/chart';

const { KeyCodes } = Phaser.Input.Keyboard;
/** Standard gamepad button numbers. */
const PAD = {
  dash: [0, 4], attack: [5, 7], swap: [3], burst: [1], parry: [6], spell: [2], dawn: [11], pause: [9],
} as const;
const PAD_STEPS: Record<LaneKey, number> = { up: 12, down: 13, left: 14, right: 15 };
type Action = keyof typeof PAD;
type Handlers = Record<Action, () => void> & {
  /** One press of a direction, for set pieces. Holding does not repeat. */
  step: (key: LaneKey) => void;
};
const DEADZONE = 0.25;
/** How far the stick must tip to count as a press. */
const TIP = 0.6;

/** Keyboard, mouse and gamepad as one input. Whichever was used last sets the aim. */
export class Controls {
  readonly move: MoveInput = { moveX: 0, moveY: 0, aim: 0 };
  private readonly scene: Phaser.Scene;
  private readonly on: Handlers;
  private readonly keys: Record<'left' | 'right' | 'up' | 'down', Phaser.Input.Keyboard.Key>;
  private readonly tipped: Record<LaneKey, boolean> = { up: false, down: false, left: false, right: false };
  private readonly held: Record<Action, boolean> = {
    dash: false, attack: false, swap: false, burst: false, parry: false, spell: false, dawn: false, pause: false,
  };
  private usingPad = false;

  /** The callbacks fire once per press, even for presses shorter than a frame. */
  constructor(scene: Phaser.Scene, on: Handlers) {
    this.scene = scene;
    this.on = on;
    const keyboard = scene.input.keyboard!;
    this.keys = {
      left: keyboard.addKey(KeyCodes.A),
      right: keyboard.addKey(KeyCodes.D),
      up: keyboard.addKey(KeyCodes.W),
      down: keyboard.addKey(KeyCodes.S),
    };
    for (const key of ['left', 'right', 'up', 'down'] as const) this.keys[key].on('down', () => on.step(key));
    keyboard.addKey(KeyCodes.P).on('down', on.pause);
    keyboard.addKey(KeyCodes.SPACE).on('down', on.dash);
    keyboard.addKey(KeyCodes.E).on('down', on.swap);
    keyboard.addKey(KeyCodes.Q).on('down', on.burst);
    keyboard.addKey(KeyCodes.F).on('down', on.spell);
    keyboard.addKey(KeyCodes.R).on('down', on.dawn);
    scene.input.mouse?.disableContextMenu();
    scene.input.on('pointermove', () => { this.usingPad = false; });
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.usingPad = false;
      this.aimAtPointer();
      if (p.button === 0) on.attack();
      if (p.button === 2) on.parry();
    });
  }

  /** The attack button is down. */
  get attacking(): boolean {
    return this.held.attack || this.scene.input.activePointer.leftButtonDown();
  }

  /** Call once per frame. (x, y) is the player, which the mouse aims from. */
  update(x: number, y: number): MoveInput {
    this.origin = { x, y };
    const k = this.keys;
    this.move.moveX = Number(k.right.isDown) - Number(k.left.isDown);
    this.move.moveY = Number(k.down.isDown) - Number(k.up.isDown);
    this.readPad();
    if (!this.usingPad) this.aimAtPointer();
    return this.move;
  }

  private origin = { x: 0, y: 0 };

  private aimAtPointer(): void {
    const p = this.scene.input.activePointer;
    const camera = this.scene.cameras.main;
    this.move.aim = Math.atan2(p.y + camera.scrollY - this.origin.y, p.x + camera.scrollX - this.origin.x);
  }

  private readPad(): void {
    const pad = this.scene.input.gamepad?.getAll().find((p) => p.connected);
    if (!pad) return;
    const left = pad.leftStick;
    const right = pad.rightStick;
    if (left.length() > DEADZONE) {
      this.usingPad = true;
      this.move.moveX = left.x;
      this.move.moveY = left.y;
    }
    if (right.length() > DEADZONE) {
      this.usingPad = true;
      this.move.aim = Math.atan2(right.y, right.x);
    } else if (this.usingPad && left.length() > DEADZONE) {
      this.move.aim = Math.atan2(left.y, left.x);
    }
    const tips = { left: left.x < -TIP, right: left.x > TIP, up: left.y < -TIP, down: left.y > TIP };
    for (const key of Object.keys(PAD_STEPS) as LaneKey[]) {
      const down = tips[key] || !!pad.buttons[PAD_STEPS[key]]?.pressed;
      if (down && !this.tipped[key]) this.on.step(key);
      this.tipped[key] = down;
    }
    for (const action of Object.keys(PAD) as Action[]) {
      const down = PAD[action].some((i) => pad.buttons[i]?.pressed);
      if (down && !this.held[action]) {
        this.usingPad = true;
        this.on[action]();
      }
      this.held[action] = down;
    }
  }
}
