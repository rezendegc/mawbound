import * as Phaser from 'phaser';
import type { Combat } from '../Combat';

/** A fighting scene whose clock the debug hook can take over. */
export abstract class StepScene extends Phaser.Scene {
  protected combat!: Combat;
  /** Set by the debug hook: time then only moves through debugStep. */
  protected manual = false;

  protected abstract tick(realDt: number): void;

  update(_time: number, deltaMs: number): void {
    if (!this.manual) this.tick(Math.min(deltaMs, 50) / 1000);
  }

  debugStep(seconds: number): void {
    this.manual = true;
    this.combat.pieces?.mute();
    for (let left = seconds; left > 1e-9; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
  }

  debugGod(on: boolean): void {
    this.combat.player.god = on;
  }

  debugState(): object {
    return this.combat.debugState();
  }
}
