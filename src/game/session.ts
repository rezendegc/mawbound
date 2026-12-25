/** The save in use, kept in localStorage. */
import { settleAway } from '../core/helpers';
import { exportSave, importSave, newSave, type SaveData } from '../core/save';

const KEY = 'mawbound.save';

/** Each new save gets its own boxes and helpers. */
const freshSave = (): SaveData => {
  const seed = (Date.now() % 0x7ffffffe) + 1;
  return { ...newSave(), boxSeed: seed, helperSeed: (seed ^ 0x5bd1e995) >>> 1 || 1 };
};

/** When the game was last open, kept apart so an idle tab never overwrites the save. */
const SEEN = `${KEY}.seen`;

/** Set when loading paid out shifts that still have to be written. */
let owed = false;

/** A loaded save works the shifts it missed. */
const caughtUp = (save: SaveData): SaveData => {
  let seen = 0;
  try {
    seen = Number(localStorage.getItem(SEEN)) || 0;
  } catch {
    // No storage: only the save's own clock counts.
  }
  save.clock = Math.max(save.clock, seen);
  const got = settleAway(save, Date.now());
  owed = Object.values(got).some((n) => n > 0);
  return save;
};

function load(): SaveData {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
    return text ? caughtUp(importSave(text)) : freshSave();
  } catch (error) {
    // Keep what could not be read, so the next write does not destroy it.
    try {
      if (text) localStorage.setItem(`${KEY}.broken`, text);
    } catch {
      // Full or refused: the game still starts.
    }
    console.warn('Save not loaded:', error);
    return freshSave();
  }
}

export const session = {
  save: load(),
  /** Call after a run ends and after each purchase. */
  store(): void {
    // The game is open now, so no shifts are owed for the time until now.
    session.save.clock = Date.now();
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
    session.save = caughtUp(importSave(text));
    session.store();
  },
};

if (owed) session.store();

// Time with the game open does not count as time away.
if (typeof window !== 'undefined') {
  const seen = () => {
    try {
      localStorage.setItem(SEEN, String(Date.now()));
    } catch {
      // Nothing to keep it in.
    }
  };
  window.setInterval(seen, 60_000);
  window.addEventListener('pagehide', seen);
}
