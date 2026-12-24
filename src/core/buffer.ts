/** Remembers a button press for a short time, so a slightly early press still counts. */
export class InputBuffer {
  private left = 0;
  private readonly window: number;

  constructor(window: number) {
    this.window = window;
  }

  press(): void {
    this.left = this.window;
  }

  get pending(): boolean {
    return this.left > 0;
  }

  /** Uses up the press. */
  clear(): void {
    this.left = 0;
  }

  tick(dt: number): void {
    this.left = Math.max(0, this.left - dt);
  }
}
