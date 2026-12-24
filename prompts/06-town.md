# 06 Town
**Model:** Sonnet, medium effort. **Needs:** 05.
**Read:** `docs/design/town.md` (intro, Places, Rules), `docs/design/story.md` (Maw stages), `docs/design/presentation.md` (UI).

- Walkable town with the Maw drawn at a size set by stage 1-7, and districts that can be swallowed.
- Panels: map select at the Maw, training yard, keep. Other places are visible but closed.
- Reusable panel component, usable with keyboard and gamepad alone.
- Full loop: town, run, boss, results, town.

**Done when:** the loop works from a new save; the debug hook can set any Maw stage.

**Then stop** and remind me it is time for Playtest gate A.
