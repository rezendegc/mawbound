# Status

**Done:** steps 00 (setup), 01 (player feel), 02 (bullets, patterns, Focus), 03 (enemies and the run), setpieces (`lanes`, `cage`, `leeches`), 04 (boss framework, Old Thresher).
**Next:** `/step 05`

## What exists
- `npm run dev` (port 5173): practice menu (all 25 attacks, set pieces, boss phases, `MAP 1 RUN`, test room). A real build opens `RunScene`.
- A run: five Hollow Meadow arenas, a door after each, then the boss, results screen.
- Boss: `BossFight` in `src/core/bosses/` (phases, changes, heart, defeat), `BossScene` and `BossView` in `src/game/`, data and a how-to in `src/data/bosses/`. Once reached, results screens offer the boss gate; `src/game/session.ts` remembers it until reload (step 05 should save it).
- `src/data/`: `enemies` (boar, sprout, crow, mole), `run` (payouts, doors, waves), `meadow` (6 layouts), `player`, `weapons`, `combat`, `impact`, `arena` (test room), `palette`, `patterns/`.
- `src/core/`, run: `run` (state, doors, payouts), `waves` (seeded plan), `enemies/` (one behavior per role, `encounter`).
- `src/core/`, fighting: `player`, `dash`, `melee`, `focus`, `bullets`, `emitters`, `areas`, `runner`, `field` (its `actor` is the encounter), `pattern-rules`, `geometry`, `rng`.
- `src/game/`: `Combat` (used by every fighting scene), `EnemyView`, `RunOverlay` (doors, results), other views, `scenes/`.
- Set pieces: rules in `src/core/setpieces/`, drawing in `src/game/setpieces/`, numbers in `src/data/setpieces`, `charts`, `loops`. A fight needs `boss` in `CombatOptions` (a target with `Vitals`) and a `setpiece` step in its runner. Headless tests must call `runner.resume()` when `runner.waiting`.
- P or losing the window pauses any fight; P or a click resumes.
- `tests/helpers/`: dodging bot, `testFairness(patterns)`, `testBoss(def)` (fairness, fight length, reach).
- `npm run sprites`: grids in `scripts/sprites/` to PNG sheets in `public/sprites/` (committed).
- `window.__game` (dev only): `state()`, `goto('run', { seed })`, `goto('boss', { id, phase })`, `step(seconds)`, `god(on)`, `clear()` (ends the arena or boss phase), `choose(i)`. A `goto` or restart takes effect on the next frame. `give` not yet.

## Known problems
- `lanes` with real sound has not been heard or played by anyone; sync was checked only against a stand-in audio clock.
- Gamepad code has not been tried with a real gamepad.
- 1,500 bullets take 0.9 ms per frame on an RTX 3070 Ti, in a hidden pane. Not measured on an average laptop.
- Old Thresher has not been played by a person. A careful bot takes no hits; one that hugs him is in dagger reach about half the time and is hit mostly in phase 2. The `summon` step is not built.
- Enemy numbers and arena length (design: about 3 minutes per run) are untested by a person. The fairness bot covers the sprout alone, not mixed waves.

## Decisions
- Skill first: every boss is beatable with the starting kit; gear helps by at most 15 points of win chance.
- Rhythm sections (`lanes`) in bosses 2, 5, 6 and 7. Boxes are earned, never sold. All names are placeholders.
- One click is one swing (hold-to-attack is an option, step 14). A dash follows movement, else aim, and cancels a swing. Swing damage comes from the DPS factor. Burst deals 3x average swing within 48 px, no invulnerability.
- Body bullets can hit at once; others are harmless until 40 px away. Graze is edge to edge, and during dashes but not hurt blinks.
- `shockwave` and `surge` are the white-striped attacks.
- Door rewards are paid on taking the door: gold +10% of a full clear, heart +1, material +2. Materials come only from doors. Hearts carry between arenas; Focus resets. No XP yet.
- `lanes`: a beat is safe if the player was off the red at any moment within 0.1 s of it, so pressing on the beat works. Perfect means all gold, even with hits. `cage`: 3.2 s to break free, perfect with 1 s to spare. `leeches`: after 20 s they let go (failed, no stun); perfect if the boss was never hit.
- Boss health is computed from target seconds and the starting dagger (32 DPS), so boss 1 has 1,200, not the table's 375 (see `maps.md`). Phase 2 throws a `fan` over the wheat, not `wave`s: two big attacks at once break the combining rules. Touching a boss does not hurt. Damage stops at each phase border, so no phase is skipped. Gate fights start with full hearts.
- Meadow rocks block walking and charges, not bullets.

## Later
- Set piece arena for map 1 (leeches). Practice menu entries for single enemies. `npm run sim` is still a stub.
