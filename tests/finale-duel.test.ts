import { expect, it } from 'vitest';
import { VAEL_FINALE } from '../src/data/bosses/vael';
import { GLAIVE } from '../src/data/weapons';
import { duel } from './helpers/duel';

/** The glaive is a gift of boss 3, so everybody at the last gate has one. */
it.each([1, 2, 3, 4, 5, 6])('Vael falls to a player with no helpers, no upgrades and no items (seed %i)', (seed) => {
  const fight = duel(VAEL_FINALE, seed, [], GLAIVE);
  expect(fight, `hit at phase:seconds ${fight.hits.join(' ')}`).toMatchObject({ won: true });
  // Every set piece was played on the way, and the song came last.
  expect(new Set(fight.pieces)).toEqual(new Set(['lanes', 'cage', 'leeches', 'sequence']));
  expect(fight.pieces.at(-1)).toBe('lanes');
}, 60_000);
