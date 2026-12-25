/** The save in use, kept in localStorage. */
import { exportSave, importSave, newSave, type SaveData } from '../core/save';

const KEY = 'mawbound.save';

/** Each new save gets its own boxes. */
const freshSave = (): SaveData => ({ ...newSave(), boxSeed: (Date.now() % 0x7ffffffe) + 1 });

function load(): SaveData {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    return text ? importSave(text) : freshSave();
  } catch (error) {
    // Keep what could not be read, so the next write does not destroy it.
    if (text) localStorage.setItem(`${KEY}.broken`, text);
    console.warn('Save not loaded:', error);
    return freshSave();
  }
}

export const session = {
  save: load(),
  /** Call after a run ends and after each purchase. */
  store(): void {
    try {
      localStorage.setItem(KEY, exportSave(session.save));
      if (session.save.prologue && session.save.runs === 0) localStorage.setItem(`${KEY}.prologue`, '1');
    } catch (error) {
      console.warn('Save not written:', error);
    }
  },
  /** The prologue was finished or skipped once in this browser, in any save. */
  get knowsPrologue(): boolean {
    try {
      return localStorage.getItem(`${KEY}.prologue`) !== null;
    } catch {
      return false;
    }
  },
  export: (): string => exportSave(session.save),
  /** Starts over. The old save is kept under a second key. */
  reset(): void {
    try {
      localStorage.setItem(`${KEY}.previous`, exportSave(session.save));
    } catch (error) {
      console.warn('Old save not kept:', error);
    }
    session.save = freshSave();
    session.store();
  },
  /** Throws, keeping the current save, if the text is not a save. */
  import(text: string): void {
    session.save = importSave(text);
    session.store();
  },
};
