/** The alchemist's flask: brewed in town, drunk by itself on the next run. */
import { FLASKS, type FlaskKind } from '../data/forge';
import { placeOpen, staffed } from './helpers';
import type { SaveData } from './save';

export const flaskUses = (save: SaveData): number => 1 + (staffed(save, 'alchemist') ? 1 : 0);

/** One flask is ready at a time. Brewing another replaces it, and its herbs are gone. */
export function brew(save: SaveData, kind: FlaskKind): boolean {
  if (save.flask === kind || !placeOpen(save, 'alchemist') || save.resources.herbs < FLASKS[kind].herbs) return false;
  save.resources.herbs -= FLASKS[kind].herbs;
  save.flask = kind;
  return true;
}
