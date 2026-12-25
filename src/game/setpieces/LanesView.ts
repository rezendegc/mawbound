import * as Phaser from 'phaser';
import { CROSS, isStriped } from '../../core/setpieces/chart';
import type { Lanes } from '../../core/setpieces/lanes';
import { PALETTE } from '../../data/palette';
import { LANES } from '../../data/setpieces';
import { drawNotes } from './notes';
import { text, type SetPieceView, type Stage } from './view';

const POP = 0.18;

/** The rhythm section: squares that pulse on the beat, falling notes, and a sound for every step. */
export class LanesView implements SetPieceView {
  readonly targets = [];
  private readonly piece: Lanes;
  private readonly stage: Stage;
  private readonly shade: Phaser.GameObjects.Graphics;
  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly notes: Phaser.GameObjects.Graphics;
  private readonly over: Phaser.GameObjects.Graphics;
  private readonly count: Phaser.GameObjects.BitmapText;
  private readonly gold: Phaser.GameObjects.BitmapText;
  /** Seconds left of each square's flash, and its color. */
  private readonly pops = LANES.notes.row.map(() => ({ left: 0, color: 0 }));
  private dashLeft = 0;

  constructor(piece: Lanes, stage: Stage) {
    const { scene } = stage;
    this.piece = piece;
    this.stage = stage;
    const { x, y } = piece.lookAt;
    this.shade = scene.add.graphics().setDepth(2.5);
    this.shade.fillStyle(PALETTE.k, 0.75).fillRect(x - 300, y - 200, 600, 400);
    this.floor = scene.add.graphics().setDepth(3);
    this.notes = scene.add.graphics().setDepth(4);
    this.over = scene.add.graphics().setDepth(45);
    this.count = text(scene, x, y - 14, '', PALETTE.W, 4);
    this.gold = scene.add.bitmapText(x + 196, y - 100, 'font', '').setOrigin(1, 0).setTint(PALETTE.y).setDepth(94);
  }

  update(dt: number): void {
    const { piece } = this;
    for (const e of piece.takeEvents()) this.react(e);
    const shown = piece.phase === 'intro' ? piece.progress : piece.phase === 'outro' ? 1 - piece.progress : 1;
    for (const g of [this.shade, this.floor, this.notes]) g.setAlpha(shown);
    for (const p of this.pops) p.left = Math.max(0, p.left - dt);
    this.dashLeft = Math.max(0, this.dashLeft - dt);

    // 1 on the beat, fading to 0 before the next one.
    const beat = piece.clock.beat;
    const pulse = (1 - (beat - Math.floor(beat))) ** 2;
    this.drawSquares(pulse, beat);
    this.notes.clear();
    if (piece.phase === 'play') drawNotes(this.notes, piece);
    this.drawPlayer(pulse);
    const sprite = this.stage.boss.sprite;
    sprite.setScale(1 + 0.12 * pulse, 1 - 0.12 * pulse);

    const waiting = piece.phase !== 'play' ? 0 : beat < 0 ? -beat : piece.waiting;
    this.count.setText(waiting > 0 ? String(Math.min(LANES.countIn, Math.ceil(waiting))) : '').setAlpha(0.3 + 0.7 * pulse);
    this.gold.setText(`GOLD ${piece.golds}/${piece.goldTotal}`);
  }

  destroy(): void {
    this.stage.boss.sprite.setScale(1);
    for (const o of [this.shade, this.floor, this.notes, this.over, this.count, this.gold]) o.destroy();
  }

  private react(e: ReturnType<Lanes['takeEvents']>[number]): void {
    const { fx, sfx, boss } = this.stage;
    const { piece } = this;
    const scale = LANES.notes[piece.layout];
    switch (e.type) {
      case 'step':
        sfx.pluck(scale[e.square]!);
        this.pop(e.square, PALETTE.c);
        break;
      case 'gold': {
        const at = piece.squares[e.square]!;
        sfx.chime(scale[e.square]!);
        this.pop(e.square, PALETTE.y);
        fx.spark(at.x, at.y, 6);
        fx.number(boss.x, boss.y - 18, LANES.goldDamage, PALETTE.y);
        break;
      }
      case 'dash':
        sfx.whoosh(e.good);
        this.dashLeft = POP;
        if (e.good) for (let i = 0; i < piece.squares.length; i++) this.pop(i, PALETTE.W);
        break;
      case 'turn':
        sfx.swap();
        for (let i = 0; i < piece.squares.length; i++) this.pop(i, PALETTE.c);
        break;
      case 'hit':
        fx.hurt(this.stage.playerSprite);
        sfx.thud();
        break;
      case 'beat':
        // The count-in is counted out loud.
        if (e.beat < 0 || piece.waiting > 0) sfx.tick(((e.beat % 4) + 4) % 4 === 0);
    }
  }

  private pop(square: number, color: number): void {
    this.pops[square] = { left: POP, color };
  }

  private drawSquares(pulse: number, beat: number): void {
    const { piece } = this;
    const { layout, chart: { rows } } = piece;
    const { size, fall, visible } = LANES[layout];
    const g = this.floor.clear();
    const half = size / 2;
    const first = piece.squares[0]!;
    const last = piece.squares[4]!;
    if (layout === 'row') {
      g.fillStyle(PALETTE.g, 0.6).fillRect(first.x - half, first.y - fall, last.x - first.x + size, fall);
      // Lines that fall with the notes, one per beat, brighter on the first beat of a bar.
      for (let b = Math.ceil(beat); b <= beat + visible; b++) {
        const y = first.y - ((b - beat) / visible) * fall;
        g.fillStyle(PALETTE.d, b % 4 === 0 ? 0.9 : 0.35).fillRect(first.x - half, Math.round(y), last.x - first.x + size, 1);
      }
    } else {
      CROSS.forEach(([dx, dy], i) => {
        if (!dx && !dy) return;
        const s = piece.squares[i]!;
        const w = dx ? fall : size;
        const h = dy ? fall : size;
        g.fillStyle(PALETTE.g, 0.6).fillRect(s.x + (dx * fall) / 2 - w / 2, s.y + (dy * fall) / 2 - h / 2, w, h);
      });
    }
    piece.squares.forEach((s, i) => {
      const grow = Math.round(pulse * 2);
      const box = [s.x - half + 1 - grow, s.y - half + 1 - grow, size - 2 + grow * 2, size - 2 + grow * 2] as const;
      g.fillStyle(PALETTE.w).fillRect(...box);
      const pop = this.pops[i]!;
      if (pop.left > 0) g.fillStyle(pop.color, 0.8 * (pop.left / POP)).fillRect(...box);
      // A red about to land fills its square, like every other floor danger.
      const near = Math.ceil(beat);
      const cell = piece.phase === 'play' ? rows[near]?.[i] : undefined;
      if (cell === 'x' || cell === '=') g.fillStyle(PALETTE.r, 0.45 * (1 - (near - beat))).fillRect(...box);
      const landed = piece.phase === 'play' ? rows[Math.floor(beat)]?.[i] : undefined;
      const long = landed === '=' && rows[Math.floor(beat) + 1]?.[i] === '=';
      if (long) g.fillStyle(PALETTE.r, 0.8).fillRect(...box);
      else if (landed === 'x' || landed === '=') g.fillStyle(PALETTE.r, 0.9 * pulse).fillRect(...box);
      const here = i === piece.square;
      g.lineStyle(here ? 2 : 1, here ? PALETTE.c : PALETTE.d, here ? 1 : 0.5 + 0.5 * pulse).strokeRect(...box);
    });
  }

  private drawPlayer(pulse: number): void {
    const { piece, over } = this;
    const { x, y } = piece.squares[piece.square]!;
    over.clear();
    if (piece.clock.beat < piece.safeUntil) {
      over.lineStyle(2, PALETTE.c, 0.5 + 0.5 * pulse).strokeCircle(x, y, 17);
    }
    if (this.dashLeft > 0) over.lineStyle(3, PALETTE.W, this.dashLeft / POP).strokeCircle(x, y, 12 + 40 * (1 - this.dashLeft / POP));
    const row = piece.chart.rows[Math.ceil(piece.clock.beat)];
    if (piece.phase === 'play' && row && isStriped(row)) over.lineStyle(1, PALETTE.W, 1 - pulse).strokeCircle(x, y, 14 + 14 * pulse);
  }
}
