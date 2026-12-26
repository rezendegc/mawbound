/** The options panels, reached from the title, the town and the pause menu. */
import { keyName, padName, rebindKey, rebindPad } from '../core/bindings';
import { stepOption, type NumberOption, type ToggleOption } from '../core/options';
import { ACTIONS, COLOR_SETS, OUTLINES, type ActionId } from '../data/options';
import { fullscreen } from '../game/fullscreen';
import { settings } from '../game/settings';
import { touchMode } from '../game/touch/mode';
import { openCalibration } from './calibrate-menu';
import { captureInput } from './capture';
import { paged } from './paged';
import type { Panel, PanelRow, PanelView } from './Panel';

export interface OptionsContext {
  panel: Panel;
  audio: AudioContext | null;
  /** Where BACK leads from the first page. */
  leave(): void;
  /** Opened from a paused fight, where full screen is not offered. */
  fight?: boolean;
}

function number(name: NumberOption, label: string, show: (v: number) => string, note?: string): PanelRow {
  const change = (dir: number, wrap: boolean) => settings.change((o) => stepOption(o, name, dir, wrap));
  return { label, right: `( ${show(settings.current[name])} )`, note, act: () => change(1, true), adjust: (dir) => change(dir, false) };
}

function toggle(name: ToggleOption, label: string, note?: string): PanelRow {
  const flip = () => settings.change((o) => { o[name] = !o[name]; });
  return { label, right: settings.current[name] ? 'ON' : 'OFF', note, act: flip, adjust: flip };
}

const percent = (v: number) => `${v}%`;

function fullscreenRow(c: OptionsContext): PanelRow {
  if (!fullscreen.allowed) return { label: 'FULL SCREEN', right: 'NOT AVAILABLE', note: 'THIS BROWSER OR PAGE DOES NOT ALLOW IT', dim: true };
  fullscreen.watch(() => c.panel.refresh());
  const flip = () => fullscreen.toggleOnRelease();
  return { label: 'FULL SCREEN', right: fullscreen.on ? 'ON' : 'OFF', act: flip, adjust: flip };
}

export const optionsView = (c: OptionsContext) => (): PanelView => ({
  title: 'OPTIONS', back: c.leave,
  rows: [
    ...(touchMode && !c.fight ? [fullscreenRow(c)] : []),
    { label: 'SOUND', act: () => c.panel.open(soundView(c)) },
    { label: 'GAME AND ACCESSIBILITY', act: () => c.panel.open(accessView(c)) },
    // Keys and pad buttons mean nothing on a touch screen.
    ...(touchMode ? [] : [{ label: 'CONTROLS', act: () => c.panel.open(controlsView(c, false, 0)) }]),
    { label: 'RESET ALL TO DEFAULTS', act: () => settings.reset() },
    { label: 'BACK', act: c.leave },
  ],
});

const home = (c: OptionsContext) => () => c.panel.open(optionsView(c));

const soundView = (c: OptionsContext) => (): PanelView => ({
  title: 'SOUND', back: home(c),
  rows: [
    number('sfx', 'EFFECTS VOLUME', percent),
    number('music', 'MUSIC VOLUME', percent),
    toggle('mute', 'MUTE', 'RHYTHM SECTIONS KEEP THEIR BEAT'),
    number('delay', 'AUDIO DELAY', (v) => `${v} MS`, 'RAISE IF THE BEAT SOUNDS LATE'),
    { label: 'CALIBRATE THE DELAY', act: () => openCalibration(c.panel, c.audio, () => c.panel.open(soundView(c))) },
    { label: 'BACK', act: home(c) },
  ],
});

const accessView = (c: OptionsContext) => (): PanelView => ({
  title: 'GAME AND ACCESSIBILITY', back: home(c),
  rows: [
    number('speed', 'GAME SPEED', percent, 'A RHYTHM SECTION KEEPS THE SPEED IT STARTED WITH'),
    number('extraHearts', 'EXTRA HEARTS', (v) => `+${v}`),
    number('shake', 'SCREEN SHAKE', percent),
    toggle('lessFlash', 'REDUCE FLASHES'),
    number('outline', 'BULLET OUTLINE', (v) => OUTLINES[v]!),
    number('colors', 'BULLET COLORS', (v) => COLOR_SETS[v]!.name),
    toggle('hitbox', 'ALWAYS SHOW HITBOX'),
    // Touch mode always attacks.
    toggle('cageHold', 'HOLD IN CAGES', 'HOLD A DIRECTION INSTEAD OF PRESSING IN TURN'),
    toggle('wideLanes', 'WIDER RHYTHM TIMING', 'FROM THE NEXT RHYTHM SECTION'),
    { label: 'BACK', act: home(c) },
  ],
});

const controlsView = (c: OptionsContext, pad: boolean, page: number) => {
  let waiting: ActionId | null = null;
  let cancel = () => {};
  const bind = (action: ActionId) => {
    if (waiting) return;
    waiting = action;
    cancel = captureInput((code) => {
      waiting = null;
      if (code && (code[0] === 'P') === pad) {
        settings.change((o) => (pad ? rebindPad(o.bindings, action, Number(code.slice(1))) : rebindKey(o.bindings, action, code)));
      }
      c.panel.refresh();
    });
  };
  const back = () => {
    cancel();
    home(c)();
  };
  return (): PanelView => {
    const { bindings } = settings.current;
    const rows: PanelRow[] = ACTIONS.filter((a) => !pad || a.pad).map((a) => ({
      label: a.name,
      right: waiting === a.id ? 'PRESS ONE...' : pad ? (bindings.pad[a.id] ?? []).map(padName).join(', ') : keyName(bindings.keys[a.id]),
      note: 'ESC CANCELS. A TAKEN ONE IS SWAPPED',
      act: () => bind(a.id),
    }));
    return {
      title: pad ? 'GAMEPAD BUTTONS' : 'KEYS AND MOUSE', back,
      rows: [
        ...paged(rows, page, (p) => c.panel.open(controlsView(c, pad, p))),
        { label: pad ? 'KEYS AND MOUSE' : 'GAMEPAD BUTTONS', act: () => { cancel(); c.panel.open(controlsView(c, !pad, 0)); } },
        { label: 'BACK', act: back },
      ],
    };
  };
};
