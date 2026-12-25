import { ABILITIES } from '../data/abilities';
import { PLAYER } from '../data/player';
import { PROLOGUE } from '../data/prologue';
import { AFTER_BOSS, DAWN_SCENES, SCENES, type Line, type SceneId } from '../data/story';
import { UPGRADES } from '../data/upgrades';
import { WEAPONS } from '../data/weapons';
import type { SaveData } from './save';
import { finalStats, type Stats } from './stats';
import type { Loadout } from './unlocks';

/** The king's champion: every upgrade, every ability, and hits that hurt twice as much. */
export function championStats(): Stats {
  const upgrades = Object.fromEntries(UPGRADES.map((u) => [u.id, u.max]));
  const stats = finalStats({ upgrades, equipment: [], talents: [], abilities: ABILITIES.map((a) => a.id) });
  return { ...stats, player: { ...stats.player, hearts: PROLOGUE.hearts, hitCost: PROLOGUE.hitCost } };
}

export const championLoadout = (): Loadout => ({
  weapons: PROLOGUE.weapons.map((id) => WEAPONS.find((w) => w.id === id)!),
  abilities: new Set(ABILITIES.map((a) => a.id)),
  spell: 'nova',
});

/** Hearts left once everything is gone. */
export const STRIPPED_HEARTS = PLAYER.hearts;

/** Win or lose, the save has nothing. A win is remembered. */
export function finishPrologue(save: SaveData, won: boolean): SceneId {
  save.prologue = true;
  if (won) save.firstDawn = true;
  return kingScene(save);
}

export const kingScene = (save: SaveData): SceneId => (save.firstDawn ? 'kingWin' : 'kingLoss');

/** What is said in a scene. Whoever won the prologue hears other words. */
export const linesOf = (id: SceneId, save: Pick<SaveData, 'firstDawn'>): readonly Line[] =>
  (save.firstDawn && DAWN_SCENES[id]) || SCENES[id];

/** Marks a scene as seen. Returns false if it already was. */
export function firstTime(save: SaveData, id: SceneId): boolean {
  if (save.seen.includes(id)) return false;
  save.seen.push(id);
  return true;
}

/** The scene waiting in town, if any. Marks it as seen. */
export function nextTownScene(save: SaveData): SceneId | null {
  const next = AFTER_BOSS.find(({ map, scene }) => save.beaten.includes(map) && !save.seen.includes(scene));
  return next && firstTime(save, next.scene) ? next.scene : null;
}

/** Breaks text into lines of at most `width` characters, at spaces. */
export function wrap(text: string, width: number): string[] {
  const lines = [''];
  for (const word of text.split(' ')) {
    const last = lines.at(-1)!;
    if (!last) lines[lines.length - 1] = word;
    else if (last.length + 1 + word.length <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}
