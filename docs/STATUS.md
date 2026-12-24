# Status

**Done:** steps 00 (setup), 01 (player feel), 02 (bullets, patterns, Focus), 03 (enemies and the run), setpieces (`lanes`, `cage`, `leeches`).
**Next:** `/step 04`

## What exists
- `npm run dev` (port 5173): practice menu (all 25 attacks, set pieces, `MAP 1 RUN`, test room). A real build opens `RunScene`.
- A run: five Hollow Meadow arenas, a door after each (the fifth is a placeholder boss door that wins), results screen.
- `src/data/`: `enemies` (boar, sprout, crow, mole), `run` (payouts, doors, waves), `meadow` (6 layouts), `player`, `weapons`, `combat`, `impact`, `arena` (test room), `palette`, `patterns/`.
- `src/core/`, run: `run` (state, doors, payouts), `waves` (seeded plan), `enemies/` (one behavior per role, `encounter`).
- `src/core/`, fighting: `player`, `dash`, `melee`, `focus`, `bullets`, `emitters`, `areas`, `runner`, `field` (its `actor` is the encounter), `pattern-rules`, `geometry`, `rng`.
- `src/game/`: `Combat` (used by every fighting scene), `EnemyView`, `RunOverlay` (doors, results), other views, `scenes/`.
- Set pieces: rules in `src/core/setpieces/`, drawing in `src/game/setpieces/`, numbers in `src/data/setpieces`, `charts`, `loops`. A fight needs `boss` in `CombatOptions` (a target with `Vitals`) and a `setpiece` step in its runner. Headless tests must call `runner.resume()` when `runner.waiting`.
- P or losing the window pauses any fight; P or a click resumes.
- `tests/helpers/`: dodging bot and `testFairness(patterns)`.
- `npm run sprites`: grids in `scripts/sprites/` to PNG sheets in `public/sprites/` (committed).
- `window.__game` (dev only): `state()`, `goto('run', { seed })`, `step(seconds)`, `god(on)`, `clear()` (ends the arena), `choose(i)`. A `goto` or restart takes effect on the next frame. `give` not yet.

## Known problems
- `lanes` with real sound has not been heard or played by anyone; sync was checked only against a stand-in audio clock.
- Gamepad code has not been tried with a real gamepad.
- 1,500 bullets take 0.9 ms per frame on an RTX 3070 Ti, in a hidden pane. Not measured on an average laptop.
- The runner plays one attack at a time. Pattern + ground + big attack together, and `move`, `summon` steps, are not built yet.
- Enemy numbers and arena length (design: about 3 minutes per run) are untested by a person. The fairness bot covers the sprout alone, not mixed waves.

## Decisions
- Skill first: every boss is beatable with the starting kit; gear helps by at most 15 points of win chance.
- Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7. Boxes are earned, never sold. All names are placeholders.
- One click is one swing (hold-to-attack is an option, step 14). A dash follows movement, else aim, and cancels a swing.
- Swing damage comes from the DPS factor. Burst deals 3x average swing within 48 px, no invulnerability.
- Body bullets can hit at once; others are harmless until 40 px away. Graze is edge to edge, and during dashes but not hurt blinks.
- `shockwave` and `surge` are the white-striped attacks.
- Door rewards are paid on taking the door: gold +10% of a full clear, heart +1, material +2. Materials come only from doors. Arenas 1-4 offer two doors; arena 5 only the boss door.
- Hearts carry between arenas; Focus resets. No XP yet. "First run" is remembered only until the page reloads (no save yet).
- `lanes`: a beat is safe if the player was off the red at any moment within 0.1 s of it, so pressing on the beat works. Perfect means all gold, even with hits.
- `cage`: 3.2 s to break free, perfect with 1 s to spare. `leeches`: after 20 s they let go (failed, no stun); perfect if the boss was never hit.
- Meadow rocks block walking and charges, not bullets.

## Later
- Set piece arena for map 1 (leeches). Practice menu entries for single enemies. `npm run sim` is still a stub.
