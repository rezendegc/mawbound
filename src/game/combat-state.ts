/** What `window.__game.state()` says about a fight. */
import type { Combat } from './Combat';

export function combatState(c: Combat) {
  const p = c.player;
  const r = (n: number) => Math.round(n * 100) / 100;
  return {
    x: r(p.x), y: r(p.y), hearts: p.hearts, weapon: p.weapon.id, dashCharges: p.dash.charges,
    invulnerable: p.invulnerable, swing: p.swing ? `${p.swing.step}:${p.swing.phase}` : null,
    abilities: c.abilities.slots(p).map((s) => `${s.id}:${s.active ? 'on' : s.ready ? 'ready' : 'wait'}`), shots: p.shots.live.length,
    focus: c.focus.value, bullets: c.field.bullets.count, areas: c.field.areas.length,
    attack: c.field.runner?.step?.do ?? null, paused: c.paused, ...c.pieces?.debugState(),
  };
}
