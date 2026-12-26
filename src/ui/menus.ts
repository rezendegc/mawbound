/** What each panel says and does. */
import { buy } from '../core/economy';
import { runMap } from '../data/maps';
import { standing } from '../core/helpers';
import type { SaveData } from '../core/save';
import { yardRows } from '../core/shop';
import { mawStage } from '../core/town';
import { KING_LINES, MAPS } from '../data/town';
import type { UpgradeId } from '../data/upgrades';
import { session } from '../game/session';
import { touchMode } from '../game/touch/mode';
import { paged } from './paged';
import type { Panel, PanelRow, PanelView } from './Panel';
import { replayView } from './replay-menus';
import { talentsRow } from './talent-menus';
import { featsView, wardrobeView } from './trophy-menus';

export interface MenuContext {
  panel: Panel;
  startRun(map: number): void;
  startAtCheckpoint(map: number): void;
  startAtBoss(map: number): void;
  startDepth(map: number, depth: number, atBoss: boolean): void;
  startRush(): void;
  startRematch(): void;
  /** Plays the opening of the oldest box, if there is one. */
  openBox(): void;
  exportSave(): void;
  importSave(): void;
  /** The save was replaced. */
  reload(): void;
  /** The king tells the story again. */
  tellStory(): void;
}

export const resourceLine = ({ resources: r }: SaveData): string =>
  `WOOD ${r.wood}  ORE ${r.ore}  HERBS ${r.herbs}  ESSENCE ${r.essence}`;

const closeRow = (panel: Panel): PanelRow => ({ label: 'BACK', act: () => panel.close() });

/** Asks before something that cannot be undone from here. "NO" is selected first. */
export const confirmView = (title: string, lines: string[], yes: string, act: () => void, back: () => void) =>
  (): PanelView => ({ title, lines, back, rows: [{ label: 'NO, GO BACK', act: back }, { label: yes, act }] });

export const yardView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const right = { buy: '', dear: '', maxed: 'MAX', needsDash: 'NEEDS DASH' };
  // A touch screen always attacks, so there is nothing to sell there.
  const rows: PanelRow[] = yardRows(save).filter((r) => !(touchMode && r.id === 'hold')).map((r) => ({
    label: `${r.name} ${r.level}/${r.max}`,
    middle: r.change,
    right: right[r.status] || `${r.cost} G`,
    note: r.text,
    dim: r.status !== 'buy',
    act: () => buyUpgrade(r.id),
  }));
  return { title: 'TRAINING YARD', lines: [`GOLD: ${save.gold}`], rows: [...rows, talentsRow(panel, () => panel.open(yardView(context))), closeRow(panel)], back: () => panel.close() };
};

function buyUpgrade(id: UpgradeId): void {
  if (buy(session.save, id)) session.store();
}

export const mapView = (context: MenuContext, page = 0) => (): PanelView => {
  const { panel } = context;
  const rows: PanelRow[] = MAPS.flatMap((map): PanelRow[] => {
    const { beaten, checkpoints, reached } = session.save;
    // Each map opens when the boss before it falls.
    if (map.id > 1 && !beaten.includes(map.id - 1)) return [{ label: `${map.id}. ${map.name}`, right: 'SEALED', dim: true }];
    if (map.bossOnly) {
      const allies = standing(session.save).map((h) => h.name);
      return [{
        label: `${map.id}. ${map.name}`, right: 'FACE VAEL', act: () => context.startAtBoss(map.id),
        note: allies.length ? `WITH YOU: ${allies.join(', ')}` : session.save.helpers.length ? 'YOU GO ALONE. THE TAVERN CAN SEND HELPERS' : undefined,
      }];
    }
    if (runMap(map.id).needsDash && !session.save.upgrades.dash) return [{ label: `${map.id}. ${map.name}`, right: 'NEEDS DASH', dim: true }];
    const from = checkpoints[map.id];
    const enter = { label: `${map.id}. ${map.name}`, right: 'ENTER', act: () => context.startRun(map.id) };
    return [
      enter,
      ...(from ? [{ label: `${map.id}. ${map.name}`, right: `START AT ARENA ${from + 1}`, act: () => context.startAtCheckpoint(map.id) }] : []),
      ...(reached.includes(map.id)
        ? [{ label: `${map.id}. ${map.name}`, right: 'START AT BOSS', act: () => context.startAtBoss(map.id) }] : []),
    ];
  });
  const replay: PanelRow[] = session.save.beaten.length
    ? [{ label: 'DEPTH AND CHALLENGES', note: 'OPTIONAL, HARDER FIGHTS', act: () => panel.open(replayView(context)) }] : [];
  return {
    title: 'THE MAW', back: () => panel.close(),
    rows: [...replay, ...paged(rows, page, (p) => panel.open(mapView(context, p))), closeRow(panel)],
  };
};

const feats = (c: MenuContext) => featsView(c, () => c.panel.open(keepView(c)));
const wardrobe = (c: MenuContext) => wardrobeView(c, () => c.panel.open(keepView(c)));

export const keepView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const again = () => panel.open(keepView(context));
  const newSave = confirmView('NEW SAVE', ['THIS STARTS OVER WITH NOTHING.', 'EXPORT FIRST TO KEEP THIS ONE.'],
    'YES, START OVER', () => { session.reset(); context.reload(); }, again);
  return {
    title: 'THE KEEP',
    lines: [...KING_LINES[mawStage(save) - 1]!, '', `RUNS: ${save.runs}  BOSSES BEATEN: ${save.beaten.length}/${MAPS.length}`,
      ...(save.firstDawn ? ['YOUR TITLE: FIRST DAWN'] : [])],
    rows: [
      closeRow(panel),
      { label: 'ASK THE KING WHAT HAPPENED', act: () => { panel.close(); context.tellStory(); } },
      { label: 'BOUNTIES AND FEATS', act: () => panel.open(feats(context)) },
      { label: 'WARDROBE', right: `${save.style} STYLE`, act: () => panel.open(wardrobe(context)) },
      { label: 'EXPORT SAVE AS TEXT', act: () => context.exportSave() },
      { label: 'IMPORT SAVE FROM TEXT', act: () => context.importSave() },
      { label: 'NEW SAVE', act: () => panel.open(newSave) },
    ],
    back: () => panel.close(),
  };
};

export const closedView = (panel: Panel, name: string, opensAfter: number) => (): PanelView =>
  ({ title: name, lines: [`IT OPENS AFTER BOSS ${opensAfter}.`], rows: [closeRow(panel)], back: () => panel.close() });
