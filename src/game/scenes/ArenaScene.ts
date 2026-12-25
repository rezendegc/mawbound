import type * as Phaser from 'phaser';
import { hazardAt, hazardDistance } from '../../core/hazard';
import { ARENA } from '../../data/arena';
import { PALETTE } from '../../data/palette';
import { PLAYER } from '../../data/player';
import { Combat } from '../Combat';
import { Dummy } from '../Dummy';
import { StepScene } from './StepScene';

const HINT = '{move} MOVE - MOUSE AIM - {attack} ATTACK - {dash} DASH - {burst} BURST - {swap} WEAPON - C SPELL';

/** Test room for player feel: one dummy, one floor trap. */
export class ArenaScene extends StepScene {
  private dummy!: Dummy;
  private trap!: Phaser.GameObjects.Graphics;
  private clock = 0;

  constructor() {
    super('arena');
  }

  create(params: { seed?: number }): void {
    this.clock = 0;
    this.manual = false;
    this.dummy = new Dummy(this);
    this.combat = new Combat(this, {
      room: ARENA, start: ARENA.playerStart, targets: [this.dummy], seed: params.seed ?? 1,
      hint: HINT, retryDelay: ARENA.retryDelay,
    });
    this.trap = this.add.graphics().setDepth(1);
    if (import.meta.env.DEV) this.input.keyboard!.on('keydown-ESC', () => this.scene.start('practice'));
    this.tick(0);
  }

  protected tick(realDt: number): void {
    const { player } = this.combat;
    this.updateTrap(this.combat.tick(realDt, hazardDistance(ARENA.hazard, player.x, player.y)));
  }

  private updateTrap(dt: number): void {
    const h = ARENA.hazard;
    const { player, fx, view } = this.combat;
    this.clock += dt;
    const { phase, progress } = hazardAt(h, this.clock);
    const g = this.trap.clear();
    if (phase === 'telegraph') {
      const w = h.width * progress;
      const ht = h.height * progress;
      g.fillStyle(PALETTE.r, 0.35).fillRect(h.x + (h.width - w) / 2, h.y + (h.height - ht) / 2, w, ht);
    } else if (phase === 'strike') {
      g.fillStyle(PALETTE.r, 0.9).fillRect(h.x, h.y, h.width, h.height);
      const touching = hazardDistance(h, player.x, player.y) < PLAYER.hitboxRadius;
      if (touching && player.hurt(h.damage)) fx.hurt(view.sprite);
    }
    g.lineStyle(1, PALETTE.r, phase === 'rest' ? 0.35 : 1).strokeRect(h.x + 0.5, h.y + 0.5, h.width - 1, h.height - 1);
  }

  override debugState() {
    const r = (n: number) => Math.round(n * 100) / 100;
    return {
      ...this.combat.debugState(),
      trap: hazardAt(ARENA.hazard, this.clock).phase,
      dummy: { x: r(this.dummy.x), y: r(this.dummy.y), hits: this.dummy.hits, damage: r(this.dummy.damage) },
    };
  }
}
