/** What each panel says and does. */
import { buy, buyWeapon } from '../core/economy';
import { yardRows } from '../core/shop';
import { mawStage } from '../core/town';
import { KING_LINES, MAPS } from '../data/town';
import { WEAPON_PRICES, WEAPONS } from '../data/weapons';
import type { UpgradeId } from '../data/upgrades';
import { session } from '../game/session';
import type { Panel, PanelRow, PanelView } from './Panel';

export interface MenuContext {
  panel: Panel;
  startRun(map: number): void;
  startAtCheckpoint(map: number): void;
  startAtBoss(map: number): void;
  exportSave(): void;
  importSave(): void;
  /** The save was replaced. */
  reload(): void;
}

const closeRow = (panel: Panel): PanelRow => ({ label: 'BACK', act: () => panel.close() });

/** Asks before something that cannot be undone from here. "NO" is selected first. */
export const confirmView = (title: string, lines: string[], yes: string, act: () => void, back: () => void) =>
  (): PanelView => ({ title, lines, back, rows: [{ label: 'NO, GO BACK', act: back }, { label: yes, act }] });

export const yardView = ({ panel }: MenuContext) => (): PanelView => {
  const { save } = session;
  const right = { buy: '', dear: '', maxed: 'MAX', needsDash: 'NEEDS DASH' };
  const rows: PanelRow[] = yardRows(save).map((r) => ({
    label: `${r.name} ${r.level}/${r.max}`,
    middle: r.change,
    right: right[r.status] || `${r.cost} G`,
    note: r.text,
    dim: r.status !== 'buy',
    act: () => buyUpgrade(r.id),
  }));
  return { title: 'TRAINING YARD', lines: [`GOLD: ${save.gold}`], rows: [...rows, closeRow(panel)], back: () => panel.close() };
};

function buyUpgrade(id: UpgradeId): void {
  if (buy(session.save, id)) session.store();
}

export const merchantView = ({ panel }: MenuContext) => (): PanelView => {
  const { save } = session;
  const rows: PanelRow[] = WEAPONS.filter((w) => w.id in WEAPON_PRICES).map((w) => {
    const owned = save.weapons.includes(w.id);
    const price = WEAPON_PRICES[w.id]!;
    return {
      label: w.name, right: owned ? 'OWNED' : `${price} G`, dim: owned || save.gold < price,
      note: owned ? 'SWAP WITH E DURING A RUN' : 'LONGER REACH, HITS SEVERAL ENEMIES',
      act: () => { if (buyWeapon(save, w.id)) session.store(); },
    };
  });
  return { title: 'MERCHANT', lines: [`GOLD: ${save.gold}`], rows: [...rows, closeRow(panel)], back: () => panel.close() };
};

export const mapView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const rows: PanelRow[] = MAPS.flatMap((map): PanelRow[] => {
    const { beaten, checkpoints, reached } = session.save;
    if (!map.built) {
      // Beating the boss before it would open this map, so say why it does not.
      const open = beaten.includes(map.id - 1);
      return [{ label: `${map.id}. ${map.name}`, right: open ? 'NOT BUILT YET' : 'SEALED', dim: true }];
    }
    const from = checkpoints[map.id];
    const enter = { label: `${map.id}. ${map.name}`, right: 'ENTER', act: () => context.startRun(map.id) };
    return [
      enter,
      ...(from ? [{ label: `${map.id}. ${map.name}`, right: `START AT ARENA ${from + 1}`, act: () => context.startAtCheckpoint(map.id) }] : []),
      ...(reached.includes(map.id)
        ? [{ label: `${map.id}. ${map.name}`, right: 'START AT BOSS', act: () => context.startAtBoss(map.id) }] : []),
    ];
  });
  return { title: 'THE MAW', rows: [...rows, closeRow(panel)], back: () => panel.close() };
};

export const keepView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const again = () => panel.open(keepView(context));
  const newSave = confirmView('NEW SAVE', ['THIS STARTS OVER WITH NOTHING.', 'EXPORT FIRST TO KEEP THIS ONE.'],
    'YES, START OVER', () => { session.reset(); context.reload(); }, again);
  return {
    title: 'THE KEEP',
    lines: [...KING_LINES[mawStage(save) - 1]!, '', `RUNS: ${save.runs}  BOSSES BEATEN: ${save.beaten.length}/${MAPS.length}`],
    rows: [
      closeRow(panel),
      { label: 'EXPORT SAVE AS TEXT', act: () => context.exportSave() },
      { label: 'IMPORT SAVE FROM TEXT', act: () => context.importSave() },
      { label: 'NEW SAVE', act: () => panel.open(newSave) },
    ],
    back: () => panel.close(),
  };
};

export const closedView = (panel: Panel, name: string, opensAfter: number) => (): PanelView =>
  ({ title: name, lines: ['THIS PLACE IS NOT BUILT YET.', `IN THE FULL GAME IT OPENS AFTER BOSS ${opensAfter}.`], rows: [closeRow(panel)], back: () => panel.close() });
