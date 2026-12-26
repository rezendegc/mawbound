/** The talents in the training yard: one point each, from XP levels. */
import { freePoints, learn, respec } from '../core/economy';
import { TALENTS, type Branch } from '../data/talents';
import { session } from '../game/session';
import { paged } from './paged';
import type { Panel, PanelRow, PanelView } from './Panel';

/** Id, name, short line, and what the row says while selected. */
const BRANCHES: readonly [Branch, string, string, readonly string[]][] = [
  ['edge', 'EDGE', 'CLOSE RANGE', [
    'LONGER AND WIDER SWINGS, MORE FOCUS UP CLOSE',
    'HARDER HITS ON A RESTING BOSS, FASTER AFTER A GRAZE',
  ]],
  ['drift', 'DRIFT', 'DASH AND GRAZE', [
    'CHANGE HOW FAR YOUR DASH GOES AND WHERE IT AIMS',
    'GET MORE FOCUS AND SPEED FROM GRAZING BULLETS',
  ]],
  ['arcana', 'ARCANA', 'BURST, SIGHT AND RANGE', [
    'RESHAPE BURST: WIDER, CHEAPER, A CONE OR AN ECHO',
    'BRIGHTER WARNINGS AND MORE FOCUS FROM RANGED HITS',
  ]],
];

/** One short line, only when there is something to spend. */
export const pointsLine = (points: number): string => (points > 0 ? `TALENT POINTS TO SPEND: ${points}` : '');

const header = (): string[] => [`POINTS: ${freePoints(session.save)} - EACH TALENT COSTS 1. XP LEVELS GIVE POINTS`];

/** The yard's row that leads here. */
export const talentsRow = (panel: Panel, back: () => void): PanelRow => {
  const points = freePoints(session.save);
  return {
    label: 'TALENTS', right: points ? `${points} TO SPEND` : `${session.save.talents.length}/${TALENTS.length}`,
    note: 'NEW WAYS TO PLAY, BOUGHT WITH XP LEVELS', act: () => panel.open(talentsView(panel, back)),
  };
};

export const talentsView = (panel: Panel, back: () => void) => (): PanelView => {
  const rows: PanelRow[] = BRANCHES.map(([id, name, about, note]) => ({
    label: name, middle: about, note,
    right: `${session.save.talents.filter((t) => t.startsWith(`${id}.`)).length}/10`,
    act: () => panel.open(branchView(panel, back, id, name)),
  }));
  const again = () => panel.open(talentsView(panel, back));
  return {
    title: 'TALENTS', lines: header(), back, noteLines: 2,
    rows: [...rows, {
      label: 'UNLEARN ALL', note: 'FREE. EVERY POINT COMES BACK', dim: !session.save.talents.length,
      act: () => { respec(session.save); session.store(); again(); },
    }, { label: 'BACK', act: back }],
  };
};

const branchView = (panel: Panel, back: () => void, branch: Branch, name: string, page = 0) => (): PanelView => {
  const { save } = session;
  const free = freePoints(save);
  const up = () => panel.open(talentsView(panel, back));
  const rows: PanelRow[] = TALENTS.filter((t) => t.branch === branch).map((t) => {
    const owned = save.talents.includes(t.id);
    return {
      label: t.name, right: owned ? 'OWNED' : free > 0 ? '1 POINT' : 'LOCKED', note: t.text.toUpperCase(),
      dim: !owned && free <= 0,
      act: () => { if (learn(save, t.id)) session.store(); },
    };
  });
  return {
    title: name, lines: header(), back: up,
    rows: [...paged(rows, page, (p) => panel.open(branchView(panel, back, branch, name, p))), { label: 'BACK', act: up }],
  };
};
