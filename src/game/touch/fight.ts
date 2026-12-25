/** Reads a fight for the on-screen controls. */
import { fightControls } from '../../core/touch';
import { HEAVY, SPELLS } from '../../data/abilities';
import { FOCUS } from '../../data/combat';
import type { Combat } from '../Combat';
import { showTouch } from './overlay';

export function showFightTouch(c: Combat): void {
  const { player: p, abilities, pieces } = c;
  const share = (cost: number) => cost / FOCUS.max;
  showTouch(fightControls({
    dash: { max: p.dash.max, charges: p.dash.charges, progress: p.dash.rechargeProgress },
    focus: share(c.focus.value), burstCost: share(c.burstDef.cost), dawning: abilities.dawning,
    slots: abilities.slots(p), canSwap: c.loadout.weapons.length > 1,
    costs: { heavy: share(p.weapon.heavyCost ?? HEAVY.cost), spells: share(SPELLS[abilities.spell].cost) },
    locked: pieces?.locked ? pieces.controlKeys : null,
  }));
}
