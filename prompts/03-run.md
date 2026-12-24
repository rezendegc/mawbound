# 03 Enemies and the run
**Model:** Sonnet, medium effort. **Needs:** 02.
**Read:** `docs/design/maps.md` (Shape of a run, map 1 row), `docs/design/mechanics.md` (section 5), `docs/design/progression.md` (Gold).

- Run state in `core`: five arenas, door choice, rewards, death and results screen.
- The map 1 enemies as data. Build roles as reusable behaviors (Charger, Shooter, Healer, Digger now), since later maps reskin and combine them.
- Waves mix 2-3 roles, and each role appears alone first.
- Hollow Meadow arenas: 6 layouts, chosen by seed, waves with a rising budget.
- Door rewards that work now: gold, heart, material. Leave event and caged helper as disabled types.
- After arena 5, a placeholder boss door ends the run as a win.

**Done when:** tests cover payouts for death and victory and that the same seed gives the same run. A full run can be stepped through with the debug hook.
