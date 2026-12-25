import type { Combat } from './Combat';
import type { Handlers } from './controls';

/** What each button does in a fight. During a set piece, most do nothing. */
export function combatHandlers(c: Combat): Handlers {
  const awake = (act: () => void) => () => { if (!c.paused && !c.asleep) act(); };
  const free = (act: () => void) => awake(() => { if (!c.pieces?.locked) act(); });
  return {
    dash: awake(() => {
      if (c.pieces?.locked) {
        c.pieces.press('dash');
        return;
      }
      c.used.add('dash');
      c.player.pressDash();
    }),
    attack: () => {
      if (c.paused) c.setPaused(false);
      else free(() => {
        c.used.add('attack');
        c.player.pressAttack();
      })();
    },
    swap: free(() => {
      const own = c.loadout.weapons;
      if (!c.player.swap(own[(own.indexOf(c.player.weapon) + 1) % own.length]!)) return;
      c.used.add('swap');
      c.abilities.drop();
      c.sfx.swap();
    }),
    burst: free(() => c.burst()),
    parry: awake(() => {
      if (c.pieces?.locked) {
        c.pieces.press('parry');
        return;
      }
      if (!c.abilities.parry()) return;
      c.used.add('parry');
      c.sfx.swap();
    }),
    spell: free(() => c.cast()),
    dawn: free(() => {
      if (!c.abilities.dawn()) return;
      c.used.add('dawn');
      c.fx.burst(c.player.x, c.player.y, 40);
      c.sfx.dawn();
    }),
    pause: () => { if (!c.asleep) c.setPaused(!c.paused); },
    step: (key) => awake(() => c.pieces?.press(key))(),
  };
}
