import { BossFight } from '../../src/core/bosses/fight';
import type { Ally } from '../../src/core/bosses/assists';
import { Field } from '../../src/core/field';
import { Focus } from '../../src/core/focus';
import type { Point } from '../../src/core/geometry';
import type { Circle } from '../../src/core/melee';
import { Player, type MoveInput } from '../../src/core/player';
import { Cage } from '../../src/core/setpieces/cage';
import { Lanes } from '../../src/core/setpieces/lanes';
import { Leeches } from '../../src/core/setpieces/leeches';
import { Sequence } from '../../src/core/setpieces/sequence';
import type { SetPiece, SetPieceWorld } from '../../src/core/setpieces/setpiece';
import type { BossDef } from '../../src/data/boss-types';
import { CHARTS } from '../../src/data/charts';
import { FIELD, FOCUS } from '../../src/data/combat';
import { PLAYER } from '../../src/data/player';
import type { WeaponDef } from '../../src/data/types';
import { STAFF } from '../../src/data/weapons';
import { DodgeBot, PLAN_STEP } from './bot';
import { followGold, FRAME } from './setpiece';

/** px of clear air the bot wants before it attacks, because that slows it down. */
const CALM = 14;
const PLAN_FRAMES = Math.round(PLAN_STEP / FRAME);

export interface Duel {
  won: boolean;
  hearts: number;
  seconds: number;
  pieces: string[];
  /** `phase:seconds` of each heart lost. */
  hits: string[];
}

const towards = (from: Point, to: Point): MoveInput => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.hypot(dx, dy) < 2 ? { moveX: 0, moveY: 0, aim: 0 } : { moveX: dx, moveY: dy, aim: 0 };
};

/**
 * A whole fight by the game's own rules: hearts are not given back, damage is only what the starting dagger
 * lands, and every set piece is played. Nobody helps unless `allies` says so.
 */
export function duel(def: BossDef, seed: number, allies: readonly Ally[] = [], weapon: WeaponDef = STAFF, limit = 900): Duel {
  const { room } = def;
  const player = new Player<Circle>(PLAYER, weapon, room, def.playerStart.x, def.playerStart.y);
  const focus = new Focus(FOCUS);
  const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
  const fight = new BossFight(def, field, { seed, intro: 1, allies });
  // Goes in while the boss rests or a leech lives, and keeps its distance while the boss attacks.
  const eager = new DodgeBot(room, Math.min(weapon.range, 60));
  const careful = new DodgeBot(room, 0, weapon.range);
  const out: Duel = { won: false, hearts: player.hearts, seconds: 0, pieces: [], hits: [] };
  const now: { piece: SetPiece | null } = { piece: null };
  let play: () => MoveInput | null = () => null;
  let move: MoveInput = { moveX: 0, moveY: 0, aim: 0 };
  let plan = 0;
  let frames = 0;
  let had = player.hearts;

  const start = (): void => {
    const step = field.runner!.waiting!;
    const world: SetPieceWorld = { player, boss: fight, focus, bounds: room };
    field.clear();
    player.halt();
    out.pieces.push(step.id);
    if (step.id === 'lanes') {
      const lanes = new Lanes(world, CHARTS[step.chart]);
      const press = followGold(lanes);
      now.piece = lanes;
      play = () => { press(); return null; };
    } else if (step.id === 'cage') {
      const cage = now.piece = new Cage(world, step.how);
      const away = { x: player.x < room.x + room.width / 2 ? player.x + 40 : player.x - 40, y: player.y };
      play = () => {
        // Six presses per second, if it was caught after all.
        if (frames % 10 === 0) cage.press(cage.want ?? 'left');
        return towards(player, away);
      };
    } else if (step.id === 'leeches') {
      const leeches = new Leeches(world, step.count, seed, step.look);
      now.piece = field.actor = leeches;
      play = () => null;
    } else if (step.id === 'sequence') {
      const tiles = new Sequence(world, seed, step.tiles);
      now.piece = tiles;
      play = () => {
        const next = tiles.path[tiles.part === 'show' ? 0 : tiles.step];
        if (!next) return null;
        const c = tiles.cell(next);
        return towards(player, { x: c.x + c.width / 2, y: c.y + c.height / 2 });
      };
    } else throw new Error(`The duel cannot play ${step.id}`);
  };

  while (out.seconds < limit && !player.dead && fight.state !== 'done') {
    out.seconds += FRAME;
    frames++;
    if (field.runner?.waiting && !now.piece) start();
    const { piece } = now;
    const foes: Circle[] = piece instanceof Leeches ? [...piece.enemies] : piece || !fight.hittable ? [] : [fight];
    const own = piece ? play() : null;
    if (piece?.locked) {
      player.rest(FRAME);
    } else {
      const gap = (t: Circle) => Math.hypot(t.x - player.x, t.y - player.y) - t.radius;
      const foe = [...foes].sort((a, b) => gap(a) - gap(b))[0];
      const bot = fight.open || piece instanceof Leeches ? eager : careful;
      bot.foe = foe ?? null;
      if (own) move = own;
      else if (--plan <= 0) {
        move = bot.decide(field, player);
        plan = PLAN_FRAMES;
      }
      const dash = player.dash.charges > 0 && !player.dash.active ? bot.dash(field, player) : null;
      if (dash) player.pressDash();
      const aim = foe ? Math.atan2(foe.y - player.y, foe.x - player.x) : 0;
      if (foe && gap(foe) < weapon.range && (fight.open || field.nearest > CALM)) player.pressAttack();
      for (const e of player.update(FRAME, { ...(dash ?? move), aim: dash ? dash.aim : aim }, foes)) {
        if (e.type !== 'hit') continue;
        focus.hit(gap(e.target));
        if (e.target === fight) fight.strike(0, e.damage);
        else if (piece instanceof Leeches) piece.enemies.find((l) => l === e.target)?.take(e.damage, e.angle, e.knockback);
      }
      field.update(FRAME, player, focus);
    }
    piece?.update(FRAME);
    if (piece?.phase === 'done') {
      piece.end();
      if (piece instanceof Leeches) field.actor = null;
      now.piece = null;
      field.clear();
      field.runner?.resume(fight.vitals.stunLeft);
    }
    fight.update(FRAME, player);
    if (player.hearts < had) out.hits.push(`${fight.phase + 1}:${Math.round(out.seconds)}`);
    had = player.hearts;
  }
  out.won = fight.state === 'done';
  out.hearts = player.hearts;
  return out;
}
