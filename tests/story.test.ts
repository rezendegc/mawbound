import { describe, expect, it } from 'vitest';
import { BossFight } from '../src/core/bosses/fight';
import { Theft } from '../src/core/bosses/theft';
import { Abilities } from '../src/core/abilities';
import { Field } from '../src/core/field';
import { Focus } from '../src/core/focus';
import { Hints, type HintWorld } from '../src/core/hints';
import { Player } from '../src/core/player';
import { exportSave, importSave, migrate, newSave } from '../src/core/save';
import { championLoadout, championStats, finishPrologue, nextTownScene, wrap } from '../src/core/story';
import { mawStage } from '../src/core/town';
import { ABILITIES } from '../src/data/abilities';
import { bossHealth } from '../src/data/bosses';
import { VAEL_PROLOGUE } from '../src/data/bosses/vael';
import { FIELD, FOCUS } from '../src/data/combat';
import { PLAYER } from '../src/data/player';
import { DAWN_SET, HINTS, HINT_TIME, PROLOGUE, TORN } from '../src/data/prologue';
import { SCENES } from '../src/data/story';
import { DAGGER } from '../src/data/weapons';

const { room, playerStart } = VAEL_PROLOGUE;

describe('dialogue', () => {
  it.each(Object.entries(SCENES))('%s keeps to 3 boxes of 90 characters the font can draw', (_, lines) => {
    expect(lines.length).toBeLessThanOrEqual(3);
    for (const { text } of lines) {
      expect(text.length, text).toBeLessThanOrEqual(90);
      expect(text.toUpperCase()).toMatch(/^[0-9A-Z !\-/:.,+>%?'()]+$/);
      expect(wrap(text, 54).length).toBeLessThanOrEqual(2);
    }
  });

  it('wraps at spaces', () => {
    expect(wrap('one two three', 7)).toEqual(['one two', 'three']);
  });
});

describe('the prologue', () => {
  it.each([[false, 'kingLoss'], [true, 'kingWin']] as const)('won %s: town at stage 1 with an empty kit', (won, scene) => {
    const save = newSave();
    expect(finishPrologue(save, won)).toBe(scene);
    expect(save).toEqual({ ...newSave(), prologue: true, firstDawn: won });
    expect(mawStage(save)).toBe(1);
    expect(importSave(exportSave(save))).toEqual(save);
  });

  it('is behind older saves', () => {
    expect(migrate({ version: 5, runs: 2 })).toMatchObject({ prologue: true, firstDawn: false });
  });

  it('gives the champion everything, and two hearts lost per hit', () => {
    const { player: def } = championStats();
    const player = new Player(def, DAGGER, room, playerStart.x, playerStart.y);
    player.hurt(1);
    expect(player.hearts).toBe(PROLOGUE.hearts - 2);
    expect(def.dash).toMatchObject({ charges: 2, blink: true });
    expect(championLoadout().weapons.map((w) => w.id)).toEqual(PROLOGUE.weapons);
  });

  it('tears away every ability, the dash, the weapons and the Dawn Set', () => {
    expect(TORN.flatMap((t) => t.ability ?? []).sort()).toEqual(ABILITIES.map((a) => a.id).sort());
    expect(TORN.flatMap((t) => t.gear ?? []).sort()).toEqual([...DAWN_SET].sort());
    expect(TORN.filter((t) => t.dash)).toHaveLength(1);
    expect(TORN.findLast((t) => t.hold)?.hold).toBe('dagger');
  });

  it('ends at 40% of the finale health, leaving room for two more phases', () => {
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
    const fight = new BossFight(VAEL_PROLOGUE, field, { seed: 1, intro: 0 });
    const player = { ...playerStart, hearts: 6, maxHearts: 6, dead: false };
    fight.update(0.01, player);
    expect(fight.left).toBe(1);
    let dealt = 0;
    for (let i = 0; i < 400 && fight.state !== 'defeat'; i++) {
      const before = fight.vitals.health;
      fight.take(100);
      dealt += before - fight.vitals.health;
      field.runner?.resume();
      fight.update(0.05, player);
    }
    expect(fight.state).toBe('defeat');
    expect(dealt).toBeCloseTo(bossHealth(VAEL_PROLOGUE) * 0.6);
    expect(fight.left).toBe(0);
  });
});

describe('theft', () => {
  it('locks one ability for its time, then another', () => {
    const theft = new Theft(3);
    let last = null;
    for (let i = 0; i < 20; i++) {
      theft.update(0.05, 10);
      expect(theft.stolen).not.toBeNull();
      expect(theft.stolen).not.toBe(last);
      last = theft.stolen;
      theft.update(9.8, 10);
      expect(theft.stolen).toBe(last);
      theft.update(0.17, 10);
    }
  });

  it('a locked ability does nothing, and shows it', () => {
    const field = new Field(FIELD, FOCUS, PLAYER.hitboxRadius, room);
    const abilities = new Abilities(new Set(['parry']), 'nova', field, new Focus(FOCUS));
    const player = new Player(PLAYER, DAGGER, room, 200, 200);
    abilities.locked = 'parry';
    expect(abilities.parry()).toBe(false);
    expect(abilities.slots(player)).toMatchObject([{ name: 'STOLEN', ready: false }]);
    abilities.locked = null;
    expect(abilities.parry()).toBe(true);
    abilities.lose('parry');
    expect(abilities.slots(player)).toEqual([]);
  });
});

describe('control hints', () => {
  const calm: HintWorld = { used: new Set(), time: 0, open: false, near: Infinity, focus: 0, hearts: 6, stolen: null };

  it('show once each, only when useful, and stop once done', () => {
    const hints = new Hints();
    expect(hints.update(0.1, calm)?.id).toBe('move');
    const used = new Set(['move']);
    expect(hints.update(0.1, { ...calm, used })).toBeNull();
    expect(hints.update(HINT_TIME.rest, { ...calm, used })).toBeNull();
    expect(hints.update(0.1, { ...calm, used, near: 10 })?.id).toBe('dash');
    // Ignored: it goes away and does not come back.
    expect(hints.update(HINT_TIME.show, { ...calm, used, near: 10 })).toBeNull();
    expect(hints.update(HINT_TIME.rest, { ...calm, used, near: 10 })).toBeNull();
  });

  it('never teach what Vael is holding', () => {
    const low = { ...calm, used: new Set(['move']), hearts: 1 };
    expect(new Hints().update(0.1, { ...low, stolen: 'dawn' })).toBeNull();
    expect(new Hints().update(0.1, low)?.id).toBe('dawn');
  });

  it('get through all of them in a long fight', () => {
    const hints = new Hints();
    const seen = new Set<string>();
    for (let t = 0; t < 200; t += 0.5) {
      const h = hints.update(0.5, { ...calm, time: t, open: true, near: 5, focus: 100 });
      if (h) seen.add(h.id);
    }
    expect(seen.size).toBe(HINTS.length);
  });
});

describe('the town', () => {
  it('has something to say once after the first boss', () => {
    const save = newSave();
    expect(nextTownScene(save)).toBeNull();
    save.beaten.push(1);
    expect(nextTownScene(save)).toBe('firstBoss');
    expect(nextTownScene(save)).toBeNull();
  });
});
