import type * as Phaser from 'phaser';
import { PALETTE } from '../data/palette';
import { touchMode } from '../game/touch/mode';

export interface SaveDialog {
  title: string;
  /** Shown for copying. Without it, the box is empty and takes a paste. */
  text?: string;
  /** Loads the pasted text. Throws if it is not a save. */
  load?: (text: string) => void;
  onClose: () => void;
}

const css = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

/** A save as text, in an HTML box over the game. Returns what closes it. */
export function openSaveDialog(scene: Phaser.Scene, dialog: SaveDialog): () => void {
  const keyboard = scene.input.keyboard!;
  // Phaser swallows the keys it listens to; typing needs them back.
  keyboard.disableGlobalCapture();

  const shade = document.createElement('div');
  shade.style.cssText = 'position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:#000c';
  const box = document.createElement('div');
  box.style.cssText = `width:min(560px,90vw);padding:16px;background:${css(PALETTE.k)};border:1px solid ${css(PALETTE.d)};`
    + `color:${css(PALETTE.W)};font:14px monospace;display:flex;flex-direction:column;gap:10px`;
  const title = document.createElement('div');
  title.textContent = dialog.title;
  const area = document.createElement('textarea');
  area.rows = 8;
  area.spellcheck = false;
  area.value = dialog.text ?? '';
  area.readOnly = dialog.text !== undefined;
  const status = document.createElement('div');
  status.style.color = css(PALETTE.y);
  const buttons = document.createElement('div');
  buttons.style.cssText = 'display:flex;gap:10px';
  const button = (label: string, act: () => void) => {
    const b = document.createElement('button');
    b.textContent = label;
    b.style.font = 'inherit';
    b.addEventListener('click', act);
    buttons.append(b);
  };

  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    scene.events.off('shutdown', close);
    shade.remove();
    keyboard.enableGlobalCapture();
    dialog.onClose();
  };
  const { load } = dialog;
  if (load) {
    button('Load this save', () => {
      try {
        load(area.value.trim());
      } catch (error) {
        status.textContent = `Not loaded. ${error instanceof SyntaxError ? 'That is not a save.' : (error as Error).message}`;
        return;
      }
      close();
    });
  } else {
    button('Copy', () => {
      area.select();
      const byHand = () => { status.textContent = touchMode ? 'Hold the text to copy it.' : 'Press Ctrl+C to copy.'; };
      // A framed page may be refused the clipboard, or have none.
      if (!navigator.clipboard) byHand();
      else navigator.clipboard.writeText(area.value).then(() => { status.textContent = 'Copied.'; }, byHand);
    });
  }
  button('Close', close);

  // Keys typed here are not for the game.
  shade.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  });
  box.append(title, area, buttons, status);
  shade.append(box);
  document.body.append(shade);
  scene.events.once('shutdown', close);
  area.focus();
  area.select();
  return close;
}
