/** Bounties, achievements and the wardrobe. */
import { CHOOSE } from './choose';
import { achievementCount } from '../core/rewards';
import { openStyleBox, toggleWear, unowned } from '../core/wardrobe';
import { COSMETICS, COSMETIC_KINDS, type CosmeticKind } from '../data/cosmetics';
import { ACHIEVEMENTS, BOUNTIES, STYLE } from '../data/rewards';
import { session } from '../game/session';
import type { MenuContext } from './menus';
import { paged } from './paged';
import type { PanelRow, PanelView } from './Panel';

export const featsView = (context: MenuContext, leave: () => void) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const rows: PanelRow[] = save.bounties.map((b) => {
    const def = BOUNTIES[b.kind];
    return { label: `BOUNTY: ${def.text}`, right: `${b.done}/${def.need}  +${def.tokens} STYLE` };
  });
  return {
    title: 'BOUNTIES AND FEATS',
    lines: [`STYLE TOKENS: ${save.style}`, `ACHIEVEMENTS: ${save.achievements.length}/${ACHIEVEMENTS.length}`],
    rows: [...rows, { label: 'ACHIEVEMENTS', act: () => panel.open(achievementView(context, leave)) }, { label: 'BACK', act: leave }],
    back: leave,
  };
};

const achievementView = (context: MenuContext, leave: () => void, page = 0) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(featsView(context, leave));
  const rows: PanelRow[] = ACHIEVEMENTS.map((a) => {
    const got = save.achievements.includes(a.id);
    return {
      label: a.name, right: got ? 'EARNED' : `${Math.min(a.at, achievementCount(save, a.stat))}/${a.at}`,
      note: `${a.text} - ${a.tokens} STYLE`, dim: !got,
    };
  });
  return {
    title: 'ACHIEVEMENTS', back,
    rows: [...paged(rows, page, (p) => panel.open(achievementView(context, leave, p))), { label: 'BACK', act: back }],
  };
};

export const wardrobeView = (context: MenuContext, leave: () => void, got = '') => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const left = unowned(save).length;
  const rows: PanelRow[] = COSMETIC_KINDS.map((kind) => {
    const all = COSMETICS.filter((c) => c.kind === kind);
    const on = all.find((c) => c.id === save.wearing[kind]);
    return {
      label: kind, middle: on?.name ?? '-', right: `${all.filter((c) => save.cosmetics.includes(c.id)).length}/${all.length}`,
      note: CHOOSE, act: () => panel.open(kindView(context, leave, kind)),
    };
  });
  return {
    title: 'WARDROBE', back: leave,
    lines: [`STYLE TOKENS: ${save.style}`, 'FROM NO-HIT PHASES, BOUNTIES AND ACHIEVEMENTS. LOOKS ONLY', ...(got ? [`YOU GOT: ${got}`] : [])],
    rows: [
      ...rows,
      {
        label: 'OPEN A STYLE BOX', right: left ? `${STYLE.box} STYLE` : 'ALL OWNED', dim: !left || save.style < STYLE.box,
        note: `ANY OF THE ${left} YOU DO NOT OWN, EQUAL ODDS. NEVER A DUPLICATE`,
        act: () => {
          const box = openStyleBox(save);
          if (!box) return;
          session.store();
          panel.open(wardrobeView(context, leave, box.name));
        },
      },
      { label: 'BACK', act: leave },
    ],
  };
};

const kindView = (context: MenuContext, leave: () => void, kind: CosmeticKind) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(wardrobeView(context, leave));
  const rows: PanelRow[] = COSMETICS.filter((c) => c.kind === kind && save.cosmetics.includes(c.id)).map((c) => ({
    label: c.name, right: save.wearing[kind] === c.id ? 'WORN' : '', note: c.text,
    act: () => { if (toggleWear(save, c.id)) session.store(); },
  }));
  return { title: kind, lines: rows.length ? [] : ['NOTHING YET'], rows: [...rows, { label: 'BACK', act: back }], back };
};
