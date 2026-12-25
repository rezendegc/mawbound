import * as Phaser from 'phaser';
import { Credits, finishEnding } from '../../core/ending';
import { townAt, MAX_STAGE } from '../../core/town';
import { PALETTE } from '../../data/palette';
import { MAW } from '../../data/town';
import { Dialogue } from '../../ui/Dialogue';
import { MenuInput } from '../../ui/input';
import { FONT } from '../assets';
import { session } from '../session';
import { Sfx } from '../sfx';
import { TownView } from '../TownView';
import { button } from '../../core/touch';
import { onTouch } from '../touch/input';
import { touchMode } from '../touch/mode';
import { showTouch } from '../touch/overlay';

/** Clear of every building and district. */
const BOX = { width: 200, height: 56 };
const LINES = 3;

/** The king talks, then the credits run while the town comes back. Ends in the town. */
export class EndingScene extends Phaser.Scene {
  private view!: TownView;
  private credits!: Credits;
  private dialogue: Dialogue | null = null;
  private menu!: MenuInput;
  private sfx!: Sfx;
  private box!: Phaser.GameObjects.Graphics;
  private title!: Phaser.GameObjects.BitmapText;
  private lines: Phaser.GameObjects.BitmapText[] = [];

  constructor() {
    super('ending');
  }

  create(): void {
    this.registry.set('practice', false);
    this.view = new TownView(this, townAt(MAX_STAGE));
    this.credits = new Credits(session.save);
    this.sfx = new Sfx(this);
    this.box = this.add.graphics().setDepth(20).fillStyle(PALETTE.k, 0.85)
      .fillRect(MAW.x - BOX.width / 2, MAW.y - BOX.height / 2, BOX.width, BOX.height).setVisible(false);
    const label = (y: number, color: number) =>
      this.add.bitmapText(MAW.x, MAW.y + y, FONT, '').setOrigin(0.5, 0).setTint(color).setDepth(21);
    this.title = label(-20, PALETTE.y).setScale(2);
    this.lines = Array.from({ length: LINES }, (_, i) => label(-2 + i * 10, PALETTE.W));
    this.menu = new MenuInput(this, {
      up: () => {}, down: () => {},
      confirm: () => this.press(),
      back: () => (this.dialogue ? this.dialogue.skip() : this.credits.skip()),
    });
    this.input.on('pointerdown', () => this.press());
    onTouch(this, (id) => { if (id === 'skip' && !this.dialogue) this.credits.skip(); });
    this.dialogue = new Dialogue(this, 'ending', () => {
      this.dialogue = null;
      this.box.setVisible(true);
      this.sfx.bell();
      this.show();
    });
  }

  private press(): void {
    if (this.dialogue) {
      this.dialogue.press();
      return;
    }
    const { at } = this.credits;
    this.credits.press();
    if (this.credits.at !== at) this.show();
  }

  override update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50) / 1000;
    this.menu.poll(dt);
    this.view.update(dt);
    if (this.dialogue) {
      this.dialogue.update(dt);
      return;
    }
    if (touchMode) showTouch({ stick: false, arrows: [], buttons: [button('skip', 'SKIP')] });
    if (this.credits.update(dt)) this.show();
    if (!this.credits.done) return;
    finishEnding(session.save);
    session.store();
    this.scene.start('town', {});
  }

  private show(): void {
    const { page, town } = this.credits;
    this.view.show(town);
    this.title.setText(page.title);
    this.lines.forEach((line, i) => line.setText(page.lines[i] ?? ''));
    if (page.returns) this.sfx.dawn();
  }

  /** Debug only: skips the talking, then the credits. */
  debugClear(): void {
    if (this.dialogue) this.dialogue.skip();
    else this.credits.skip();
  }

  debugState() {
    return { dialogue: this.dialogue !== null, page: this.credits.at, title: this.credits.page.title };
  }
}
