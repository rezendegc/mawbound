/** What the player's attacks do to targets: swings, Burst and spells. */
import { SPELLS } from '../data/abilities';
import { IMPACT } from '../data/impact';
import { PALETTE } from '../data/palette';
import { arcHits } from '../core/melee';
import type { Combat } from './Combat';
import type { Target } from './combat-types';

export function strike(c: Combat, target: Target, damage: number, angle: number, knockback: number): void {
  damage = c.talents.damage(target, damage);
  if (c.pieces?.takesHit(target, damage)) return;
  const landed = target.take(damage, angle, knockback);
  if (landed === false) c.fx.float(target.x, target.y - 18, 'BLOCK', PALETTE.d, 0.5);
  else if (typeof landed === 'number') c.fx.number(target.x, target.y - 18, landed, PALETTE.e);
  else {
    c.fx.hit(target.sprite, target.x, target.y - 18, damage);
    c.view.hitAt(target.x, target.y);
    c.sfx.hit();
  }
}

export function castSpell(c: Combat): void {
  const p = c.player;
  const hits = c.abilities.cast(p, c.allTargets);
  if (!hits) return;
  c.used.add('spell');
  const { spell } = c.abilities;
  c.sfx.cast();
  if (spell !== 'spark') c.fx.burst(p.x, p.y, SPELLS[spell].radius);
  const struck = hits.flatMap((e) => (e.type === 'hit' ? [e] : []));
  if (spell === 'spark') c.fx.bolt([p, ...struck.map((e) => e.target)]);
  for (const e of struck) strike(c, e.target, e.damage, e.angle, e.knockback);
}

export function burstOut(c: Combat): void {
  const p = c.player;
  const aim = c.controls.move.aim;
  const base = c.abilities.burst(c.burstDef);
  const def = base && c.talents.shape(base, aim);
  const cleared = def && c.field.burst(def, p, c.focus);
  if (!cleared) return;
  c.used.add('burst');
  c.gear.burst(cleared.length);
  if (def.cone) c.fx.cone(p.x, p.y, def.radius, def.cone.angle, def.cone.arc);
  else c.fx.burst(p.x, p.y, def.radius);
  c.sfx.burst();
  c.show(cleared);
  const damage = p.worth(c.burstDef.damage);
  for (const t of c.allTargets) {
    if (def.cone ? !arcHits(p.x, p.y, def.cone.angle, def.radius, def.cone.arc, t)
      : Math.hypot(t.x - p.x, t.y - p.y) > def.radius + t.radius) continue;
    strike(c, t, damage, Math.atan2(t.y - p.y, t.x - p.x), IMPACT.burstPush);
  }
  c.talents.burst(p, cleared.length, def.radius, c.allTargets);
}
