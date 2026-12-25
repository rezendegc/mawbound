import { chartPath, isStriped, neighbor, sectionAt, type LaneKey } from '../../src/core/setpieces/chart';
import type { Lanes } from '../../src/core/setpieces/lanes';
import type { SetPiece, SetPieceWorld } from '../../src/core/setpieces/setpiece';
import { Focus } from '../../src/core/focus';
import { Player } from '../../src/core/player';
import { Vitals } from '../../src/core/vitals';
import { ARENA } from '../../src/data/arena';
import { FOCUS } from '../../src/data/combat';
import { PLAYER } from '../../src/data/player';
import { LANES } from '../../src/data/setpieces';
import { DAGGER } from '../../src/data/weapons';

export const FRAME = 1 / 60;

export function world(health = 1000) {
  const player = new Player(PLAYER, DAGGER, ARENA, ARENA.playerStart.x, ARENA.playerStart.y);
  const boss = { x: 240, y: 140, vitals: new Vitals(health) };
  return { player, boss, focus: new Focus(FOCUS), bounds: ARENA } satisfies SetPieceWorld;
}

/** Runs until the set piece is done, or for `limit` seconds. Returns the seconds used. */
export function run(piece: SetPiece, player: Player, each: (time: number) => void = () => {}, limit = 60): number {
  let time = 0;
  while (piece.phase !== 'done' && time < limit) {
    each(time);
    player.rest(FRAME);
    piece.update(FRAME);
    time += FRAME;
  }
  return time;
}

const KEYS: LaneKey[] = ['left', 'right', 'up', 'down'];

/** Follows the gold path, pressing `late` seconds after each beat. Call the result once per frame. */
export function followGold(piece: Lanes, late = 0): () => void {
  const { chart } = piece;
  const path = chartPath(chart, true)!;
  let next = 0;
  return () => {
    while (next < chart.rows.length && piece.clock.position + FRAME / 2 >= next * piece.clock.beatTime + late) {
      const { from, layout } = sectionAt(chart, next);
      const at = next > from ? path[next - 1]! : LANES.start;
      if (isStriped(chart.rows[next]!)) piece.press('dash');
      else if (path[next] !== at) piece.press(KEYS.find((k) => neighbor(layout, at, k) === path[next])!);
      next++;
    }
  };
}
