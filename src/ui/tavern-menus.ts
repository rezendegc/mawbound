/** The tavern (hiring and sending helpers) and the alchemist (flasks). */
import { brew, flaskUses } from '../core/flask';
import {
  assign, candidate, hire, hirePrice, isFrayed, placeOpen, placeSize, repeatLast, siteOf, skillOf, standing, traitsOf,
  workersAt, yieldOf, type Helper,
} from '../core/helpers';
import { FLASKS, type FlaskKind } from '../data/forge';
import { ASSISTS, HELPERS, SITES, STAFF, type PlaceId } from '../data/helpers';
import { PALETTE } from '../data/palette';
import { session } from '../game/session';
import { resourceLine, type MenuContext } from './menus';
import type { PanelRow, PanelView } from './Panel';

const placeName = (id: PlaceId): string => (SITES.find((s) => s.id === id) ?? STAFF.find((s) => s.id === id)!).name;
const traitLine = (h: Helper): string[] => traitsOf(h).map((t) => `${t.name}: ${t.text}`);

export const tavernView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const rows: PanelRow[] = save.helpers.map((h) => ({
    label: h.name, middle: `${h.job} ${skillOf(h)}`,
    right: h.caged ? 'CAGED' : h.at ? placeName(h.at) : 'RESTING',
    tint: h.caged ? PALETTE.m : undefined, dim: h.caged,
    note: h.caged ? ['PULLED INTO THE MAW. A DOOR ON YOUR NEXT RUN LEADS TO THEM.'] : traitLine(h),
    act: h.caged ? undefined : () => panel.open(assignView(context, h.id)),
  }));
  const next = candidate(save);
  if (next) {
    rows.push({
      label: `HIRE ${next.name}`, middle: next.job, right: `${hirePrice(save)} G`, dim: save.gold < hirePrice(save),
      note: traitLine(next), act: () => { if (hire(save)) session.store(); },
    });
  }
  if (save.helpers.some((h) => !h.at && !h.caged && h.last)) {
    rows.push({ label: 'REPEAT LAST', note: 'SENDS EVERYONE RESTING BACK', act: () => { repeatLast(save); session.store(); } });
  }
  return {
    title: 'TAVERN', noteLines: 2,
    lines: [`GOLD: ${save.gold}  HELPERS: ${save.helpers.length}/${HELPERS.max}`, resourceLine(save),
      'A SHIFT PASSES WHEN A RUN ENDS'],
    rows: [...rows, { label: 'BACK', act: () => panel.close() }],
    back: () => panel.close(),
  };
};

const assignView = (context: MenuContext, id: number) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const h = save.helpers[id]!;
  const back = () => panel.open(tavernView(context));
  const places = [...SITES, ...STAFF].filter((p) => placeOpen(save, p.id));
  const rows: PanelRow[] = places.map((p) => {
    const site = siteOf(p.id);
    const there = workersAt(save, p.id).length;
    const frayed = site && isFrayed(save, site);
    const taken = p.id === 'gate' && standing(save).find((o) => o !== h && o.job === h.job);
    return {
      label: p.name, middle: site ? `+${yieldOf(save, h, site)} ${site.resource}` : '',
      right: `${there}/${placeSize(p.id)}${frayed ? ' FRAYED' : ''}`, tint: frayed ? PALETTE.m : undefined,
      dim: h.at !== p.id && (there >= placeSize(p.id) || !!taken),
      note: taken ? `${taken.name} IS COMING ALREADY. ONE ${h.job} IS ENOUGH`
        : p.id === 'gate' ? `AGAINST VAEL: ${ASSISTS[h.job].text}`
        : !site ? STAFF.find((s) => s.id === p.id)!.bonus
        : frayed ? `MORE YIELD, ${Math.round(HELPERS.frayedRisk * 100)}% A SHIFT THAT SOMEONE HERE IS PULLED IN` : 'SAFE',
      act: () => { if (assign(save, id, p.id)) { session.store(); back(); } },
    };
  });
  return {
    title: h.name, back, lines: traitLine(h),
    rows: [...rows, { label: 'REST', act: () => { assign(save, id, null); session.store(); back(); } }, { label: 'BACK', act: back }],
  };
};

export const alchemistView = ({ panel }: MenuContext) => (): PanelView => {
  const { save } = session;
  const rows: PanelRow[] = (Object.keys(FLASKS) as FlaskKind[]).map((kind) => {
    const flask = FLASKS[kind];
    const ready = save.flask === kind;
    return {
      label: flask.name, right: ready ? 'READY' : `${flask.herbs} HERBS`,
      dim: !ready && save.resources.herbs < flask.herbs, note: flask.text,
      act: () => { if (brew(save, kind)) session.store(); },
    };
  });
  return {
    title: 'ALCHEMIST',
    lines: [`HERBS: ${save.resources.herbs}`, `ONE FLASK PER RUN, ${flaskUses(save)} USE${flaskUses(save) > 1 ? 'S' : ''}. DRUNK BY ITSELF.`,
      ...(save.flask ? ['BREWING ANOTHER THROWS THE READY ONE OUT'] : [])],
    rows: [...rows, { label: 'BACK', act: () => panel.close() }],
    back: () => panel.close(),
  };
};
