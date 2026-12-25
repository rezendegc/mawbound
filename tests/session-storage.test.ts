import { afterEach, describe, expect, it, vi } from 'vitest';

/** As in a sandboxed frame: every use of storage throws. */
const refused = () => { throw new Error('SecurityError'); };

describe('without storage', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('still starts, plays and changes options', async () => {
    vi.stubGlobal('localStorage', { getItem: refused, setItem: refused });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { session } = await import('../src/game/session');
    const { settings } = await import('../src/game/settings');
    session.save.gold = 5;
    session.store();
    session.reset();
    expect(session.knowsPrologue).toBe(false);
    session.import(session.export());
    settings.change((o) => { o.mute = true; });
    expect(settings.current.mute).toBe(true);
  });
});
