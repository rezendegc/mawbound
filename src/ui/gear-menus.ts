/** The kit (what is worn and carried), boxes, the merchant and crafting. */
import { buyWeapon } from '../core/economy';
import { affixText, boxPrice, buyBox, craft, craftable, dustFor, grind, merchantMap, takeOff, wear } from '../core/loot';
import { levelOf } from '../core/forge';
import { slotResource } from '../core/helpers';
import { weaponSlots } from '../core/unlocks';
import { SPELLS } from '../data/abilities';
import { SLOTS, type Item, type Slot } from '../data/equipment';
import { BOXES, itemDef, RARITIES, RARITY, SAFETY, type ItemDef, type Rarity } from '../data/items';
import { PALETTE } from '../data/palette';
import { WEAPON_PRICES, WEAPONS } from '../data/weapons';
import { session } from '../game/session';
import { spellView, weaponView } from './loadout-menus';
import { resourceLine, type MenuContext } from './menus';
import type { PanelRow, PanelView } from './Panel';

export const RARITY_COLOR: Readonly<Record<Rarity, number>> = {
  common: PALETTE.W, uncommon: PALETTE.e, rare: PALETTE.c, epic: PALETTE.m, legendary: PALETTE.y,
};

/** Rows of a list shown at once. */
const PAGE = 11;

export const oddsLine = (): string =>
  RARITIES.map((r) => `${r} ${Math.round(RARITY[r].chance * 100)}%`).join('  ');

export const defOf = (item: Item): ItemDef => itemDef(item.def)!;
/** The name, with its forge level. */
export const nameOf = (item: Item): string => `${defOf(item).name}${levelOf(item) ? ` +${levelOf(item)}` : ''}`;
const best = (a: ItemDef, b: ItemDef) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity);
const wornIn = (slot: Slot): Item | undefined => session.save.equipment.find((i) => i.slot === slot);

/** What an item does, on one or two lines. */
export const itemLines = (item: Item): string[] => [defOf(item).text, ...(item.affixes.length ? [affixText(item)] : [])];

function compare(item: Item): string[] {
  const now = wornIn(item.slot);
  return [...itemLines(item), ...(now ? [`WORN NOW: ${defOf(now).name} - ${defOf(now).text}`, ...itemLines(now).slice(1)] : ['NOTHING WORN HERE NOW'])];
}

/** A long list, a page at a time. */
export function paged(rows: PanelRow[], page: number, go: (page: number) => void): PanelRow[] {
  if (rows.length <= PAGE) return rows;
  const pages = Math.ceil(rows.length / PAGE);
  return [...rows.slice(page * PAGE, (page + 1) * PAGE),
    { label: `MORE (${page + 1}/${pages})`, act: () => go((page + 1) % pages) }];
}

export const kitView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const rows: PanelRow[] = SLOTS.map((slot) => {
    const item = wornIn(slot);
    const spare = save.bag.filter((i) => i.slot === slot).length;
    return {
      label: slot === 'weapon' ? 'WEAPON CHARM' : slot, middle: item ? nameOf(item) : '-', tint: item && RARITY_COLOR[defOf(item).rarity],
      right: spare ? `${spare} IN BAG` : '', dim: !item && !spare,
      note: item ? itemLines(item) : spare ? 'PRESS E TO CHOOSE ONE' : 'BOXES FROM BOSSES HOLD ITEMS',
      act: () => panel.open(slotView(context, slot)),
    };
  });
  const held = Array.from({ length: weaponSlots(save) }, (_, i): PanelRow => ({
    label: i ? 'SECOND WEAPON' : 'WEAPON IN HAND', middle: WEAPONS.find((w) => w.id === save.loadout[i])?.name ?? '-',
    right: `${save.weapons.length} OWNED`, note: 'PRESS E TO CHOOSE', act: () => panel.open(weaponView(context, i)),
  }));
  if (save.abilities.includes('spells')) {
    held.push({ label: 'SPELL', middle: SPELLS[save.spell].name, note: SPELLS[save.spell].text, act: () => panel.open(spellView(context)) });
  }
  // Forged items are only ground one at a time.
  const spare = save.bag.filter((i) => !levelOf(i) && ['common', 'uncommon'].includes(defOf(i).rarity));
  return {
    title: 'YOUR KIT', noteLines: 2,
    lines: [`GOLD: ${save.gold}  DUST: ${save.dust}  BAG: ${save.bag.length}/${BOXES.bag}`, resourceLine(save)],
    rows: [
      ...held, ...rows,
      { label: 'OPEN A BOX', right: String(save.boxes.length), dim: !save.boxes.length, act: () => context.openBox() },
      ...(spare.length ? [{
        label: 'TURN ALL COMMON AND UNCOMMON SPARES INTO DUST', right: `+${spare.reduce((s, i) => s + dustFor(i), 0)}`,
        act: () => { for (const i of spare) grind(save, i); session.store(); },
      }] : []),
      { label: 'BACK', act: () => panel.close() },
    ],
    back: () => panel.close(),
  };
};

const slotView = (context: MenuContext, slot: Slot, page = 0) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(kitView(context));
  const items = save.bag.filter((i) => i.slot === slot).sort((a, b) => best(defOf(a), defOf(b)));
  const now = wornIn(slot);
  const rows = paged(items.map((item) => ({
    label: nameOf(item), tint: RARITY_COLOR[defOf(item).rarity], right: defOf(item).rarity, note: compare(item),
    act: () => panel.open(itemView(context, item)),
  })), page, (p) => panel.open(slotView(context, slot, p)));
  return {
    title: slot, noteLines: 4, back,
    lines: [now ? `WORN: ${defOf(now).name}` : 'NOTHING WORN'],
    rows: [
      ...rows,
      ...(now ? [{ label: 'TAKE IT OFF', act: () => { takeOff(save, slot); session.store(); back(); } }] : []),
      { label: 'BACK', act: back },
    ],
  };
};

const itemView = (context: MenuContext, item: Item) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(slotView(context, item.slot));
  return {
    title: nameOf(item), lines: compare(item), back,
    rows: [
      { label: 'WEAR IT', act: () => { wear(save, item); session.store(); panel.open(kitView(context)); } },
      { label: 'TURN IT INTO DUST', right: `+${dustFor(item)}`, act: () => { grind(save, item); session.store(); back(); } },
      { label: 'BACK', act: back },
    ],
  };
};

export const merchantView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const map = merchantMap(save);
  const weapons: PanelRow[] = WEAPONS.filter((w) => w.id in WEAPON_PRICES).map((w) => {
    const owned = save.weapons.includes(w.id);
    const price = WEAPON_PRICES[w.id]!;
    return {
      label: w.name, right: owned ? 'OWNED' : `${price} G`, dim: owned || save.gold < price,
      note: owned ? 'CHOOSE WHAT TO HOLD IN YOUR KIT (I)' : w.text,
      act: () => { if (buyWeapon(save, w.id)) session.store(); },
    };
  });
  const box: PanelRow = map === null
    ? { label: 'BOX', right: 'AFTER THE FIRST BOSS', dim: true, note: 'HOLDS AN ITEM FROM A MAP YOU HAVE BEATEN' }
    : {
      label: `BOX FROM MAP ${map}`, middle: `${save.stock} LEFT`, right: `${boxPrice(map)} G`,
      dim: !save.stock || save.gold < boxPrice(map), note: `REFILLED EVERY ${BOXES.refresh} RUNS`,
      act: () => { if (buyBox(save, map)) session.store(); },
    };
  const { epic, legendary } = save.safety.merchant;
  return {
    title: 'MERCHANT',
    lines: [
      `GOLD: ${save.gold}  DUST: ${save.dust}`, resourceLine(save), oddsLine(),
      `EPIC OR BETTER WITHIN ${SAFETY.epic - epic} BOXES, LEGENDARY WITHIN ${SAFETY.legendary - legendary}`,
    ],
    rows: [
      ...weapons, box,
      { label: 'OPEN A BOX', right: String(save.boxes.length), dim: !save.boxes.length, act: () => context.openBox() },
      { label: 'CRAFT AN ITEM', dim: !save.pools.length, note: 'CHOOSE ANY ITEM FROM MAPS WHOSE BOXES YOU HAVE OPENED',
        act: () => { if (save.pools.length) panel.open(craftView(context)); } },
      { label: 'BACK', act: () => panel.close() },
    ],
    back: () => panel.close(),
  };
};

const craftView = (context: MenuContext, page = 0) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(merchantView(context));
  const rows = craftable(save).sort(best).map((d): PanelRow => {
    const cost = RARITY[d.rarity].craft;
    const from = slotResource(save, d.slot);
    const can = save.dust >= cost.dust && save.resources[from] >= cost.materials && save.bag.length < BOXES.bag;
    return {
      label: d.name, middle: `     ${d.slot}`, right: `${cost.dust} DUST, ${cost.materials} ${from}`,
      tint: can ? RARITY_COLOR[d.rarity] : undefined, dim: !can, note: d.text,
      act: () => { if (craft(save, d.id)) session.store(); },
    };
  });
  return {
    title: 'CRAFT', lines: [`DUST: ${save.dust}`, resourceLine(save)], back,
    rows: [...paged(rows, page, (p) => panel.open(craftView(context, p))), { label: 'BACK', act: back }],
  };
};
