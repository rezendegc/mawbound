import type * as Phaser from 'phaser';
import type { AbilitySlot } from '../core/abilities';
import { PALETTE } from '../data/palette';
import { fillKeys } from '../core/bindings';
import { settings } from '../game/settings';
import { TOUCH_FIGHT_HINT } from '../data/touch';
import { touchMode } from '../game/touch/mode';
import { FONT } from '../game/assets';

/** Abilities, in a row right of the Focus bar. */
const SLOTS = { x: 122, y: 18, gap: 12 };
const BAR = { x: 8, y: 18, width: 60, height: 5 };

/** Hearts and Focus, top left, plus the weapon name and control hints. */
export class Hud {
  private readonly hearts: Phaser.GameObjects.Image[] = [];
  private readonly weapon: Phaser.GameObjects.BitmapText;
  private readonly focus: Phaser.GameObjects.Graphics;
  /** Hearts past this one are hidden. */
  limit = Infinity;
  private readonly scene: Phaser.Scene;
  private readonly slots = new Map<string, Phaser.GameObjects.BitmapText>();
  private readonly ready: Phaser.GameObjects.BitmapText;

  private readonly hint: Phaser.GameObjects.BitmapText;
  private readonly template: string;
  private revision = -1;

  private readonly holdAttack: boolean;

  constructor(scene: Phaser.Scene, hint: string, holdAttack: boolean) {
    this.holdAttack = holdAttack;
    this.scene = scene;
    this.template = hint;
    this.weapon = scene.add.bitmapText(60, 9, FONT, '').setDepth(95).setScrollFactor(0);
    this.focus = scene.add.graphics().setDepth(95).setScrollFactor(0);
    this.ready = scene.add.bitmapText(BAR.x + BAR.width + 5, BAR.y, FONT, '')
      .setTint(PALETTE.c).setDepth(95).setScrollFactor(0).setVisible(false);
    this.hint = scene.add.bitmapText(8, 262, FONT, '').setTint(PALETTE.d).setDepth(95).setScrollFactor(0);
  }

  /** `focus` runs from 0 to 1. */
  update(hearts: number, max: number, weaponName: string, focus: number, burst: boolean, abilities: readonly AbilitySlot[]): void {
    this.relabel();
    while (this.hearts.length < max) {
      this.hearts.push(this.scene.add.image(8 + this.hearts.length * 11, 8, 'heart', 0).setOrigin(0).setDepth(95).setScrollFactor(0));
    }
    while (this.hearts.length > max) this.hearts.pop()!.destroy();
    this.weapon.setX(Math.max(60, 13 + max * 11));
    this.hearts.forEach((h, i) => h.setFrame(i < hearts ? 0 : 1).setVisible(i < this.limit));
    this.weapon.setText(weaponName);
    const full = focus >= 1;
    this.focus.clear().fillStyle(PALETTE.d).fillRect(BAR.x, BAR.y, BAR.width, BAR.height);
    this.focus.fillStyle(PALETTE.k).fillRect(BAR.x + 1, BAR.y + 1, BAR.width - 2, BAR.height - 2);
    this.focus.fillStyle(full ? PALETTE.W : PALETTE.c)
      .fillRect(BAR.x + 1, BAR.y + 1, Math.round((BAR.width - 2) * focus), BAR.height - 2);
    // On a touch screen the buttons show all this.
    if (touchMode) return;
    this.ready.setVisible(burst);
    this.showSlots(abilities);
  }
  private relabel(): void {
    if (this.revision === settings.revision) return;
    this.revision = settings.revision;
    const { bindings } = settings.current;
    this.ready.setText(`${fillKeys('{burst}', bindings)} BURST`);
    const { template } = this;
    // A key list becomes one line about touch; other words, such as the Depth tier, stay.
    this.hint.setText(touchMode && template.includes('{move}')
      ? template.slice(0, template.indexOf('{move}')) + TOUCH_FIGHT_HINT : fillKeys(template, bindings));
  }

  /** The key shown before an ability's name. */
  private keyOf(a: AbilitySlot): string {
    const { bindings } = settings.current;
    if (a.id === 'heavy') return this.holdAttack ? fillKeys('{heavy}', bindings) : a.key;
    const action = a.id === 'spells' ? 'spell' : a.id;
    const name = fillKeys(`{${action}}`, bindings);
    return name === 'RIGHT CLICK' ? 'RMB' : name;
  }

  /** Each ability: its key and name, with a line that fills up under it. Bright when it can be used. */
  private showSlots(abilities: readonly AbilitySlot[]): void {
    for (const [id, label] of this.slots) label.setVisible(abilities.some((a) => a.id === id));
    let { x } = SLOTS;
    for (const a of abilities) {
      let label = this.slots.get(a.id);
      if (!label) {
        label = this.scene.add.bitmapText(0, SLOTS.y, FONT, '').setDepth(95).setScrollFactor(0);
        this.slots.set(a.id, label);
      }
      const color = a.active ? PALETTE.y : a.ready ? PALETTE.W : PALETTE.d;
      label.setText(`${this.keyOf(a)} ${a.name}`).setX(x).setTint(color);
      this.focus.fillStyle(color, a.active || a.ready ? 1 : 0.7)
        .fillRect(x, SLOTS.y + 7, Math.round(label.width * Math.max(0, Math.min(1, a.fill))), 1);
      x += label.width + SLOTS.gap;
    }
  }
}
