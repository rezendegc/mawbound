# Set pieces and rhythm (`/step setpieces`)
**Model:** Opus, medium effort. **Needs:** 03.
**Read:** `docs/design/mechanics.md` (Set pieces), `docs/tech.md` (Set pieces).

Build the set piece system and its first three modules: `lanes`, `cage` and `leeches`. The other five come with the map that first uses them.
- A set piece takes over controls and camera, runs, reports a result (failed, passed, perfect), and hands control back. Bosses start one with a single data step.
- `lanes`, Row and Cross, with all five note types. It must feel like playing an instrument: instant step, a sound on each step, and a visible beat.
- A beat clock that follows the audio clock while music plays, and simulation time in tests. Two generated drum-and-bass loops, at 100 and 130 bpm, so the rhythm can be felt before real music exists.
- Three sample charts: easy, medium, hard. Write them to the loop, not at random.
- Add all of these to the practice menu.

**Done when:** a test proves every chart has a path with at most one step per beat; input buffering is tested; leeches never heal past the 10% cap; every set piece returns control after pass, fail and pause. Then tell me what to feel for, and which values change it.
