import { describe, expect, it } from 'vitest';
import { applyRun, outfit } from '../src/core/economy';
import { Credits, endingDue, finishEnding, homeScene } from '../src/core/ending';
import { type Helper } from '../src/core/helpers';
import { beatBoss, die, gateRun } from '../src/core/run';
import { exportSave, importSave, newSave, type SaveData } from '../src/core/save';
import { firstTime, linesOf, nextTownScene, wrap } from '../src/core/story';
import { buildings, districts, mawStage, RESTORED, townReturning } from '../src/core/town';
import { VAEL_FINALE } from '../src/data/bosses/vael';
import { CREDITS, ENDING } from '../src/data/ending';
import { type JobId } from '../src/data/helpers';
import { DAWN_SCENES, SCENES, type SceneId } from '../src/data/story';
import { DISTRICTS, LAST_MAP, PLACES } from '../src/data/town';
import { session } from '../src/game/session';
import { mapView, type MenuContext } from '../src/ui/menus';
import { FRAME } from './helpers/setpiece';

const helper = (id: number, job: JobId): Helper =>
  ({ id, name: `H${id}`, job, trait: 'careful', worked: 0, at: null, last: null, caged: false });

const atLastGate = (): SaveData => ({
  ...newSave(), prologue: true, beaten: [1, 2, 3, 4, 5, 6], runs: 80, upgrades: { dash: 1 },
  seen: ['firstBoss', 'secondBoss', 'thirdBoss', 'fourthBoss', 'fifthBoss', 'sixthBoss'],
});

describe('from the last gate to the credits', () => {
  /** What the Maw's panel offers for the last map. */
  function gate(save: SaveData): number | null {
    session.save = save;
    let started: number | null = null;
    const context = { panel: {}, startAtBoss: (id: number) => { started = id; } } as unknown as MenuContext;
    mapView(context)().rows.find((r) => r.label.startsWith(`${LAST_MAP}.`))!.act?.();
    return started;
  }

  it('is sealed until boss 6 falls', () => {
    expect(gate({ ...atLastGate(), beaten: [1, 2, 3, 4, 5] })).toBeNull();
    expect(gate(atLastGate())).toBe(LAST_MAP);
  });

  it.each([false, true])('a save gets there, even if the game is closed on the way (first dawn: %s)', (firstDawn) => {
    let save: SaveData = { ...atLastGate(), firstDawn };
    const reload = () => { save = importSave(exportSave(save)); };
    expect(homeScene(save)).toBe('town');
    const id = gate(save)!;
    expect(firstTime(save, VAEL_FINALE.talk!.before)).toBe(true);

    // A loss leads straight back to the gate, and he does not repeat himself.
    const lost = outfit(save, gateRun(1, 5, id));
    expect(lost.stage).toBe('boss');
    die(lost, 0.5);
    applyRun(save, lost);
    reload();
    expect(homeScene(save)).toBe('town');
    expect(gate(save)).toBe(LAST_MAP);
    expect(firstTime(save, VAEL_FINALE.talk!.before)).toBe(false);

    const won = outfit(save, gateRun(2, 5, id));
    beatBoss(won, 1);
    applyRun(save, won);
    expect(endingDue(save)).toBe(true);
    reload();
    expect(homeScene(save)).toBe('ending');

    const credits = new Credits(save);
    let time = 0;
    for (; !credits.done && time < 300; time += FRAME) credits.update(FRAME);
    expect(credits.done).toBe(true);
    expect(time).toBeLessThan(90);
    finishEnding(save);
    reload();
    expect(homeScene(save)).toBe('town');
    expect(mawStage(save)).toBe(RESTORED);
    expect(nextTownScene(save)).toBe('seventhBoss');
    expect(nextTownScene(save)).toBeNull();
    // Beating him again does not run the credits again.
    const again = gateRun(3, 5, id);
    beatBoss(again, 1);
    applyRun(save, again);
    expect(endingDue(save)).toBe(false);
  });

  it('the town comes back piece by piece, all of it, each once', () => {
    const lost = [...PLACES.filter((p) => p.swallowedAt).map((p) => p.id), ...DISTRICTS.map((d) => d.id)].sort();
    expect(CREDITS.flatMap((p) => p.returns ?? []).sort()).toEqual(lost);
    const credits = new Credits(atLastGate());
    const swallowed = () => credits.town.districts.filter((d) => d.state === 'swallowed').length
      + credits.town.buildings.filter((b) => b.tent).length;
    expect(swallowed()).toBe(lost.length);
    let { radius } = credits.town;
    while (!credits.done) {
      const before = swallowed();
      const at = credits.at;
      credits.update(ENDING.arm);
      credits.press();
      if (credits.at === at) break;
      expect(before - swallowed()).toBe(credits.page.returns?.length ?? 0);
      expect(credits.town.radius).toBeLessThanOrEqual(radius);
      radius = credits.town.radius;
    }
    expect(credits.done).toBe(true);
    expect(credits.town).toEqual({ buildings: buildings(RESTORED), districts: districts(RESTORED), radius });
    expect(townReturning(new Set(), 1).radius).toBe(radius);
  });

  it('can be skipped, and its pages fit the box and the font', () => {
    const credits = new Credits({ ...atLastGate(), firstDawn: true, helpers: [helper(0, 'miner')] });
    for (const { title, lines } of credits.pages) {
      expect(title.length).toBeLessThanOrEqual(24);
      expect(lines.length).toBeLessThanOrEqual(3);
      for (const line of [title, ...lines]) expect(line).toMatch(/^[0-9A-Z !\-/:.,+>%?'()]+$/);
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(48);
    }
    credits.skip();
    expect(credits.done).toBe(true);
  });
});

describe('first dawn', () => {
  it.each(Object.entries(DAWN_SCENES))('%s has its own words, within the limits', (id, lines) => {
    expect(lines).not.toEqual(SCENES[id as SceneId]);
    expect(lines.length).toBeLessThanOrEqual(3);
    for (const { text } of lines) {
      expect(text.length, text).toBeLessThanOrEqual(90);
      expect(text.toUpperCase()).toMatch(/^[0-9A-Z !\-/:.,+>%?'()]+$/);
      expect(wrap(text, 54).length).toBeLessThanOrEqual(2);
    }
  });

  it('is acknowledged in every scene after the prologue, and only for who earned it', () => {
    const later = (Object.keys(SCENES) as SceneId[]).filter((id) => !['vaelIntro', 'vaelLoss', 'vaelWin', 'kingLoss', 'kingWin'].includes(id));
    for (const id of later) {
      expect(linesOf(id, { firstDawn: true }), id).toBe(DAWN_SCENES[id]);
      expect(linesOf(id, { firstDawn: false })).toBe(SCENES[id]);
    }
  });
});
