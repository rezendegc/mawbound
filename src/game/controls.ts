import * as Phaser from 'phaser';
import type { MoveInput } from '../core/player';

const { KeyCodes } = Phaser.Input.Keyboard;
/** Standard gamepad button numbers. */
const PAD = { dash: [0, 4, 6], attack: [2, 5, 7], swap: [3], burst: [1] } as const;
type Action = keyof typeof PAD;
const DEADZONE = 0.25;

/** Keyboard, mouse and gamepad as one input. Whichever was used last sets the aim. */
export class Controls {
  readonly move: MoveInput = { moveX: 0, moveY: 0, aim: 0 };
  private readonly scene: Phaser.Scene;
  private readonly on: Record<Action, () => void>;
  private readonly keys: Record<'left' | 'right' | 'up' | 'down', Phaser.Input.Keyboard.Key>;
  private readonly held: Record<Action, boolean> = { dash: false, attack: false, swap: false, burst: false };
  private usingPad = false;

  /** The callbacks fire once per press, even for presses shorter than a frame. */
  constructor(scene: Phaser.Scene, on: Record<Action, () => void>) {
    this.scene = scene;
    this.on = on;
    const keyboard = scene.input.keyboard!;
    this.keys = {
      left: keyboard.addKey(KeyCodes.A),
      right: keyboard.addKey(KeyCodes.D),
      up: keyboard.addKey(KeyCodes.W),
      down: keyboard.addKey(KeyCodes.S),
    };
    keyboard.addKey(KeyCodes.SPACE).on('down', on.dash);
    keyboard.addKey(KeyCodes.E).on('down', on.swap);
    keyboard.addKey(KeyCodes.Q).on('down', on.burst);
    scene.input.mouse?.disableContextMenu();
    scene.input.on('pointermove', () => { this.usingPad = false; });
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.usingPad = false;
      if (p.button !== 0) return;
      this.aimAtPointer();
      on.attack();
    });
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
    this.move.aim = Math.atan2(p.y - this.origin.y, p.x - this.origin.x);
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
