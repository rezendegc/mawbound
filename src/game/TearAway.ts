import type * as Phaser from 'phaser';
import type { Point } from '../core/geometry';
import { STRIPPED_HEARTS } from '../core/story';
import { PALETTE } from '../data/palette';
import { DAWN_SET, PROLOGUE, TORN, type TornPart } from '../data/prologue';
import { WEAPONS } from '../data/weapons';
import { FONT } from './assets';
import type { Combat } from './Combat';

/** The Dawn Set on the HUD, and everything on the HUD flying off to Vael, one part at a time. */
export class TearAway {
  private readonly combat: Combat;
  private readonly title: Phaser.GameObjects.BitmapText;
  private readonly gear = new Map<string, Phaser.GameObjects.BitmapText>();
  private to: Point | null = null;
  private next = 0;
  private wait = 0;

  constructor(scene: Phaser.Scene, combat: Combat) {
    this.combat = combat;
    const label = (x: number, words: string) =>
      scene.add.bitmapText(x, 28, FONT, words).setTint(PALETTE.y).setDepth(95).setScrollFactor(0);
    this.title = label(8, 'DAWN SET:');
    let x = 52;
    for (const name of DAWN_SET) {
      this.gear.set(name, label(x, name));
      x += 28;
    }
  }

  get done(): boolean {
    return this.next >= TORN.length && this.wait <= 0;
  }

  start(to: Point): void {
    this.to = to;
  }

  update(dt: number): void {
    if (!this.to) return;
    this.wait -= dt;
    if (this.wait > 0 || this.next >= TORN.length) return;
    this.tear(TORN[this.next++]!, true);
    // The last one is given time to arrive.
    this.wait = this.next < TORN.length ? PROLOGUE.tearEvery : 1;
  }

  /** Everything at once. */
  finish(): void {
    while (this.next < TORN.length) this.tear(TORN[this.next++]!, false);
    this.wait = 0;
  }

  private tear(part: TornPart, show: boolean): void {
    const { combat } = this;
    const { player } = combat;
    const label = part.gear && this.gear.get(part.gear);
    if (show && this.to) {
      combat.fx.fly(part.name, label ? { x: label.x + 10, y: label.y } : player, this.to);
      combat.sfx.whoosh(this.next % 2 === 0);
    }
    label?.setVisible(false);
    if (part.ability) combat.abilities.lose(part.ability);
    if (part.hold) player.equip(WEAPONS.find((w) => w.id === part.hold)!);
    if (part.dash) combat.view.pips = false;
    if (part.gear === 'PLATE') {
      combat.view.look = 'player';
      combat.hud.limit = STRIPPED_HEARTS;
    }
    if (this.next >= TORN.length) this.title.setVisible(false);
  }
}
