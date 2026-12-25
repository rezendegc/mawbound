import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { actionFor, bindable, defaultBindings, fillKeys, keyName, rebindKey, rebindPad } from '../src/core/bindings';
import { measuredDelay } from '../src/core/calibrate';
import { defaultOptions, parseOptions, stepOption } from '../src/core/options';
import { recolorBullets } from '../src/core/recolor';
import { renderLoop } from '../src/core/synth';
import { TRACKS } from '../src/data/music';
import { ACTIONS, COLOR_SETS } from '../src/data/options';
import { PALETTE } from '../src/data/palette';

const FONT = /^[0-9A-Z !\-/:.,+>%?'()]*$/;

describe('options', () => {
  it('reads defaults from nothing or garbage', () => {
    for (const text of [null, '', '{', '7', '[]']) expect(parseOptions(text)).toEqual(defaultOptions());
  });

  it('keeps what was stored, inside the ranges', () => {
    const o = defaultOptions();
    Object.assign(o, { sfx: 30, mute: true, speed: 75, extraHearts: 3, colors: 2, cageHold: true, delay: -40 });
    rebindKey(o.bindings, 'dash', 'K16');
    rebindPad(o.bindings, 'burst', 3);
    expect(parseOptions(JSON.stringify(o))).toEqual(o);
    const bad = parseOptions(JSON.stringify({ speed: 10, extraHearts: 99, shake: 'x', bindings: { keys: { dash: 'K17' }, pad: { dash: [99] } } }));
    expect([bad.speed, bad.extraHearts, bad.shake]).toEqual([70, 5, 100]);
    expect(bad.bindings).toEqual(defaultBindings());
  });

  it('steps within the range, or around it', () => {
    const o = defaultOptions();
    stepOption(o, 'speed', 1);
    expect(o.speed).toBe(100);
    stepOption(o, 'speed', 1, true);
    expect(o.speed).toBe(70);
    stepOption(o, 'speed', -1, true);
    expect(o.speed).toBe(100);
  });
});

describe('bindings', () => {
  it('swaps a taken key and refuses reserved ones', () => {
    const b = defaultBindings();
    expect(rebindKey(b, 'dash', 'K69')).toBe(true);
    expect([b.keys.dash, b.keys.swap]).toEqual(['K69', 'K32']);
    expect(actionFor(b, 'K32')).toBe('swap');
    for (const code of ['K17', 'K18', 'K27', 'K91', 'M5', 'P1']) expect(rebindKey(b, 'dash', code)).toBe(false);
    expect(bindable('M2')).toBe(true);
  });

  it('never leaves a pad action without a button', () => {
    const b = defaultBindings();
    rebindPad(b, 'burst', 3);
    expect([b.pad.burst, b.pad.swap]).toEqual([[3], [1]]);
    rebindPad(b, 'burst', 0);
    expect(b.pad.dash).toEqual([4]);
  });

  it('names every key and action with letters the font has', () => {
    for (let n = 0; n < 256; n++) expect(keyName(`K${n}`)).toMatch(FONT);
    for (const a of ACTIONS) expect(a.name).toMatch(FONT);
  });

  it('fills control hints with what is bound', () => {
    const b = defaultBindings();
    expect(fillKeys('{move} {dash} {attack} {parry}', b)).toBe('WASD SPACE CLICK RIGHT CLICK');
    expect(fillKeys('{move} {dash} {attack} {parry}', b, true)).toBe('LEFT STICK A RB LT');
    rebindKey(b, 'up', 'K38');
    rebindKey(b, 'dash', 'K16');
    expect(fillKeys('{move} {dash}', b)).toBe('UP ARROW/A/S/D SHIFT');
  });
});

it('measures the delay as the middle press', () => {
  const presses = [0, 1, 2, 3, 4, 5].map((i) => 10 + i * 0.6 + 0.08 + (i === 5 ? 0.2 : 0));
  expect(measuredDelay(presses, 10, 0.6)).toBe(80);
  expect(measuredDelay(presses.slice(0, 3), 10, 0.6)).toBeNull();
});

it('repaints bullets and adds or removes the rim', () => {
  const sheet = () => {
    const p = new Uint8ClampedArray(5 * 5 * 4);
    const set = (x: number, color: number) => p.set([color >> 16, (color >> 8) & 255, color & 255, 255], (2 * 5 + x) * 4);
    set(1, PALETTE.W);
    set(2, PALETTE.m);
    set(3, PALETTE.W);
    return p;
  };
  const at = (p: Uint8ClampedArray, x: number, y = 2) => {
    const i = (y * 5 + x) * 4;
    return p[i + 3] ? (p[i]! << 16) | (p[i + 1]! << 8) | p[i + 2]! : null;
  };
  const none = sheet();
  recolorBullets(none, 5, 1, 0);
  expect([at(none, 1), at(none, 2)]).toEqual([null, COLOR_SETS[1].small]);
  const dark = sheet();
  recolorBullets(dark, 5, 0, 2);
  expect([at(dark, 0), at(dark, 1), at(dark, 2, 1)]).toEqual([PALETTE.k, PALETTE.W, PALETTE.k]);
});

it('has a track of two audible layers for every map', () => {
  for (let map = 1; map <= 7; map++) {
    for (const loop of [TRACKS[map]!.base, TRACKS[map]!.drums]) {
      expect(renderLoop(loop, 4000).some((s) => Math.abs(s) > 0.5)).toBe(true);
    }
  }
});

describe('the store', () => {
  const stored = new Map<string, string>();
  beforeEach(() => {
    stored.clear();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('persists every option and tells listeners at once', async () => {
    const { settings } = await import('../src/game/settings');
    const seen: number[] = [];
    const stop = settings.onChange(() => seen.push(settings.current.speed));
    settings.change((o) => { o.speed = 80; o.hitbox = true; });
    stop();
    expect(seen).toEqual([80]);
    settings.current = defaultOptions();
    settings.reload();
    expect([settings.current.speed, settings.current.hitbox]).toEqual([80, true]);
    settings.reset();
    expect(settings.current).toEqual(defaultOptions());
  });
});
