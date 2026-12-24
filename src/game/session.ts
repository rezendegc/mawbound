/** The save in use, kept in localStorage. */
import { exportSave, importSave, newSave, type SaveData } from '../core/save';

const KEY = 'mawbound.save';

function load(): SaveData {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    return text ? importSave(text) : newSave();
  } catch (error) {
    // Keep what could not be read, so the next write does not destroy it.
    if (text) localStorage.setItem(`${KEY}.broken`, text);
    console.warn('Save not loaded:', error);
    return newSave();
  }
}

export const session = {
  save: load(),
  /** Call after a run ends and after each purchase. */
  store(): void {
    try {
      localStorage.setItem(KEY, exportSave(session.save));
    } catch (error) {
      console.warn('Save not written:', error);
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
    session.save = newSave();
    session.store();
  },
  /** Throws, keeping the current save, if the text is not a save. */
  import(text: string): void {
    session.save = importSave(text);
    session.store();
  },
};
