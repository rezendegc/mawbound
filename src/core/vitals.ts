/** A boss's health and stun. */
export class Vitals {
  health: number;
  readonly max: number;
  stunLeft = 0;

  constructor(max: number) {
    this.max = max;
    this.health = max;
  }

  get stunned(): boolean {
    return this.stunLeft > 1e-9;
  }

  take(damage: number): void {
    this.health = Math.max(0, this.health - damage);
  }

  /** Returns how much was really healed. */
  heal(amount: number): number {
    const healed = Math.min(amount, this.max - this.health);
    this.health += healed;
    return healed;
  }

  stun(seconds: number): void {
    this.stunLeft = Math.max(this.stunLeft, seconds);
  }

  tick(dt: number): void {
    this.stunLeft = Math.max(0, this.stunLeft - dt);
  }
}
