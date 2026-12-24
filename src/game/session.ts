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
  /** Throws, keeping the current save, if the text is not a save. */
  import(text: string): void {
    session.save = importSave(text);
    session.store();
  },
};
