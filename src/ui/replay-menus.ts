/** Depth tiers, the boss rush and the prologue rematch. */
import { goldFactor, openDepth } from '../core/depth';
import { oddsAt } from '../core/loot';
import { postgameOpen } from '../core/rush';
import { DEPTH, MODIFIERS } from '../data/depth';
import { RARITIES } from '../data/items';
import { runMap } from '../data/maps';
import { MAPS, type MapDef } from '../data/town';
import { session } from '../game/session';
import { mapView, type MenuContext } from './menus';
import type { PanelRow, PanelView } from './Panel';

const more = (depth: number): string => `+${Math.round((goldFactor(depth) - 1) * 100)}% GOLD`;

export const replayView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(mapView(context));
  const rows: PanelRow[] = MAPS.filter((m) => save.beaten.includes(m.id)).map((m) => ({
    label: `${m.id}. ${m.name}`, right: `DEPTH ${save.depth[m.id] ?? 0}/${DEPTH.max}`, act: () => panel.open(depthView(context, m)),
  }));
  if (postgameOpen(save)) {
    rows.push({
      label: 'BOSS RUSH', right: save.feats.rushBest ? `BEST ${save.feats.rushBest} S` : '',
      note: 'EVERY BOSS IN A ROW. ONE HEART BACK BETWEEN THEM', act: () => context.startRush(),
    }, {
      label: 'PROLOGUE REMATCH', right: save.feats.rematch ? 'WON' : '',
      note: 'VAEL AGAIN, WITH THE GEAR YOU REALLY EARNED', act: () => context.startRematch(),
    });
  }
  return { title: 'DEPTH AND CHALLENGES', rows: [...rows, { label: 'BACK', act: back }], back };
};

const depthView = (context: MenuContext, map: MapDef) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(replayView(context));
  const rows: PanelRow[] = MODIFIERS.slice(0, openDepth(save, map.id)).map((m, i) => ({
    label: `DEPTH ${i + 1}`, middle: `  ${m.name}`, right: i < (save.depth[map.id] ?? 0) ? 'CLEARED' : more(i + 1),
    note: m.text, act: () => panel.open(tierView(context, map, i + 1)),
  }));
  return { title: map.name, lines: ['EACH DEPTH KEEPS THE ONES ABOVE IT'], rows: [...rows, { label: 'BACK', act: back }], back };
};

const tierView = (context: MenuContext, map: MapDef, depth: number) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(depthView(context, map));
  const odds = oddsAt(depth);
  const dashless = !map.bossOnly && runMap(map.id).needsDash && !save.upgrades.dash;
  return {
    title: `${map.name} - DEPTH ${depth}`,
    lines: [
      `ENEMY HEALTH +${Math.round(DEPTH.health * depth * 100)}%  ${more(depth)}`,
      `BOXES: ${RARITIES.map((r) => `${r} ${Math.round(odds[r] * 1000) / 10}%`).join('  ')}`,
      ...MODIFIERS.slice(0, depth).map((m) => m.name),
    ],
    rows: [
      ...(map.bossOnly ? [] : [{
        label: 'RUN THE MAP', right: dashless ? 'NEEDS DASH' : '', dim: dashless,
        act: () => { if (!dashless) context.startDepth(map.id, depth, false); },
      }]),
      ...(map.bossOnly || save.reached.includes(map.id)
        ? [{ label: 'START AT BOSS', act: () => context.startDepth(map.id, depth, true) }] : []),
      { label: 'BACK', act: back },
    ],
    back,
  };
};
