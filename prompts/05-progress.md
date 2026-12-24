# 05 Upgrades, save and simulator
**Model:** Sonnet, medium effort. **Needs:** 04.
**Read:** `docs/design/progression.md` (all except Boxes), `docs/tech.md` (Save).

- Stats in `core`: one function turns upgrades, equipment and talents into final stats.
- Gold upgrades, XP and levels. The talent tree is data only for now: propose 30 talents in the data file.
- Versioned save with migration, export and import.
- A test that enforces the limits in "Skill first".
- `npm run sim`: simulate 200 players against the Targets section and print a summary of at most 25 lines.

**Done when:** tests cover cost curves, stats and save migration. Show me the simulator summary and the changes you suggest. Do not retune without my yes.
