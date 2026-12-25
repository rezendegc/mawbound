/** Press along with a click track; the difference becomes the audio delay. */
import { measuredDelay } from '../core/calibrate';
import { CALIBRATION } from '../data/options';
import { buses } from '../game/audio';
import { settings } from '../game/settings';
import { touchMode } from '../game/touch/mode';
import type { Panel, PanelView } from './Panel';

export function openCalibration(panel: Panel, context: AudioContext | null, back: () => void): void {
  const beat = 60 / CALIBRATION.bpm;
  const clicks: OscillatorNode[] = [];
  const presses: number[] = [];
  let first = 0;
  if (context?.state === 'running') {
    first = context.currentTime + CALIBRATION.lead;
    for (let i = 0; i < CALIBRATION.clicks; i++) {
      const at = first + i * beat;
      const osc = context.createOscillator();
      const gain = context.createGain();
      osc.type = 'square';
      osc.frequency.value = i % 4 ? 1175 : 1760;
      gain.gain.setValueAtTime(0.1, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.05);
      osc.connect(gain).connect(buses(context).sfx);
      osc.start(at);
      osc.stop(at + 0.05);
      clicks.push(osc);
    }
  }
  const leave = () => {
    for (const c of clicks) c.disconnect();
    back();
  };
  const tap = () => {
    if (!context || !first) return;
    const heard = context.currentTime - (context.outputLatency || context.baseLatency || 0);
    if (heard < first - beat / 2 || heard > first + (CALIBRATION.clicks - 0.5) * beat) return;
    presses.push(heard);
    const delay = measuredDelay(presses, first, beat);
    if (delay !== null) settings.change((o) => { o.delay = delay; });
  };
  panel.open((): PanelView => ({
    title: 'CALIBRATE AUDIO DELAY', back: leave,
    lines: first
      ? [touchMode ? 'TAP THE TOP ROW ON EVERY CLICK YOU HEAR.' : 'PRESS E OR SPACE ON EVERY CLICK YOU HEAR.', `PRESSES: ${presses.length}  (AT LEAST ${CALIBRATION.needed})`, `DELAY NOW: ${settings.current.delay} MS`]
      : ['NO SOUND YET. CLICK ONCE, THEN OPEN THIS AGAIN.'],
    rows: [{ label: 'TAP ON THE CLICK', act: tap }, { label: 'DONE', act: leave }],
  }));
}
