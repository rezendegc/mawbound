/** Waits for the next key, mouse button or pad button, and keeps the game from seeing it. */
export const capture = { active: false };

/** `done` gets `K<code>`, `M<button>` or `P<button>`, or null if Escape cancelled. Returns a cancel. */
export function captureInput(done: (code: string | null) => void): () => void {
  capture.active = true;
  let frame = 0;
  let held: boolean[] | null = null;
  const stop = () => {
    capture.active = false;
    cancelAnimationFrame(frame);
    window.removeEventListener('keydown', onKey, true);
    window.removeEventListener('mousedown', onMouse, true);
  };
  const finish = (code: string | null) => {
    stop();
    done(code);
  };
  const swallow = (e: Event) => {
    e.preventDefault();
    e.stopImmediatePropagation();
  };
  const onKey = (e: KeyboardEvent) => {
    swallow(e);
    if (e.repeat || e.ctrlKey || e.metaKey) return;
    finish(e.keyCode === 27 ? null : `K${e.keyCode}`);
  };
  const onMouse = (e: MouseEvent) => {
    swallow(e);
    finish(`M${e.button}`);
  };
  const poll = () => {
    const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
    const now = pad ? pad.buttons.map((b) => b.pressed) : [];
    const pressed = held ? now.findIndex((down, i) => down && !held![i]) : -1;
    held = now;
    if (pressed >= 0) finish(`P${pressed}`);
    else frame = requestAnimationFrame(poll);
  };
  // Not the press that asked for this.
  setTimeout(() => {
    if (!capture.active) return;
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('mousedown', onMouse, true);
    poll();
  }, 0);
  return stop;
}
