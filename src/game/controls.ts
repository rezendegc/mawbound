import type * as Phaser from 'phaser';
import { actionFor } from '../core/bindings';
import { facing } from '../core/touch';
import { onTouch, touchInput } from './touch/input';
import { touchMode } from './touch/mode';
import type { MoveInput } from '../core/player';
import type { LaneKey } from '../core/setpieces/chart';
import type { ActionId } from '../data/options';
import { HeldKeys } from './held-keys';
import { settings } from './settings';

const PRESSES = ['dash', 'attack', 'swap', 'burst', 'parry', 'spell', 'dawn', 'pause'] as const;
type Action = (typeof PRESSES)[number];
const SIDES: readonly LaneKey[] = ['up', 'down', 'left', 'right'];
const PAD_STEPS: Record<LaneKey, number> = { up: 12, down: 13, left: 14, right: 15 };
export type Handlers = Record<Action, () => void> & {
  /** One press of a direction, for set pieces. Holding does not repeat. */
  step: (key: LaneKey) => void;
};
const DEADZONE = 0.25;
/** How far the stick must tip to count as a press. */
const TIP = 0.6;

/** Keyboard, mouse and gamepad as one input, by the player's bindings. Whichever was used last sets the aim. */
export class Controls {
  readonly move: MoveInput = { moveX: 0, moveY: 0, aim: 0 };
  private readonly scene: Phaser.Scene;
  private readonly on: Handlers;
  private readonly keys: HeldKeys;
  private readonly tipped: Record<LaneKey, boolean> = { up: false, down: false, left: false, right: false };
  private readonly padDown = new Set<ActionId>();
  usingPad = false;
  /** Touch mode aims where the player last moved. */
  private heading = -Math.PI / 2;

  /** The callbacks fire once per press, even for presses shorter than a frame. */
  constructor(scene: Phaser.Scene, on: Handlers) {
    this.scene = scene;
    this.on = on;
    this.keys = new HeldKeys(scene, (code) => this.press(code));
    scene.input.mouse?.disableContextMenu();
    // A tap on the game is not a mouse click: only the on-screen buttons act.
    if (touchMode) {
      onTouch(scene, (id) => this.act(id));
      return;
    }
    scene.input.on('pointermove', () => { this.usingPad = false; });
    scene.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.usingPad = false;
      this.aimAtPointer();
      this.press(`M${p.button}`);
    });
  }

  private press(code: string): void {
    const action = actionFor(settings.current.bindings, code);
    if (action) this.act(action);
  }

  private act(action: string): void {
    if ((SIDES as readonly string[]).includes(action)) this.on.step(action as LaneKey);
    else if ((PRESSES as readonly string[]).includes(action)) this.on[action as Action]();
  }

  /** The key, mouse button or pad button of an action is down. */
  private isDown(action: ActionId): boolean {
    if (this.padDown.has(action) || touchInput.held.has(action)) return true;
    const code = settings.current.bindings.keys[action];
    if (code.startsWith('K')) return this.keys.has(code);
    const p = this.scene.input.activePointer;
    return code === 'M0' ? p.leftButtonDown() : code === 'M1' ? p.middleButtonDown() : p.rightButtonDown();
  }

  get attacking(): boolean {
    return this.isDown('attack');
  }

  /** The button that only charges the heavy strike. */
  get charging(): boolean {
    return this.isDown('heavy');
  }

  /** Left or right is held, for the cage assist. */
  get holdingSide(): boolean {
    return this.isDown('left') || this.isDown('right') || this.tipped.left || this.tipped.right;
  }

  /** Call once per frame. (x, y) is the player, which the mouse aims from. */
  update(x: number, y: number): MoveInput {
    this.origin = { x, y };
    this.move.moveX = Number(this.isDown('right')) - Number(this.isDown('left'));
    this.move.moveY = Number(this.isDown('down')) - Number(this.isDown('up'));
    this.readPad();
    if (touchMode) this.readStick();
    else if (!this.usingPad) this.aimAtPointer();
    return this.move;
  }

  private readStick(): void {
    const { x, y } = touchInput.stick;
    if (x || y) {
      this.move.moveX = x;
      this.move.moveY = y;
    }
    this.heading = this.move.aim = facing(this.heading, this.move.moveX, this.move.moveY);
  }

  private origin = { x: 0, y: 0 };

  private aimAtPointer(): void {
    const p = this.scene.input.activePointer;
    const camera = this.scene.cameras.main;
    this.move.aim = Math.atan2(p.y + camera.scrollY - this.origin.y, p.x + camera.scrollX - this.origin.x);
  }

  private readPad(): void {
    const pad = this.scene.input.gamepad?.getAll().find((p) => p.connected);
    if (!pad) {
      this.padDown.clear();
      return;
    }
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
    for (const key of SIDES) {
      const down = tips[key] || !!pad.buttons[PAD_STEPS[key]]?.pressed;
      if (down && !this.tipped[key]) this.on.step(key);
      this.tipped[key] = down;
    }
    for (const [action, buttons] of Object.entries(settings.current.bindings.pad) as [ActionId, number[]][]) {
      const down = buttons.some((i) => pad.buttons[i]?.pressed);
      if (down && !this.padDown.has(action)) {
        this.usingPad = true;
        if ((PRESSES as readonly string[]).includes(action)) this.on[action as Action]();
      }
      if (down) this.padDown.add(action);
      else this.padDown.delete(action);
    }
  }
}
