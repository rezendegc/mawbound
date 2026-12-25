/** Choosing the weapons and the spell to take into fights. */
import { holdWeapon } from '../core/unlocks';
import { SPELL_IDS, SPELLS } from '../data/abilities';
import { WEAPONS } from '../data/weapons';
import { session } from '../game/session';
import { kitView } from './gear-menus';
import type { MenuContext } from './menus';
import type { PanelView } from './Panel';

export const weaponView = (context: MenuContext, slot: number) => (): PanelView => {
  const { panel } = context;
  const { save } = session;
  const back = () => panel.open(kitView(context));
  return {
    title: slot ? 'SECOND WEAPON' : 'WEAPON IN HAND', back,
    lines: ['LONGER REACH MEANS LESS DAMAGE'],
    rows: [
      ...WEAPONS.map((w) => (save.weapons.includes(w.id) ? {
        label: w.name, middle: `REACH ${w.range}  DAMAGE ${Math.round(w.dpsFactor * 100)}`, note: w.text,
        right: ['IN HAND', 'SECOND'][save.loadout.indexOf(w.id)] ?? '',
        act: () => { holdWeapon(save, w.id, slot); session.store(); back(); },
      } : { label: '?', dim: true, right: w.boss ? `FROM BOSS ${w.boss}` : 'FROM THE MERCHANT' })),
      { label: 'BACK', act: back },
    ],
  };
};

export const spellView = (context: MenuContext) => (): PanelView => {
  const { panel } = context;
  const back = () => panel.open(kitView(context));
  return {
    title: 'SPELL', back,
    rows: [
      ...SPELL_IDS.map((id) => ({
        label: SPELLS[id].name, right: `${SPELLS[id].cost} FOCUS`, note: SPELLS[id].text,
        act: () => { session.save.spell = id; session.store(); back(); },
      })),
      { label: 'BACK', act: back },
    ],
  };
};
