/** The forge: improving items and moving their levels. */
import { canPay, forge, forgeCost, forgeScale, levelOf, transfer, transferCost, type Cost } from '../core/forge';
import { FORGE } from '../data/forge';
import type { Item } from '../data/equipment';
import { session } from '../game/session';
import { defOf, itemLines, nameOf, RARITY_COLOR } from './gear-menus';
import { resourceLine, type MenuContext } from './menus';
import { paged } from './paged';
import type { PanelRow, PanelView } from './Panel';

const costText = (cost: Cost): string => Object.entries(cost).map(([r, n]) => `${n} ${r}`).join(', ');
const owned = (): Item[] => [...session.save.equipment, ...session.save.bag];
const bonus = (level: number): string => `EFFECT ${Math.round((forgeScale(level) - 1) * 100)}% STRONGER`;

export const forgeView = (context: MenuContext, page = 0) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const rows = owned().map((item): PanelRow => ({
    label: nameOf(item), tint: RARITY_COLOR[defOf(item).rarity],
    right: save.equipment.includes(item) ? 'WORN' : defOf(item).slot, note: itemLines(item),
    act: () => panel.open(forgeItemView(context, item)),
  }));
  return {
    title: 'FORGE', noteLines: 2,
    lines: [resourceLine(save), rows.length ? 'FORGING NEVER ADDS DAMAGE AND NEVER FAILS' : 'YOU HAVE NOTHING TO FORGE YET'],
    rows: [...paged(rows, page, (p) => panel.open(forgeView(context, p))), { label: 'BACK', act: () => panel.close() }],
    back: () => panel.close(),
  };
};

const forgeItemView = (context: MenuContext, item: Item) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(forgeView(context));
  const level = levelOf(item);
  const cost = forgeCost(save, item);
  const targets = owned().filter((i) => i !== item && i.slot === item.slot && levelOf(i) < level);
  return {
    title: nameOf(item), back,
    lines: [...itemLines(item), level ? bonus(level) : 'NOT FORGED', resourceLine(save)],
    rows: [
      cost
        ? { label: `FORGE TO +${level + 1}`, right: costText(cost), dim: !canPay(save, cost), note: bonus(level + 1),
          act: () => { if (forge(save, item)) session.store(); } }
        : { label: `AT THE LIMIT OF +${FORGE.max}`, dim: true },
      ...(targets.length ? [{ label: 'MOVE ITS LEVEL TO ANOTHER', act: () => panel.open(moveView(context, item)) }] : []),
      { label: 'BACK', act: back },
    ],
  };
};

const moveView = (context: MenuContext, from: Item, page = 0) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(forgeItemView(context, from));
  const rows = owned().filter((i) => i !== from && i.slot === from.slot && levelOf(i) < levelOf(from)).map((to): PanelRow => {
    const cost = transferCost(save, from, to);
    return {
      label: nameOf(to), right: costText(cost), dim: !canPay(save, cost), note: itemLines(to),
      act: () => { if (transfer(save, from, to)) { session.store(); panel.open(forgeItemView(context, to)); } },
    };
  });
  return {
    title: `MOVE +${levelOf(from)}`, back, noteLines: 2,
    lines: [`FROM ${defOf(from).name}`, resourceLine(save)],
    rows: [...paged(rows, page, (p) => panel.open(moveView(context, from, p))), { label: 'BACK', act: back }],
  };
};
