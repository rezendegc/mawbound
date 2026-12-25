import type { Point } from '../geometry';
import { ASSIST, type JobId } from '../../data/helpers';
import { areaLive } from '../areas';
import type { Field } from '../field';

export interface Ally {
  name: string;
  job: JobId;
}

/** What an assist needs to know about the fight. */
interface Fight extends Point {
  readonly heart: Point | null;
  dropHeart(): void;
}

/** Helpers who stand with the player: each steps in once, when their job is useful, and never two at a time. */
export class Assists {
  /** Still to come. */
  readonly waiting: Ally[];
  private news: Ally[] = [];
  private rest = ASSIST.gap;
  private slowLeft = 0;

  constructor(allies: readonly Ally[]) {
    this.waiting = [...allies];
  }

  update(dt: number, fight: Fight, field: Field, player: Point & { hearts: number; readonly maxHearts: number }): void {
    if (this.slowLeft > 0) {
      this.slowLeft -= dt;
      if (this.slowLeft <= 0) field.slow = 0;
    }
    this.rest -= dt;
    if (this.rest > 0) return;
    const i = this.waiting.findIndex(({ job }) => this.help(job, fight, field, player));
    if (i < 0) return;
    this.news.push(...this.waiting.splice(i, 1));
    this.rest = ASSIST.gap;
  }

  /** Returns false if there is nothing to do yet. */
  private help(job: JobId, fight: Fight, field: Field, player: Point & { hearts: number; readonly maxHearts: number }): boolean {
    const { bullets, areas } = field;
    switch (job) {
      case 'woodcutter': {
        const { count, near, radius } = ASSIST.block;
        let close = 0;
        for (let b = 0; b < bullets.count; b++) {
          if (Math.hypot(bullets.x[b]! - player.x, bullets.y[b]! - player.y) < near) close++;
        }
        if (close < count) return false;
        bullets.clearAround(player.x, player.y, radius);
        return true;
      }
      case 'miner': {
        // Once they have closed in, or there would be nothing to break.
        const wall = areas.findIndex((a) => a.close && areaLive(a) && a.age >= a.telegraph + a.close.time);
        if (wall < 0) return false;
        areas.splice(wall, 1);
        return true;
      }
      case 'herbalist':
        if (fight.heart || player.hearts >= player.maxHearts) return false;
        fight.dropHeart();
        return true;
      case 'scholar':
        if (bullets.count < ASSIST.slow.count) return false;
        field.slow = ASSIST.slow.part;
        this.slowLeft = ASSIST.slow.time;
        return true;
    }
  }

  /** The phase is over. */
  drop(field: Field): void {
    field.slow = this.slowLeft = 0;
  }

  /** Who stepped in since the last call. */
  takeNews(): Ally[] {
    const { news } = this;
    this.news = [];
    return news;
  }
}
