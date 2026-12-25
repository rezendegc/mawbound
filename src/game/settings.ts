/** The settings in use, kept in localStorage. Changes take effect at once. */
import { defaultOptions, parseOptions, type Options } from '../core/options';

const KEY = 'mawbound.options';

const read = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

const listeners = new Set<() => void>();

export const settings = {
  current: parseOptions(read()) as Options,
  /** Goes up with every change, for whatever has to redraw or rebind. */
  revision: 0,
  change(edit: (o: Options) => void): void {
    edit(settings.current);
    try {
      localStorage.setItem(KEY, JSON.stringify(settings.current));
    } catch (error) {
      console.warn('Options not written:', error);
    }
    settings.revision++;
    for (const listener of listeners) listener();
  },
  reset(): void {
    settings.change((o) => Object.assign(o, defaultOptions()));
  },
  /** Reads storage again, as a new page load does. */
  reload(): void {
    settings.current = parseOptions(read());
    settings.revision++;
  },
  onChange(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
