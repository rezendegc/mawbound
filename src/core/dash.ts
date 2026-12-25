import type { DashDef } from '../data/types';

const EPS = 1e-9;

/** Dash movement, invulnerability and charges. */
export class Dash {
  charges: number;
  private def: DashDef;
  private moveLeft = 0;
  private invulnLeft = 0;
  private recharge = 0;
  private dirX = 0;
  private dirY = 0;

  constructor(def: DashDef) {
    this.def = def;
    this.charges = def.charges;
  }

  /** Charges when full; 0 without a dash. */
  get max(): number {
    return this.def.charges;
  }

  get active(): boolean {
    return this.moveLeft > EPS;
  }

  get invulnerable(): boolean {
    return this.invulnLeft > EPS;
  }

  /** 0 to 1 progress of the charge being refilled; 1 when full. */
  get rechargeProgress(): number {
    return this.charges >= this.def.charges ? 1 : 1 - this.recharge / this.def.cooldown;
  }

  /** Takes time off the charge being refilled. */
  hurry(seconds: number): void {
    if (this.charges < this.def.charges) this.recharge = Math.max(EPS, this.recharge - seconds);
  }

  /** Direction must be a unit vector. Returns false if no charge is ready. */
  start(dirX: number, dirY: number): boolean {
    if (this.active || this.charges <= 0) return false;
    if (this.charges === this.def.charges) this.recharge = this.def.cooldown;
    this.charges--;
    this.moveLeft = this.def.time;
    this.invulnLeft = this.def.invuln;
    this.dirX = dirX;
    this.dirY = dirY;
    return true;
  }

  /** Advances time and returns the dash movement for it. */
  tick(dt: number): { x: number; y: number } {
    const moving = Math.min(dt, this.moveLeft);
    const px = (this.def.distance / this.def.time) * moving;
    this.moveLeft -= moving;
    this.invulnLeft = Math.max(0, this.invulnLeft - dt);
    if (this.charges < this.def.charges) {
      this.recharge -= dt;
      if (this.recharge <= EPS) {
        this.charges++;
        this.recharge += this.def.cooldown;
      }
    }
    return { x: this.dirX * px, y: this.dirY * px };
  }
}
