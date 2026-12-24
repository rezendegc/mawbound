import * as Phaser from 'phaser';
import { hazardAt, hazardDistance } from '../../core/hazard';
import { Player } from '../../core/player';
import { Rng } from '../../core/rng';
import { ARENA } from '../../data/arena';
import { PALETTE } from '../../data/palette';
import { PLAYER } from '../../data/player';
import { WEAPONS } from '../../data/weapons';
import { Hud } from '../../ui/Hud';
import { Controls } from '../controls';
import { Dummy } from '../Dummy';
import { Effects } from '../effects';
import { PlayerView } from '../PlayerView';

const TILE = 16;

/** Test room for player feel: one dummy, one floor trap. */
export class ArenaScene extends Phaser.Scene {
  private player!: Player<Dummy>;
  private view!: PlayerView;
  private dummy!: Dummy;
  private controls!: Controls;
  private fx!: Effects;
  private hud!: Hud;
  private trap!: Phaser.GameObjects.Graphics;
  private clock = 0;
  private deadFor = 0;
  /** Set by the debug hook: time then only moves through debugStep. */
  private manual = false;

  constructor() {
    super('arena');
  }

  create(params: { seed?: number }): void {
    this.clock = 0;
    this.manual = false;
    this.drawRoom();
    this.trap = this.add.graphics().setDepth(1);
    this.dummy = new Dummy(this);
    this.view = new PlayerView(this);
    this.fx = new Effects(this, new Rng(params.seed ?? 1));
    this.hud = new Hud(this, PLAYER.hearts);
    this.spawn(0);
    this.controls = new Controls(this, {
      dash: () => this.player.pressDash(),
      attack: () => this.player.pressAttack(),
      swap: () => this.player.equip(WEAPONS[(WEAPONS.indexOf(this.player.weapon) + 1) % WEAPONS.length]!),
    });
    this.tick(0);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.manual) this.tick(Math.min(deltaMs, 50) / 1000);
  }

  private spawn(weaponIndex: number): void {
    const { x, y } = ARENA.playerStart;
    this.player = new Player(PLAYER, WEAPONS[weaponIndex]!, ARENA, x, y);
    this.deadFor = 0;
  }

  private tick(realDt: number): void {
    const dt = this.fx.takeStop(realDt);
    const input = this.controls.update(this.player.x, this.player.y);
    for (const e of this.player.update(dt, input, [this.dummy])) {
      if (e.type !== 'hit') continue;
      e.target.take(e.damage, e.angle, e.knockback);
      this.fx.hit(e.target.sprite, e.target.x, e.target.y - 18, e.damage);
    }
    const p = this.player;
    this.dummy.update(dt);
    this.updateTrap(dt);
    const nearTrap = hazardDistance(ARENA.hazard, p.x, p.y) < ARENA.dotRange;
    this.view.update(dt, p, input, nearTrap, this.fx);
    this.hud.update(p.hearts, p.weapon.name);
    this.fx.update(realDt);

    if (p.dead) {
      this.deadFor += dt;
      if (this.deadFor >= ARENA.retryDelay) this.spawn(WEAPONS.indexOf(p.weapon));
    }
  }

  private updateTrap(dt: number): void {
    const h = ARENA.hazard;
    this.clock += dt;
    const { phase, progress } = hazardAt(h, this.clock);
    const g = this.trap.clear();
    if (phase === 'telegraph') {
      const w = h.width * progress;
      const ht = h.height * progress;
      g.fillStyle(PALETTE.r, 0.35).fillRect(h.x + (h.width - w) / 2, h.y + (h.height - ht) / 2, w, ht);
    } else if (phase === 'strike') {
      g.fillStyle(PALETTE.r, 0.9).fillRect(h.x, h.y, h.width, h.height);
      const touching = hazardDistance(h, this.player.x, this.player.y) < PLAYER.hitboxRadius;
      if (touching && this.player.hurt(h.damage)) this.fx.hurt(this.view.sprite);
    }
    g.lineStyle(1, PALETTE.r, phase === 'rest' ? 0.35 : 1).strokeRect(h.x + 0.5, h.y + 0.5, h.width - 1, h.height - 1);
  }

  private drawRoom(): void {
    const { x, y, width, height } = ARENA;
    const g = this.add.graphics();
    g.fillStyle(PALETTE.w).fillRect(x - 4, y - 4, width + 8, height + 8);
    g.fillStyle(PALETTE.f).fillRect(x, y, width, height);
    g.fillStyle(PALETTE.g);
    for (let ty = 0; ty * TILE < height; ty++) {
      for (let tx = ty % 2; tx * TILE < width; tx += 2) g.fillRect(x + tx * TILE, y + ty * TILE, TILE, TILE);
    }
  }

  debugStep(seconds: number): void {
    this.manual = true;
    for (let left = seconds; left > 1e-9; left -= 1 / 60) this.tick(Math.min(left, 1 / 60));
  }

  debugState() {
    const p = this.player;
    const r = (n: number) => Math.round(n * 100) / 100;
    return {
      x: r(p.x), y: r(p.y), hearts: p.hearts, weapon: p.weapon.id, dashCharges: p.dash.charges,
      invulnerable: p.invulnerable, swing: p.swing ? `${p.swing.step}:${p.swing.phase}` : null,
      trap: hazardAt(ARENA.hazard, this.clock).phase,
      dummy: { x: r(this.dummy.x), y: r(this.dummy.y), hits: this.dummy.hits, damage: r(this.dummy.damage) },
    };
  }
}
